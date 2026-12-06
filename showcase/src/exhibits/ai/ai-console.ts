/**
 * A modern console.
 *
 * The transcript is typed out as you scroll: each section asks a question and
 * the answer arrives on the same screen. The typing respects reduced motion,
 * and the transcript is a real log for assistive technology rather than a
 * decorative animation.
 */

const consoleScreen = document.querySelector<HTMLElement>('[data-console-screen]');
const input = document.querySelector<HTMLElement>('[data-console-input]');
const skip = document.querySelector<HTMLButtonElement>('[data-console-skip]');
const steps = Array.from(document.querySelectorAll<HTMLElement>('[data-console-step]'));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let running = false;
let queue: { prompt: string; answer: string }[] = [];
let instant = false;

const scrollDown = () => {
	if (consoleScreen) consoleScreen.scrollTop = consoleScreen.scrollHeight;
};

const typeInto = async (target: HTMLElement, text: string) => {
	if (instant || reducedMotion) {
		target.textContent = text;
		scrollDown();
		return;
	}

	const characters = Array.from(text);
	for (let i = 0; i < characters.length; i++) {
		target.textContent = text.slice(0, i + 1);
		scrollDown();
		// Punctuation gets a pause, which is what makes it read as speech.
		const pause = /[.,:;]/.test(characters[i]) ? 90 : 16;
		await wait(pause);
	}
};

const promptLine = (prompt: string) => {
	const line = document.createElement('p');
	line.className = 'console__line console__line--prompt';
	line.textContent = `▸ ${prompt}`;
	consoleScreen?.append(line);
};

const run = async () => {
	if (running) return;
	running = true;

	while (queue.length > 0) {
		const step = queue.shift();
		if (!step) break;

		await typeInto(input as HTMLElement, step.prompt);
		await wait(instant || reducedMotion ? 0 : 260);

		if (input) input.textContent = '';
		promptLine(step.prompt);

		for (const text of step.answer.split('\n')) {
			const line = document.createElement('p');
			line.className = 'console__line';
			consoleScreen?.append(line);

			if (text.trim() === '') {
				await wait(instant || reducedMotion ? 0 : 120);
				continue;
			}

			await typeInto(line, text);
			await wait(instant || reducedMotion ? 0 : 90);
		}

		await wait(instant || reducedMotion ? 0 : 220);
	}

	running = false;
};

const enqueue = (prompt: string, answer: string) => {
	queue.push({ prompt, answer });
	void run();
};

if (screen && steps.length > 0) {
	for (const step of steps) {
		const prompt = step.dataset.prompt ?? '';
		const answer = step.dataset.answer ?? '';
		if (!prompt || !answer) continue;

		// The prompt is asked by a real button, so it is reachable by keyboard.
		const ask = step.querySelector<HTMLButtonElement>('[data-ask]');
		ask?.addEventListener('click', () => {
			enqueue(prompt, answer);
		});
	}

	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				const element = entry.target as HTMLElement;
				observer.unobserve(element);
				enqueue(element.dataset.prompt ?? '', element.dataset.answer ?? '');
			}
		},
		{ threshold: 0.45 },
	);

	for (const step of steps) observer.observe(step);

	skip?.addEventListener('click', () => {
		instant = true;
		queue = [];
		running = false;
		for (const step of steps) {
			const prompt = step.dataset.prompt ?? '';
			const answer = step.dataset.answer ?? '';
			if (!prompt || !answer) continue;
			promptLine(prompt);
			for (const text of answer.split('\n')) {
				const line = document.createElement('p');
				line.className = 'console__line';
				line.textContent = text;
				consoleScreen?.append(line);
			}
		}
		if (input) input.textContent = '';
		scrollDown();
	});
}
