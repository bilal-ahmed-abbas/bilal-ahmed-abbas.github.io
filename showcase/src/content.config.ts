import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

/**
 * Case studies are content, not code, so the facts live in Markdown with a
 * validated frontmatter shape.
 *
 * Every number carries its own status. `draft` items render with a visible
 * marker and never read as fact, which is what stops an unverified metric
 * from reaching a recruiter's screen.
 */
const caseStudies = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/case-studies' }),
	schema: z.object({
		title: z.string(),
		org: z.string(),
		role: z.string(),
		period: z.string(),
		/** Sort order on the index. */
		order: z.number(),
		summary: z.string(),
		skills: z.array(z.string()),
		/** Exhibit slugs that demonstrate the same techniques. */
		exhibits: z.array(z.string()).default([]),
		evidence: z
			.array(
				z.object({
					label: z.string(),
					value: z.string(),
					/** Where the value came from. */
					source: z.string().optional(),
				}),
			)
			.default([]),
		links: z
			.array(
				z.object({
					label: z.string(),
					href: z.string().url(),
				}),
			)
			.default([]),
		/** Public screenshots, added when they are available. */
		visuals: z.array(z.string()).default([]),
	}),
});

export const collections = { caseStudies };
