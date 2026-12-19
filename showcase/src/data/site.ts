/** Site-wide constants. Keep the repo URL in step with the real repository. */

export const SITE = {
	name: 'Bilal Ahmed Abbas — Showcase',
	shortName: 'Showcase',
	/** The showcase lives inside the main portfolio repository. */
	repo: 'https://github.com/bilal-ahmed-abbas/bilal-ahmed-abbas.github.io',
	mainSite: 'https://bilal-ahmed-abbas.github.io/',
	linkedIn: 'https://www.linkedin.com/in/bilalahmedabbas/',
	github: 'https://github.com/bilibilal1',
	email: 'bilibilal@proton.me',
	agvRepo: 'https://github.com/bilibilal1/AGV',
} as const;

export function sourceUrl(pathInRepo: string): string {
	return `${SITE.repo}/blob/main/showcase/${pathInRepo.replace(/^\/+/, '')}`;
}
