import express from 'express';
import cors from 'cors';
import multer from 'multer';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { nanoid } from 'nanoid';
import { v4 as uuidv4 } from 'uuid';
import db from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
	fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
	destination: function (req, file, cb) {
		cb(null, uploadsDir);
	},
	filename: function (req, file, cb) {
		const ext = path.extname(file.originalname);
		const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9-_]/g, '_');
		cb(null, `${Date.now()}_${base}${ext}`);
	},
});

const upload = multer({ storage });

app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(uploadsDir));

// Health check
app.get('/api/health', (req, res) => {
	res.json({ ok: true });
});

// Upload screenshots
app.post('/api/upload', upload.array('images', 50), (req, res) => {
	const files = (req.files || []).map(f => ({
		url: `/uploads/${path.basename(f.path)}`,
		originalName: f.originalname,
		mimetype: f.mimetype,
		size: f.size,
	}));
	res.json({ files });
});

// Upload logo
app.post('/api/upload/logo', upload.single('logo'), (req, res) => {
	if (!req.file) return res.status(400).json({ error: 'No file' });
	res.json({ url: `/uploads/${path.basename(req.file.path)}` });
});

// Create demo
app.post('/api/demos', (req, res) => {
	const { title, brandColor, logoUrl, steps } = req.body || {};
	if (!steps || !Array.isArray(steps) || steps.length === 0) {
		return res.status(400).json({ error: 'Steps are required' });
	}
	const demoId = uuidv4();
	const shareSlug = nanoid(10);
	const insertDemo = db.prepare(
		'INSERT INTO demos (id, title, brand_color, logo_url, share_slug) VALUES (?, ?, ?, ?, ?)'
	);
	insertDemo.run(demoId, title || null, brandColor || null, logoUrl || null, shareSlug);

	const insertStep = db.prepare(
		'INSERT INTO steps (demo_id, step_index, image_url, annotations_json) VALUES (?, ?, ?, ?)'
	);
	const insertMany = db.transaction((stepsList) => {
		for (const step of stepsList) {
			const annotations = Array.isArray(step.annotations) ? step.annotations : [];
			insertStep.run(
				demoId,
				Number(step.index) || 0,
				step.imageUrl,
				JSON.stringify(annotations)
			);
		}
	});
	insertMany(steps.map((s, idx) => ({ ...s, index: idx })));

	res.json({ id: demoId, shareSlug });
});

// Get demo for editing by id
app.get('/api/demos/:id', (req, res) => {
	const { id } = req.params;
	const demo = db.prepare('SELECT * FROM demos WHERE id = ?').get(id);
	if (!demo) return res.status(404).json({ error: 'Not found' });
	const steps = db
		.prepare('SELECT id, step_index, image_url, annotations_json FROM steps WHERE demo_id = ? ORDER BY step_index ASC')
		.all(id)
		.map((row) => ({
			id: row.id,
			index: row.step_index,
			imageUrl: row.image_url,
			annotations: JSON.parse(row.annotations_json || '[]'),
		}));
	res.json({
		id: demo.id,
		title: demo.title,
		brandColor: demo.brand_color,
		logoUrl: demo.logo_url,
		shareSlug: demo.share_slug,
		steps,
	});
});

// Public fetch by slug
app.get('/api/public/:slug', (req, res) => {
	const { slug } = req.params;
	const demo = db.prepare('SELECT * FROM demos WHERE share_slug = ?').get(slug);
	if (!demo) return res.status(404).json({ error: 'Not found' });
	const steps = db
		.prepare('SELECT step_index, image_url, annotations_json FROM steps WHERE demo_id = ? ORDER BY step_index ASC')
		.all(demo.id)
		.map((row) => ({
			index: row.step_index,
			imageUrl: row.image_url,
			annotations: JSON.parse(row.annotations_json || '[]'),
		}));
	res.json({
		title: demo.title,
		brandColor: demo.brand_color,
		logoUrl: demo.logo_url,
		steps,
	});
});

app.listen(PORT, () => {
	console.log(`Boto backend listening on http://localhost:${PORT}`);
});