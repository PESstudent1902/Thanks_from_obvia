import { createHash, pbkdf2Sync, randomBytes, createCipheriv } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

interface SourcePerson {
  id: string;
  name: string;
  code: string;
  charmId: string;
  charmCaption: string;
  monoSubtitle: string;
  special: boolean;
  noBloom?: boolean;
  rapidBeats?: number[];
  theme: Record<string, string>;
  beats: string[];
}

const ITERATIONS = 310_000;

export function deriveLookupId(code: string, globalSaltB64: string): string {
  return createHash('sha256')
    .update(`${code}:${globalSaltB64}`, 'utf8')
    .digest('base64url');
}

export function encryptPerson(
  person: SourcePerson,
  globalSaltB64: string,
  iterations = ITERATIONS
) {
  const salt = randomBytes(16);
  const iv = randomBytes(16);
  const key = pbkdf2Sync(person.code, salt, iterations, 32, 'sha256');

  const payload: Record<string, unknown> = {
    id: person.id,
    name: person.name,
    charmId: person.charmId,
    charmCaption: person.charmCaption,
    monoSubtitle: person.monoSubtitle,
    special: person.special,
    theme: person.theme,
    beats: person.beats,
  };
  if (person.noBloom) {
    payload.noBloom = true;
  }
  if (Array.isArray(person.rapidBeats) && person.rapidBeats.length > 0) {
    payload.rapidBeats = person.rapidBeats;
  }

  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // Web Crypto AES-GCM appends the 16-byte auth tag at the end of ciphertext
  const combined = Buffer.concat([encrypted, authTag]);

  return {
    id: deriveLookupId(person.code, globalSaltB64),
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    data: combined.toString('base64'),
  };
}

export function buildVaultFromSource(sourcePath: string, outPath: string) {
  const raw = readFileSync(sourcePath, 'utf8');
  const people = JSON.parse(raw) as SourcePerson[];

  if (people.length !== 20) {
    throw new Error(`Expected 20 people in source, got ${people.length}`);
  }

  const seenCodes = new Set<string>();
  for (const person of people) {
    if (!/^\d{8}$/.test(person.code)) {
      throw new Error(`Invalid 8-digit code for ${person.name}`);
    }
    if (seenCodes.has(person.code)) {
      throw new Error(`Duplicate code detected for ${person.name}`);
    }
    seenCodes.add(person.code);
  }

  const globalSalt = randomBytes(16).toString('base64');
  const entries = people.map((person) => encryptPerson(person, globalSalt, ITERATIONS));

  // Deterministic scramble of entry order by lookup id so order does not match source list
  entries.sort((a, b) => a.id.localeCompare(b.id));

  const vault = {
    version: 1,
    iterations: ITERATIONS,
    globalSalt,
    entries,
  };

  mkdirSync(resolve(outPath, '..'), { recursive: true });
  writeFileSync(outPath, JSON.stringify(vault, null, 2) + '\n', 'utf8');
  return vault;
}

const isMain = import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('seal.ts');

if (isMain) {
  const root = process.cwd();
  const sourcePath = resolve(root, 'content/people.source.json');
  const outPath = resolve(root, 'public/vault.json');

  if (existsSync(sourcePath)) {
    const vault = buildVaultFromSource(sourcePath, outPath);
    console.log(`Sealed ${vault.entries.length} entries into public/vault.json`);
  } else if (existsSync(outPath)) {
    const existing = JSON.parse(readFileSync(outPath, 'utf8')) as {
      iterations: number;
      globalSalt: string;
      entries: Array<{ id: string; salt: string; iv: string; data: string }>;
    };
    if (
      !existing.globalSalt ||
      existing.iterations < ITERATIONS ||
      !Array.isArray(existing.entries) ||
      existing.entries.length !== 20
    ) {
      throw new Error('Existing public/vault.json is invalid.');
    }
    console.log(
      `No local content/people.source.json; verified pre-sealed public/vault.json (${existing.entries.length} entries).`
    );
  } else {
    throw new Error('Missing both content/people.source.json and public/vault.json');
  }
}
