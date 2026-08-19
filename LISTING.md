# SideProjectors listing copy (paste as-is)

**Title:** CV Studio — live resume builder with vector A4 PDF

**One-liner:** Polished web app to write a CV, preview it live on an A4 sheet, and download a selectable-text PDF.

**Asking price:** USD 250 (range 100–500 depending on domain / demo traffic)

**Markets:** Productivity, Career, SaaS, Education, Design tools

## Description

CV Studio is a complete resume generator ready to deploy.

The user fills personal data, summary, experience, education, skills, languages and certifications. The A4 preview updates as they type. They pick Modern, Classic ATS or Creative, change the accent color, then download a real PDF (Chromium `page.pdf`, not html2canvas). Text stays selectable and links work.

No accounts, no database, no API keys. Privacy-friendly: the CV never leaves the tab except for the PDF request.

**Why buy it**
- Ship today on Render / Railway / a VPS
- Add Stripe later on one endpoint (`POST /api/generate-pdf`)
- Clean vanilla frontend — easy to rebrand
- ATS-oriented classic template plus two designed layouts

**Tech:** Node.js 20, Express, Puppeteer, Chromium, HTML/CSS/JS

**What’s included:** full source, this README, deploy notes

**What’s not included:** domain, hosting, trademarks, existing users/revenue

**Reason for selling:** focusing on other products; the app is feature-complete as a starter SaaS.

**Honest state:** production-ready code, no MRR yet. Value is the build time (templates, PDF pipeline, UI).

## Buyer checklist after purchase

1. `npm install && npm start`
2. Deploy and point a domain
3. Optional: paywall + analytics + more templates
