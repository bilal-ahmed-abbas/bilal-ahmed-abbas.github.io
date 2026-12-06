/**
 * Skills matrix: what I can do, and where on this site the evidence is.
 *
 * Every row points at something a visitor can actually look at. Rows whose
 * evidence is a case study still marked `draft` are labelled as such by the
 * page, so nothing here overstates what has been checked.
 */

export interface Evidence {
	label: string;
	/** Path relative to the site base. */
	path: string;
	kind: 'exhibit' | 'case-study' | 'page';
}

export interface Skill {
	name: string;
	detail: string;
	evidence: Evidence[];
}

export interface SkillGroup {
	id: string;
	title: string;
	summary: string;
	/** Role lenses this group belongs to. */
	lenses: string[];
	skills: Skill[];
}

export const LENSES = [
	{ id: 'all', label: 'Everything' },
	{ id: 'frontend', label: 'Front-end' },
	{ id: 'fullstack', label: 'Full-stack' },
	{ id: 'platform', label: 'Platform' },
] as const;

const agv: Evidence = { label: 'The AGV, rebuilt in WebGL', path: 'exhibits/agv/', kind: 'exhibit' };
const colophon: Evidence = { label: 'How this site is built', path: 'colophon/', kind: 'page' };
const agvCase: Evidence = { label: 'AGV final-year project', path: 'case-studies/agv/', kind: 'case-study' };
const infra: Evidence = { label: 'A private cloud, operated end to end', path: 'exhibits/infra/', kind: 'exhibit' };
const ai: Evidence = { label: 'Models I run, and models I train', path: 'exhibits/ai/', kind: 'exhibit' };

