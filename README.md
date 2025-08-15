# Boto - Interactive Product Demo Builder (MVP)

Minimal web app to create and share interactive click-through demos from screenshots.

## Tech stack
- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Database: Supabase (Postgres) + Supabase Storage (public bucket)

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
- (Optional) Set a custom bucket name in `.env` via `STORAGE_BUCKET` (defaults to `boto-uploads`). The server will auto-create it as a public bucket on first run.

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
- POST /api/upload — multipart field `images[]` (PNG/JPG), returns public URLs from Supabase Storage
- POST /api/upload/logo — multipart field `logo`, returns public URL from Supabase Storage
- POST /api/demos — body: `{ title, brandColor, logoUrl, steps: [{ imageUrl, annotations: [...] }] }`
- GET /api/demos/:id — fetch demo for editing
- GET /api/public/:slug — public payload for share link

## Notes
- Uploads are now stored in Supabase Storage under the configured public bucket.
- No auth in MVP; anyone can create a demo and receive a unique public link.
- This is a minimal implementation designed to be extended.