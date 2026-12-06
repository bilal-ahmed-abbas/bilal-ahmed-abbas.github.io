/** Site-wide constants. Keep the repo URL in step with the real repository. */

export const SITE = {
	name: 'Bilal Ahmed Abbas — Showcase',
	shortName: 'Showcase',
	/** Change this if the repository is not named `showcase`. */
	repo: 'https://github.com/bilal-ahmed-abbas/showcase',
	mainSite: 'https://bilal-ahmed-abbas.github.io/',
	linkedIn: 'https://www.linkedin.com/in/bilalahmedabbas/',
	github: 'https://github.com/bilibilal1',
	email: 'bilibilal@proton.me',
	agvRepo: 'https://github.com/bilibilal1/AGV',
} as const;

export function sourceUrl(pathInRepo: string): string {
	return `${SITE.repo}/blob/main/${pathInRepo.replace(/^\/+/, '')}`;
}
