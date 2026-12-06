/**
 * Share images.
 *
 * LinkedIn, Slack and every other preview that reads Open Graph need an image.
 * Each page points at its own still; anything without one gets the general
 * image of the site.
 */

export const OG_DEFAULT = 'og/showcase.png';

const BY_PATH: [string, string][] = [
	['exhibits/agv/', 'og/agv.png'],
	['exhibits/ai/', 'og/ai.png'],
	['exhibits/infra/', 'og/infra.png'],
	['case-studies/agv/', 'og/agv.png'],
];

export function ogImageFor(path: string): string {
	for (const [needle, image] of BY_PATH) {
		if (path.includes(needle)) return image;
	}
	return OG_DEFAULT;
}
