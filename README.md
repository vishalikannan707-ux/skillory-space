# Skillory Space

Premium international digital learning and digital products platform.

## Local development

Requirements:

- Node.js 20 or newer
- npm

Install and run:

```bash
npm install
npm run dev
```

Open  skillory-space-web.vercel.app

Run the local smoke checks in a second terminal while the dev server is running:

```bash
npm run test:smoke
```

## Environment variables

Copy `.env.example` to `.env.local` and fill values only when the relevant integration is configured. Never commit real credentials.

## Project status

See `docs/PROJECT_STATUS.md` for completed work, blockers, and the current development phase.
See `docs/LAUNCH_CHECKLIST.md` before configuring live providers or deploying.
