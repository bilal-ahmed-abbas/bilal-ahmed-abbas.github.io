/**
 * Fails if the built output contains comments.
 *
 * Astro's `compressHTML` strips HTML comments and the bundler strips comments
 * from JavaScript and CSS, so this should always pass. It is here because
 * "no comments in the output" is a promise worth checking rather than
 * assuming, and because a future plugin could easily put one back.
 */

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');

const problems = [];

async function walk(directory) {
	const entries = await readdir(directory, { withFileTypes: true });

	for (const entry of entries) {
		const full = join(directory, entry.name);

		if (entry.isDirectory()) {
			await walk(full);
			continue;
		}

		const name = relative(dist, full).split(sep).join('/');
		const contents = await readFile(full, 'utf8');

		if (name.endsWith('.html')) {
			const match = contents.match(/<!--[\s\S]*?-->/);
			if (match) problems.push(`${name}: HTML comment ${match[0].slice(0, 60)}`);
		}

		if (name.endsWith('.js') || name.endsWith('.css')) {
			const match = contents.match(/\/\*[\s\S]*?\*\//);
			if (match) problems.push(`${name}: block comment ${match[0].slice(0, 60)}`);
		}
	}
}

await walk(dist);

if (problems.length > 0) {
	console.error(`Comments found in the build output:\n${problems.map((item) => `  ${item}`).join('\n')}`);
	process.exit(1);
}

console.log('check-comments: the build output has no comments');
