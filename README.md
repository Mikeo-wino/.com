# Boto - Interactive Product Demo Builder (MVP)

Minimal web app to create and share interactive click-through demos from screenshots.

## Tech stack
- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Database: Supabase (Postgres)

## Monorepo structure
```
backend/
frontend/
```

## Setup

### 1) Supabase
- Create a project at `https://app.supabase.com`
- In the SQL editor, run the SQL from `backend/supabase-schema.sql`
- Get your Project URL and Service Role key from Project Settings → API

### 2) Backend
```bash
cd backend
cp .env.example .env
# Edit .env with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
npm install
npm run dev
# Server: http://localhost:4000
```

### 3) Frontend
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
- Share: persists to Supabase and returns public slug

## API
- POST /api/upload — multipart field `images[]` (PNG/JPG)
- POST /api/upload/logo — multipart field `logo`
- POST /api/demos — body: `{ title, brandColor, logoUrl, steps: [{ imageUrl, annotations: [...] }] }`
- GET /api/demos/:id — fetch demo for editing
- GET /api/public/:slug — public payload for share link

## Notes
- For production, store uploads in cloud storage (e.g., Supabase Storage or S3) and serve via CDN. Currently saved locally under `backend/uploads/` for MVP.
- No auth in MVP; anyone can create a demo and receive a unique public link.
- This is a minimal implementation designed to be extended.