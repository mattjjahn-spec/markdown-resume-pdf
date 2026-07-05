# markdown-resume-pdf

Write your resume in markdown, get back a clean, ATS-friendly PDF.

By Matt Jahn.

## The problem

Resume PDFs are usually produced one of two ways: a design tool that exports a PDF full of text boxes and vector-drawn glyphs, or a PDF-generation library that builds pages by hand, glyph by glyph. Both make life hard for the applicant-tracking systems that parse resumes before a human ever sees them. If the text layer is fragmented or missing, the parser sees garbage: broken words, dropped line breaks, or nothing at all.

Markdown is a good source format for a resume: plain text, easy to diff, easy to keep in version control, easy to edit without fighting a word processor's layout engine. What's missing is a good path from markdown to a PDF that both looks right and parses right.

## Approach and why

This renders markdown to HTML with `marked`, then prints that HTML to PDF with headless Chromium (via Playwright). That's a slightly unusual choice for a document library, most reach for a PDF-drawing library like pdfkit or a LaTeX toolchain, but it wins on the thing that matters most here:

- **A real text layer.** Chromium's PDF output preserves actual text runs, the same as printing a webpage. ATS parsers read that layer directly. A PDF library that draws glyph-by-glyph can produce output that looks identical on screen but extracts as mangled text.
- **Real fonts, not vector paths.** Text stays selectable and searchable, and font metrics (kerning, line height) come from the actual font, not an approximation.
- **CSS for page-break control.** `page-break-after: avoid` on headings keeps a section title from getting stranded alone at the bottom of a page, something that's fiddly to get right when you're placing text by hand with x/y coordinates.

The tradeoff: a browser is a heavier dependency than a pure-JS PDF library, and it needs a Chromium binary on disk (see Quickstart). For a tool whose whole job is "make this document look right when printed," that tradeoff is worth it.

The CSS is a separate, plain stylesheet (`styles/default.css`), not inlined in code, so you can override it entirely with your own file rather than editing source to reskin your resume.

## Quickstart

```bash
git clone <this-repo>
cd markdown-resume-pdf
npm install
npx playwright install chromium   # one-time: downloads the Chromium binary Playwright drives
node cli.js sample-resume.md -o resume.pdf
```

That's it, `resume.pdf` now exists next to the sample. Once published to npm, the same command works as:

```bash
npx markdown-resume-pdf resume.md -o resume.pdf
```

### CLI options

```
markdown-resume-pdf <input.md> [options]

  -o, --output <file>   Output PDF path (default: <input>.pdf)
  --css <file>          Path to a CSS file to use instead of the bundled default
  --title <string>      Document <title>, not rendered on the page (default: input filename)
  --format <string>     Page format, e.g. Letter, A4 (default: Letter)
  -h, --help            Show this help
```

### Using your own stylesheet

Copy `styles/default.css` as a starting point, or write your own from scratch, then point the CLI at it:

```bash
node cli.js resume.md -o resume.pdf --css styles/my-theme.css
```

### Using it as a library

```js
const { renderFileToPdf } = require('markdown-resume-pdf/src/renderer');

await renderFileToPdf(markdownString, 'resume.pdf', { title: 'Jordan Ellis Resume' });
```

### Tests

```bash
npm test
```

Runs a small `node:test` suite: HTML-wrapping/escaping behavior, and an end-to-end check that a real PDF (correct magic bytes, non-trivial size) comes out the other end.

## Example output

`sample-resume.md` renders to a one-page PDF: a name and contact line, a summary, three roles with month-level dates, a skills line, and education, each section a plain heading, no tables, no columns, no text boxes. That plainness is deliberate: a two-column resume with a sidebar looks nice but frequently parses out of order in an ATS, interleaving job titles with skills. Single-column, top-to-bottom, is what parses reliably.

## How this was built

Built with [Claude Code](https://claude.com/claude-code) in an agentic workflow: the core rendering logic was extracted from a larger private project, then generalized into a standalone package (CLI, themeable stylesheet, sample resume, tests) with Claude driving the implementation and verifying each quickstart command actually runs, including installing the Chromium binary and generating a real PDF end to end.

## License

MIT, see [LICENSE](LICENSE).

---

Abstracted from a larger private system I built; more at [mjportfolio.dev](https://mjportfolio.dev).
