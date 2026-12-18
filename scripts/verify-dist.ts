import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

interface SourcePerson {
  name: string;
  code: string;
  charmCaption: string;
  beats: string[];
}

function walkFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkFiles(full, out);
    } else if (['.js', '.html', '.css', '.json', '.svg', '.txt'].includes(extname(full))) {
      out.push(full);
    }
  }
  return out;
}

function main() {
  const root = process.cwd();
  const distDir = join(root, 'dist');
  const distVaultPath = join(distDir, 'vault.json');

  if (!existsSync(distVaultPath)) {
    console.error('DIST VERIFICATION FAILED: dist/vault.json is missing.');
    process.exit(1);
  }

  const distVault = JSON.parse(readFileSync(distVaultPath, 'utf8')) as {
    entries?: Array<{ id: string; salt: string; iv: string; data: string }>;
  };
  if (!Array.isArray(distVault.entries) || distVault.entries.length !== 20) {
    console.error('DIST VERIFICATION FAILED: dist/vault.json must contain 20 entries.');
    process.exit(1);
  }

  if (existsSync(join(distDir, 'people.source.json'))) {
    console.error('DIST VERIFICATION FAILED: people.source.json shipped in dist.');
    process.exit(1);
  }

  const distFiles = walkFiles(distDir);
  const sourcePath = join(root, 'content/people.source.json');

  if (!existsSync(sourcePath)) {
    console.log(
      `Dist verification passed across ${distFiles.length} built files (Vercel/CI mode without local source JSON).`
    );
    return;
  }

  const people = JSON.parse(readFileSync(sourcePath, 'utf8')) as SourcePerson[];
  const sensitiveNeedles: Array<{ label: string; needle: string }> = [];

  for (const p of people) {
    sensitiveNeedles.push({ label: `${p.name} code`, needle: p.code });
    sensitiveNeedles.push({ label: `${p.name} name`, needle: p.name });
    sensitiveNeedles.push({
      label: `${p.name} caption`,
      needle: p.charmCaption,
    });
    for (const beat of p.beats) {
      if (beat.length >= 10) {
        sensitiveNeedles.push({
          label: `${p.name} beat`,
          needle: beat,
        });
      }
      if (beat.length >= 24) {
        sensitiveNeedles.push({
          label: `${p.name} beat slice`,
          needle: beat.slice(0, 24),
        });
      }
    }
  }

  const leaks: string[] = [];

  for (const file of distFiles) {
    const content = readFileSync(file, 'utf8');
    const isVault = file.endsWith('vault.json');
    for (const item of sensitiveNeedles) {
      // Base64 ciphertext in vault.json can randomly contain short 4-8 char substrings
      if (isVault && item.needle.length < 12) continue;
      if (content.includes(item.needle)) {
        leaks.push(`${file} leaked [${item.label}]: "${item.needle}"`);
      }
    }
  }

  if (leaks.length > 0) {
    console.error('DIST VERIFICATION FAILED:\n' + leaks.join('\n'));
    process.exit(1);
  }

  console.log(`Dist verification passed across ${distFiles.length} built files: zero plaintext leaks.`);
}

main();