export const skillGroups: SkillGroup[] = [
	{
		id: 'graphics',
		title: '3D and graphics on the web',
		summary: 'WebGL scenes built in code, loaded on demand, cheap enough for a phone, and usable without a pointer.',
		lenses: ['frontend', 'fullstack'],
			skills: [
			{
				name: 'Three.js scene construction',
				detail: 'Procedural geometry, lighting and materials with no textures or model files, so a scene costs kilobytes rather than megabytes.',
				evidence: [agv, infra],
			},
			{
				name: 'Rendering budgets on mobile',
				detail: 'Capped device pixel ratio, render loops that stop off-screen and when the tab is hidden, and line geometry instead of meshes where it is enough.',
				evidence: [agv, infra],
			},
			{
				name: 'Interaction in a scene',
				detail: 'Camera orbit by drag and by keyboard, pointer picking with a movement threshold, and selection that stays in step with the DOM controls.',
				evidence: [infra, agv],
			},
			{
				name: 'Graceful fallback',
				detail: 'A static panel and working controls when WebGL is unavailable, and step-by-step motion when reduced motion is set.',
				evidence: [agv, infra],
			},
		],
	},
	{
		id: 'interaction',
		title: 'Interaction and motion',
		summary: 'Motion and state used to explain what the system is doing, with a reduced-motion path designed in rather than added afterwards.',
		lenses: ['frontend'],
			skills: [
			{
				name: 'Simulation as an interface',
				detail: 'A pipeline and a network modelled as state machines, so a visitor can change a threshold and watch the consequences rather than read about them.',
				evidence: [ai],
			},
			{
				name: 'Reduced-motion design',
				detail: 'Every scene advances in steps instead of animating, and nothing depends on continuous movement to be understood.',
				evidence: [agv, ai, infra],
			},
			{
				name: 'Live data without noise',
				detail: 'Counters and logs update as a scene runs, while announcements are limited to the events a person actually needs to hear.',
				evidence: [colophon],
			},
		],
	},
	{
		id: 'platform',
		title: 'HTML, accessibility and the web platform',
		summary: 'Semantic markup and native elements first, so keyboard support and screen-reader semantics come from the platform rather than from script.',
		lenses: ['frontend', 'platform'],
			skills: [
			{
				name: 'Semantic structure and ARIA',
				detail: 'Landmarks, heading order, live regions and disclosure patterns used only where HTML has no answer.',
				evidence: [infra],
			},
			{
				name: 'Keyboard-first controls',
				detail: 'Every action in every exhibit is a real button, slider or input, so nothing is reachable only by clicking a canvas.',
				evidence: [colophon, agv],
			},
			{
				name: 'WCAG 2.2 in practice',
				detail: 'Contrast, target size, reflow to 320px, keyboard paths and reduced motion, with automated checks on every build.',
				evidence: [colophon],
			},
			{
				name: 'GDPR-aware front-end work',
				detail: 'No third-party requests, cookies or analytics on this site, and consent and data-minimisation patterns in client work.',
				evidence: [colophon],
			},
		],
	},
	{
		id: 'javascript',
		title: 'JavaScript and TypeScript',
		summary: 'Application code without a framework, written to be small, cancellable and easy to delete.',
		lenses: ['frontend', 'fullstack'],
			skills: [
			{
				name: 'Numerical code you can trust',
				detail: 'A faithful port of an embedded neural network, covered by unit tests that pin the behaviour the page describes.',
				evidence: [agv, agvCase],
			},
			{
				name: 'API integration and failure design',
				detail: 'Integrating third-party APIs into CMS platforms, with timeouts, breakers and fallbacks designed for rather than discovered.',
				evidence: [infra],
			},
			{
				name: 'TypeScript in the browser',
				detail: 'Strict types across the network port, the scenes and the UI, checked on every build.',
				evidence: [colophon, agv],
			},
		],
	},
	{
		id: 'css',
		title: 'CSS and layout',
		summary: 'A small token system and modern layout primitives, written so the cascade is predictable and the page holds up from 320px upwards.',
		lenses: ['frontend'],
			skills: [
			{
				name: 'Design tokens and theming',
				detail: 'Custom properties as the single source of truth for colour, type and spacing, with theming derived from them.',
				evidence: [colophon, infra],
			},
			{
				name: 'Responsive layout that holds',
				detail: 'Fluid type and spacing, grid tracks that cannot blow out past the viewport, and reflow verified at 320px.',
				evidence: [colophon, infra],
			},
			{
				name: 'Cascade layers',
				detail: '@layer used to make override order explicit instead of relying on specificity battles.',
				evidence: [colophon],
			},
		],
	},
	{
		id: 'delivery',
		title: 'Build, performance and quality',
		summary: 'A static pipeline with budgets and automated checks, so regressions are caught by the build rather than by a visitor.',
		lenses: ['frontend', 'fullstack', 'platform'],
			skills: [
			{
				name: 'Static site architecture',
				detail: 'Astro with zero JavaScript by default, and heavy libraries split into chunks that load only when an exhibit needs them.',
				evidence: [colophon, agv],
			},
			{
				name: 'Performance budgets',
				detail: 'Byte budgets per page and per chunk, measured from the build itself and asserted in CI.',
				evidence: [colophon],
			},
			{
				name: 'Automated accessibility checks',
				detail: 'HTML validation, a base-path check and a comment check, all run on every build.',
				evidence: [colophon],
			},
			{
				name: 'CI and deployment',
				detail: 'GitHub Actions building, testing, validating and deploying to GitHub Pages.',
				evidence: [colophon],
			},
			{
				name: 'Progressive enhancement',
				detail: 'Content and controls usable without JavaScript, with script adding behaviour rather than enabling the page.',
				evidence: [ai],
			},
		],
	},
	{
		id: 'infrastructure',
		title: 'Infrastructure and networking',
		summary: 'A private cloud on my own hardware: virtualised compute, segmented networking, security, storage, remote access and local inference, designed and operated end to end.',
		lenses: ['platform', 'fullstack'],
			skills: [
			{
				name: 'Virtualisation',
				detail: 'Proxmox hosts with per-guest resource limits, snapshots and planned maintenance.',
				evidence: [infra],
			},
			{
				name: 'Network segmentation',
				detail: 'VLANs across UniFi wireless and Netgear switching, with the firewall as the only path between two segments.',
				evidence: [infra],
			},
			{
				name: 'Firewall policy and intrusion prevention',
				detail: 'OPNsense as the gateway, with explicit rules and IPS/IDS inspecting every flow that crosses a boundary.',
				evidence: [infra],
			},
			{
				name: 'Storage and self-hosted services',
				detail: 'A 50 TB NAS presented as a self-hosted cloud for sync, photos, backups and media, with capacity watched.',
				evidence: [infra],
			},
			{
				name: 'Remote access',
				detail: 'VPN termination that puts a client on its own segment with its own rules, rather than trusting it because it authenticated.',
				evidence: [infra],
			},
			{
				name: 'Local AI inference',
				detail: 'llama.cpp serving a quantised model on local hardware, so prompts and answers never leave the network.',
				evidence: [infra],
			},
		],
	},
	{
		id: 'ai',
		title: 'Models, training and guardrails',
		summary: 'Local inference, models trained from scratch and adapted, and the evaluation habit that keeps a model honest once it is in production.',
		lenses: ['fullstack', 'platform'],
			skills: [
			{
				name: 'Local inference and quantisation',
				detail: 'llama.cpp serving quantised models on hardware I own, so cost, latency and data residency are all decisions I control.',
				evidence: [ai, infra],
			},
			{
				name: 'Training from scratch',
				detail: 'A 2-5-5 sigmoid network written in C++, trained on labelled patterns with the hyperparameters from the original firmware.',
				evidence: [ai, agvCase],
			},
			{
				name: 'Evaluation and thresholds',
				detail: 'Every model has a defined failure mode and a confidence threshold that decides what it may do on its own.',
				evidence: [ai],
			},
			{
				name: 'AI in a public service',
				detail: 'An assistant on a council site that answers from published content, says when it does not know, and always hands over to a person.',
				evidence: [ai],
			},
			{
				name: 'Keeping training data readable',
				detail: 'The training set lives in version control next to the code, in a file a person can read and check.',
				evidence: [ai, agvCase],
			},
		],
	},
	{
		id: 'cms',
		title: 'CMS, CRM and platform delivery',
		summary: 'Running the platforms other people publish through: migrations, integrations, templates and the governance that keeps them compliant.',
		lenses: ['platform', 'fullstack'],
			skills: [
			{
				name: 'AI-assisted content operations',
				detail: 'Leading AI tooling into a website migration programme, with a confidence threshold, human review and compliance in the loop.',
				evidence: [ai],
			},
		],
	},
];
