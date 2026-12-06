/**
 * Every internal link goes through here.
 *
 * The site is served from a sub-path (`/showcase/`), so a hand-written
 * leading-slash href would 404. `url()` is the only sanctioned way to build an
 * internal URL, and `scripts/check-base-url.mjs` fails the build if a raw
 * root-absolute path appears in the output.
 */

const raw = import.meta.env.BASE_URL;

/** Base path without a trailing slash, e.g. `/showcase`. */
export const base = raw.endsWith('/') ? raw.slice(0, -1) : raw;

/** Build an internal URL from a path relative to the site base. */
export function url(path = ''): string {
	const clean = path.replace(/^\/+/, '');
	return clean ? `${base}/${clean}` : `${base}/`;
}

/** Absolute URL for canonical links and metadata. */
export function absolute(path = '', site: URL | string | undefined = 'https://bilal-ahmed-abbas.github.io'): string {
	return new URL(url(path), site).href;
}
