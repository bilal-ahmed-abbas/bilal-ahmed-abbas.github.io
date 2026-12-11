import {
	BoxGeometry,
	Color,
	CylinderGeometry,
	DirectionalLight,
	GridHelper,
	Group,
	HemisphereLight,
	Mesh,
	MeshStandardMaterial,
	PerspectiveCamera,
	Raycaster,
	Scene,
	Vector3,
	WebGLRenderer,
	type Material,
} from 'three';

import type { Pose } from './types';
import { addGlow, createStudioFloor, dressScene, enableShadows, roundedBox } from '../../lib/three/materials';
import { posterMode } from '../../lib/three/poster';

/**
 * The 3D stage for the AGV exhibit.
 *
 * Everything is procedural: no textures, no model files, no environment map.
 * That keeps the scene to a few kilobytes of geometry and makes it cheap
 * enough to run on a mid-range phone.
 *
 * Three.js is imported with named bindings rather than as a namespace, and
 * this module is itself loaded with a dynamic import from the controller. That
 * combination lets the bundler drop the parts of the library the scene never
 * touches, and keeps the whole thing out of the page's first load.
 */

export interface SceneHandle {
	/** Ultrasonic reading from the sensor at the front of the vehicle, in cm. */
	distanceCm(): number;
	getPose(): Pose;
	/** Move the vehicle towards a pose. `immediate` skips the animation. */
	setTarget(pose: Pose, immediate?: boolean): void;
	reset(): void;
	/** Start or stop the render loop. */
	setRunning(running: boolean): void;
	renderOnce(): void;
	dispose(): void;
	/** Called every rendered frame with the current pose. */
	onFrame: ((pose: Pose) => void) | null;
}

const ARENA = 2;
const VEHICLE_RADIUS = 0.26;
const SENSOR_OFFSET = 0.2;
const MAX_READING_CM = 250;
const START: Pose = { x: -1.25, z: -1.25, heading: Math.PI / 4 };

const LINEAR_SPEED = 0.55;
const TURN_SPEED = 1.7;

