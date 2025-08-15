# Boto - Interactive Product Demo Builder (MVP)

Minimal web app to create and share interactive click-through demos from screenshots.

## Tech stack
- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Database: SQLite (better-sqlite3)

## Monorepo structure
```
backend/
frontend/
```

## Setup

### 1) Backend
```bash
cd backend
npm install
npm run dev
# Server: http://localhost:4000
```

### 2) Frontend
```bash
cd frontend
npm install
# Configure API base if needed: create .env and set VITE_API_BASE=http://localhost:4000
npm run dev
# App: http://localhost:5173
```

## Features
- Image upload via drag & drop and file picker
- Simple canvas annotation (text labels, arrows)
- Step sequencing (reorder up/down)
- Preview mode in the editor and full public preview at /p/:slug
- Branding: upload logo + set primary color
- Share: persists to SQLite and returns public slug

## API
- POST /api/upload — multipart field `images[]` (PNG/JPG)
- POST /api/upload/logo — multipart field `logo`
- POST /api/demos — body: `{ title, brandColor, logoUrl, steps: [{ imageUrl, annotations: [...] }] }`
- GET /api/demos/:id — fetch demo for editing
- GET /api/public/:slug — public payload for share link

## Notes
- Files are stored locally in `backend/uploads/`. For production, replace with S3-compatible storage and serve via CDN.
- No auth in MVP; anyone can create a demo and receive a unique public link.
- This is a minimal implementation designed to be extended.