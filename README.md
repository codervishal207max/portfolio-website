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

## Adding certificates

1. Open the **Certificates** section and select **Add certificate**.
2. Enter the certificate name and issuing organization; optionally add a date.
3. Choose an image or PDF and save. Select a certificate card to preview it.
4. To remove a certificate, right-click its card and confirm.

Certificates are stored in the browser's local storage on the device where they are added. They are not uploaded or synchronized, so adding a certificate in your own browser does **not** make it visible to portfolio visitors. Keep certificate files small (the manager suggests images under 3 MB).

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
