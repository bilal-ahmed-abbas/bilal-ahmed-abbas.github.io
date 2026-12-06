/**
 * Runs after `astro build` and writes `dist/build-report.json`.
 *
 * The Build exhibit fetches that file, so the sizes shown on the page are the
 * sizes of the build that produced it rather than numbers typed in by hand.
 */

import { readdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const budgets = JSON.parse(await readFile(join(root, 'src/data/budgets.json'), 'utf8'));

const BASE = process.env.SHOWCASE_BASE ?? '/showcase';

async function walk(directory) {
	const entries = await readdir(directory, { withFileTypes: true });
	const files = [];

	for (const entry of entries) {
		const full = join(directory, entry.name);
		if (entry.isDirectory()) {
			files.push(...(await walk(full)));
		} else {
			files.push(full);
		}
	}

	return files;
}

const files = await walk(dist);
const sizes = new Map();

for (const file of files) {
	const contents = await readFile(file);
	sizes.set(relative(dist, file).split(sep).join('/'), {
		bytes: contents.byteLength,
		gzip: gzipSync(contents, { level: 9 }).byteLength,
	});
}

const assetPattern = /(?:src|href)="([^"]+\.(?:js|css))"/g;
const pages = [];
const referenced = new Set();

for (const [file, size] of sizes) {
	if (!file.endsWith('.html')) continue;

	const html = await readFile(join(dist, file), 'utf8');
	const assets = [];
	const seen = new Set();

	for (const match of html.matchAll(assetPattern)) {
		const href = match[1];
		// Output URLs carry the site base; the size map is keyed by path in dist.
		const key = href
			.replace(/^\.\//, '')
			.replace(BASE, '')
			.replace(/^\/+/, '');
		if (seen.has(key)) continue;
		seen.add(key);

		const assetSize = sizes.get(key);
		if (!assetSize) continue;

		assets.push({ file: key, ...assetSize });
		referenced.add(key);
	}

	const path = file === 'index.html' ? `${BASE}/` : `${BASE}/${file.replace(/index\.html$/, '')}`;
	const totalBytes = size.bytes + assets.reduce((sum, asset) => sum + asset.bytes, 0);
	const totalGzip = size.gzip + assets.reduce((sum, asset) => sum + asset.gzip, 0);

	pages.push({ path, html: size.bytes, htmlGzip: size.gzip, assets, totalBytes, totalGzip });
}

pages.sort((a, b) => a.path.localeCompare(b.path));

const chunks = [...sizes.entries()]
	.filter(([file]) => /^_astro\/.+\.(js|css)$/.test(file))
	.map(([file, size]) => ({ file, ...size }))
	.sort((a, b) => b.gzip - a.gzip);

const report = {
	generatedAt: new Date().toISOString(),
	base: BASE,
	budgets,
	pages,
	chunks,
	totals: {
		pages: pages.length,
		htmlGzipMax: Math.max(0, ...pages.map((page) => page.htmlGzip)),
		pageGzipMax: Math.max(0, ...pages.map((page) => page.totalGzip)),
		jsGzipMax: Math.max(0, ...chunks.filter((chunk) => chunk.file.endsWith('.js')).map((chunk) => chunk.gzip)),
	},
};

await writeFile(join(dist, 'build-report.json'), `${JSON.stringify(report, null, 2)}\n`);

const overBudget = pages.filter((page) => page.htmlGzip > budgets.htmlGzip);

console.log(
	`build-report: ${report.totals.pages} pages, largest page ${(report.totals.pageGzipMax / 1024).toFixed(1)} KB gzipped, ` +
		`largest script ${(report.totals.jsGzipMax / 1024).toFixed(1)} KB gzipped`,
);

if (overBudget.length > 0) {
	console.warn(
		`build-report: ${overBudget.length} page(s) over the ${(budgets.htmlGzip / 1024).toFixed(0)} KB HTML budget: ` +
			overBudget.map((page) => page.path).join(', '),
	);
}
