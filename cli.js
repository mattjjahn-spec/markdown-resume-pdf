#!/usr/bin/env node

// CLI entry point: markdown-resume-pdf resume.md -o resume.pdf
//
// Usage:
//   npx markdown-resume-pdf resume.md -o resume.pdf
//   node cli.js resume.md -o resume.pdf --css styles/default.css --title "Resume"

const fs = require('fs');
const path = require('path');
const { renderFileToPdf } = require('./src/renderer');

function printUsage() {
  console.log(`Usage: markdown-resume-pdf <input.md> [options]

Options:
  -o, --output <file>   Output PDF path (default: <input>.pdf)
  --css <file>           Path to a CSS file to use instead of the bundled default
  --title <string>       Document <title>, not rendered on the page (default: input filename)
  --format <string>      Page format, e.g. Letter, A4 (default: Letter)
  -h, --help             Show this help

Example:
  npx markdown-resume-pdf sample-resume.md -o resume.pdf
`);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-o' || a === '--output') {
      args.output = argv[++i];
    } else if (a === '--css') {
      args.css = argv[++i];
    } else if (a === '--title') {
      args.title = argv[++i];
    } else if (a === '--format') {
      args.format = argv[++i];
    } else if (a === '-h' || a === '--help') {
      args.help = true;
    } else {
      args._.push(a);
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || args._.length === 0) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  const inputPath = path.resolve(process.cwd(), args._[0]);
  if (!fs.existsSync(inputPath)) {
    console.error(`Input file not found: ${inputPath}`);
    process.exit(1);
  }

  const outputPath = path.resolve(
    process.cwd(),
    args.output || `${path.basename(inputPath, path.extname(inputPath))}.pdf`
  );

  const markdown = fs.readFileSync(inputPath, 'utf8');
  const css = args.css ? fs.readFileSync(path.resolve(process.cwd(), args.css), 'utf8') : undefined;
  const title = args.title || path.basename(inputPath, path.extname(inputPath));

  console.log(`Rendering ${inputPath} -> ${outputPath}`);
  try {
    await renderFileToPdf(markdown, outputPath, { css, title, format: args.format });
  } catch (err) {
    console.error('Failed to render PDF:', err.message);
    if (/Executable doesn't exist/i.test(err.message)) {
      console.error('\nChromium isn\'t installed yet. Run: npx playwright install chromium');
    }
    process.exit(1);
  }
  console.log('Done.');
}

main();
