/**
 * Role lens for the skills matrix.
 *
 * The page is complete without this script: every group is visible and the
 * buttons are simply inert. With it, the buttons filter the groups and a live
 * region announces the result.
 */

const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-lens]'));
const groups = Array.from(document.querySelectorAll<HTMLElement>('[data-lenses]'));
const statusEl = document.querySelector<HTMLElement>('[data-lens-status]');

if (buttons.length > 0 && groups.length > 0) {
	const apply = (lens: string) => {
		let shown = 0;

		for (const group of groups) {
			const lenses = (group.dataset.lenses ?? '').split(',');
			const visible = lens === 'all' || lenses.includes(lens);
			group.hidden = !visible;
			if (visible) {
				shown++;
			}
		}

		for (const button of buttons) {
			button.setAttribute('aria-pressed', String(button.dataset.lens === lens));
		}

		if (statusEl) {
			const label = buttons.find((button) => button.dataset.lens === lens)?.textContent?.trim() ?? lens;
			statusEl.textContent =
				lens === 'all'
					? `Showing all ${shown} areas.`
					: `Showing ${shown} of ${groups.length} areas for ${label}.`;
		}
	};

	for (const button of buttons) {
		button.addEventListener('click', () => apply(button.dataset.lens ?? 'all'));
	}
}

export {};
