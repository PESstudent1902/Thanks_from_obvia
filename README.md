# OBVIA New Year Thank You

Static Vite + React + TypeScript experience built for OBVIA. Each recipient unlocks their own message sequence and real time 3D charm using an 8 digit code verified client side against `public/vault.json`.

## Local Development

```bash
npm install
npm run dev
```

## Optional Audio Tracks

Drop MP3 tracks into `public/audio/` before building:
- `public/audio/bed.mp3` for the main background loop
- `public/audio/yash.mp3` for the special edition loop

When absent, the built in Web Audio generative score plays automatically.

## Sealing Content & Building

`content/people.source.json` stays local (excluded via `.gitignore`). Running `npm run build` locally seals `public/vault.json` with PBKDF2 SHA 256 (`310,000` iterations) and AES GCM 256, runs copy linting, typechecks, bundles Vite, and scans `dist/` for plaintext leaks.

On Vercel, `public/vault.json` is already committed in the repository, so `npm run build` verifies the pre sealed vault and builds `dist/` cleanly without requiring `content/people.source.json`.
