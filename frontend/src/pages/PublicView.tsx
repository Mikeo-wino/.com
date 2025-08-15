import React from 'react';
import { useParams } from 'react-router-dom';

type Annotation = {
	id?: string;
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

function RenderAnnotations({ step }: { step: Step }) {
	return (
		<svg className="absolute left-0 top-0 w-full h-full pointer-events-none">
			{step.annotations.map((a, idx) => (
				a.type === 'text' ? (
					<g key={idx}>
						<rect x={a.x - 4} y={a.y - 24} width={(a.text?.length || 0) * 8 + 12} height={28} fill="rgba(37,99,235,0.9)" rx={4} />
						<text x={a.x} y={a.y - 6} fill="white" fontSize={14}>{a.text}</text>
					</g>
				) : (
					<g key={idx}>
						<defs>
							<marker id={`arrow-${idx}`} markerWidth="10" markerHeight="10" refX="10" refY="3" orient="auto" markerUnits="strokeWidth">
								<path d="M0,0 L0,6 L9,3 z" fill="rgba(37,99,235,0.9)" />
							</marker>
						</defs>
						<line x1={a.x} y1={a.y} x2={a.toX} y2={a.toY} stroke="rgba(37,99,235,0.9)" strokeWidth={3} markerEnd={`url(#arrow-${idx})`} />
					</g>
				)
			))}
		</svg>
	);
}

export default function PublicView() {
	const { slug } = useParams();
	const [brandColor, setBrandColor] = React.useState<string | undefined>();
	const [logoUrl, setLogoUrl] = React.useState<string | undefined>();
	const [title, setTitle] = React.useState<string>('');
	const [steps, setSteps] = React.useState<Step[]>([]);
	const [active, setActive] = React.useState(0);

	React.useEffect(() => {
		(async () => {
			const res = await fetch(`${API_BASE}/api/public/${slug}`);
			if (!res.ok) return;
			const data = await res.json();
			setTitle(data.title || 'Demo');
			setBrandColor(data.brandColor || '#2563eb');
			setLogoUrl(data.logoUrl || undefined);
			setSteps(data.steps || []);
		})();
	}, [slug]);

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b bg-white">
				<div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
					{logoUrl ? <img src={logoUrl} alt="logo" className="h-8" /> : <div className="h-8 w-8 bg-gray-200 rounded" />}
					<h1 className="font-semibold">{title}</h1>
					<div className="ml-auto" />
					<span className="text-sm text-gray-500">Step {active + 1} / {steps.length}</span>
				</div>
			</header>
			<main className="flex-1">
				<div className="max-w-5xl mx-auto px-4 py-4">
					{steps[active] && (
						<div className="relative border rounded overflow-hidden bg-black/2">
							<img src={steps[active].imageUrl} className="max-w-full h-auto block mx-auto" />
							<RenderAnnotations step={steps[active]} />
						</div>
					)}
					<div className="mt-4 flex items-center justify-between">
						<button className="px-3 py-1 border rounded" onClick={() => setActive(a => Math.max(0, a - 1))} disabled={active === 0}>Prev</button>
						<button className="px-3 py-1 rounded text-white" style={{ backgroundColor: brandColor || '#2563eb' }} onClick={() => setActive(a => Math.min(steps.length - 1, a + 1))} disabled={active >= steps.length - 1}>Next</button>
					</div>
				</div>
			</main>
		</div>
	);
}