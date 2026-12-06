/**
 * PLACEHOLDER DATA for the AI exhibit.
 *
 * The shape of the work is real: a local instruct model, an embedding model
 * and a classifier run on his own hardware, a network written from scratch
 * for the final-year project, and AI introduced into council services. The
 * model names, sizes, latencies and figures are placeholders until they are
 * replaced with the real ones.
 */

export const IS_PLACEHOLDER_DATA = true;

export interface ModelSpec {
	name: string;
	params: string;
	quant: string;
	memory: string;
	runs: string;
	role: string;
}

/**
 * What the hardware can hold. The parameter counts are indicative of a
 * configuration rather than a named model, and the memory figures are what
 * the weights cost at that quantisation.
 */
export const MODEL_ROSTER: ModelSpec[] = [
	{
		name: 'Chat assistant',
		params: '13-14B',
		quant: '4-bit',
		memory: 'about 9 GB',
		runs: 'RTX 5070 Ti',
		role: 'Drafting and rewriting council content',
	},
	{
		name: 'Code assistant',
		params: '13-14B',
		quant: '4-bit',
		memory: 'about 9 GB',
		runs: 'RTX 5060 Ti',
		role: 'Modules, scripts and templates',
	},
	{
		name: 'Embedding model',
		params: '0.5-1B',
		quant: '8-bit',
		memory: 'about 1.7 GB',
		runs: 'Alongside, on the 5060 Ti',
		role: 'Clustering the content inventory before a migration',
	},
	{
		name: 'Vision model',
		params: '7-8B',
		quant: '4-bit',
		memory: 'about 5 GB',
		runs: '96 GB of system memory',
		role: 'Reading PDFs and scans into that inventory',
	},
	{
		name: 'Reranker',
		params: '0.4B',
		quant: '8-bit',
		memory: 'about 1 GB',
		runs: 'CPU',
		role: 'Ranking search results',
	},
	{
		name: 'Heavyweight model',
		params: '32-34B',
		quant: '4-bit',
		memory: 'about 20 GB',
		runs: 'Both cards, pooled',
		role: 'The hard questions, when one card is not enough',
	},
];

export interface WorkflowStep {
	step: string;
	detail: string;
}

export const WORKFLOW: WorkflowStep[] = [
	{
		step: 'A router, not a single model',
		detail:
			'A small classifier sends each task to the model that suits it: draft, code, embed, read a document, rank. Nothing waits behind a queue it does not need to be in.',
	},
	{
		step: 'One card per job',
		detail:
			'The 5070 Ti takes the chat and the heavy reasoning. The 5060 Ti takes code and embeddings. A long job on one card does not block an interactive one on the other.',
	},
	{
		step: 'The CPU is part of the plan',
		detail:
			'96 GB of DDR5 at 6000 MHz holds the vision model, the reranker, the queues and the cache. The 7800X3D is fast enough to keep all of it fed.',
	},
	{
		step: 'The same guardrails as the council site',
		detail:
			'Answer from published content, say when you do not know, hand over to a person. A model that runs in the building still has to answer to the same rules.',
	},
];

export interface ModelRun {
	name: string;
	role: string;
	runtime: string;
	size: string;
	hardware: string;
	latency: string;
	note: string;
}

export interface Gpu {
	id: string;
	model: string;
	vram: string;
	role: string;
	note: string;
}

export interface Platform {
	cpu: string;
	ram: string;
	memory: string;
	motherboard: string;
}

/** The hardware the models run on. */
export const GPUS: Gpu[] = [
	{
		id: '5070ti',
		model: 'NVIDIA GeForce RTX 5070 Ti',
		vram: '16 GB',
		role: 'Primary inference card: larger models, higher batch sizes',
		note: 'The card that does most of the work, and the one that stays warm.',
	},
	{
		id: '5060ti',
		model: 'NVIDIA GeForce RTX 5060 Ti',
		vram: '16 GB',
		role: 'Second card: extra capacity, and a spare when one is busy',
		note: 'Adds another 16 GB of poolable memory next to the first.',
	},
];

/** The card in the render, in detail. */
export const CARD_SPEC: { label: string; value: string }[] = [
	{ label: 'Memory', value: '16 GB GDDR7' },
	{ label: 'Cooler', value: 'Dual axial fan, two slots' },
	{ label: 'Board power', value: '300 W' },
	{ label: 'Outputs', value: '3 × DisplayPort 2.1, 1 × HDMI 2.1' },
	{ label: 'Power connector', value: '16-pin 12V-2×6' },
	{ label: 'Length', value: '267 mm' },
];

export const PLATFORM: Platform = {
	cpu: 'AMD Ryzen 7 7800X3D',
	ram: '96 GB DDR5 at 6000 MHz',
	memory: '96 GB',
	motherboard: 'ASUS TUF Gaming B850-Plus',
};

