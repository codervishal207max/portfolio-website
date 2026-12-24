const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");

const publicRoot = __dirname;
const storePath = process.env.CERTIFICATE_STORE_PATH || path.join(__dirname, "data", "certificates.json");
const port = Number(process.env.PORT) || 8000;
const sessionLifetime = 8 * 60 * 60 * 1000;
const maximumCertificates = 5;
const maximumFileBytes = 3 * 1024 * 1024;
const maximumRequestBytes = 5 * 1024 * 1024;
const sessions = new Map();
const loginAttempts = new Map();
let certificateQueue = Promise.resolve();

const adminPassword = process.env.CERTIFICATE_ADMIN_PASSWORD;
if (!adminPassword || adminPassword.length < 12) {
    throw new Error("Set CERTIFICATE_ADMIN_PASSWORD to a password with at least 12 characters.");
}

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function sendJson(response, status, value, headers) {
    response.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...headers
    });
    response.end(JSON.stringify(value));
}

async function readJson(request, limit = maximumRequestBytes) {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > limit) throw new HttpError(413, "Request is too large.");
        chunks.push(chunk);
    }
    try {
        return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch (error) {
        if (error instanceof HttpError) throw error;
        throw new HttpError(400, "Invalid JSON request.");
    }
}

async function readCertificates() {
    try {
        const content = await fs.readFile(storePath, "utf8");
        const certificates = JSON.parse(content);
        if (!Array.isArray(certificates)) throw new Error("Certificate store must contain a JSON array.");
        return certificates;
    } catch (error) {
        if (error.code === "ENOENT") return [];
        throw error;
    }
}

function serializeCertificateChanges(change) {
    const operation = certificateQueue.then(async () => {
        const certificates = await readCertificates();
        const result = await change(certificates);
        await fs.mkdir(path.dirname(storePath), { recursive: true });
        const temporaryPath = `${storePath}.${process.pid}.tmp`;
        await fs.writeFile(temporaryPath, JSON.stringify(certificates, null, 2), "utf8");
        await fs.rename(temporaryPath, storePath);
        return result;
    });
    certificateQueue = operation.catch(() => {});
    return operation;
}

function parseCookies(header = "") {
    return Object.fromEntries(header.split(";").map((part) => {
        const separator = part.indexOf("=");
        return separator === -1
            ? [part.trim(), ""]
            : [part.slice(0, separator).trim(), part.slice(separator + 1).trim()];
    }));
}

function activeSession(request) {
    const sessionId = parseCookies(request.headers.cookie).portfolio_admin_session;
    const expiresAt = sessions.get(sessionId);
    if (!expiresAt || expiresAt <= Date.now()) {
        sessions.delete(sessionId);
        return false;
    }
    return true;
}

function requireOwner(request) {
    if (!activeSession(request)) throw new HttpError(401, "Please sign in as the portfolio owner.");
}

function validateSameOrigin(request) {
    const origin = request.headers.origin;
    if (origin && new URL(origin).host !== request.headers.host) {
        throw new HttpError(403, "Cross-origin changes are not allowed.");
    }
}

function validateCertificate(value) {
    if (!value || typeof value !== "object") throw new HttpError(400, "Certificate details are required.");

    const title = typeof value.title === "string" ? value.title.trim() : "";
    const issuer = typeof value.issuer === "string" ? value.issuer.trim() : "";
    const date = typeof value.date === "string" ? value.date.trim() : "";
    const data = typeof value.data === "string" ? value.data : "";

    if (!title || title.length > 120 || !issuer || issuer.length > 120 || date.length > 40) {
        throw new HttpError(400, "Enter a certificate name and issuer (maximum 120 characters each).");
    }

    const match = data.match(/^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,([A-Za-z0-9+/]+={0,2})$/);
    if (!match) throw new HttpError(400, "Use a JPEG, PNG, WebP, or PDF certificate file.");
    const decoded = Buffer.from(match[2], "base64");
    if (!decoded.length || decoded.length > maximumFileBytes || decoded.toString("base64") !== match[2]) {
        throw new HttpError(400, "Certificate files must be smaller than 3 MB.");
    }

    return {
        id: crypto.randomUUID(),
        title,
        issuer,
        date,
        type: match[1],
        data
    };
}

function respondError(response, error) {
    if (error instanceof HttpError) {
        sendJson(response, error.status, { error: error.message });
        return;
    }
    console.error("Request failed:", error);
    sendJson(response, 500, { error: "The request could not be completed." });
}

