/**
 * CV Studio — estado, formulario, preview en vivo y descarga vía API.
 */
const STORAGE_KEY = "cv-studio-v2";
const THEME_KEY = "cv-studio-theme";
const LEVELS = ["Básico", "Intermedio", "Avanzado", "Nativo / bilingüe"];
const A4_W = 794;
const A4_H = 1123;

const defaultState = () => ({
  template: "modern",
  accent: "#0f766e",
  personal: { name: "", title: "", email: "", phone: "", location: "", linkedin: "" },
  summary: "",
  experience: [{ company: "", role: "", start: "", end: "", current: false, description: "" }],
  education: [{ institution: "", degree: "", start: "", end: "" }],
  skills: [],
  languages: [{ name: "", level: "Intermedio" }],
  certifications: []
});

let state = defaultState();
let saveTimer = null;
let zoomMode = "fit";
let zoomValue = 1;

const $ = (id) => document.getElementById(id);
const escapeHtml = (str = "") =>
  String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const nl2br = (str = "") => escapeHtml(str).replace(/\n/g, "<br>");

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
  return href ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener">${text}</a>` : text;
}
function dates(start, end, current) {
  const a = start || "";
  const b = current ? "Actualidad" : (end || "");
  if (!a && !b) return "";
  if (a && b) return `${a} – ${b}`;
  return a || b;
}

function loadState() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  state = defaultState();
}
function saveState() {
  /* El CV no se guarda: cada visita empieza vacía. */
}

function completion() {
  const p = state.personal;
  const checks = [
    p.name, p.email, p.title, p.phone, p.location, p.linkedin, state.summary,
    state.experience.some((e) => e.role && e.company),
    state.education.some((e) => e.degree && e.institution),
    state.skills.length > 0,
    state.languages.some((l) => l.name)
  ];
  const done = checks.filter(Boolean).length;
  return { done, total: checks.length, pct: Math.round((done / checks.length) * 100) };
}

function updateProgress() {
  const { pct, done, total } = completion();
  $("progressFill").style.width = pct + "%";
  $("progressText").textContent = `Completado ${pct}%`;
  $("progressHint").textContent = `${done}/${total}`;
}

