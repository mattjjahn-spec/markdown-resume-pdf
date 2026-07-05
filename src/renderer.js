// Renders markdown into a clean, print-quality PDF.
//
// Rather than pull in a heavyweight PDF-generation library, this renders
// markdown -> styled HTML -> PDF using headless Chromium's page.pdf(). That
// gives full control over fonts, margins, and page breaks, and produces a
// genuinely clean, ATS-friendly result: real fonts and a real text layer,
// not vector-drawn glyphs. `marked` does the markdown -> HTML step.

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { marked } = require('marked');

const DEFAULT_CSS_PATH = path.join(__dirname, '..', 'styles', 'default.css');

function escapeHtml(s) {
  return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

/**
 * Wrap markdown in a minimal HTML document with the given CSS inlined.
 * @param {string} title - used for the <title> tag only, not rendered on the page.
 * @param {string} markdown
 * @param {string} [css] - raw CSS to inline. Defaults to styles/default.css.
 */
function wrapHtml(title, markdown, css) {
  const bodyHtml = marked.parse(markdown || '');
  const styleContent = css !== undefined ? css : fs.readFileSync(DEFAULT_CSS_PATH, 'utf8');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>${styleContent}</style>
</head>
<body>${bodyHtml}</body>
</html>`;
}

/**
 * Render a batch of documents to PDF in a single browser launch.
 * @param {{ markdown: string, outputPath: string, title?: string, css?: string }[]} docs
 * @param {{ margin?: { top?: string, bottom?: string, left?: string, right?: string }, format?: string }} [options]
 */
async function renderDocsToPdf(docs, options = {}) {
  if (!Array.isArray(docs) || docs.length === 0) return;
  const margin = options.margin || { top: '0.6in', bottom: '0.6in', left: '0.75in', right: '0.75in' };
  const format = options.format || 'Letter';

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const d of docs) {
      const html = wrapHtml(d.title || 'Document', d.markdown, d.css);
      await page.setContent(html, { waitUntil: 'networkidle' });
      await page.pdf({
        path: d.outputPath,
        format,
        printBackground: true,
        margin
      });
    }
  } finally {
    await browser.close();
  }
}

/** Render a single markdown file to a single PDF. Convenience wrapper around renderDocsToPdf. */
async function renderFileToPdf(markdown, outputPath, opts = {}) {
  await renderDocsToPdf([{ markdown, outputPath, title: opts.title, css: opts.css }], opts);
}

module.exports = { renderDocsToPdf, renderFileToPdf, wrapHtml, DEFAULT_CSS_PATH };
