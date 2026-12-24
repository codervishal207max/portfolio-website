document.addEventListener("DOMContentLoaded", () => {
    const navToggle = document.querySelector(".nav-toggle");
    const navLinks = document.querySelector(".nav-links");

    if (navToggle && navLinks) {
        navToggle.addEventListener("click", () => {
            const isOpen = navLinks.classList.toggle("open");
            navToggle.setAttribute("aria-expanded", String(isOpen));
            document.body.classList.toggle("menu-open", isOpen);
        });

        navLinks.addEventListener("click", (event) => {
            if (event.target.matches("a")) {
                navLinks.classList.remove("open");
                navToggle.setAttribute("aria-expanded", "false");
                document.body.classList.remove("menu-open");
            }
        });
    }

    const year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    const contactForm = document.getElementById("contact-form");
    if (contactForm) {
        contactForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const name = document.getElementById("name").value.trim();
            const email = document.getElementById("email").value.trim();
            const message = document.getElementById("message").value.trim();
            const subject = encodeURIComponent(`Portfolio enquiry from ${name}`);
            const body = encodeURIComponent(`${message}\n\nFrom: ${name}\nEmail: ${email}`);
            window.location.href = `mailto:codervishal207@gmail.com?subject=${subject}&body=${body}`;
        });
    }

    setupCertificates();
});

