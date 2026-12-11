import {
	BoxGeometry,
	CylinderGeometry,
	Group,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	PlaneGeometry,
	PointLight,
	Raycaster,
	Vector2,
	type Material,
} from 'three';

import { createStage, type Stage, type View } from '../../lib/three/stage';
import { addGlow, createStudioFloor, dressScene, enableShadows, roundedBox } from '../../lib/three/materials';
import { posterMode } from '../../lib/three/poster';

/**
 * A 20U rack, rendered.
 *
 * The layout is the one it describes: three units of networking at the top,
 * five units of compute, storage and inference below that, eight units of
 * empty rails, and the UPS at the bottom.
 */

export interface RackDevice {
	id: string;
	name: string;
	/** Position in the rack, counted from the top. */
	units: string;
	size: number;
	kind: string;
	detail: string;
	power: string;
}

export const RACK: RackDevice[] = [
	{
		id: 'patch',
		name: 'Patch panel',
		units: 'U1',
		size: 1,
		kind: 'networking',
		detail: 'Every VLAN arrives here and is carried to the switch in one bundle per segment.',
		power: '0 W',
	},
	{
		id: 'switch',
		name: 'Netgear switching',
		units: 'U2',
		size: 1,
		kind: 'networking',
		detail: 'Trunks for each segment, with the access ports that untag them into the right VLAN.',
		power: '32 W',
	},
	{
		id: 'firewall',
		name: 'OPNsense firewall',
		units: 'U3',
		size: 1,
		kind: 'networking',
		detail: 'Gateway, firewall policy, VPN termination and the intrusion prevention rules.',
		power: '18 W',
	},
	{
		id: 'nas',
		name: 'NAS, 50 TB',
		units: 'U4–U5',
		size: 2,
		kind: 'storage',
		detail: 'Twelve bays presented as a self-hosted cloud for sync, photos, backups and media.',
		power: '120 W',
	},
	{
		id: 'proxmox',
		name: 'Proxmox hypervisor',
		units: 'U6',
		size: 1,
		kind: 'compute',
		detail: 'Virtualised compute for the services below, with per-guest resource limits.',
		power: '210 W',
	},
	{
		id: 'ai',
		name: 'Inference node',
		units: 'U7–U8',
		size: 2,
		kind: 'compute',
		detail:
			'A 7800X3D with 96 GB of DDR5, an RTX 5070 Ti and an RTX 5060 Ti for 32 GB of VRAM. llama.cpp serves quantised models here, and inference never leaves the rack.',
		power: '640 W',
	},
	{
		id: 'ups',
		name: 'UPS',
		units: 'U17–U20',
		size: 4,
		kind: 'power',
		detail: 'Double conversion, enough to ride out a cut and shut the rack down in order.',
		power: '40 W',
	},
];

export const RACK_UNITS = 20;

export interface RackHandle {
	onSelect: ((id: string) => void) | null;
	/** Highlight a device by id, from the list or from the scene. */
	select(id: string): void;
	setView(view: View): void;
	render(): void;
	dispose(): void;
}

const U = 0.06;
const WIDTH = 0.52;
const DEPTH = 0.6;
const HEIGHT = RACK_UNITS * U;

const VIEWS: Record<string, View> = {
	front: { azimuth: 0, polar: 1.42, radius: 2.1, target: [0, 0.62, 0] },
	angle: { azimuth: 0.42, polar: 1.4, radius: 2.05, target: [0, 0.6, 0] },
	network: { azimuth: 0.3, polar: 1.3, radius: 1.35, target: [0, 1.08, 0] },
	compute: { azimuth: 0.35, polar: 1.28, radius: 1.5, target: [0, 0.78, 0] },
	power: { azimuth: 0.4, polar: 1.3, radius: 1.5, target: [0, 0.14, 0] },
};

