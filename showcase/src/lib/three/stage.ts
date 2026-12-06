import {
	Color,
	DirectionalLight,
	HemisphereLight,
	PerspectiveCamera,
	Scene,
	Vector3,
	WebGLRenderer,
	type Mesh,
} from 'three';

import { dressScene } from './materials';

/**
 * Shared scaffolding for the 3D exhibits: renderer, camera orbit, lights,
 * resizing, and a render loop that stops when it is not needed.
 *
 * Three.js is imported with named bindings so the bundler can drop what a
 * scene does not use, and this module is loaded with a dynamic import so the
 * library never lands in a page's first load.
 *
 * The loop only runs when a scene asks for it, the canvas is on screen and the
 * tab is visible. Dragging orbits the camera; arrow keys do the same when the
 * canvas has focus, so the view is never pointer-only.
 */

export interface Stage {
	scene: Scene;
	camera: PerspectiveCamera;
	renderer: WebGLRenderer;
	/** Called on every rendered frame with the seconds since the last one. */
	onFrame: ((dt: number) => void) | null;
	setRunning(running: boolean): void;
	/** Move the camera to a preset view. */
	setView(view: View): void;
	renderOnce(): void;
	dispose(): void;
}

export interface View {
	azimuth?: number;
	polar?: number;
	radius?: number;
	target?: [number, number, number];
}

export interface StageOptions {
	background?: number;
	fov?: number;
	/** Distance from the orbit target. */
	radius?: number;
	azimuth?: number;
	/** Angle from the vertical, in radians. */
	polar?: number;
	target?: [number, number, number];
	/** Upper bound for the device pixel ratio. Touch devices get a lower cap. */
	maxPixelRatio?: number;
}