function setupCertificates() {
    const certificateLimit = 5;
    const grid = document.getElementById("certificate-grid");
    const preview = document.getElementById("certificate-preview");
    const manager = document.getElementById("certificate-manager");
    const loginDialog = document.getElementById("certificate-login");
    const form = document.getElementById("certificate-form");
    const certificateCount = document.getElementById("certificate-count");
    const status = document.getElementById("certificate-status");
    const loginButton = document.getElementById("certificate-login-button");
    const logoutButton = document.getElementById("certificate-logout-button");
    const openManagerButton = document.getElementById("open-certificate-manager");
    const loginForm = document.getElementById("certificate-login-form");
    const loginStatus = document.getElementById("certificate-login-status");
    const formStatus = document.getElementById("certificate-form-status");

    let certificates = [];
    let authenticated = false;

    function renderCertificates() {
        grid.innerHTML = "";
        certificateCount.textContent = `${certificates.length} of ${certificateLimit} certificates`;
        loginButton.hidden = authenticated;
        logoutButton.hidden = !authenticated;
        openManagerButton.hidden = !authenticated;
        openManagerButton.disabled = certificates.length >= certificateLimit;

        if (!certificates.length) {
            grid.innerHTML = `
                <div class="certificate-empty">
                    <div><strong>No certificates added yet</strong><span>Add up to five achievements to showcase them here.</span></div>
                </div>`;
            return;
        }

        certificates.forEach((certificate) => {
            const card = document.createElement("article");
            card.className = "certificate-card";
            const isPdf = certificate.type === "application/pdf";
            const previewButton = document.createElement("button");
            previewButton.type = "button";
            previewButton.className = "certificate-preview-trigger";
            previewButton.setAttribute("aria-label", `Preview ${certificate.title}`);
            previewButton.innerHTML = `
                <div class="certificate-image">
                    ${isPdf
                        ? '<span class="pdf-preview">PDF CERTIFICATE</span>'
                        : `<img src="${certificate.data}" alt="${escapeHtml(certificate.title)}">`}
                </div>
                <div class="certificate-info">
                    <h3>${escapeHtml(certificate.title)}</h3>
                    <p>${escapeHtml(certificate.issuer)}${certificate.date ? " · " + escapeHtml(certificate.date) : ""}</p>
                </div>`;

            previewButton.addEventListener("click", () => openCertificatePreview(certificate));
            card.appendChild(previewButton);
            if (authenticated) {
                const removeButton = document.createElement("button");
                removeButton.type = "button";
                removeButton.className = "certificate-remove";
                removeButton.textContent = "Remove";
                removeButton.addEventListener("click", async () => {
                    if (confirm(`Remove "${certificate.title}" from this portfolio?`)) {
                        try {
                            await apiRequest(`/api/certificates/${encodeURIComponent(certificate.id)}`, { method: "DELETE" });
                            await refreshCertificates();
                            status.textContent = "Certificate removed.";
                        } catch (error) {
                            status.textContent = error.message;
                        }
                    }
                });
                card.appendChild(removeButton);
            }
            grid.appendChild(card);
        });
    }

    async function apiRequest(url, options = {}) {
        const response = await fetch(url, {
            credentials: "same-origin",
            ...options,
            headers: {
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers
            }
        });
        const result = await response.json();
        if (!response.ok) {
            if (response.status === 401) {
                authenticated = false;
                renderCertificates();
            }
            throw new Error(result.error || "The request could not be completed.");
        }
        return result;
    }

    async function refreshCertificates() {
        certificates = await apiRequest("/api/certificates");
        renderCertificates();
    }

    async function checkOwnerSession() {
        const session = await apiRequest("/api/admin/session");
        authenticated = session.authenticated;
        renderCertificates();
    }

    loginButton.addEventListener("click", () => {
        loginStatus.textContent = "";
        loginDialog.showModal();
    });
    loginDialog.querySelector(".dialog-close").addEventListener("click", () => loginDialog.close());
    manager.querySelector(".dialog-close").addEventListener("click", () => manager.close());
    preview.querySelector(".dialog-close").addEventListener("click", () => preview.close());

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const passwordInput = document.getElementById("certificate-password");
        const submitButton = loginForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        loginStatus.textContent = "Signing in...";
        try {
            await apiRequest("/api/admin/login", {
                method: "POST",
                body: JSON.stringify({ password: passwordInput.value })
            });
            passwordInput.value = "";
            authenticated = true;
            loginDialog.close();
            await refreshCertificates();
            status.textContent = "Signed in. You can now manage your certificates.";
        } catch (error) {
            loginStatus.textContent = error.message;
        } finally {
            submitButton.disabled = false;
        }
    });

    logoutButton.addEventListener("click", async () => {
        try {
            await apiRequest("/api/admin/logout", { method: "POST" });
            authenticated = false;
            renderCertificates();
            status.textContent = "Signed out.";
        } catch (error) {
            status.textContent = error.message;
        }
    });

    openManagerButton.addEventListener("click", () => {
        if (authenticated && certificates.length < certificateLimit) {
            formStatus.textContent = "";
            manager.showModal();
        }
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!authenticated) {
            formStatus.textContent = "Sign in as the owner before adding certificates.";
            return;
        }
        if (certificates.length >= certificateLimit) {
            formStatus.textContent = `You can add up to ${certificateLimit} certificates.`;
            return;
        }

        const file = document.getElementById("certificate-file").files[0];
        if (!file) return;
        if (file.size > 3 * 1024 * 1024) {
            formStatus.textContent = "Choose a certificate file smaller than 3 MB.";
            return;
        }

        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        formStatus.textContent = "Saving certificate...";
        try {
            const data = await readFileAsDataUrl(file);
            await apiRequest("/api/certificates", {
                method: "POST",
                body: JSON.stringify({
                    title: document.getElementById("certificate-title").value.trim(),
                    issuer: document.getElementById("certificate-issuer").value.trim(),
                    date: document.getElementById("certificate-date").value.trim(),
                    data
                })
            });
            await refreshCertificates();
            form.reset();
            manager.close();
            status.textContent = "Certificate added.";
        } catch (error) {
            formStatus.textContent = error.message;
        } finally {
            submitButton.disabled = false;
        }
    });

    [manager, loginDialog, preview].forEach((dialog) => {
        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) dialog.close();
        });
    });

    Promise.all([refreshCertificates(), checkOwnerSession()]).catch((error) => {
        status.textContent = `Could not load certificates: ${error.message}`;
    });

    function openCertificatePreview(certificate) {
        const content = document.getElementById("preview-content");
        content.innerHTML = certificate.type === "application/pdf"
            ? `<iframe src="${certificate.data}" title="${escapeHtml(certificate.title)}"></iframe>`
            : `<img src="${certificate.data}" alt="${escapeHtml(certificate.title)}">`;
        preview.showModal();
    }

    function readFileAsDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("The certificate file could not be read."));
            reader.readAsDataURL(file);
        });
    }

    function escapeHtml(value) {
        const element = document.createElement("div");
        element.textContent = value || "";
        return element.innerHTML;
    }
}
