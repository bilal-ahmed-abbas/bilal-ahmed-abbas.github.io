/**
 * Private cloud page: the rack scene, the inventory list and the camera
 * views. The scene owns the rendering; this file wires it to the page.
 */

import { createRack, RACK, VIEWS } from './rack';
import { markPosterReady, posterMode } from '../../lib/three/poster';

const canvas = document.querySelector<HTMLCanvasElement>('[data-rack-canvas]');
const nameEl = document.querySelector<HTMLElement>('[data-device-name]');
const detailEl = document.querySelector<HTMLElement>('[data-device-detail]');
const unitsEl = document.querySelector<HTMLElement>('[data-device-units]');
const kindEl = document.querySelector<HTMLElement>('[data-device-kind]');
const powerEl = document.querySelector<HTMLElement>('[data-device-power]');
const rows = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-device]'));
const viewButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-rack-view]'));

if (posterMode()) {
	// The scene paints its own poster frame as soon as it is built.
	markPosterReady();
}

const show = (id: string) => {
	const device = RACK.find((item) => item.id === id);
	if (!device) return;

	if (nameEl) nameEl.textContent = device.name;
	if (detailEl) detailEl.textContent = device.detail;
	if (unitsEl) unitsEl.textContent = device.units;
	if (kindEl) kindEl.textContent = device.kind;
	if (powerEl) powerEl.textContent = device.power;

	for (const row of rows) {
		row.setAttribute('aria-pressed', String(row.dataset.device === id));
	}
};

if (canvas) {
	const rack = createRack(canvas);

	if (!rack) {
		canvas.hidden = true;
	} else {
		rack.onSelect = (id) => show(id);

		for (const button of viewButtons) {
			button.addEventListener('click', () => {
				const view = VIEWS[button.dataset.rackView ?? 'angle'];
				if (view) rack.setView(view);
				for (const other of viewButtons) {
					other.setAttribute('aria-pressed', String(other === button));
				}
			});
		}

		for (const row of rows) {
			row.addEventListener('click', () => {
				const id = row.dataset.device;
				if (!id) return;
				rack.select(id);
				show(id);
			});
		}
	}
}
