import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Served from https://bilal-ahmed-abbas.github.io/showcase/ as a GitHub Pages
// project site, so every internal URL has to be built with `base` in mind.
// Components must never write a leading-slash path by hand.
export default defineConfig({
	site: 'https://bilal-ahmed-abbas.github.io',
	base: '/showcase',
	output: 'static',
	compressHTML: true,
	integrations: [sitemap()],
	build: {
		// The whole stylesheet is small enough that inlining it removes a
		// render-blocking request from the critical path.
		inlineStylesheets: 'always',
	},
	vite: {
		build: {
			target: 'es2022',
		},
	},
});
