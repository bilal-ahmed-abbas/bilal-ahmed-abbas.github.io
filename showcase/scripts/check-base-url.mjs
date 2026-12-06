/**
 * Fails the build if the output contains a root-absolute URL that does not
 * start with the site base.
 *
 * The site is served from `/showcase/`, so `href="/assets/x.css"` would 404.
 * Components use `url()` from `src/lib/urls.ts`; this catches anything that
 * slipped past that, including links written inside Markdown content.
 */

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const BASE = process.env.SHOWCASE_BASE ?? '/showcase';

const pattern = /(?:href|src|content|action)="(\/[^"#?]*)/g;
const problems = [];

async function walk(directory) {
	const entries = await readdir(directory, { withFileTypes: true });

	for (const entry of entries) {
		const full = join(directory, entry.name);

		if (entry.isDirectory()) {
			await walk(full);
			continue;
		}

		if (!entry.name.endsWith('.html')) continue;

		const html = await readFile(full, 'utf8');
		const name = relative(dist, full).split(sep).join('/');

		for (const match of html.matchAll(pattern)) {
			const value = match[1];
			// Protocol-relative and base-prefixed URLs are fine.
			if (value.startsWith('//') || value === BASE || value.startsWith(`${BASE}/`)) continue;
			problems.push(`${name}: ${value}`);
		}
	}
}

await walk(dist);

if (problems.length > 0) {
	console.error(`Root-absolute URLs without the ${BASE} prefix:\n${problems.map((item) => `  ${item}`).join('\n')}`);
	process.exit(1);
}

console.log(`check-base-url: no root-absolute URLs outside ${BASE}`);
