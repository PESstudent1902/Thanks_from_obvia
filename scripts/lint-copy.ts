import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import ts from 'typescript';

const BANNED_PHRASES = [
  'seamless',
  'elevate',
  'unlock the power',
  'journey',
  'curated',
  'crafted',
  'in todays world',
  "in today's world",
  'delve',
  'tapestry',
  'vibrant',
  'game changer',
  'spotify',
];

const DASH_PATTERN = /[—–]|(?<=\s)-(?=\s)|(?<=[A-Za-z0-9])-(?=[A-Za-z0-9])/;

function scanString(label: string, text: string, violations: string[]) {
  const lower = text.toLowerCase();
  for (const phrase of BANNED_PHRASES) {
    if (lower.includes(phrase)) {
      violations.push(`${label}: contains banned phrase "${phrase}" -> ${text}`);
    }
  }
  if (DASH_PATTERN.test(text)) {
    violations.push(`${label}: contains dash/hyphen punctuation -> ${text}`);
  }
}

function walkTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkTsFiles(full, out);
    } else if (['.ts', '.tsx'].includes(extname(full))) {
      out.push(full);
    }
  }
  return out;
}

function scanAst(filePath: string, sourceText: string, violations: string[]) {
  const sf = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );

  const isUiCopyFile = filePath.endsWith('uiCopy.ts');

  function visit(node: ts.Node) {
    if (ts.isJsxText(node)) {
      const val = node.getText(sf).replace(/\s+/g, ' ').trim();
      if (val.length > 0) {
        scanString(`${filePath} JSXText`, val, violations);
      }
    } else if (ts.isJsxAttribute(node)) {
      const attrName = node.name.getText(sf);
      if (
        ['aria-label', 'title', 'alt', 'placeholder'].includes(attrName) &&
        node.initializer &&
        ts.isStringLiteral(node.initializer)
      ) {
        scanString(`${filePath} [${attrName}]`, node.initializer.text, violations);
      }
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const val = node.text;
      if (isUiCopyFile) {
        scanString(`${filePath}`, val, violations);
      } else {
        // Still enforce zero banned words in any string literal across src/
        const lower = val.toLowerCase();
        for (const phrase of BANNED_PHRASES) {
          if (lower.includes(phrase)) {
            violations.push(`${filePath}: string literal contains banned phrase "${phrase}"`);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
}

function main() {
  const root = process.cwd();
  const violations: string[] = [];

  // 1. Check all messages, captions, subtitles in people.source.json when present locally
  const sourceJsonPath = join(root, 'content/people.source.json');
  if (existsSync(sourceJsonPath)) {
    const people = JSON.parse(readFileSync(sourceJsonPath, 'utf8')) as Array<{
      name: string;
      charmCaption: string;
      monoSubtitle: string;
      beats: string[];
    }>;

    for (const person of people) {
      scanString(`people[${person.name}].caption`, person.charmCaption, violations);
      scanString(`people[${person.name}].monoSubtitle`, person.monoSubtitle, violations);
      person.beats.forEach((beat, idx) => {
        scanString(`people[${person.name}].beat[${idx}]`, beat, violations);
      });
    }
  }

  // 2. Check index.html visible title & description meta
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (titleMatch) scanString('index.html <title>', titleMatch[1], violations);
  const descMatch = html.match(/name="description"\s+content="([^"]+)"/i);
  if (descMatch) scanString('index.html meta description', descMatch[1], violations);

  // 3. AST scan all src/ files
  const files = walkTsFiles(join(root, 'src'));
  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    scanAst(file, content, violations);
  }

  if (violations.length > 0) {
    console.error('Copy lint failed:\n' + violations.map((v) => `  - ${v}`).join('\n'));
    process.exit(1);
  }

  console.log('Copy lint passed: zero punctuation dashes and zero banned words.');
}

main();
