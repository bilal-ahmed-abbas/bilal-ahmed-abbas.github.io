/**
 * Reveals elements as they scroll into view.
 *
 * The CSS handles most of it with scroll-driven animations where the browser
 * supports them. This adds the class for the browsers that do not, and it is
 * the only thing that runs, so a page without script still shows its content.
 */

const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));

if (targets.length > 0) {
	if (!('IntersectionObserver' in window)) {
		for (const target of targets) target.dataset.visible = 'true';
	} else {
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						(entry.target as HTMLElement).dataset.visible = 'true';
						observer.unobserve(entry.target);
					}
				}
			},
			{ threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
		);

		for (const target of targets) observer.observe(target);
	}
}
