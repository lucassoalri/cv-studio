/**
 * CV Studio — live editor + vector A4 PDF
 */

const path = require("path");
const express = require("express");
const puppeteer = require("puppeteer-core");
const chromium = require("@sparticuz/chromium");
const { renderCvHtml, validateCvPayload } = require("./templates");

const PORT = process.env.PORT || 3000;
const app = express();
app.disable("x-powered-by");

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

let browserPromise = null;

async function getBrowser() {
  if (!browserPromise) {
    browserPromise = puppeteer.launch({
      args: [...chromium.args, "--font-render-hinting=none"],
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless
    }).catch((err) => {
      browserPromise = null;
      throw err;
    });
  }
  return browserPromise;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "cv-studio", pdf: "puppeteer" });
});

app.post("/api/generate-pdf", async (req, res) => {
  const error = validateCvPayload(req.body);
  if (error) return res.status(400).json({ error });

  let page;
  try {
    const html = renderCvHtml(req.body);
    const browser = await getBrowser();
    page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0", timeout: 30000 });
    await page.emulateMediaType("print");

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" }
    });

    const slug = String(req.body.personal.name)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "curriculum";

    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="CV-${slug}.pdf"`,
      "Content-Length": pdf.length
    });
    return res.send(pdf);
  } catch (err) {
    console.error("[generate-pdf]", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Could not generate the PDF." });
    }
  } finally {
    if (page) {
      try { await page.close(); } catch (_) {}
    }
  }
});

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

const server = app.listen(PORT, () => {
  console.log(`CV Studio ready on port ${PORT}`);
});

async function shutdown() {
  try {
    if (browserPromise) {
      const browser = await browserPromise;
      await browser.close();
    }
  } catch (_) {}
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
