/*
	nav.js - accessible mobile navigation for the site chrome.

	The Stellar template hides #nav entirely below 736px, which left phone
	visitors with no way to reach any section. This script drives the
	.nav-toggle button that custom.css reveals at that breakpoint.

	Requirements it satisfies:
	- aria-expanded reflects the menu state
	- Escape closes the menu and returns focus to the toggle
	- clicking outside the menu closes it
	- activating a link inside the menu closes it
*/

(function () {
	'use strict';

	// Safety net. The Stellar template hides the header with
	// body.is-preload and relies on its own jQuery load handler to remove it.
	// This file is plain JavaScript with no dependencies, so it can guarantee
	// the content is revealed even if jQuery never loads.
	window.addEventListener('load', function () {
		document.body.classList.remove('is-preload');
	});

	var nav = document.getElementById('nav');
	var toggle = document.getElementById('nav-toggle');

	if (!nav || !toggle) {
		return;
	}

	function setOpen(open) {
		nav.classList.toggle('open', open);
		toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
		toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
	}

	function isOpen() {
		return nav.classList.contains('open');
	}

	toggle.addEventListener('click', function () {
		setOpen(!isOpen());
	});

	// Escape closes the menu and hands focus back to the control that opened it.
	document.addEventListener('keydown', function (event) {
		if (event.key === 'Escape' && isOpen()) {
			setOpen(false);
			toggle.focus();
		}
	});

	// A click anywhere outside the nav dismisses the menu.
	document.addEventListener('click', function (event) {
		if (!isOpen() || nav.contains(event.target)) {
			return;
		}

		setOpen(false);
	});

	// Following a link inside the menu should never leave it hanging open.
	nav.addEventListener('click', function (event) {
		var target = event.target;

		if (target && target.closest && target.closest('a')) {
			setOpen(false);
		}
	});
})();