async function handleApi(request, response, url) {
    if (request.method === "GET" && url.pathname === "/api/certificates") {
        sendJson(response, 200, await readCertificates());
        return;
    }

    if (request.method === "GET" && url.pathname === "/api/admin/session") {
        sendJson(response, 200, { authenticated: activeSession(request) });
        return;
    }

    if (request.method === "POST" && url.pathname === "/api/admin/login") {
        const now = Date.now();
        const address = request.socket.remoteAddress || "unknown";
        const attempts = (loginAttempts.get(address) || []).filter((time) => now - time < 15 * 60 * 1000);
        if (attempts.length >= 5) throw new HttpError(429, "Too many sign-in attempts. Try again in 15 minutes.");

        const body = await readJson(request, 8192);
        const suppliedPassword = body && typeof body.password === "string" ? body.password : "";
        const expectedHash = crypto.createHash("sha256").update(adminPassword).digest();
        const suppliedHash = crypto.createHash("sha256").update(suppliedPassword).digest();
        if (!crypto.timingSafeEqual(expectedHash, suppliedHash)) {
            attempts.push(now);
            loginAttempts.set(address, attempts);
            throw new HttpError(401, "Incorrect password.");
        }

        loginAttempts.delete(address);
        const sessionId = crypto.randomBytes(32).toString("hex");
        sessions.set(sessionId, now + sessionLifetime);
        const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
        sendJson(response, 200, { authenticated: true }, {
            "Set-Cookie": `portfolio_admin_session=${sessionId}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure}`
        });
        return;
    }

    if (request.method === "POST" && url.pathname === "/api/admin/logout") {
        validateSameOrigin(request);
        const sessionId = parseCookies(request.headers.cookie).portfolio_admin_session;
        sessions.delete(sessionId);
        const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
        sendJson(response, 200, { authenticated: false }, {
            "Set-Cookie": `portfolio_admin_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`
        });
        return;
    }

    if (request.method === "POST" && url.pathname === "/api/certificates") {
        validateSameOrigin(request);
        requireOwner(request);
        const certificate = validateCertificate(await readJson(request));
        await serializeCertificateChanges((certificates) => {
            if (certificates.length >= maximumCertificates) {
                throw new HttpError(409, `Only ${maximumCertificates} certificates can be added.`);
            }
            certificates.push(certificate);
        });
        sendJson(response, 201, { id: certificate.id });
        return;
    }

    const deleteMatch = url.pathname.match(/^\/api\/certificates\/([0-9a-f-]{36})$/i);
    if (request.method === "DELETE" && deleteMatch) {
        validateSameOrigin(request);
        requireOwner(request);
        await serializeCertificateChanges((certificates) => {
            const index = certificates.findIndex((certificate) => certificate.id === deleteMatch[1]);
            if (index === -1) throw new HttpError(404, "Certificate not found.");
            certificates.splice(index, 1);
        });
        sendJson(response, 200, { removed: true });
        return;
    }

    sendJson(response, 404, { error: "API route not found." });
}

const contentTypes = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".js": "text/javascript; charset=utf-8",
    ".png": "image/png"
};

async function serveStatic(request, response, url) {
    if (request.method !== "GET" && request.method !== "HEAD") {
        response.writeHead(405, { Allow: "GET, HEAD" });
        response.end();
        return;
    }

    let pathname;
    try {
        pathname = decodeURIComponent(url.pathname);
    } catch {
        response.writeHead(400);
        response.end();
        return;
    }

    if (pathname.startsWith("/data/")) {
        response.writeHead(404);
        response.end("Not found");
        return;
    }

    const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
    const filePath = path.resolve(publicRoot, relativePath);
    if (!filePath.startsWith(`${publicRoot}${path.sep}`)) {
        response.writeHead(404);
        response.end("Not found");
        return;
    }

    try {
        const content = await fs.readFile(filePath);
        const type = contentTypes[path.extname(filePath).toLowerCase()];
        if (!type) {
            response.writeHead(404);
            response.end("Not found");
            return;
        }
        response.writeHead(200, {
            "Content-Type": type,
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "strict-origin-when-cross-origin"
        });
        response.end(request.method === "HEAD" ? undefined : content);
    } catch (error) {
        if (error.code === "ENOENT" || error.code === "EISDIR") {
            response.writeHead(404);
            response.end("Not found");
            return;
        }
        throw error;
    }
}

const server = http.createServer(async (request, response) => {
    try {
        const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
        if (url.pathname.startsWith("/api/")) {
            await handleApi(request, response, url);
        } else {
            await serveStatic(request, response, url);
        }
    } catch (error) {
        respondError(response, error);
    }
});

server.listen(port, () => {
    console.log(`Portfolio ready at http://localhost:${port}`);
});
