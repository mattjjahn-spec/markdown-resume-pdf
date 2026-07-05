const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { wrapHtml, renderFileToPdf } = require('../src/renderer');

test('wrapHtml escapes the title and embeds the markdown as HTML', () => {
  const html = wrapHtml('<Title> & Co', '# Hello\n\nSome **bold** text.');
  assert.match(html, /<title>&lt;Title&gt; &amp; Co<\/title>/);
  assert.match(html, /<h1>Hello<\/h1>/);
  assert.match(html, /<strong>bold<\/strong>/);
});

test('wrapHtml falls back to the bundled default CSS when none is given', () => {
  const html = wrapHtml('Doc', 'text');
  assert.match(html, /font-family: "Georgia"/);
});

test('wrapHtml uses caller-supplied CSS when given', () => {
  const html = wrapHtml('Doc', 'text', 'body { color: red; }');
  assert.match(html, /body \{ color: red; \}/);
  assert.doesNotMatch(html, /font-family: "Georgia"/);
});

test('renderFileToPdf writes a real PDF file to disk', async () => {
  const outputPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mrp-')), 'out.pdf');
  await renderFileToPdf('# Test Resume\n\nSome content.', outputPath, { title: 'Test' });

  assert.ok(fs.existsSync(outputPath), 'expected a PDF file to be written');
  const bytes = fs.readFileSync(outputPath);
  assert.equal(bytes.slice(0, 5).toString('ascii'), '%PDF-', 'output should start with the PDF magic bytes');
  assert.ok(bytes.length > 500, 'expected a non-trivial PDF file size');
});