function swap(arr, i, dir) {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const copy = arr.slice();
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

function tools(kind, i, len) {
  return `<div class="item-tools">
    <button type="button" data-move="${kind}" data-i="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""} aria-label="Subir">↑</button>
    <button type="button" data-move="${kind}" data-i="${i}" data-dir="1" ${i === len - 1 ? "disabled" : ""} aria-label="Bajar">↓</button>
    ${len > 1 || kind === "cert" ? `<button type="button" class="rm" data-remove="${kind}" data-i="${i}" aria-label="Quitar">×</button>` : ""}
  </div>`;
}

function expCard(item, i) {
  return `<div class="item-card">
    ${tools("exp", i, state.experience.length)}
    <div class="grid-2">
      <div class="field"><label>Cargo</label><input type="text" data-exp="${i}" data-k="role" value="${escapeHtml(item.role)}" placeholder="Lead Designer" /></div>
      <div class="field"><label>Empresa</label><input type="text" data-exp="${i}" data-k="company" value="${escapeHtml(item.company)}" placeholder="Estudio Norte" /></div>
      <div class="field"><label>Desde</label><input type="text" data-exp="${i}" data-k="start" value="${escapeHtml(item.start)}" placeholder="Mar 2021" /></div>
      <div class="field"><label>Hasta</label>
        <input type="text" data-exp="${i}" data-k="end" value="${escapeHtml(item.end)}" placeholder="Actualidad" ${item.current ? "disabled" : ""} />
        <label style="margin-top:6px;font-weight:500;color:var(--ink)"><input type="checkbox" data-exp-current="${i}" ${item.current ? "checked" : ""} /> Actualidad</label>
      </div>
      <div class="field full">
        <label>Descripción</label>
        <textarea data-exp="${i}" data-k="description" placeholder="Logros e impacto.">${escapeHtml(item.description)}</textarea>
    
      </div>
    </div>
  </div>`;
}
function eduCard(item, i) {
  return `<div class="item-card">
    ${tools("edu", i, state.education.length)}
    <div class="grid-2">
      <div class="field"><label>Título / programa</label><input type="text" data-edu="${i}" data-k="degree" value="${escapeHtml(item.degree)}" placeholder="Lic. en Diseño" /></div>
      <div class="field"><label>Institución</label><input type="text" data-edu="${i}" data-k="institution" value="${escapeHtml(item.institution)}" placeholder="UBA" /></div>
      <div class="field"><label>Desde</label><input type="text" data-edu="${i}" data-k="start" value="${escapeHtml(item.start)}" placeholder="2015" /></div>
      <div class="field"><label>Hasta</label><input type="text" data-edu="${i}" data-k="end" value="${escapeHtml(item.end)}" placeholder="2019" /></div>
    </div>
  </div>`;
}
function langCard(item, i) {
  const opts = LEVELS.map((l) => `<option ${item.level === l ? "selected" : ""}>${l}</option>`).join("");
  return `<div class="item-card">
    ${tools("lang", i, state.languages.length)}
    <div class="grid-2">
      <div class="field"><label>Idioma</label><input type="text" data-lang="${i}" data-k="name" value="${escapeHtml(item.name)}" placeholder="Inglés" /></div>
      <div class="field"><label>Nivel</label><select data-lang="${i}" data-k="level">${opts}</select></div>
    </div>
  </div>`;
}
function certCard(item, i) {
  return `<div class="item-card">
    ${tools("cert", i, state.certifications.length)}
    <div class="grid-2">
      <div class="field"><label>Certificación</label><input type="text" data-cert="${i}" data-k="name" value="${escapeHtml(item.name)}" placeholder="AWS Solutions Architect" /></div>
      <div class="field"><label>Emisor</label><input type="text" data-cert="${i}" data-k="issuer" value="${escapeHtml(item.issuer)}" placeholder="Amazon" /></div>
      <div class="field"><label>Año</label><input type="text" data-cert="${i}" data-k="year" value="${escapeHtml(item.year)}" placeholder="2024" /></div>
    </div>
  </div>`;
}

function renderFormLists() {
  $("expList").innerHTML = state.experience.map(expCard).join("");
  $("eduList").innerHTML = state.education.map(eduCard).join("");
  $("langList").innerHTML = state.languages.map(langCard).join("");
  $("certList").innerHTML = state.certifications.length
    ? state.certifications.map(certCard).join("")
    : `<p class="hint" style="margin-bottom:8px">Opcional. Añade credenciales relevantes.</p>`;
  $("skillChips").innerHTML = state.skills.map((s, i) =>
    `<span class="chip">${escapeHtml(s)}<button type="button" data-remove="skill" data-i="${i}" aria-label="Quitar">×</button></span>`
  ).join("");
  setBadge("badgeExp", state.experience.some((e) => e.role || e.company));
  setBadge("badgeEdu", state.education.some((e) => e.degree || e.institution));
  setBadge("badgeSkills", state.skills.length > 0);
  setBadge("badgeLang", state.languages.some((l) => l.name));
  setBadge("badgeCert", state.certifications.some((c) => c.name));
  setBadge("badgePersonal", !!(state.personal.name && state.personal.email));
  setBadge("badgeSummary", !!state.summary.trim());
}

function setBadge(id, ok) {
  const el = $(id);
  if (!el) return;
  el.textContent = ok ? "OK" : "—";
  el.classList.toggle("ok", ok);
}

function fillPersonalFields() {
  const p = state.personal;
  $("name").value = p.name; $("title").value = p.title; $("email").value = p.email;
  $("phone").value = p.phone; $("location").value = p.location; $("linkedin").value = p.linkedin;
  $("summary").value = state.summary; $("accentColor").value = state.accent;
  updateCounter();
  document.querySelectorAll("#templateSeg button").forEach((b) => {
    b.classList.toggle("active", b.dataset.tpl === state.template);
  });
}

function renderClassic() {
  const p = state.personal;
  const contact = [p.email, p.phone, p.location, p.linkedin].filter(Boolean).map(linkOrText).join(" · ");
  const jobs = state.experience.filter((e) => e.role || e.company || e.description);
  const edus = state.education.filter((e) => e.degree || e.institution);
  const langs = state.languages.filter((l) => l.name);
  const certs = state.certifications.filter((c) => c.name);
  return `<div class="c-name">${escapeHtml(p.name || "") || '<span class="ph">Tu nombre</span>'}</div>
    <div class="c-title">${escapeHtml(p.title || "") || '<span class="ph">Título profesional</span>'}</div>
    <div class="c-contact">${contact || '<span class="ph">email · teléfono · ubicación</span>'}</div>
    ${state.summary ? `<h3>Perfil</h3><div class="c-summary">${nl2br(state.summary)}</div>` : ""}
    ${jobs.length ? `<h3>Experiencia</h3>${jobs.map((e) => `<div class="job"><div class="job-top"><div><div class="job-role">${escapeHtml(e.role || "Cargo")}</div><div class="job-co">${escapeHtml(e.company)}</div></div><div class="job-dates">${escapeHtml(dates(e.start, e.end, e.current))}</div></div>${e.description ? `<p>${nl2br(e.description)}</p>` : ""}</div>`).join("")}` : ""}
    ${edus.length ? `<h3>Educación</h3>${edus.map((e) => `<div class="job"><div class="job-top"><div><div class="job-role">${escapeHtml(e.degree || "Título")}</div><div class="job-co">${escapeHtml(e.institution)}</div></div><div class="job-dates">${escapeHtml(dates(e.start, e.end, false))}</div></div></div>`).join("")}` : ""}
    ${state.skills.length ? `<h3>Habilidades</h3><div>${escapeHtml(state.skills.join(" · "))}</div>` : ""}
    ${langs.length ? `<h3>Idiomas</h3><div>${langs.map((l) => `${escapeHtml(l.name)} (${escapeHtml(l.level)})`).join(" · ")}</div>` : ""}
    ${certs.length ? `<h3>Certificaciones</h3>${certs.map((c) => `<div class="job"><div class="job-top"><div class="job-role">${escapeHtml(c.name)}</div><div class="job-dates">${escapeHtml(c.year || "")}</div></div><div class="job-co">${escapeHtml(c.issuer || "")}</div></div>`).join("")}` : ""}`;
}

function renderModern() {
  const p = state.personal;
  const jobs = state.experience.filter((e) => e.role || e.company || e.description);
  const edus = state.education.filter((e) => e.degree || e.institution);
  const langs = state.languages.filter((l) => l.name);
  const certs = state.certifications.filter((c) => c.name);
  const sideBits = [
    p.email && `<li>${linkOrText(p.email)}</li>`,
    p.phone && `<li>${escapeHtml(p.phone)}</li>`,
    p.location && `<li>${escapeHtml(p.location)}</li>`,
    p.linkedin && `<li>${linkOrText(p.linkedin)}</li>`
  ].filter(Boolean).join("");
  return `<aside class="side">
      <div class="m-name">${escapeHtml(p.name || "") || '<span class="ph">Tu nombre</span>'}</div>
      <div class="m-title">${escapeHtml(p.title || "") || '<span class="ph">Título profesional</span>'}</div>
      <h4>Contacto</h4><ul>${sideBits || '<li class="ph" style="color:#fff;opacity:.7">Completa tus datos</li>'}</ul>
      ${state.skills.length ? `<h4>Habilidades</h4><div>${state.skills.map((s) => `<span class="m-skill">${escapeHtml(s)}</span>`).join("")}</div>` : ""}
      ${langs.length ? `<h4>Idiomas</h4><ul>${langs.map((l) => `<li>${escapeHtml(l.name)} — ${escapeHtml(l.level)}</li>`).join("")}</ul>` : ""}
    </aside>
    <div class="main">
      ${state.summary ? `<div class="block"><h3>Perfil</h3><p class="m-summary">${nl2br(state.summary)}</p></div>` : ""}
      ${jobs.length ? `<div class="block"><h3>Experiencia</h3>${jobs.map((e) => `<div class="job"><div class="job-role">${escapeHtml(e.role || "Cargo")}</div><div class="job-meta">${escapeHtml([e.company, dates(e.start, e.end, e.current)].filter(Boolean).join(" · "))}</div>${e.description ? `<p>${nl2br(e.description)}</p>` : ""}</div>`).join("")}</div>` : ""}
      ${edus.length ? `<div class="block"><h3>Educación</h3>${edus.map((e) => `<div class="job"><div class="job-role">${escapeHtml(e.degree || "Título")}</div><div class="job-meta">${escapeHtml([e.institution, dates(e.start, e.end, false)].filter(Boolean).join(" · "))}</div></div>`).join("")}</div>` : ""}
      ${certs.length ? `<div class="block"><h3>Certificaciones</h3>${certs.map((c) => `<div class="job"><div class="job-role">${escapeHtml(c.name)}</div><div class="job-meta">${escapeHtml([c.issuer, c.year].filter(Boolean).join(" · "))}</div></div>`).join("")}</div>` : ""}
    </div>`;
}

function renderCreative() {
  const p = state.personal;
  const jobs = state.experience.filter((e) => e.role || e.company || e.description);
  const edus = state.education.filter((e) => e.degree || e.institution);
  const langs = state.languages.filter((l) => l.name);
  const certs = state.certifications.filter((c) => c.name);
  const contact = [p.email, p.phone, p.location, p.linkedin].filter(Boolean);
  return `<div class="hero">
      <div class="cr-name">${escapeHtml(p.name || "") || '<span class="ph">Tu nombre</span>'}</div>
      <div class="cr-title">${escapeHtml(p.title || "") || '<span class="ph">Título profesional</span>'}</div>
      <div class="cr-contact">${contact.map((c) => `<span>${linkOrText(c)}</span>`).join("") || "<span class='ph'>email · teléfono · web</span>"}</div>
    </div>
    <div class="body">
      ${state.summary ? `<h3>Sobre mí</h3><p class="cr-summary">${nl2br(state.summary)}</p>` : ""}
      ${jobs.length ? `<h3>Experiencia</h3>${jobs.map((e) => `<div class="job"><div class="job-role">${escapeHtml(e.role || "Cargo")}</div><div class="job-meta">${escapeHtml([e.company, dates(e.start, e.end, e.current)].filter(Boolean).join(" · "))}</div>${e.description ? `<p>${nl2br(e.description)}</p>` : ""}</div>`).join("")}` : ""}
      <div class="two">
        <div>${edus.length ? `<h3>Educación</h3>${edus.map((e) => `<div class="job"><div class="job-role">${escapeHtml(e.degree || "Título")}</div><div class="job-meta">${escapeHtml([e.institution, dates(e.start, e.end, false)].filter(Boolean).join(" · "))}</div></div>`).join("")}` : ""}</div>
        <div>
          ${certs.length ? `<h3>Certificaciones</h3>${certs.map((c) => `<div class="job"><div class="job-role">${escapeHtml(c.name)}</div><div class="job-meta">${escapeHtml([c.issuer, c.year].filter(Boolean).join(" · "))}</div></div>`).join("")}` : ""}
          ${langs.length ? `<h3>Idiomas</h3>${langs.map((l) => `<div class="job"><div class="job-role">${escapeHtml(l.name)}</div><div class="job-meta">${escapeHtml(l.level)}</div></div>`).join("")}` : ""}
        </div>
      </div>
      ${state.skills.length ? `<h3>Habilidades</h3><div class="pills">${state.skills.map((s) => `<span class="pill">${escapeHtml(s)}</span>`).join("")}</div>` : ""}
    </div>`;
}

const TPL_LABEL = { modern: "Moderno", classic: "Clásico ATS", creative: "Creativo" };

function renderPreview() {
  const el = $("cvPreview");
  el.className = "cv " + state.template;
  el.style.setProperty("--accent", state.accent);
  if (state.template === "classic") el.innerHTML = renderClassic();
  else if (state.template === "creative") el.innerHTML = renderCreative();
  else el.innerHTML = renderModern();
  applyZoom();
}

function applyZoom() {
  const frame = $("sheetStage");
  const scaleEl = $("sheetScale");
  let s = zoomValue;
  if (zoomMode === "fit") {
    s = Math.min(1, (frame.clientWidth - 40) / A4_W);
    zoomValue = s;
  }
  scaleEl.style.transform = `scale(${s})`;
  scaleEl.style.height = A4_H * s + "px";
  $("zoomLabel").textContent = Math.round(s * 100) + "%";
}

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2800);
}

