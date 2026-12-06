/**
 * Poster mode.
 *
 * The exhibit pages can be loaded with `?poster=1`, which strips the page back
 * to the artwork on its own: no navigation, no panels, no buttons. That gives
 * the capture script a clean canvas to photograph for the share images, and it
 * gives the site a repeatable frame for anyone who wants to grab a still.
 */

export function posterMode(): boolean {
	if (typeof location === 'undefined') return false;
	return new URLSearchParams(location.search).get('poster') === '1';
}

/** Tells the capture script the frame is ready to be photographed. */
export function markPosterReady(): void {
	document.documentElement.dataset.posterReady = 'true';
}
