const toggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
const list = document.querySelector<HTMLElement>('[data-nav-list]');

if (toggle && list) {
	const isOpen = () => list.dataset.open === 'true';

	const setOpen = (open: boolean) => {
		list.dataset.open = String(open);
		toggle.setAttribute('aria-expanded', String(open));
		toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
	};

	toggle.addEventListener('click', () => setOpen(!isOpen()));

	document.addEventListener('keydown', (event) => {
		if (event.key === 'Escape' && isOpen()) {
			setOpen(false);
			toggle.focus();
		}
	});

	document.addEventListener('click', (event) => {
		const target = event.target as Node;
		if (isOpen() && !list.contains(target) && !toggle.contains(target)) {
			setOpen(false);
		}
	});

	list.addEventListener('click', (event) => {
		if ((event.target as HTMLElement).closest('a')) {
			setOpen(false);
		}
	});

	// Leaving the mobile breakpoint should never leave a hidden menu behind.
	const wide = window.matchMedia('(min-width: 48rem)');
	wide.addEventListener('change', (event) => {
		if (event.matches) {
			setOpen(false);
		}
	});
}

export {};
