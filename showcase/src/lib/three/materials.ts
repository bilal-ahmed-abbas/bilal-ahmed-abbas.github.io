/**
 * Shared materials and textures for the 3D exhibits.
 *
 * The scenes are lit like a product shot rather than a default Three.js demo:
 * a procedural environment for reflections, one soft key light with shadows,
 * a pool of light on the floor, and additive glows around anything emissive.
 * All of it is generated at runtime, so there are no image files to download.
 */

import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
	AdditiveBlending,
	CanvasTexture,
	EquirectangularReflectionMapping,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	PMREMGenerator,
	Sprite,
	SpriteMaterial,
	type BufferGeometry,
	type Object3D,
	type Scene,
	type Texture,
	type WebGLRenderer,
} from 'three';

/**
 * A box with rounded edges, so light catches the bevels instead of a hard
 * corner. Cheap: a few extra triangles, and it makes everything built from
 * boxes look like a product rather than a prototype.
 */
export function roundedBox(width: number, height: number, depth: number, radius = 0.02): BufferGeometry {
	return new RoundedBoxGeometry(width, height, depth, 2, Math.min(radius, Math.min(width, height, depth) / 2.2));
}

/** A soft, dark studio environment with a warm key and a cool fill. */
export function createEnvironment(renderer: WebGLRenderer): Texture | null {
	const size = 256;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size / 2;

	const context = canvas.getContext('2d');
	if (!context) return null;

	const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
	gradient.addColorStop(0, '#1b3350');
	gradient.addColorStop(0.45, '#0b1a2e');
	gradient.addColorStop(1, '#050d1a');
	context.fillStyle = gradient;
	context.fillRect(0, 0, canvas.width, canvas.height);

	// Key light, a cool rim, and a warm bounce.
	const key = context.createRadialGradient(size * 0.28, canvas.height * 0.22, 4, size * 0.28, canvas.height * 0.22, size * 0.28);
	key.addColorStop(0, '#ffffff');
	key.addColorStop(1, 'rgba(255,255,255,0)');
	context.fillStyle = key;
	context.fillRect(0, 0, size, canvas.height);

	const rim = context.createRadialGradient(size * 0.74, canvas.height * 0.35, 4, size * 0.74, canvas.height * 0.35, size * 0.3);
	rim.addColorStop(0, 'rgba(110,168,255,0.9)');
	rim.addColorStop(1, 'rgba(110,168,255,0)');
	context.fillStyle = rim;
	context.fillRect(0, 0, size, canvas.height);

	const warm = context.createRadialGradient(size * 0.5, canvas.height * 0.62, 4, size * 0.5, canvas.height * 0.62, size * 0.34);
	warm.addColorStop(0, 'rgba(255,214,170,0.35)');
	warm.addColorStop(1, 'rgba(255,214,170,0)');
	context.fillStyle = warm;
	context.fillRect(0, 0, size, canvas.height);

	const texture = new CanvasTexture(canvas);
	texture.mapping = EquirectangularReflectionMapping;
	texture.needsUpdate = true;

	const pmrem = new PMREMGenerator(renderer);
	const environment = pmrem.fromEquirectangular(texture).texture;
	pmrem.dispose();
	texture.dispose();

	return environment;
}

/** A pool of light on the floor, so the ground is not a flat sheet of colour. */
export function createFloorTexture(): CanvasTexture {
	const size = 512;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;

	const context = canvas.getContext('2d');
	if (!context) throw new Error('A 2D context is required for the floor texture');

	context.fillStyle = '#081426';
	context.fillRect(0, 0, size, size);

	const pool = context.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.52);
	pool.addColorStop(0, 'rgba(110,168,255,0.10)');
	pool.addColorStop(0.45, 'rgba(60,110,180,0.04)');
	pool.addColorStop(1, 'rgba(8,20,38,0)');
	context.fillStyle = pool;
	context.fillRect(0, 0, size, size);

	const texture = new CanvasTexture(canvas);
	texture.needsUpdate = true;
	return texture;
}

/** An additive glow used to make emissive objects read as light sources. */
export function createGlow(colour: number, size = 1.6): Sprite {
	const canvas = document.createElement('canvas');
	canvas.width = 128;
	canvas.height = 128;

	const context = canvas.getContext('2d');
	if (context) {
		const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
		const hex = `#${colour.toString(16).padStart(6, '0')}`;
		gradient.addColorStop(0, `${hex}cc`);
		gradient.addColorStop(0.35, `${hex}44`);
		gradient.addColorStop(1, `${hex}00`);
		context.fillStyle = gradient;
		context.fillRect(0, 0, 128, 128);
	}

	const texture = new CanvasTexture(canvas);
	const material = new SpriteMaterial({
		map: texture,
		transparent: true,
		depthWrite: false,
		blending: AdditiveBlending,
	});

	const sprite = new Sprite(material);
	sprite.scale.set(size, size, 1);
	return sprite;
}

/** A glassy material for screens, drives and translucent surfaces. */
export function createGlass(colour = 0x9fd0ff, opacity = 0.28): MeshStandardMaterial {
	return new MeshStandardMaterial({
		color: colour,
		transparent: true,
		opacity,
		roughness: 0.08,
		metalness: 0.1,
		emissive: colour,
		emissiveIntensity: 0.12,
	});
}

/** A floor that receives shadows and shows the pool of light. */
export function createStudioFloor(size = 13): Mesh {
	const material = new MeshStandardMaterial({
		map: createFloorTexture(),
		roughness: 0.55,
		metalness: 0.15,
	});
	const floor = new Mesh(new PlaneGeometry(size, size), material);
	floor.rotation.x = -Math.PI / 2;
	floor.receiveShadow = true;
	return floor;
}

/** Applies the environment and shadow settings to a scene. */
export function dressScene(scene: Scene, renderer: WebGLRenderer): void {
	const environment = createEnvironment(renderer);
	if (environment) {
		scene.environment = environment;
		scene.environmentIntensity = 0.55;
	}
	renderer.shadowMap.enabled = true;
}

/** Makes every mesh in a tree cast a shadow. */
export function enableShadows(root: Object3D): void {
	root.traverse((object) => {
		const mesh = object as Mesh;
		if (mesh.isMesh) mesh.castShadow = true;
	});
}

/** Adds an additive glow at a point in a scene. */
export function addGlow(scene: Scene, position: [number, number, number], colour: number, size = 1.6): Sprite {
	const glow = createGlow(colour, size);
	glow.position.set(...position);
	scene.add(glow);
	return glow;
}
