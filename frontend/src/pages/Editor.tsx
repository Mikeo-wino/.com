import React, { useMemo, useRef, useState } from 'react';

type Annotation = {
	id: string;
	type: 'text' | 'arrow';
	x: number;
	y: number;
	text?: string;
	toX?: number;
	toY?: number;
};

type Step = {
	imageUrl: string;
	annotations: Annotation[];
};

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

function useBrandColor(color: string | undefined) {
	return useMemo(() => ({
		style: { backgroundColor: color || '#2563eb' },
		className: 'text-white',
	}), [color]);
}

function CanvasAnnotator({ imageUrl, annotations, onChange }: { imageUrl: string; annotations: Annotation[]; onChange: (a: Annotation[]) => void; }) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const imgRef = useRef<HTMLImageElement | null>(null);
	const [mode, setMode] = useState<'text' | 'arrow'>('text');

	React.useEffect(() => {
		const canvas = canvasRef.current;
		const ctx = canvas?.getContext('2d');
		const img = imgRef.current;
		if (!canvas || !ctx || !img) return;
		const draw = () => {
			canvas.width = img.width;
			canvas.height = img.height;
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			for (const a of annotations) {
				if (a.type === 'text' && a.text) {
					ctx.fillStyle = 'rgba(37, 99, 235, 0.9)';
					ctx.fillRect(a.x - 4, a.y - 24, ctx.measureText(a.text).width + 12, 28);
					ctx.fillStyle = 'white';
					ctx.font = '16px sans-serif';
					ctx.fillText(a.text, a.x, a.y);
				}
				if (a.type === 'arrow' && a.toX != null && a.toY != null) {
					ctx.strokeStyle = 'rgba(37, 99, 235, 0.9)';
					ctx.lineWidth = 3;
					ctx.beginPath();
					ctx.moveTo(a.x, a.y);
					ctx.lineTo(a.toX, a.toY);
					ctx.stroke();
					const angle = Math.atan2(a.toY - a.y, a.toX - a.x);
					const headlen = 10;
					ctx.beginPath();
					ctx.moveTo(a.toX, a.toY);
					ctx.lineTo(a.toX - headlen * Math.cos(angle - Math.PI / 6), a.toY - headlen * Math.sin(angle - Math.PI / 6));
					ctx.lineTo(a.toX - headlen * Math.cos(angle + Math.PI / 6), a.toY - headlen * Math.sin(angle + Math.PI / 6));
					ctx.closePath();
					ctx.fillStyle = 'rgba(37, 99, 235, 0.9)';
					ctx.fill();
				}
			}
		};
		if (img.complete) draw();
		else img.onload = draw;
	}, [annotations, imageUrl]);

	const isDrawingRef = useRef(false);
	const arrowStartRef = useRef<{ x: number; y: number } | null>(null);

	const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
		if (mode !== 'text') return;
		const rect = e.currentTarget.getBoundingClientRect();
		const x = e.clientX - rect.left;
		const y = e.clientY - rect.top;
		const text = prompt('Text label');
		if (!text) return;
		onChange([...annotations, { id: crypto.randomUUID(), type: 'text', x, y, text }]);
	};

	const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
		if (mode !== 'arrow') return;
		isDrawingRef.current = true;
		const rect = e.currentTarget.getBoundingClientRect();
		arrowStartRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
	};

	const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
		if (!isDrawingRef.current || mode !== 'arrow') return;
		isDrawingRef.current = false;
		const rect = e.currentTarget.getBoundingClientRect();
		const end = { x: e.clientX - rect.left, y: e.clientY - rect.top };
		const start = arrowStartRef.current!;
		onChange([...annotations, { id: crypto.randomUUID(), type: 'arrow', x: start.x, y: start.y, toX: end.x, toY: end.y }]);
	};

	return (
		<div className="flex flex-col gap-2">
			<div className="flex gap-2">
				<button className={`px-3 py-1 rounded border ${mode === 'text' ? 'bg-blue-600 text-white' : 'bg-white'}`} onClick={() => setMode('text')}>Text</button>
				<button className={`px-3 py-1 rounded border ${mode === 'arrow' ? 'bg-blue-600 text-white' : 'bg-white'}`} onClick={() => setMode('arrow')}>Arrow</button>
			</div>
			<div className="relative overflow-auto max-h-[70vh] border rounded bg-white">
				<img ref={imgRef} src={imageUrl} alt="step" className="max-w-full h-auto block" />
				<canvas
					ref={canvasRef}
					className="absolute left-0 top-0"
					onClick={handleClick}
					onMouseDown={handleMouseDown}
					onMouseUp={handleMouseUp}
				/>
			</div>
		</div>
	);
}

