/*
 * Landing canvas: a quiet constellation of drifting nodes, connected by fine
 * lines, floating over slow colour fields. It follows the pointer a little and
 * stops completely when the tab is hidden, off-screen or reduced motion is on.
 */

const canvas = document.getElementById('landing-canvas') as HTMLCanvasElement | null;

if (canvas) {
	const ctx = canvas.getContext('2d');
	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const PALETTE: [number, number, number][] = [
		[139, 92, 246],
		[244, 114, 182],
		[255, 122, 89],
		[255, 200, 87],
		[52, 224, 196],
	];

	interface Node {
		x: number;
		y: number;
		vx: number;
		vy: number;
		r: number;
		c: [number, number, number];
	}

	let w = 0;
	let h = 0;
	let nodes: Node[] = [];
	let raf = 0;
	let visible = true;
	let pointer = { x: -9999, y: -9999 };
	let running = false;

	const rgba = (c: [number, number, number], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

	function resize() {
		if (!ctx) return;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		w = canvas!.clientWidth;
		h = canvas!.clientHeight;
		canvas!.width = Math.round(w * dpr);
		canvas!.height = Math.round(h * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		build();
	}

	function build() {
		const count = Math.max(26, Math.min(58, Math.round((w * h) / 28000)));
		nodes = Array.from({ length: count }, (_, i) => ({
			x: Math.random() * w,
			y: Math.random() * h,
			vx: (Math.random() - 0.5) * 0.16,
			vy: (Math.random() - 0.5) * 0.16,
			r: 1 + Math.random() * 1.8,
			c: PALETTE[i % PALETTE.length],
		}));
	}

	function blob(x: number, y: number, radius: number, c: [number, number, number], alpha: number) {
		if (!ctx) return;
		const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
		g.addColorStop(0, rgba(c, alpha));
		g.addColorStop(1, rgba(c, 0));
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, Math.PI * 2);
		ctx.fill();
	}

	function draw(ms: number) {
		if (!ctx || !w || !h) return;
		const t = ms / 1000;
		ctx.clearRect(0, 0, w, h);

		/* Slow colour fields */
		ctx.globalCompositeOperation = 'lighter';
		blob(w * (0.16 + 0.04 * Math.sin(t * 0.22)), h * (0.25 + 0.05 * Math.cos(t * 0.18)), Math.max(w, h) * 0.42, PALETTE[0], 0.24);
		blob(w * (0.82 + 0.04 * Math.cos(t * 0.2)), h * (0.3 + 0.06 * Math.sin(t * 0.24)), Math.max(w, h) * 0.4, PALETTE[2], 0.2);
		blob(w * (0.55 + 0.05 * Math.sin(t * 0.16)), h * (0.86 + 0.03 * Math.cos(t * 0.3)), Math.max(w, h) * 0.38, PALETTE[4], 0.13);
		ctx.globalCompositeOperation = 'source-over';

		/* Lines between nearby nodes and to the pointer */
		for (let i = 0; i < nodes.length; i++) {
			const a = nodes[i];
			for (let j = i + 1; j < nodes.length; j++) {
				const b = nodes[j];
				const dx = a.x - b.x;
				const dy = a.y - b.y;
				const d = Math.hypot(dx, dy);
				if (d < 130) {
					ctx.strokeStyle = rgba(a.c, (1 - d / 130) * 0.16);
					ctx.lineWidth = 0.8;
					ctx.beginPath();
					ctx.moveTo(a.x, a.y);
					ctx.lineTo(b.x, b.y);
					ctx.stroke();
				}
			}
			const pd = Math.hypot(a.x - pointer.x, a.y - pointer.y);
			if (pd < 170) {
				ctx.strokeStyle = rgba(a.c, (1 - pd / 170) * 0.42);
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.moveTo(a.x, a.y);
				ctx.lineTo(pointer.x, pointer.y);
				ctx.stroke();
			}
		}

		/* Nodes */
		for (const n of nodes) {
			n.x += n.vx + (pointer.x - n.x > 0 ? 0.004 : -0.004);
			n.y += n.vy;
			if (n.x < -20) n.x = w + 20;
			if (n.x > w + 20) n.x = -20;
			if (n.y < -20) n.y = h + 20;
			if (n.y > h + 20) n.y = -20;

			const tw = 0.65 + 0.35 * Math.sin(t * (0.6 + n.r * 0.2) + n.x * 0.01);
			ctx.fillStyle = rgba(n.c, 0.24);
			ctx.beginPath();
			ctx.arc(n.x, n.y, n.r * 4.5, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = rgba(n.c, 0.85 * tw);
			ctx.beginPath();
			ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
			ctx.fill();
		}
	}

	function loop(ms: number) {
		if (!visible || document.hidden) {
			running = false;
			return;
		}
		draw(ms);
		raf = window.requestAnimationFrame(loop);
	}

	function start() {
		if (running || reduce) return;
		running = true;
		raf = window.requestAnimationFrame(loop);
	}

	function stop() {
		window.cancelAnimationFrame(raf);
		running = false;
	}

	resize();
	window.addEventListener('resize', () => {
		resize();
		if (reduce) draw(1400);
	});
	window.addEventListener('pointermove', (e) => {
		const rect = canvas.getBoundingClientRect();
		pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
	}, { passive: true });
	window.addEventListener('pointerleave', () => {
		pointer = { x: -9999, y: -9999 };
	});
	document.addEventListener('visibilitychange', () => {
		if (document.hidden) stop();
		else start();
	});
	if ('IntersectionObserver' in window) {
		new IntersectionObserver((entries) => {
			visible = entries[0].isIntersecting;
			if (visible) start();
			else stop();
		}, { threshold: 0 }).observe(canvas);
	} else {
		start();
	}

	if (reduce) {
		draw(1400);
	} else {
		start();
	}
}
