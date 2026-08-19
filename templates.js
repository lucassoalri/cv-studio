/**
 * Plantillas HTML/CSS A4 para Puppeteer (texto seleccionable, enlaces, page-break).
 */

const TEMPLATES = ["modern", "classic", "creative"];

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function nl2br(str = "") {
  return escapeHtml(str).replace(/\n/g, "<br>");
}

function dates(start, end, current) {
  const a = (start || "").trim();
  const b = current ? "Actualidad" : (end || "").trim();
  if (!a && !b) return "";
  if (a && b) return `${a} – ${b}`;
  return a || b;
}

function hrefFor(value) {
  const v = (value || "").trim();
  if (!v) return "";
  if (v.includes("@") && !v.startsWith("http")) return `mailto:${v}`;
  if (/^https?:\/\//i.test(v)) return v;
  if (v.includes(".") && !v.includes(" ")) return `https://${v}`;
  return "";
}

function linkOrText(value) {
  const text = escapeHtml(value || "");
  const href = hrefFor(value);
  if (!href) return text;
  return `<a href="${escapeHtml(href)}">${text}</a>`;
}

function filterJobs(list = []) {
  return list.filter((e) => (e.role || e.company || e.description || "").trim());
}
function filterEdu(list = []) {
  return list.filter((e) => (e.degree || e.institution || "").trim());
}
function filterLangs(list = []) {
  return list.filter((l) => (l.name || "").trim());
}
function filterCerts(list = []) {
  return list.filter((c) => (c.name || "").trim());
}

function sharedCss() {
  return `
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 210mm; background: #fff; color: #111;
      -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    a { color: inherit; text-decoration: none; }
    .job, .block { page-break-inside: avoid; break-inside: avoid; }
    .cv { width: 210mm; min-height: 297mm; background: #fff; }
  `;
}

function renderClassic(data) {
  const p = data.personal || {};
  const jobs = filterJobs(data.experience);
  const edus = filterEdu(data.education);
  const langs = filterLangs(data.languages);
  const certs = filterCerts(data.certifications);
  const contact = [p.email, p.phone, p.location, p.linkedin].filter(Boolean).map(linkOrText).join(" · ");
  return `
    <style>
      ${sharedCss()}
      .cv.classic { font-family: "Source Serif 4", Georgia, "Times New Roman", serif; padding: 16mm 18mm 18mm; font-size: 11pt; line-height: 1.45; color: #111; }
      .c-name { font-size: 20pt; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; text-align: center; }
      .c-title { text-align: center; font-style: italic; font-size: 12pt; margin-top: 2mm; }
      .c-contact { text-align: center; font-family: Inter, Helvetica, Arial, sans-serif; font-size: 8.5pt; margin: 4mm 0 6mm; padding-bottom: 3mm; border-bottom: 0.5pt solid #111; }
      h3 { font-family: Inter, Helvetica, Arial, sans-serif; font-size: 9pt; letter-spacing: .16em; text-transform: uppercase; border-bottom: 0.5pt solid #111; padding-bottom: 1.2mm; margin: 5.5mm 0 2.5mm; }
      .c-summary { text-align: justify; font-size: 10.5pt; }
      .job { margin-bottom: 3.2mm; }
      .job-top { display: flex; justify-content: space-between; gap: 8mm; }
      .job-role { font-weight: 700; }
      .job-co { font-style: italic; }
      .job-dates { font-family: Inter, Helvetica, Arial, sans-serif; font-size: 9pt; white-space: nowrap; }
      .job p { margin: 1mm 0 0; font-size: 10pt; }
    </style>
    <article class="cv classic">
      <div class="c-name">${escapeHtml(p.name || "")}</div>
      <div class="c-title">${escapeHtml(p.title || "")}</div>
      <div class="c-contact">${contact}</div>
      ${data.summary ? `<h3>Perfil</h3><div class="c-summary">${nl2br(data.summary)}</div>` : ""}
      ${jobs.length ? `<h3>Experiencia</h3>${jobs.map((e) => `<div class="job"><div class="job-top"><div><div class="job-role">${escapeHtml(e.role || "")}</div><div class="job-co">${escapeHtml(e.company || "")}</div></div><div class="job-dates">${escapeHtml(dates(e.start, e.end, e.current))}</div></div>${e.description ? `<p>${nl2br(e.description)}</p>` : ""}</div>`).join("")}` : ""}
      ${edus.length ? `<h3>Educación</h3>${edus.map((e) => `<div class="job"><div class="job-top"><div><div class="job-role">${escapeHtml(e.degree || "")}</div><div class="job-co">${escapeHtml(e.institution || "")}</div></div><div class="job-dates">${escapeHtml(dates(e.start, e.end, false))}</div></div></div>`).join("")}` : ""}
      ${(data.skills || []).length ? `<h3>Habilidades</h3><div>${escapeHtml(data.skills.join(" · "))}</div>` : ""}
      ${langs.length ? `<h3>Idiomas</h3><div>${langs.map((l) => `${escapeHtml(l.name)} (${escapeHtml(l.level || "")})`).join(" · ")}</div>` : ""}
      ${certs.length ? `<h3>Certificaciones</h3>${certs.map((c) => `<div class="job"><div class="job-top"><div class="job-role">${escapeHtml(c.name)}</div><div class="job-dates">${escapeHtml(c.year || "")}</div></div><div class="job-co">${escapeHtml(c.issuer || "")}</div></div>`).join("")}` : ""}
    </article>`;
}

function renderModern(data) {
  const p = data.personal || {};
  const accent = data.accent || "#0f766e";
  const jobs = filterJobs(data.experience);
  const edus = filterEdu(data.education);
  const langs = filterLangs(data.languages);
  const certs = filterCerts(data.certifications);
  const contactItems = [
    p.email && `<li>${linkOrText(p.email)}</li>`,
    p.phone && `<li>${escapeHtml(p.phone)}</li>`,
    p.location && `<li>${escapeHtml(p.location)}</li>`,
    p.linkedin && `<li>${linkOrText(p.linkedin)}</li>`
  ].filter(Boolean).join("");
  return `
    <style>
      ${sharedCss()}
      .cv.modern { font-family: Outfit, Inter, Helvetica, Arial, sans-serif; display: grid; grid-template-columns: 68mm 1fr; min-height: 297mm; }
      .side { background: ${accent}; color: #fff; padding: 14mm 10mm; }
      .m-name { font-size: 18pt; font-weight: 800; line-height: 1.15; letter-spacing: -0.03em; }
      .m-title { margin-top: 2mm; font-size: 10pt; opacity: .92; font-weight: 500; }
      .side h4 { margin: 8mm 0 2.5mm; font-size: 8pt; letter-spacing: .16em; text-transform: uppercase; opacity: .8; }
      .side ul { list-style: none; padding: 0; margin: 0; }
      .side li { font-size: 9pt; line-height: 1.5; margin: 0 0 2mm; }
      .m-skill { display: inline-block; margin: 0 1.5mm 1.5mm 0; border: 0.4pt solid rgba(255,255,255,.4); border-radius: 20mm; padding: 1mm 2.4mm; font-size: 8pt; }
      .main { padding: 14mm 12mm 16mm; }
      .main h3 { color: ${accent}; font-size: 8.5pt; letter-spacing: .14em; text-transform: uppercase; margin: 0 0 3mm; padding-bottom: 1.6mm; border-bottom: 1.2pt solid ${accent}33; }
      .block { margin-bottom: 7mm; }
      .m-summary { font-size: 10pt; color: #334155; margin: 0; }
      .job { margin-bottom: 4mm; }
      .job-role { font-weight: 700; font-size: 11pt; }
      .job-meta { font-size: 9pt; color: #64748b; margin: 0.4mm 0 1.2mm; }
      .job p { font-size: 10pt; color: #334155; margin: 0; }
    </style>
    <article class="cv modern">
      <aside class="side">
        <div class="m-name">${escapeHtml(p.name || "")}</div>
        <div class="m-title">${escapeHtml(p.title || "")}</div>
        <h4>Contacto</h4><ul>${contactItems}</ul>
        ${(data.skills || []).length ? `<h4>Habilidades</h4><div>${data.skills.map((s) => `<span class="m-skill">${escapeHtml(s)}</span>`).join("")}</div>` : ""}
        ${langs.length ? `<h4>Idiomas</h4><ul>${langs.map((l) => `<li>${escapeHtml(l.name)} — ${escapeHtml(l.level || "")}</li>`).join("")}</ul>` : ""}
      </aside>
      <div class="main">
        ${data.summary ? `<div class="block"><h3>Perfil</h3><p class="m-summary">${nl2br(data.summary)}</p></div>` : ""}
        ${jobs.length ? `<div class="block"><h3>Experiencia</h3>${jobs.map((e) => `<div class="job"><div class="job-role">${escapeHtml(e.role || "")}</div><div class="job-meta">${escapeHtml([e.company, dates(e.start, e.end, e.current)].filter(Boolean).join(" · "))}</div>${e.description ? `<p>${nl2br(e.description)}</p>` : ""}</div>`).join("")}</div>` : ""}
        ${edus.length ? `<div class="block"><h3>Educación</h3>${edus.map((e) => `<div class="job"><div class="job-role">${escapeHtml(e.degree || "")}</div><div class="job-meta">${escapeHtml([e.institution, dates(e.start, e.end, false)].filter(Boolean).join(" · "))}</div></div>`).join("")}</div>` : ""}
        ${certs.length ? `<div class="block"><h3>Certificaciones</h3>${certs.map((c) => `<div class="job"><div class="job-role">${escapeHtml(c.name)}</div><div class="job-meta">${escapeHtml([c.issuer, c.year].filter(Boolean).join(" · "))}</div></div>`).join("")}</div>` : ""}
      </div>
    </article>`;
}

function renderCreative(data) {
  const p = data.personal || {};
  const accent = data.accent || "#0f766e";
  const jobs = filterJobs(data.experience);
  const edus = filterEdu(data.education);
  const langs = filterLangs(data.languages);
  const certs = filterCerts(data.certifications);
  const contact = [p.email, p.phone, p.location, p.linkedin].filter(Boolean).map((c) => `<span>${linkOrText(c)}</span>`).join("");
  return `
    <style>
      ${sharedCss()}
      .cv.creative { font-family: Outfit, Inter, Helvetica, Arial, sans-serif; }
      .hero { background: ${accent}; color: #fff; padding: 14mm 16mm 12mm; position: relative; overflow: hidden; }
      .hero::after { content: ""; position: absolute; right: -12mm; top: -16mm; width: 48mm; height: 48mm; border-radius: 50%; background: rgba(255,255,255,.12); }
      .cr-name { font-size: 24pt; font-weight: 800; letter-spacing: -0.04em; line-height: 1.05; }
      .cr-title { margin-top: 2mm; font-size: 12pt; opacity: .92; }
      .cr-contact { margin-top: 5mm; font-size: 8.5pt; display: flex; flex-wrap: wrap; gap: 2mm 5mm; }
      .body { padding: 10mm 16mm 14mm; }
      h3 { font-size: 9pt; letter-spacing: .12em; text-transform: uppercase; color: ${accent}; margin: 3mm 0 3mm; display: flex; align-items: center; gap: 3mm; }
      h3::after { content: ""; flex: 1; height: 1.2pt; background: ${accent}33; }
      .cr-summary { font-size: 10.5pt; color: #334155; margin: 0 0 3mm; }
      .job { border-left: 2pt solid ${accent}; padding: 0 0 3.5mm 4mm; margin-bottom: 1mm; }
      .job-role { font-weight: 700; font-size: 11pt; }
      .job-meta { font-size: 9pt; color: #64748b; }
      .job p { font-size: 10pt; color: #334155; margin: 1mm 0 0; }
      .pills { display: flex; flex-wrap: wrap; gap: 2mm; }
      .pill { background: ${accent}1f; color: ${accent}; border-radius: 20mm; padding: 1.2mm 3.2mm; font-size: 8.5pt; font-weight: 650; }
      .two { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
    </style>
    <article class="cv creative">
      <div class="hero">
        <div class="cr-name">${escapeHtml(p.name || "")}</div>
        <div class="cr-title">${escapeHtml(p.title || "")}</div>
        <div class="cr-contact">${contact}</div>
      </div>
      <div class="body">
        ${data.summary ? `<h3>Sobre mí</h3><p class="cr-summary">${nl2br(data.summary)}</p>` : ""}
        ${jobs.length ? `<h3>Experiencia</h3>${jobs.map((e) => `<div class="job"><div class="job-role">${escapeHtml(e.role || "")}</div><div class="job-meta">${escapeHtml([e.company, dates(e.start, e.end, e.current)].filter(Boolean).join(" · "))}</div>${e.description ? `<p>${nl2br(e.description)}</p>` : ""}</div>`).join("")}` : ""}
        <div class="two">
          <div>${edus.length ? `<h3>Educación</h3>${edus.map((e) => `<div class="job"><div class="job-role">${escapeHtml(e.degree || "")}</div><div class="job-meta">${escapeHtml([e.institution, dates(e.start, e.end, false)].filter(Boolean).join(" · "))}</div></div>`).join("")}` : ""}</div>
          <div>
            ${certs.length ? `<h3>Certificaciones</h3>${certs.map((c) => `<div class="job"><div class="job-role">${escapeHtml(c.name)}</div><div class="job-meta">${escapeHtml([c.issuer, c.year].filter(Boolean).join(" · "))}</div></div>`).join("")}` : ""}
            ${langs.length ? `<h3>Idiomas</h3>${langs.map((l) => `<div class="job"><div class="job-role">${escapeHtml(l.name)}</div><div class="job-meta">${escapeHtml(l.level || "")}</div></div>`).join("")}` : ""}
          </div>
        </div>
        ${(data.skills || []).length ? `<h3>Habilidades</h3><div class="pills">${data.skills.map((s) => `<span class="pill">${escapeHtml(s)}</span>`).join("")}</div>` : ""}
      </div>
    </article>`;
}

function renderCvHtml(data = {}) {
  const template = TEMPLATES.includes(data.template) ? data.template : "modern";
  const body = template === "classic" ? renderClassic(data) : template === "creative" ? renderCreative(data) : renderModern(data);
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Currículum</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@400;500;600;700;800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400&display=swap" rel="stylesheet" />
</head>
<body>${body}</body>
</html>`;
}

function validateCvPayload(data) {
  if (!data || typeof data !== "object") return "Cuerpo JSON inválido.";
  const name = ((data.personal && data.personal.name) || "").trim();
  const email = ((data.personal && data.personal.email) || "").trim();
  if (!name) return "El nombre es obligatorio.";
  if (!email) return "El email es obligatorio.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "El email no tiene un formato válido.";
  return "";
}

module.exports = { renderCvHtml, validateCvPayload, TEMPLATES };
