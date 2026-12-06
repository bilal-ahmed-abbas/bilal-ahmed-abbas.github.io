/**
 * Exhibit catalogue. The order here is the order shown on the homepage and the
 * exhibits index.
 *
 * `source` is a path inside this repository, so the "Source" link on each
 * exhibit page points at the code the visitor is looking at.
 */

export interface ExhibitMeta {
	slug: string;
	/** Short label used in navigation and cards. */
	navLabel: string;
	title: string;
	/** One sentence: what this exhibit proves to a hiring manager. */
	claim: string;
	summary: string;
	stack: string[];
	/** Path inside this repository. */
	source: string;
	/** Case study slugs this exhibit draws on. */
	caseStudies: string[];
}

export const exhibits: ExhibitMeta[] = [
	{
		slug: 'agv',
		navLabel: 'AGV',
		title: 'The AGV, rebuilt in WebGL',
		claim:
			'A real neural network from my final-year project, ported line for line and trained live in the browser, driving a 3D model of the vehicle it was written for.',
		summary:
			'A Three.js scene, an exact port of the Arduino firmware’s network, and a live training run you can watch and then drive.',
		stack: ['Three.js', 'WebGL', 'TypeScript', 'SVG', 'Web Workers'],
		source: 'src/exhibits/agv/',
		caseStudies: ['agv'],
	},
	{
		slug: 'ai',
		navLabel: 'AI',
		title: 'Models I run, and models I train',
		claim:
			'A quantised instruct model and an embedding model served on hardware I own, a network written from scratch for a final-year project, and the rules around all of them.',
		summary:
			'A console that asks its questions as you scroll and answers on the same screen: what runs, what was trained, and where it lands at work.',
		stack: ['llama.cpp', 'Quantisation', 'TypeScript', 'Evaluation', 'Console UI'],
		source: 'src/exhibits/ai/',
		caseStudies: ['ai-systems'],
	},
	{
		slug: 'infra',
		navLabel: 'Private cloud',
		title: 'A private cloud, operated end to end',
		claim:
			'Virtualised compute, a segmented network with intrusion prevention, 50 TB of storage presented as a self-hosted cloud, and a local LLM. One platform, designed, secured and monitored by me.',
		summary:
			'Six VLANs around a firewall, with traffic that has to cross it. Change a rule, switch prevention off, connect the VPN, stop a VM or fill the storage and watch what happens.',
		stack: ['Three.js', 'WebGL', 'TypeScript', 'State machines', 'Accessibility'],
		source: 'src/exhibits/infra/',
		caseStudies: ['private-cloud'],
	},
];

export function exhibitBySlug(slug: string): ExhibitMeta | undefined {
	return exhibits.find((exhibit) => exhibit.slug === slug);
}
