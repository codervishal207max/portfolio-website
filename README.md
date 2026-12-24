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

## Run locally

No package installation or build step is required. Clone the repository and serve the project directory with any static web server. For example, with Python:

```powershell
git clone https://github.com/codervishal207max/portfolio-website.git
cd portfolio-website
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in your browser. You can also open `index.html` directly, though using a local server is recommended.

## Managing certificates

1. Open `admin.html` on the same browser and device used to view the portfolio.
2. Select **Add certificate**, enter its details, choose an image or PDF, and save. You can add up to five certificates.
3. Select a certificate card to preview it. To remove one, right-click its card and confirm.

The public portfolio does not show the add button. Certificates are stored only in that browser's local storage; they are not uploaded or synchronized and will not appear for other visitors. The unlinked admin page is not password-protected, so this is not secure authentication. Keep certificate files small (under 3 MB is recommended).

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