function validateRequired() {
  const name = (state.personal.name || "").trim();
  const email = (state.personal.email || "").trim();
  if (!name) return "El nombre es obligatorio para descargar el PDF.";
  if (!email) return "El email es obligatorio para descargar el PDF.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Revisa el formato del email.";
  return "";
}

async function downloadPdf() {
  const err = validateRequired();
  if (err) { toast(err); return; }
  const btn = $("pdfBtn");
  btn.disabled = true;
  btn.textContent = "Generando…";
  try {
    const res = await fetch("/api/generate-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state)
    });
    if (!res.ok) {
      let msg = "No se pudo generar el PDF.";
      try {
        const data = await res.json();
        if (data.error) msg = data.error;
      } catch (_) {}
      throw new Error(msg);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (state.personal.name || "curriculum").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    a.href = url;
    a.download = `CV-${slug || "curriculum"}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    toast("PDF vectorial descargado.");
  } catch (e) {
    toast(e.message || "Error de red. ¿Está el servidor Node en marcha?");
  } finally {
    btn.disabled = false;
    btn.textContent = "Descargar PDF";
  }
}

let aiDraft = null;

function closeAiModal() {
  $("aiOverlay").classList.remove("show");
  aiDraft = null;
}

function applyAiModal() {
  if (!aiDraft) return closeAiModal();
  if (aiDraft.type === "summary") {
    state.summary = String(aiDraft.summary || "").slice(0, 500);
    $("summary").value = state.summary;
    updateCounter();
    persist(false);
    setBadge("badgeSummary", !!state.summary.trim());
    toast("Resumen actualizado.");
  }
  if (aiDraft.type === "skills") {
    const selected = aiDraft.skills.filter((_, i) => aiDraft.selected[i]);
    selected.forEach((s) => {
      if (!state.skills.includes(s)) state.skills.push(s);
    });
    persist(true);
    toast(selected.length ? "Habilidades añadidas." : "No se seleccionó ninguna.");
  }
  if (aiDraft.type === "experience") {
    const i = aiDraft.index;
    if (state.experience[i]) {
      state.experience[i].description = aiDraft.description;
      persist(true);
      toast("Descripción actualizada.");
    }
  }
  closeAiModal();
}

function setAiLoading(btn, loading, label) {
  if (!btn) return;
  btn.disabled = loading;
  btn.dataset.label = btn.dataset.label || btn.textContent;
  btn.textContent = loading ? "Pensando…" : (label || btn.dataset.label);
}

async function aiPost(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, license: localStorage.getItem(LICENSE_KEY) || "" })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "La IA no respondió.");
  return data;
}

async function improveSummaryAi() {
  const btn = $("aiSummaryBtn");
  if (!state.personal.title && !state.experience.some((e) => e.role) && !state.summary) {
    toast("Completa el título o una experiencia para que la IA tenga contexto.");
    return;
  }
  setAiLoading(btn, true);
  try {
    const data = await aiPost("/api/ai/improve-summary", state);
    aiDraft = { type: "summary", summary: data.summary };
    $("aiTitle").textContent = "Resumen propuesto";
    $("aiHint").textContent = "Puedes aplicar el texto o descartarlo y seguir editando.";
    $("aiBody").innerHTML = `<div class="ai-preview">${escapeHtml(data.summary)}</div>`;
    $("aiOverlay").classList.add("show");
  } catch (e) {
    toast(e.message);
  } finally {
    setAiLoading(btn, false);
  }
}

async function suggestSkillsAi() {
  const btn = $("aiSkillsBtn");
  if (!state.personal.title && !state.experience.some((e) => e.role)) {
    toast("Añade un título o experiencia para sugerir habilidades.");
    return;
  }
  setAiLoading(btn, true);
  try {
    const data = await aiPost("/api/ai/suggest-skills", state);
    const skills = (data.skills || []).filter(Boolean);
    if (!skills.length) { toast("La IA no devolvió habilidades."); return; }
    aiDraft = { type: "skills", skills, selected: skills.map((s) => !state.skills.includes(s)) };
    $("aiTitle").textContent = "Habilidades sugeridas";
    $("aiHint").textContent = "Activa las que quieras añadir. Las que ya tienes quedan desmarcadas.";
    $("aiBody").innerHTML = `<div class="ai-suggest">${skills.map((s, i) =>
      `<button type="button" class="${aiDraft.selected[i] ? "on" : ""}" data-ai-skill="${i}">${escapeHtml(s)}</button>`
    ).join("")}</div>`;
    $("aiOverlay").classList.add("show");
  } catch (e) {
    toast(e.message);
  } finally {
    setAiLoading(btn, false);
  }
}

async function improveExperienceAi(index) {
  const job = state.experience[index];
  if (!job || !(job.role || job.company || job.description)) {
    toast("Completa cargo o empresa antes de mejorar esa experiencia.");
    return;
  }
  const btn = document.querySelector(`[data-ai-exp="${index}"]`);
  setAiLoading(btn, true);
  try {
    const data = await aiPost("/api/ai/improve-experience", { cv: state, index });
    aiDraft = { type: "experience", index, description: data.description };
    $("aiTitle").textContent = "Descripción propuesta";
    $("aiHint").textContent = `${job.role || "Cargo"} · ${job.company || ""}`.trim();
    $("aiBody").innerHTML = `<div class="ai-preview">${escapeHtml(data.description)}</div>`;
    $("aiOverlay").classList.add("show");
  } catch (e) {
    toast(e.message);
  } finally {
    setAiLoading(btn, false);
  }
}

$("aiBody") && $("aiBody").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-ai-skill]");
  if (!btn || !aiDraft || aiDraft.type !== "skills") return;
  const i = +btn.dataset.aiSkill;
  aiDraft.selected[i] = !aiDraft.selected[i];
  btn.classList.toggle("on", aiDraft.selected[i]);
});

function updateCounter() {
  const n = (state.summary || "").length;
  const el = $("summaryCount");
  el.textContent = n + " / 500";
  el.classList.toggle("warn", n >= 400 && n < 500);
  el.classList.toggle("bad", n >= 500);
}

function addSkill() {
  const input = $("skillInput");
  const val = input.value.trim();
  if (!val) return;
  if (!state.skills.includes(val)) state.skills.push(val);
  input.value = "";
  persist(true);
}

function persist(rebuild) {
  saveState();
  if (rebuild) renderFormLists();
  updateProgress();
  renderPreview();
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  $("themeBtn").textContent = theme === "dark" ? "Claro" : "Oscuro";
}

function bindEvents() {
  document.querySelectorAll("[data-acc]").forEach((btn) => {
    btn.addEventListener("click", () => btn.closest(".acc").classList.toggle("open"));
  });

  ["name", "title", "email", "phone", "location", "linkedin"].forEach((id) => {
    $(id).addEventListener("input", (e) => {
      state.personal[id] = e.target.value;
      persist(false);
      setBadge("badgePersonal", !!(state.personal.name && state.personal.email));
    });
  });
  $("summary").addEventListener("input", (e) => {
    state.summary = e.target.value.slice(0, 500);
    updateCounter();
    persist(false);
    setBadge("badgeSummary", !!state.summary.trim());
  });

  $("formRoot").addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.exp != null) { state.experience[+t.dataset.exp][t.dataset.k] = t.value; persist(false); }
    if (t.dataset.edu != null) { state.education[+t.dataset.edu][t.dataset.k] = t.value; persist(false); }
    if (t.dataset.lang != null) { state.languages[+t.dataset.lang][t.dataset.k] = t.value; persist(false); }
    if (t.dataset.cert != null) { state.certifications[+t.dataset.cert][t.dataset.k] = t.value; persist(false); }
  });
  $("formRoot").addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.expCurrent != null) {
      const i = +t.dataset.expCurrent;
      state.experience[i].current = t.checked;
      if (t.checked) state.experience[i].end = "";
      persist(true);
    }
  });
  $("formRoot").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.move) {
      const i = +t.dataset.i;
      const dir = +t.dataset.dir;
      const map = { exp: "experience", edu: "education", lang: "languages", cert: "certifications" };
      state[map[t.dataset.move]] = swap(state[map[t.dataset.move]], i, dir);
      persist(true);
    }
    if (t.dataset.remove) {
      const i = +t.dataset.i;
      const kind = t.dataset.remove;
      if (kind === "exp") state.experience.splice(i, 1);
      if (kind === "edu") state.education.splice(i, 1);
      if (kind === "lang") state.languages.splice(i, 1);
      if (kind === "cert") state.certifications.splice(i, 1);
      if (kind === "skill") state.skills.splice(i, 1);
      persist(true);
    }
  });

  $("addExp").addEventListener("click", () => {
    state.experience.push({ company: "", role: "", start: "", end: "", current: false, description: "" });
    persist(true);
  });
  $("addEdu").addEventListener("click", () => {
    state.education.push({ institution: "", degree: "", start: "", end: "" });
    persist(true);
  });
  $("addLang").addEventListener("click", () => {
    state.languages.push({ name: "", level: "Intermedio" });
    persist(true);
  });
  $("addCert").addEventListener("click", () => {
    state.certifications.push({ name: "", issuer: "", year: "" });
    persist(true);
  });
  $("addSkill").addEventListener("click", addSkill);
  $("skillInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); addSkill(); }
  });

  document.querySelectorAll("#templateSeg button").forEach((b) => {
    b.addEventListener("click", () => {
      state.template = b.dataset.tpl;
      document.querySelectorAll("#templateSeg button").forEach((x) => x.classList.toggle("active", x === b));
      persist(false);
    });
  });
  $("accentColor").addEventListener("input", (e) => {
    state.accent = e.target.value;
    persist(false);
  });

  $("zoomIn").addEventListener("click", () => {
    zoomMode = "manual";
    zoomValue = Math.min(1.25, Math.round((zoomValue + 0.1) * 10) / 10);
    applyZoom();
  });
  $("zoomOut").addEventListener("click", () => {
    zoomMode = "manual";
    zoomValue = Math.max(0.4, Math.round((zoomValue - 0.1) * 10) / 10);
    applyZoom();
  });
  $("zoomFit").addEventListener("click", () => {
    zoomMode = "fit";
    applyZoom();
  });

  $("pdfBtn").addEventListener("click", downloadPdf);
  $("clearBtn").addEventListener("click", () => $("overlay").classList.add("show"));
  $("cancelClear").addEventListener("click", () => $("overlay").classList.remove("show"));
  $("confirmClear").addEventListener("click", () => {
    state = defaultState();
    localStorage.removeItem(STORAGE_KEY);
    fillPersonalFields();
    persist(true);
    $("overlay").classList.remove("show");
    toast("Formulario vaciado.");
  });
  $("themeBtn").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
  });
  window.addEventListener("resize", () => { if (zoomMode === "fit") applyZoom(); });
}

loadState();
applyTheme(localStorage.getItem(THEME_KEY) || "light");
fillPersonalFields();
renderFormLists();
bindEvents();
updateProgress();
renderPreview();