export function createScene(canvas: HTMLCanvasElement): SceneHandle | null {
	let renderer: WebGLRenderer;

	try {
		renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
	} catch {
		return null;
	}

	const coarse = window.matchMedia('(pointer: coarse)').matches;
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));

	const scene = new Scene();
	scene.background = new Color(0x081426);
	dressScene(scene, renderer);

	const camera = new PerspectiveCamera(42, 1, 0.1, 30);
	const orbit = { azimuth: 0.75, polar: 1.02, radius: 4.7, lookHeight: 0.05 };

	const placeCamera = () => {
		const { azimuth, polar, radius } = orbit;
		camera.position.set(
			radius * Math.sin(polar) * Math.sin(azimuth),
			radius * Math.cos(polar),
			radius * Math.sin(polar) * Math.cos(azimuth),
		);
		camera.lookAt(0, orbit.lookHeight, 0);
	};

	scene.add(new HemisphereLight(0xbfd8ff, 0x0a1422, 0.7));
	const sun = new DirectionalLight(0xffffff, 2.4);
	sun.position.set(2, 4, 3);
	sun.castShadow = true;
	sun.shadow.mapSize.set(1024, 1024);
	sun.shadow.camera.left = -5;
	sun.shadow.camera.right = 5;
	sun.shadow.camera.top = 5;
	sun.shadow.camera.bottom = -5;
	sun.shadow.camera.far = 24;
	sun.shadow.bias = -0.0006;
	sun.shadow.normalBias = 0.02;
	scene.add(sun);

	const rim = new DirectionalLight(0x6ea8ff, 0.9);
	rim.position.set(-3, 2, -2);
	scene.add(rim);

	// Ground and grid.
	const ground = createStudioFloor(8);
	scene.add(ground);

	const grid = new GridHelper(ARENA * 2, 16, 0x2f4f72, 0x16283d);
	grid.position.y = 0.002;
	scene.add(grid);

	// Anything the ultrasonic sensor can hit.
	const solids: Mesh[] = [];
	const wallMaterial = new MeshStandardMaterial({ color: 0x1b3350, roughness: 0.7 });
	const obstacleMaterial = new MeshStandardMaterial({ color: 0x24405f, roughness: 0.6 });

	const addBox = (w: number, h: number, d: number, x: number, z: number, material: Material) => {
		const mesh = new Mesh(new BoxGeometry(w, h, d), material);
		mesh.position.set(x, h / 2, z);
		scene.add(mesh);
		solids.push(mesh);
		return mesh;
	};

	addBox(ARENA * 2 + 0.1, 0.3, 0.05, 0, ARENA, wallMaterial);
	addBox(ARENA * 2 + 0.1, 0.3, 0.05, 0, -ARENA, wallMaterial);
	addBox(0.05, 0.3, ARENA * 2 + 0.1, ARENA, 0, wallMaterial);
	addBox(0.05, 0.3, ARENA * 2 + 0.1, -ARENA, 0, wallMaterial);

	const obstacles = [
		addBox(0.5, 0.35, 0.5, 0.55, 0.35, obstacleMaterial),
		addBox(0.3, 0.5, 0.9, -0.4, 1.1, obstacleMaterial),
		addBox(0.9, 0.25, 0.3, 1.1, -0.9, obstacleMaterial),
	];

	// The vehicle. Local +z is forward.
	const vehicle = new Group();
	const bodyMaterial = new MeshStandardMaterial({ color: 0x1b3350, roughness: 0.55, metalness: 0.25 });
	const accentMaterial = new MeshStandardMaterial({ color: 0x6ea8ff, roughness: 0.35, metalness: 0.3 });
	const darkMaterial = new MeshStandardMaterial({ color: 0x0a1422, roughness: 0.85 });
	const boardMaterial = new MeshStandardMaterial({ color: 0x12402f, roughness: 0.7 });

	const chassis = new Mesh(roundedBox(0.26, 0.06, 0.38, 0.018), bodyMaterial);
	chassis.position.y = 0.09;
	vehicle.add(chassis);

	const deck = new Mesh(roundedBox(0.2, 0.02, 0.26, 0.008), darkMaterial);
	deck.position.y = 0.125;
	vehicle.add(deck);

	const wheelGeometry = new CylinderGeometry(0.06, 0.06, 0.04, 16);
	wheelGeometry.rotateZ(Math.PI / 2);
	const wheels: Mesh[] = [];

	for (const [x, z] of [
		[-0.15, 0.12],
		[0.15, 0.12],
		[-0.15, -0.12],
		[0.15, -0.12],
	] as const) {
		const wheel = new Mesh(wheelGeometry, darkMaterial);
		wheel.position.set(x, 0.06, z);
		vehicle.add(wheel);
		wheels.push(wheel);
	}

	const sensor = new Mesh(new BoxGeometry(0.1, 0.04, 0.03), accentMaterial);
	sensor.position.set(0, 0.14, SENSOR_OFFSET);
	vehicle.add(sensor);

	for (const x of [-0.03, 0.03]) {
		const eye = new Mesh(new CylinderGeometry(0.014, 0.014, 0.03, 12), darkMaterial);
		eye.rotation.x = Math.PI / 2;
		eye.position.set(x, 0.14, SENSOR_OFFSET + 0.02);
		vehicle.add(eye);
	}

	const board = new Mesh(new BoxGeometry(0.13, 0.012, 0.17), boardMaterial);
	board.position.set(0, 0.126, 0.02);
	vehicle.add(board);

	const battery = new Mesh(new BoxGeometry(0.15, 0.05, 0.08), darkMaterial);
	battery.position.set(0, 0.145, -0.13);
	vehicle.add(battery);

	const mast = new Mesh(new CylinderGeometry(0.008, 0.008, 0.15, 8), darkMaterial);
	mast.position.set(0, 0.19, -0.05);
	vehicle.add(mast);

	const puck = new Mesh(new CylinderGeometry(0.036, 0.036, 0.016, 16), accentMaterial);
	puck.position.set(0, 0.27, -0.05);
	vehicle.add(puck);

	scene.add(vehicle);
	enableShadows(vehicle);
	enableShadows(scene);
	ground.castShadow = false;
	const sensorGlow = addGlow(scene, [0, 0.16, SENSOR_OFFSET], 0x6ea8ff, 0.9);
	const puckGlow = addGlow(scene, [0, 0.29, -0.05], 0x6ea8ff, 0.7);

	const pose: Pose = { ...START };
	const target: Pose = { ...START };
	let spin = 0;
	let turnSpin = 0;

	const applyPose = () => {
		vehicle.position.set(pose.x, 0, pose.z);
		vehicle.rotation.y = pose.heading;

		wheels[0].rotation.x = spin - turnSpin;
		wheels[1].rotation.x = spin + turnSpin;
		wheels[2].rotation.x = spin - turnSpin;
		wheels[3].rotation.x = spin + turnSpin;
	};

	const raycaster = new Raycaster();
	const origin = new Vector3();
	const direction = new Vector3();

	const distanceCm = () => {
		const fx = Math.sin(pose.heading);
		const fz = Math.cos(pose.heading);
		origin.set(pose.x + fx * SENSOR_OFFSET, 0.14, pose.z + fz * SENSOR_OFFSET);
		direction.set(fx, 0, fz);
		raycaster.set(origin, direction);
		raycaster.far = 3;

		const hits = raycaster.intersectObjects(solids, false);
		if (hits.length === 0) {
			return MAX_READING_CM;
		}

		return Math.min(MAX_READING_CM, Math.round(hits[0].distance * 100));
	};

	let frameHandle: number | null = null;
	let last = performance.now();

	const frame = (now: number) => {
		frameHandle = requestAnimationFrame(frame);
		const dt = Math.min((now - last) / 1000, 0.1);
		last = now;

		const dx = target.x - pose.x;
		const dz = target.z - pose.z;
		const distance = Math.hypot(dx, dz);

		if (distance > 0.001) {
			const step = Math.min(distance, LINEAR_SPEED * dt);
			pose.x += (dx / distance) * step;
			pose.z += (dz / distance) * step;
			spin += step / 0.06;
		}

		let dh = target.heading - pose.heading;
		while (dh > Math.PI) dh -= Math.PI * 2;
		while (dh < -Math.PI) dh += Math.PI * 2;

		if (Math.abs(dh) > 0.001) {
			const step = Math.sign(dh) * Math.min(Math.abs(dh), TURN_SPEED * dt);
			pose.heading += step;
			turnSpin += step * 2.2;
		}

		applyPose();
		renderer.render(scene, camera);
		handle.onFrame?.({ ...pose });
	};

	const handle: SceneHandle = {
		onFrame: null,
		distanceCm,
		getPose: () => ({ ...pose }),
		setTarget(next, immediate = false) {
			const limit = ARENA - VEHICLE_RADIUS;
			target.x = Math.min(limit, Math.max(-limit, next.x));
			target.z = Math.min(limit, Math.max(-limit, next.z));
			target.heading = next.heading;

			if (immediate) {
				pose.x = target.x;
				pose.z = target.z;
				pose.heading = target.heading;
				applyPose();
				renderer.render(scene, camera);
			}
		},
		reset() {
			handle.setTarget(START, true);
			handle.onFrame?.({ ...pose });
		},
		setRunning(running) {
			if (running && !frameHandle) {
				last = performance.now();
				frameHandle = requestAnimationFrame(frame);
			} else if (!running && frameHandle) {
				cancelAnimationFrame(frameHandle);
				frameHandle = null;
			}
		},
		renderOnce() {
			renderer.render(scene, camera);
		},
		dispose() {
			handle.setRunning(false);
			resizeObserver.disconnect();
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

	// Orbit by dragging. Vertical touch movement still scrolls the page.
	let dragging = false;
	let lastX = 0;
	let lastY = 0;

	function onPointerDown(event: PointerEvent) {
		dragging = true;
		lastX = event.clientX;
		lastY = event.clientY;
		canvas.setPointerCapture(event.pointerId);
	}

	function onPointerMove(event: PointerEvent) {
		if (!dragging) return;
		orbit.azimuth -= (event.clientX - lastX) * 0.008;
		orbit.polar = Math.min(1.45, Math.max(0.35, orbit.polar - (event.clientY - lastY) * 0.006));
		lastX = event.clientX;
		lastY = event.clientY;
		placeCamera();
		if (!frameHandle) {
			renderer.render(scene, camera);
		}
	}

	function onPointerUp(event: PointerEvent) {
		dragging = false;
		if (canvas.hasPointerCapture(event.pointerId)) {
			canvas.releasePointerCapture(event.pointerId);
		}
	}

	function onKeyDown(event: KeyboardEvent) {
		const step = 0.12;
		if (event.key === 'ArrowLeft') orbit.azimuth += step;
		else if (event.key === 'ArrowRight') orbit.azimuth -= step;
		else if (event.key === 'ArrowUp') orbit.polar = Math.max(0.35, orbit.polar - step);
		else if (event.key === 'ArrowDown') orbit.polar = Math.min(1.45, orbit.polar + step);
		else return;

		event.preventDefault();
		placeCamera();
		if (!frameHandle) {
			renderer.render(scene, camera);
		}
	}

	canvas.addEventListener('pointerdown', onPointerDown);
	canvas.addEventListener('pointermove', onPointerMove);
	canvas.addEventListener('pointerup', onPointerUp);
	canvas.addEventListener('pointercancel', onPointerUp);
	canvas.addEventListener('keydown', onKeyDown);

	applyPose();
	resize();

	// The share image gets its own framing: the vehicle is moved to the middle
	// of the arena and the camera closes in on it.
	if (posterMode()) {
		// The obstacles come out of the way: the share image is the vehicle,
		// not the test course it drives around. The floor is dimmed too, so the
		// vehicle is not lost in a pool of light.
		for (const obstacle of obstacles) obstacle.visible = false;

		// The sensor glow sits right in front of the vehicle, so from this angle
		// it washes the whole thing out.
		sensorGlow.visible = false;
		puckGlow.visible = false;

		sun.intensity = 1.15;
		(ground.material as MeshStandardMaterial).color.setHex(0x2b3547);

		pose.x = 0;
		pose.z = 0;
		pose.heading = 0.7;
		applyPose();

		// A framing of its own: close on the vehicle, from the front quarter.
		// The orbit values are set rather than the camera, because the resize
		// observer puts the camera back on the orbit after every change.
		orbit.azimuth = 0.75;
		orbit.polar = 1.18;
		orbit.radius = 0.78;
		orbit.lookHeight = 0.2;
		placeCamera();
		renderer.render(scene, camera);
	}

	return handle;
}
