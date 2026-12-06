/**
 * The hardware section of the AI exhibit: the machine the models run on.
 */

import { PLATFORM } from './data';

/* The platform, in the same panel. */
const platform = document.querySelector<HTMLElement>('[data-platform]');

if (platform) {
	platform.innerHTML = '';

	const rows: [string, string][] = [
		['Processor', PLATFORM.cpu],
		['Memory', PLATFORM.ram],
		['Motherboard', PLATFORM.motherboard],
	];

	for (const [label, value] of rows) {
		const row = document.createElement('div');
		const term = document.createElement('dt');
		term.textContent = label;
		const detail = document.createElement('dd');
		detail.textContent = value;
		row.append(term, detail);
		platform.append(row);
	}
}
