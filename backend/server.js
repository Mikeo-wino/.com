import express from 'express';
import cors from 'cors';
import multer from 'multer';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { nanoid } from 'nanoid';
import { v4 as uuidv4 } from 'uuid';
import supabase from './supabase.js';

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
app.post('/api/demos', async (req, res) => {
	try {
		const { title, brandColor, logoUrl, steps } = req.body || {};
		if (!steps || !Array.isArray(steps) || steps.length === 0) {
			return res.status(400).json({ error: 'Steps are required' });
		}
		const demoId = uuidv4();
		const shareSlug = nanoid(10);

		const { error: demoErr } = await supabase.from('demos').insert([
			{ id: demoId, title: title || null, brand_color: brandColor || null, logo_url: logoUrl || null, share_slug: shareSlug }
		]);
		if (demoErr) return res.status(500).json({ error: demoErr.message });

		const stepRows = steps.map((s, idx) => ({
			demo_id: demoId,
			step_index: idx,
			image_url: s.imageUrl,
			annotations_json: s.annotations || [],
		}));
		const { error: stepsErr } = await supabase.from('steps').insert(stepRows);
		if (stepsErr) return res.status(500).json({ error: stepsErr.message });

		res.json({ id: demoId, shareSlug });
	} catch (e) {
		res.status(500).json({ error: 'Server error' });
	}
});

// Get demo for editing by id
app.get('/api/demos/:id', async (req, res) => {
	try {
		const { id } = req.params;
		const { data: demo, error: demoErr } = await supabase.from('demos').select('*').eq('id', id).single();
		if (demoErr) return res.status(404).json({ error: 'Not found' });
		const { data: steps, error: stepsErr } = await supabase
			.from('steps')
			.select('id, step_index, image_url, annotations_json')
			.eq('demo_id', id)
			.order('step_index', { ascending: true });
		if (stepsErr) return res.status(500).json({ error: stepsErr.message });
		res.json({
			id: demo.id,
			title: demo.title,
			brandColor: demo.brand_color,
			logoUrl: demo.logo_url,
			shareSlug: demo.share_slug,
			steps: (steps || []).map((row) => ({
				id: row.id,
				index: row.step_index,
				imageUrl: row.image_url,
				annotations: row.annotations_json || [],
			})),
		});
	} catch (e) {
		res.status(500).json({ error: 'Server error' });
	}
});

// Public fetch by slug
app.get('/api/public/:slug', async (req, res) => {
	try {
		const { slug } = req.params;
		const { data: demo, error: demoErr } = await supabase.from('demos').select('*').eq('share_slug', slug).single();
		if (demoErr || !demo) return res.status(404).json({ error: 'Not found' });
		const { data: steps, error: stepsErr } = await supabase
			.from('steps')
			.select('step_index, image_url, annotations_json')
			.eq('demo_id', demo.id)
			.order('step_index', { ascending: true });
		if (stepsErr) return res.status(500).json({ error: stepsErr.message });
		res.json({
			title: demo.title,
			brandColor: demo.brand_color,
			logoUrl: demo.logo_url,
			steps: (steps || []).map((row) => ({
				index: row.step_index,
				imageUrl: row.image_url,
				annotations: row.annotations_json || [],
			})),
		});
	} catch (e) {
		res.status(500).json({ error: 'Server error' });
	}
});

app.listen(PORT, () => {
	console.log(`Boto backend listening on http://localhost:${PORT}`);
});