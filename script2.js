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
    const storageKey = "vishalPortfolioCertificates";
    const certificateLimit = 5;
    const grid = document.getElementById("certificate-grid");
    const manager = document.getElementById("certificate-manager");
    const preview = document.getElementById("certificate-preview");
    const form = document.getElementById("certificate-form");
    const openManagerButton = document.getElementById("open-certificate-manager");
    const certificateCount = document.getElementById("certificate-count");

    let certificates = [];
    try {
        certificates = JSON.parse(localStorage.getItem(storageKey)) || [];
    } catch (error) {
        certificates = [];
    }

    function renderCertificates() {
        grid.innerHTML = "";
        if (certificateCount) {
            certificateCount.textContent = `${certificates.length} of ${certificateLimit} certificates`;
        }
        if (openManagerButton) {
            openManagerButton.disabled = certificates.length >= certificateLimit;
        }
        if (!certificates.length) {
            grid.innerHTML = `
                <div class="certificate-empty">
                    <div><strong>No certificates added yet</strong><span>Add up to five achievements to showcase them here.</span></div>
                </div>`;
            return;
        }

        certificates.forEach((certificate, index) => {
            const card = document.createElement("article");
            card.className = "certificate-card";
            card.tabIndex = 0;
            card.setAttribute("role", "button");
            card.setAttribute("aria-label", `Preview ${certificate.title}`);

            const isPdf = certificate.type === "application/pdf";
            card.innerHTML = `
                <div class="certificate-image">
                    ${isPdf
                        ? '<span class="pdf-preview">PDF CERTIFICATE</span>'
                        : `<img src="${certificate.data}" alt="${escapeHtml(certificate.title)}">`}
                </div>
                <div class="certificate-info">
                    <h3>${escapeHtml(certificate.title)}</h3>
                    <p>${escapeHtml(certificate.issuer)}${certificate.date ? " · " + escapeHtml(certificate.date) : ""}</p>
                </div>`;

            const openPreview = () => openCertificatePreview(certificate);
            card.addEventListener("click", openPreview);
            card.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openPreview();
                }
            });
            card.addEventListener("contextmenu", (event) => {
                event.preventDefault();
                if (confirm(`Remove "${certificate.title}" from this portfolio?`)) {
                    certificates.splice(index, 1);
                    localStorage.setItem(storageKey, JSON.stringify(certificates));
                    renderCertificates();
                }
            });
            grid.appendChild(card);
        });
    }

    preview.querySelector(".dialog-close").addEventListener("click", () => preview.close());

    if (manager && form && openManagerButton) {
        openManagerButton.addEventListener("click", () => {
            if (certificates.length < certificateLimit) manager.showModal();
        });
        manager.querySelector(".dialog-close").addEventListener("click", () => manager.close());

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            if (certificates.length >= certificateLimit) {
                alert(`You can add up to ${certificateLimit} certificates.`);
                manager.close();
                return;
            }

            const file = document.getElementById("certificate-file").files[0];
            if (!file) return;

            const saveButton = form.querySelector('button[type="submit"]');
            saveButton.disabled = true;
            const reader = new FileReader();
            reader.onload = () => {
                if (certificates.length >= certificateLimit) {
                    alert(`You can add up to ${certificateLimit} certificates.`);
                    saveButton.disabled = false;
                    return;
                }

                const updatedCertificates = certificates.concat({
                    title: document.getElementById("certificate-title").value.trim(),
                    issuer: document.getElementById("certificate-issuer").value.trim(),
                    date: document.getElementById("certificate-date").value.trim(),
                    type: file.type,
                    data: reader.result
                });

                try {
                    localStorage.setItem(storageKey, JSON.stringify(updatedCertificates));
                    certificates = updatedCertificates;
                    renderCertificates();
                    form.reset();
                    manager.close();
                } catch (error) {
                    alert("This file is too large for browser storage. Please use a smaller image (under 3 MB).");
                } finally {
                    saveButton.disabled = false;
                }
            };
            reader.onerror = () => {
                saveButton.disabled = false;
                alert("The certificate file could not be read. Please choose another file and try again.");
            };
            reader.readAsDataURL(file);
        });
    }

    function openCertificatePreview(certificate) {
        const content = document.getElementById("preview-content");
        content.innerHTML = certificate.type === "application/pdf"
            ? `<iframe src="${certificate.data}" title="${escapeHtml(certificate.title)}"></iframe>`
            : `<img src="${certificate.data}" alt="${escapeHtml(certificate.title)}">`;
        preview.showModal();
    }

    function escapeHtml(value) {
        const element = document.createElement("div");
        element.textContent = value || "";
        return element.innerHTML;
    }

    [manager, preview].filter(Boolean).forEach((dialog) => {
        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) dialog.close();
        });
    });

    renderCertificates();
}
