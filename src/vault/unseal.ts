import type { PersonPayload, VaultFile } from '../types/story';

const DUMMY_SALT = new Uint8Array([
  14, 92, 43, 181, 77, 19, 203, 88, 61, 144, 210, 5, 117, 64, 159, 32,
]);

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function computeLookupId(code: string, globalSaltB64: string): Promise<string> {
  const encoder = new TextEncoder();
  const digest = await crypto.subtle.digest(
    'SHA-256',
    encoder.encode(`${code}:${globalSaltB64}`)
  );
  return bytesToBase64Url(new Uint8Array(digest));
}

async function deriveKey(
  code: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(code),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
}

export async function unsealCode(
  code: string,
  vault: VaultFile
): Promise<PersonPayload | null> {
  if (!/^\d{8}$/.test(code)) {
    return null;
  }

  try {
    const lookupId = await computeLookupId(code, vault.globalSalt);
    const entry = vault.entries.find((item) => item.id === lookupId);

    if (!entry) {
      // Perform equivalent PBKDF2 work so invalid codes reveal nothing by timing.
      await deriveKey(code, DUMMY_SALT, vault.iterations);
      return null;
    }

    const salt = base64ToBytes(entry.salt);
    const iv = base64ToBytes(entry.iv);
    const ciphertext = base64ToBytes(entry.data);
    const key = await deriveKey(code, salt, vault.iterations);

    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );

    const decoded = new TextDecoder().decode(plaintext);
    return JSON.parse(decoded) as PersonPayload;
  } catch {
    return null;
  }
}