export function createStage(canvas: HTMLCanvasElement, options: StageOptions = {}): Stage | null {
	let renderer: WebGLRenderer;

	try {
		renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
	} catch {
		return null;
	}

	const coarse = window.matchMedia('(pointer: coarse)').matches;
	const cap = options.maxPixelRatio ?? (coarse ? 1.5 : 2);
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));

	const scene = new Scene();
	scene.background = new Color(options.background ?? 0x081426);

	// Environment reflections and shadow maps: the difference between a lit
	// product shot and a default demo.
	dressScene(scene, renderer);

	const camera = new PerspectiveCamera(options.fov ?? 42, 1, 0.1, 60);
	const target = new Vector3(...(options.target ?? [0, 0.4, 0]));
	const orbit = {
		azimuth: options.azimuth ?? 0.7,
		polar: options.polar ?? 1.05,
		radius: options.radius ?? 6,
	};

	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	let tween: {
		from: { azimuth: number; polar: number; radius: number; target: Vector3 };
		to: { azimuth: number; polar: number; radius: number; target: Vector3 };
		t: number;
	} | null = null;
	let lastInteraction = performance.now();

	const placeCamera = () => {
		const { azimuth, polar, radius } = orbit;
		camera.position.set(
			target.x + radius * Math.sin(polar) * Math.sin(azimuth),
			target.y + radius * Math.cos(polar),
			target.z + radius * Math.sin(polar) * Math.cos(azimuth),
		);
		camera.lookAt(target);
	};

	scene.add(new HemisphereLight(0xbfd8ff, 0x0a1422, 0.65));
	const sun = new DirectionalLight(0xffffff, 2.2);
	sun.position.set(3, 5, 4);
	sun.castShadow = true;
	sun.shadow.mapSize.set(1024, 1024);
	sun.shadow.camera.left = -7;
	sun.shadow.camera.right = 7;
	sun.shadow.camera.top = 7;
	sun.shadow.camera.bottom = -7;
	sun.shadow.camera.far = 30;
	sun.shadow.bias = -0.0006;
	sun.shadow.normalBias = 0.02;
	scene.add(sun);

	const rim = new DirectionalLight(0x6ea8ff, 0.8);
	rim.position.set(-4, 2.5, -3);
	scene.add(rim);

	let wanted = false;
	let animating = false;
	let visible = true;
	let frameHandle: number | null = null;
	let last = performance.now();

	const stage: Stage = {
		scene,
		camera,
		renderer,
		onFrame: null,
		setRunning(running) {
			wanted = running;
			sync();
		},
		setView(view) {
			const next = {
				azimuth: view.azimuth ?? orbit.azimuth,
				polar: view.polar ?? orbit.polar,
				radius: view.radius ?? orbit.radius,
				target: view.target ? new Vector3(...view.target) : target.clone(),
			};

			if (reducedMotion) {
				orbit.azimuth = next.azimuth;
				orbit.polar = next.polar;
				orbit.radius = next.radius;
				target.copy(next.target);
				placeCamera();
				if (frameHandle === null) renderer.render(scene, camera);
				return;
			}

			tween = {
				from: { azimuth: orbit.azimuth, polar: orbit.polar, radius: orbit.radius, target: target.clone() },
				to: next,
				t: 0,
			};
			animating = true;
			sync();
		},
		renderOnce() {
			renderer.render(scene, camera);
		},
		dispose() {
			wanted = false;
			sync();
			resizeObserver.disconnect();
			intersection.disconnect();
			document.removeEventListener('visibilitychange', sync);
			canvas.removeEventListener('pointerdown', onPointerDown);
			canvas.removeEventListener('pointermove', onPointerMove);
			canvas.removeEventListener('pointerup', onPointerUp);
			canvas.removeEventListener('pointercancel', onPointerUp);
			canvas.removeEventListener('keydown', onKeyDown);

			scene.traverse((object) => {
				const mesh = object as Mesh;
				if (!mesh.isMesh) return;
				mesh.geometry.dispose();
				const material = mesh.material;
				if (Array.isArray(material)) {
					material.forEach((item) => item.dispose());
				} else {
					material.dispose();
				}
			});

			renderer.dispose();
		},
	};

	function sync() {
		const shouldRun = (wanted || animating) && visible && !document.hidden;

		if (shouldRun && frameHandle === null) {
			last = performance.now();
			frameHandle = requestAnimationFrame(frame);
			return;
		}

		if (!shouldRun && frameHandle !== null) {
			cancelAnimationFrame(frameHandle);
			frameHandle = null;
		}
	}

	function frame(now: number) {
		frameHandle = requestAnimationFrame(frame);
		const dt = Math.min((now - last) / 1000, 0.1);
		last = now;

		// Camera moves ease into place rather than snapping.
		if (tween) {
			tween.t = Math.min(1, tween.t + dt / 0.9);
			const eased = tween.t < 0.5 ? 4 * tween.t ** 3 : 1 - Math.pow(-2 * tween.t + 2, 3) / 2;
			orbit.azimuth = tween.from.azimuth + (tween.to.azimuth - tween.from.azimuth) * eased;
			orbit.polar = tween.from.polar + (tween.to.polar - tween.from.polar) * eased;
			orbit.radius = tween.from.radius + (tween.to.radius - tween.from.radius) * eased;
			target.lerpVectors(tween.from.target, tween.to.target, eased);

			if (tween.t >= 1) {
				tween = null;
				animating = false;
				sync();
			}
		} else if (now - lastInteraction > 5000) {
			// A slow drift while nobody is touching it.
			orbit.azimuth += 0.012 * dt;
		}

		placeCamera();
		stage.onFrame?.(dt);
		renderer.render(scene, camera);
	}

	const resize = () => {
		const width = canvas.clientWidth || 1;
		const height = canvas.clientHeight || 1;
		renderer.setSize(width, height, false);
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		placeCamera();
		renderer.render(scene, camera);
	};

	const resizeObserver = new ResizeObserver(resize);
	resizeObserver.observe(canvas);

	const intersection = new IntersectionObserver(
		(entries) => {
			visible = entries[0]?.isIntersecting ?? true;
			sync();
		},
		{ threshold: 0.05 },
	);
	intersection.observe(canvas);

	document.addEventListener('visibilitychange', sync);

	let dragging = false;
	let lastX = 0;
	let lastY = 0;

	function onPointerDown(event: PointerEvent) {
		dragging = true;
		lastX = event.clientX;
		lastY = event.clientY;
		lastInteraction = performance.now();
		canvas.setPointerCapture(event.pointerId);
	}

	function onPointerMove(event: PointerEvent) {
		if (!dragging) return;
		lastInteraction = performance.now();
		orbit.azimuth -= (event.clientX - lastX) * 0.008;
		orbit.polar = Math.min(1.45, Math.max(0.3, orbit.polar - (event.clientY - lastY) * 0.006));
		lastX = event.clientX;
		lastY = event.clientY;
		placeCamera();
		if (frameHandle === null) renderer.render(scene, camera);
	}

	function onPointerUp(event: PointerEvent) {
		dragging = false;
		if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
	}

	function onKeyDown(event: KeyboardEvent) {
		const step = 0.12;
		lastInteraction = performance.now();
		if (event.key === 'ArrowLeft') orbit.azimuth += step;
		else if (event.key === 'ArrowRight') orbit.azimuth -= step;
		else if (event.key === 'ArrowUp') orbit.polar = Math.max(0.3, orbit.polar - step);
		else if (event.key === 'ArrowDown') orbit.polar = Math.min(1.45, orbit.polar + step);
		else return;

		event.preventDefault();
		placeCamera();
		if (frameHandle === null) renderer.render(scene, camera);
	}

	canvas.addEventListener('pointerdown', onPointerDown);
	canvas.addEventListener('pointermove', onPointerMove);
	canvas.addEventListener('pointerup', onPointerUp);
	canvas.addEventListener('pointercancel', onPointerUp);
	canvas.addEventListener('keydown', onKeyDown);

	resize();

	return stage;
}
