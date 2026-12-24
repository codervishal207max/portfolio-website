# Vishal Fulbandhe — Portfolio

A responsive personal portfolio for **Vishal Fulbandhe**, a third-year Artificial Intelligence and Machine Learning student at SISTec-R, Bhopal. The site introduces my background, highlights selected projects and technical skills, and provides a place to share certificates and contact me.

## Overview

- Professional, responsive layout for desktop and mobile
- Sections for background, projects, skills, certificates, and contact
- Certificate manager for adding and previewing image or PDF certificates
- Contact form that opens an email draft in the visitor's default mail app
- Accessible navigation and semantic HTML

## Built with

- HTML5
- CSS3
- Vanilla JavaScript
- Node.js (no additional packages required)

## Run locally

Use Node.js 18 or newer. In PowerShell, open the project folder, set a private password of at least 12 characters, then start the app:

```powershell
$env:CERTIFICATE_ADMIN_PASSWORD = Read-Host "Set a private admin password"
node server.js
```

Open [http://localhost:8000](http://localhost:8000) in your browser. Stop the server with **Ctrl+C**. Do not use Python's static server or open `index.html` directly; certificate management needs the Node API.

## Managing certificates

1. In the Certificates section, select **Owner sign in** and enter the admin password.
2. Select **Add certificate**, enter its details, choose a JPEG, PNG, WebP, or PDF (maximum 3 MB), and save.
3. You can add up to five certificates. While signed in, select **Remove** on a card to delete it.

The add button appears only after owner sign-in. The server checks authorization for every change; certificate data is shared with portfolio visitors. Certificates are saved in `data/certificates.json`. Back up this file, and use hosting with persistent storage. For deployment, configure `CERTIFICATE_ADMIN_PASSWORD`, set `NODE_ENV=production`, enable HTTPS, and use a Node.js host with a persistent disk. Static-only hosting such as GitHub Pages cannot run the owner-only certificate API.

## Personalizing the site

- Replace `vishal.jpg` to update the profile photo.
- Edit the content and links in `index.html`.
- Adjust colors, spacing, and responsive styles in `style.css`.
- Update interactive behavior in `script2.js`.

The contact form uses a `mailto:` link and does not send messages to a server.

## Contact

- **Email:** [codervishal207@gmail.com](mailto:codervishal207@gmail.com)
- **GitHub:** [@codervishal207max](https://github.com/codervishal207max)
- **LinkedIn:** [Vishal Fulbandhe](https://www.linkedin.com/in/vishal-fulbandhe-16662832b)
- **LeetCode:** [coderxvishal](https://leetcode.com/u/coderxvishal/)