export function createRack(canvas: HTMLCanvasElement): RackHandle | null {
	// The share image is framed at the start, rather than moved to afterwards,
	// so the camera is already in place when the frame is taken.
	const poster = posterMode();

	const stage: Stage | null = createStage(canvas, {
		radius: poster ? 2.45 : 2.55,
		azimuth: poster ? 0.44 : 0.42,
		polar: poster ? 1.32 : 1.38,
		target: poster ? [0, 0.52, 0] : [0, 0.58, 0],
		fov: poster ? 40 : 40,
		background: 0x081426,
	});

	if (!stage) return null;

	const { scene, camera } = stage;
	dressScene(scene, stage.renderer);

	const floor = createStudioFloor(30);
	scene.add(floor);

	// A soft fill from the front, so the faces of the equipment are readable.
	const fill = new PointLight(0xbcd8ff, 6, 6, 2);
	fill.position.set(0, 0.7, 1.6);
	scene.add(fill);

	const frame = new Group();
	scene.add(frame);

	const steel = new MeshStandardMaterial({ color: 0x141c26, roughness: 0.55, metalness: 0.5 });
	const rail = new MeshStandardMaterial({ color: 0x1d2a38, roughness: 0.4, metalness: 0.7 });
	const dark = new MeshStandardMaterial({ color: 0x0a0f16, roughness: 0.85 });
	const face = new MeshStandardMaterial({ color: 0x1a2735, roughness: 0.45, metalness: 0.35 });

	const pickables: Mesh[] = [];

	const add = (
		parent: Group,
		w: number,
		h: number,
		d: number,
		x: number,
		y: number,
		z: number,
		material: Material,
		id?: string,
		rounded = false,
	) => {
		const geometry = rounded ? roundedBox(w, h, d, 0.008) : new BoxGeometry(w, h, d);
		const mesh = new Mesh(geometry, material);
		mesh.position.set(x, y, z);
		parent.add(mesh);
		if (id) {
			mesh.userData.id = id;
			pickables.push(mesh);
		}
		return mesh;
	};

	// Frame: four posts, top and bottom, and the front rails.
	const postHeight = HEIGHT + 0.06;
	for (const x of [-WIDTH / 2, WIDTH / 2]) {
		for (const z of [-DEPTH / 2, DEPTH / 2]) {
			add(frame, 0.035, postHeight, 0.035, x, postHeight / 2, z, steel);
		}
	}

	add(frame, WIDTH + 0.035, 0.03, DEPTH + 0.035, 0, postHeight, 0, steel);
	add(frame, WIDTH + 0.035, 0.03, DEPTH + 0.035, 0, 0.015, 0, steel);

	// Front rails with a mounting strip, and a faint rear panel.
	for (const x of [-WIDTH / 2 + 0.018, WIDTH / 2 - 0.018]) {
		add(frame, 0.028, HEIGHT, 0.02, x, HEIGHT / 2, DEPTH / 2 - 0.012, rail);
	}

	add(frame, WIDTH, HEIGHT, 0.02, 0, HEIGHT / 2, -DEPTH / 2 + 0.01, new MeshStandardMaterial({ color: 0x080c12, roughness: 0.9 }));

	// Equipment, counted down from the top of the rack.
	const leds: { mesh: Mesh; phase: number; speed: number; colour: number }[] = [];

	const yFor = (unitsFromTop: number, size: number) => HEIGHT - (unitsFromTop + size / 2) * U;

	const frontZ = DEPTH / 2 - 0.06;

	const addLeds = (parent: Group, count: number, x0: number, y: number, z: number, colour: number, speed: number, phase = 0) => {
		for (let i = 0; i < count; i++) {
			const led = new Mesh(
				new PlaneGeometry(0.008, 0.006),
				new MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.9 }),
			);
			led.position.set(x0 + i * 0.014, y, z);
			parent.add(led);
			leds.push({ mesh: led, phase, speed, colour });
		}
	};

	// U1: patch panel.
	const patch = new Group();
	patch.position.y = yFor(0, 1);
	frame.add(patch);
	add(patch, WIDTH - 0.06, U - 0.006, 0.42, 0, 0, frontZ - 0.2, face, 'patch', true);
	for (let i = 0; i < 24; i++) {
		add(patch, 0.014, 0.012, 0.012, -0.19 + i * 0.016, 0.012, frontZ - 0.01, dark);
	}

	// U2: switch with port LEDs.
	const switcher = new Group();
	switcher.position.y = yFor(1, 1);
	frame.add(switcher);
	add(switcher, WIDTH - 0.06, U - 0.006, 0.44, 0, 0, frontZ - 0.21, face, 'switch', true);
	for (let i = 0; i < 24; i++) {
		add(switcher, 0.014, 0.014, 0.012, -0.19 + i * 0.016, -0.008, frontZ - 0.02, dark);
	}
	addLeds(switcher, 6, 0.14, -0.008, frontZ + 0.001, 0x6ef2a8, 3.4, 0.3);

	// U3: firewall appliance.
	const firewall = new Group();
	firewall.position.y = yFor(2, 1);
	frame.add(firewall);
	add(firewall, WIDTH - 0.06, U - 0.006, 0.44, 0, 0, frontZ - 0.21, face, 'firewall', true);
	add(firewall, 0.09, 0.026, 0.014, -0.15, 0.008, frontZ - 0.005, dark);
	addLeds(firewall, 3, 0.12, 0.006, frontZ + 0.002, 0x6ea8ff, 1.6, 0.1);

	// U4-U5: NAS with twelve drive bays.
	const nas = new Group();
	nas.position.y = yFor(3, 2);
	frame.add(nas);
	add(nas, WIDTH - 0.05, U * 2 - 0.008, 0.5, 0, 0, frontZ - 0.24, face, 'nas', true);
	for (let bay = 0; bay < 12; bay++) {
		const column = bay % 4;
		const row = Math.floor(bay / 4);
		const x = -0.155 + column * 0.1;
		const y = -0.028 + row * 0.052;
		add(nas, 0.082, 0.04, 0.016, x, y, frontZ - 0.008, dark);
		const led = new Mesh(
			new PlaneGeometry(0.007, 0.005),
			new MeshBasicMaterial({ color: 0x6ea8ff, transparent: true, opacity: 0.85 }),
		);
		led.position.set(x + 0.03, y, frontZ + 0.001);
		nas.add(led);
		leds.push({ mesh: led, phase: bay * 0.4, speed: 1.1 + (bay % 3) * 0.6, colour: 0x6ea8ff });
	}

	// U6: Proxmox host with fans.
	const proxmox = new Group();
	proxmox.position.y = yFor(5, 1);
	frame.add(proxmox);
	add(proxmox, WIDTH - 0.06, U - 0.006, 0.46, 0, 0, frontZ - 0.22, face, 'proxmox', true);
	const fans: Mesh[] = [];
	for (let i = 0; i < 3; i++) {
		const fan = new Mesh(new CylinderGeometry(0.022, 0.022, 0.008, 16), dark);
		fan.rotation.x = Math.PI / 2;
		fan.position.set(-0.13 + i * 0.13, -0.004, frontZ - 0.004);
		proxmox.add(fan);
		fans.push(fan);
	}
	addLeds(proxmox, 4, 0.08, 0.01, frontZ + 0.001, 0x6ef2a8, 2.2, 0.6);

	// U7-U8: the inference node, with a lit vent.
	const ai = new Group();
	ai.position.y = yFor(6, 2);
	frame.add(ai);
	add(ai, WIDTH - 0.05, U * 2 - 0.008, 0.52, 0, 0, frontZ - 0.25, face, 'ai', true);
	add(ai, 0.2, 0.09, 0.02, -0.07, 0.02, frontZ - 0.004, new MeshStandardMaterial({ color: 0x0d1b2a, roughness: 0.4 }));
	for (let i = 0; i < 6; i++) {
		add(ai, 0.19, 0.006, 0.012, -0.07, 0.055 - i * 0.014, frontZ + 0.004, dark);
	}
	addLeds(ai, 3, 0.12, 0.045, frontZ + 0.004, 0x6ea8ff, 1.2, 0.2);
	addGlow(scene, [-0.07, ai.position.y + 0.02, frontZ + 0.05], 0x6ea8ff, 0.5);

	// U17-U20: the UPS.
	const ups = new Group();
	ups.position.y = yFor(16, 4);
	frame.add(ups);
	add(ups, WIDTH - 0.05, U * 4 - 0.008, 0.56, 0, 0, frontZ - 0.27, face, 'ups', true);
	add(ups, 0.13, 0.05, 0.02, -0.13, U * 1.6, frontZ - 0.002, new MeshBasicMaterial({ color: 0x0f2a3a }));
	addLeds(ups, 4, 0.06, U * 1.6, frontZ + 0.012, 0x6ef2a8, 0.9, 0.4);
	addGlow(scene, [0, ups.position.y + U * 1.6, frontZ + 0.05], 0x6ef2a8, 0.6);

	// Cable bundle down the left side of the rack.
	for (let i = 0; i < 5; i++) {
		const cable = new Mesh(new BoxGeometry(0.008, 0.42, 0.008), new MeshStandardMaterial({ color: 0x22303f, roughness: 0.9 }));
		cable.position.set(-WIDTH / 2 + 0.045 + i * 0.012, HEIGHT - 0.12 - i * 0.01, frontZ - 0.16);
		cable.rotation.z = (i - 2) * 0.02;
		frame.add(cable);
	}

	enableShadows(frame);
	floor.castShadow = false;

	// The share image gets a wider view, so the whole cabinet is in frame.
	if (poster) {
		// The share image is the cabinet, not the machine room: the floor is
		// dimmed and the fill light pulled back so the rack reads against the
		// background.
		fill.intensity = 1.7;
		(floor.material as MeshStandardMaterial).color.setHex(0x161f2b);

		stage.renderOnce();
	}

	// A marker that outlines the selected device.
	const marker = new Group();
	const markerMaterial = new MeshBasicMaterial({ color: 0x6ea8ff, transparent: true, opacity: 0.95 });
	const markerBar = (w: number, h: number, x: number, y: number) => {
		const bar = new Mesh(new BoxGeometry(w, h, 0.004), markerMaterial);
		bar.position.set(x, y, frontZ + 0.01);
		marker.add(bar);
	};

	marker.visible = false;
	scene.add(marker);

	const handle: RackHandle = {
		onSelect: null,
		select(id) {
			const device = RACK.find((item) => item.id === id);
			if (!device) {
				marker.visible = false;
				return;
			}

			marker.clear();
			const unitsFromTop = Number(device.units.replace(/[^0-9]/g, '').slice(0, 2)) - 1;
			const height = device.size * U - 0.012;
			const y = yFor(unitsFromTop, device.size);
			const half = (WIDTH - 0.05) / 2;

			markerBar((WIDTH - 0.05) * 2, 0.006, 0, y + height / 2);
			markerBar((WIDTH - 0.05) * 2, 0.006, 0, y - height / 2);
			markerBar(0.006, height, -half, y);
			markerBar(0.006, height, half, y);
			marker.visible = true;
		},
		setView(view) {
			stage.setView(view);
		},
		render() {
			stage.renderOnce();
		},
		dispose() {
			canvas.removeEventListener('pointerdown', onPointerDown);
			canvas.removeEventListener('pointerup', onPointerUp);
			stage.dispose();
		},
	};

	const raycaster = new Raycaster();
	const pointer = new Vector2();
	let downX = 0;
	let downY = 0;

	function onPointerDown(event: PointerEvent) {
		downX = event.clientX;
		downY = event.clientY;
	}

	function onPointerUp(event: PointerEvent) {
		if (Math.hypot(event.clientX - downX, event.clientY - downY) > 6) return;

		const box = canvas.getBoundingClientRect();
		pointer.x = ((event.clientX - box.left) / box.width) * 2 - 1;
		pointer.y = -((event.clientY - box.top) / box.height) * 2 + 1;
		raycaster.setFromCamera(pointer, camera);

		const hit = raycaster.intersectObjects(pickables, false)[0];
		if (hit) handle.onSelect?.(String(hit.object.userData.id));
	}

	canvas.addEventListener('pointerdown', onPointerDown);
	canvas.addEventListener('pointerup', onPointerUp);

	let elapsed = 0;

	stage.onFrame = (dt) => {
		elapsed += dt;

		for (const fan of fans) {
			fan.rotation.y += dt * 9;
		}

		for (const led of leds) {
			const pulse = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * led.speed + led.phase));
			(led.mesh.material as MeshBasicMaterial).opacity = pulse;
		}
	};

	return handle;
}

export { VIEWS };