export const MODELS_RUN: ModelRun[] = [
	{
		name: 'Instruct model',
		role: 'Summarising, drafting and rewriting council content',
		runtime: 'llama.cpp',
		size: '4-bit quantised, hosted across both cards',
		hardware: 'RTX 5070 Ti + RTX 5060 Ti, 32 GB of VRAM',
		latency: '~38 tokens a second',
		note: 'Runs locally. Nothing about a resident leaves the building.',
	},
	{
		name: 'Embedding model',
		role: 'Clustering the old content before migration',
		runtime: 'llama.cpp',
		size: 'Small, CPU friendly',
		hardware: 'The same pair of cards',
		latency: 'Batch, minutes not seconds',
		note: 'Used to find near-duplicates and orphans, then to suggest a decision.',
	},
	{
		name: 'Classifier',
		role: 'Routing content types and flagging pages for review',
		runtime: 'Trained in-house',
		size: 'One model per content type',
		hardware: 'CPU',
		latency: 'Milliseconds',
		note: 'Below the confidence threshold, a person decides instead.',
	},
];

export interface ModelTrained {
	name: string;
	shape: string;
	data: string;
	trained: string;
	result: string;
	note: string;
}

export const MODELS_TRAINED: ModelTrained[] = [
	{
		name: 'AGV steering network',
		shape: '2 inputs, 5 hidden, 5 outputs, sigmoid',
		data: '25 hand-labelled ultrasonic patterns',
		trained: 'C++ on an Arduino, in the firmware',
		result: '24 of 25 patterns correct',
		note: 'Trained from scratch. The training data lives in the repository next to the code.',
	},
	{
		name: 'Content triage models',
		shape: 'Embedding clustering plus a per-type classifier',
		data: 'The council content inventory',
		trained: 'Adapted locally, evaluated on held-out pages',
		result: 'Every decision below the threshold goes to a person',
		note: 'The score is a triage signal, not a decision.',
	},
];

export interface ConsoleStep {
	id: string;
	/** Shown in the prose column. */
	title: string;
	summary: string;
	/** Typed into the console. */
	prompt: string;
	answer: string;
}

export const CONSOLE_STEPS: ConsoleStep[] = [
	{
		id: 'run',
		title: 'What runs, and where',
		summary:
			'Three models in production use, all served locally, all with a defined job and a defined failure mode.',
		prompt: 'which models do you actually run?',
		answer:
			'Locally, on hardware I own, with llama.cpp:\n\n  · one instruct model, quantised to 4-bit, for summarising and drafting\n  · one embedding model, for clustering content before a migration\n  · one small classifier, for routing content types\n\nRemote models are used only where the data allows it. Anything that touches council or personal data stays on the rack.',
	},
	{
		id: 'train',
		title: 'What gets trained, and how',
		summary:
			'One network written from scratch, models adapted for content work, and an evaluation habit for both.',
		prompt: 'and what have you trained?',
		answer:
			'From scratch: a 2-5-5 sigmoid network written in C++ and trained on 25 hand-labelled patterns, running on an Arduino. Learning rate 0.0076, momentum 0.024, weights seeded in the range the firmware used. It reaches 24 of the 25 patterns.\n\nAdapted: local models tuned for content tasks, with the training data in version control beside the code.\n\nEvaluated: every model has a defined way of being wrong, and a rule for what happens when it is.',
	},
	{
		id: 'work',
		title: 'Where it lands at work',
		summary:
			'AI in a council website migration programme, and an AI assistant on a council service with rules around it.',
		prompt: 'where does this show up in your day job?',
		answer:
			'Leading the AI side of a council website migration programme: triage first, human review for everything the model is unsure about.\n\nIntroducing an AI assistant on a council site, with guardrails that answer from published content only, say when they do not know, and always hand over to a person.',
	},
	{
		id: 'learn',
		title: 'The one that taught me something',
		summary:
			'Why the model was never the hard part, and why the guardrails around it are the actual engineering.',
		prompt: 'what did you learn from the one that went wrong?',
		answer:
			'That the interesting failures live in the seams. The model was fine; the policy around it was not.\n\nThe thresholds, the interlocks, the audit trail and the fallback are the product. The model is one component in it, and it is the component that needs the most guardrails.',
	},
];

export interface TimelineEntry {
	period: string;
	title: string;
	detail: string;
}

export const TIMELINE: TimelineEntry[] = [
	{
		period: '2018–2021',
		title: 'BEng (Hons) Computer Engineering, London South Bank University',
		detail: 'Final-year project: a neural network driving a GPS-guided vehicle, built on an Arduino. First Class.',
	},
	{
		period: '2021',
		title: 'Data Analytics, Google',
		detail: 'Certificate programme covering the analysis side of working with data and models.',
	},
	{
		period: '2022',
		title: 'Agile Project Management, Google and Coursera',
		detail: 'Delivery in SCRUM and Agile teams, which is where the AI work actually had to land.',
	},
	{
		period: 'Present',
		title: 'Senior Digital Developer, Enfield Council',
		detail: 'Leading the AI and website migration programme, and introducing an AI assistant to council services.',
	},
	{
		period: 'Present',
		title: 'Private infrastructure',
		detail: 'The models above run on hardware I own, in a rack I maintain, with the data never leaving it.',
	},
];
