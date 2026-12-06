/*
	Showcase band: the entrance animation and the cards that link into the
	showcase.

	No dependencies, and it works with scripting off: the cards are ordinary
	links, the reveal is an enhancement, and everything settles into place if
	the observer never fires.
*/

(function () {
	'use strict';

	var cards = document.querySelectorAll('.showcase-card');

	// Reveal the cards as the band scrolls into view.
	var band = document.querySelector('.showcase-band');

	if (band && 'IntersectionObserver' in window && cards.length) {
		var observer = new IntersectionObserver(
			function (entries) {
				entries.forEach(function (entry) {
					if (!entry.isIntersecting) return;
					observer.unobserve(entry.target);
					entry.target.classList.add('is-visible');
				});
			},
			{ threshold: 0.2 }
		);

		observer.observe(band);
	}

	// A few degrees of tilt towards the pointer. Purely decorative.
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		return;
	}

	Array.prototype.forEach.call(cards, function (card) {
		var link = card.querySelector('a');
		if (!link) return;

		var reset = function () {
			link.style.transform = '';
			link.style.setProperty('--tilt-y', '0deg');
			link.style.setProperty('--tilt-x', '0deg');
		};

		link.addEventListener('pointermove', function (event) {
			var box = link.getBoundingClientRect();
			var x = (event.clientX - box.left) / box.width - 0.5;
			var y = (event.clientY - box.top) / box.height - 0.5;
			link.style.setProperty('--tilt-y', (x * 3).toFixed(2) + 'deg');
			link.style.setProperty('--tilt-x', (-y * 2.5).toFixed(2) + 'deg');
		});

		link.addEventListener('pointerleave', reset);
	});
})();