export default function Editor() {
	const [brandColor, setBrandColor] = useState<string | undefined>(undefined);
	const [logoUrl, setLogoUrl] = useState<string | undefined>(undefined);
	const [steps, setSteps] = useState<Step[]>([]);
	const [activeIndex, setActiveIndex] = useState(0);
	const [shareSlug, setShareSlug] = useState<string | null>(null);

	const brand = useBrandColor(brandColor);

	const handleUploadImages = async (files: FileList | File[]) => {
		const fd = new FormData();
		Array.from(files).forEach(f => fd.append('images', f));
		const res = await fetch(`${API_BASE}/api/upload`, { method: 'POST', body: fd });
		const data = await res.json();
		const newSteps: Step[] = data.files.map((f: any) => ({ imageUrl: `${API_BASE}${f.url}`, annotations: [] }));
		setSteps(prev => [...prev, ...newSteps]);
		setActiveIndex(steps.length);
	};

	const handleLogoUpload = async (file: File) => {
		const fd = new FormData();
		fd.append('logo', file);
		const res = await fetch(`${API_BASE}/api/upload/logo`, { method: 'POST', body: fd });
		const data = await res.json();
		setLogoUrl(`${API_BASE}${data.url}`);
	};

	const handleSave = async () => {
		const res = await fetch(`${API_BASE}/api/demos`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ title: 'Untitled Demo', brandColor, logoUrl, steps }),
		});
		const data = await res.json();
		setShareSlug(data.shareSlug);
		alert('Demo saved!');
	};

	const onReorder = (from: number, to: number) => {
		setSteps(prev => {
			const arr = [...prev];
			const [moved] = arr.splice(from, 1);
			arr.splice(to, 0, moved);
			return arr;
		});
		setActiveIndex(to);
	};

	const onAnnotationChange = (idx: number, annotations: Annotation[]) => {
		setSteps(prev => prev.map((s, i) => i === idx ? { ...s, annotations } : s));
	};

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b bg-white">
				<div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
					<div className="flex items-center gap-2">
						{logoUrl ? <img src={logoUrl} alt="logo" className="h-8" /> : <div className="h-8 w-8 bg-gray-200 rounded" />}
						<span className="font-semibold">Boto</span>
					</div>
					<div className="ml-auto flex items-center gap-2">
						<input type="color" value={brandColor || '#2563eb'} onChange={e => setBrandColor(e.target.value)} aria-label="Brand color" />
						<label className="px-3 py-1 border rounded cursor-pointer">
							Upload Logo
							<input type="file" accept="image/*" className="hidden" onChange={e => e.target.files && handleLogoUpload(e.target.files[0])} />
						</label>
						<button className="px-3 py-1 rounded text-white" style={{ backgroundColor: brandColor || '#2563eb' }} onClick={handleSave}>Save & Get Link</button>
						{shareSlug && (
							<a className="px-3 py-1 border rounded" href={`/p/${shareSlug}`} target="_blank" rel="noreferrer">Open Link</a>
						)}
					</div>
				</div>
			</header>
			<main className="max-w-6xl mx-auto px-4 py-4 flex-1 grid grid-cols-12 gap-4">
				<section className="col-span-3">
					<div className="border rounded bg-white p-3">
						<div className="flex items-center justify-between mb-2">
							<h2 className="font-semibold">Steps</h2>
							<label className="px-2 py-1 border rounded cursor-pointer text-sm">Upload
								<input
									type="file"
									multiple
									accept="image/png,image/jpeg"
									className="hidden"
									onChange={e => e.target.files && handleUploadImages(e.target.files)}
								/>
							</label>
						</div>
						<div
							className="border-2 border-dashed rounded p-4 text-center text-sm text-gray-500"
							onDragOver={e => e.preventDefault()}
							onDrop={e => {
								e.preventDefault();
								const files = Array.from(e.dataTransfer.files).filter(f => /image\/(png|jpe?g)/.test(f.type));
								if (files.length) handleUploadImages(files);
							}}
						>
							Drag & drop screenshots here
						</div>
						<ul className="mt-3 space-y-2">
							{steps.map((s, i) => (
								<li key={i} className={`p-2 border rounded cursor-pointer ${i === activeIndex ? 'ring-2 ring-blue-500' : ''}`} onClick={() => setActiveIndex(i)}>
									<div className="flex items-center gap-2">
										<span className="text-xs text-gray-500">{i + 1}</span>
										<img src={s.imageUrl} alt="thumb" className="h-12 w-12 object-cover rounded" />
										<div className="ml-auto flex items-center gap-1 text-xs">
											<button className="px-2 py-0.5 border rounded" disabled={i === 0} onClick={(e) => { e.stopPropagation(); onReorder(i, i - 1); }}>↑</button>
											<button className="px-2 py-0.5 border rounded" disabled={i === steps.length - 1} onClick={(e) => { e.stopPropagation(); onReorder(i, i + 1); }}>↓</button>
										</div>
									</div>
								</li>
							))}
						</ul>
					</div>
				</section>
				<section className="col-span-9">
					{steps[activeIndex] ? (
						<div className="space-y-3">
							<CanvasAnnotator
								imageUrl={steps[activeIndex].imageUrl}
								annotations={steps[activeIndex].annotations}
								onChange={(a) => onAnnotationChange(activeIndex, a)}
							/>
							<div className="border rounded bg-white p-3 flex items-center gap-2">
								<span className="text-sm text-gray-600">Preview</span>
								<a className="px-3 py-1 border rounded" href="#" onClick={(e) => { e.preventDefault(); window.open('/preview', '_blank'); }}>Open window</a>
							</div>
						</div>
					) : (
						<div className="h-[70vh] flex items-center justify-center text-gray-500">Upload screenshots to start</div>
					)}
				</section>
			</main>
		</div>
	);
}