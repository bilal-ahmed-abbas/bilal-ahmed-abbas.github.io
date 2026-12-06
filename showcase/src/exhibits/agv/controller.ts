import {
	ACTIONS,
	PATTERN_COUNT,
	TRAINING_INPUTS,
	TRAINING_TARGETS,
	accuracy,
	classify,
	createNetwork,
	mulberry32,
	trainEpoch,
	type Network,
} from '../../lib/agv/network';
import { trainEpochScaled } from '../../lib/agv/experiment';
import { createChart, createNetView } from './net-view';
import type { SceneHandle } from './scene';
import { markPosterReady, posterMode } from '../../lib/three/poster';
import type { Pose, Rule, SerialisedWeights, TrainMessage } from './types';

/**
 * Wires the AGV exhibit together: training, the reading probe, the 3D stage and
 * the collision-avoidance interlock.
 *
 * The page is usable before this runs (the pattern table is server-rendered),
 * and everything degrades: no WebGL means no driving, but training and the
 * probe still work. Reduced motion means the vehicle steps between poses
 * instead of animating.
 */

const MAX_EPOCHS = 20000;
const TICK_MS = 650;
const STEP_METRES = 0.2;
const TURN_RADIANS = 0.35;
const INTERLOCK_INCHES = 12;
const PROBE_SCALE = 160;

const root = document.querySelector<HTMLElement>('[data-agv]');

if (root) {
	void init(root);
}

async function init(root: HTMLElement): Promise<void> {
	const query = <T extends Element>(selector: string) => root.querySelector<T>(selector);

	const statusEl = query<HTMLElement>('[data-status]');
	const progressEl = query<HTMLElement>('[data-progress]');
	const trainButton = query<HTMLButtonElement>('[data-train]');
	const resetButton = query<HTMLButtonElement>('[data-reset]');
	const seedInput = query<HTMLInputElement>('[data-seed]');
	const ruleSelect = query<HTMLSelectElement>('[data-rule]');
	const stage = query<HTMLElement>('[data-stage]');
	const canvas = query<HTMLCanvasElement>('[data-canvas]');
	const fallback = query<HTMLElement>('[data-fallback]');
	const hudAction = query<HTMLElement>('[data-hud-action]');
	const hudDistance = query<HTMLElement>('[data-hud-distance]');
	const hudAvoidance = query<HTMLElement>('[data-hud-avoidance]');
	const netSvg = query<SVGSVGElement>('[data-net]');
	const chartSvg = query<SVGSVGElement>('[data-chart]');
	const driveButton = query<HTMLButtonElement>('[data-drive]');
	const stepButton = query<HTMLButtonElement>('[data-step]');
	const homeButton = query<HTMLButtonElement>('[data-home]');
	const avoidanceInput = query<HTMLInputElement>('[data-avoidance]');
	const resumeButton = query<HTMLButtonElement>('[data-resume]');
	const probeInput = query<HTMLInputElement>('[data-probe]');
	const probeOut = query<HTMLElement>('[data-probe-out]');
	const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-pattern]'));

	if (
		!statusEl ||
		!progressEl ||
		!trainButton ||
		!resetButton ||
		!seedInput ||
		!ruleSelect ||
		!stage ||
		!canvas ||
		!fallback ||
		!hudAction ||
		!hudDistance ||
		!hudAvoidance ||
		!netSvg ||
		!chartSvg ||
		!driveButton ||
		!stepButton ||
		!homeButton ||
		!avoidanceInput ||
		!resumeButton ||
		!probeInput ||
		!probeOut
	) {
		return;
	}

	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const netView = createNetView(netSvg);
	const chart = createChart(chartSvg);

	const readSeed = () => {
		const value = Number.parseInt(seedInput.value, 10);
		return Number.isFinite(value) && value > 0 ? value : 42;
	};

	const readRule = (): Rule => (ruleSelect.value === 'metres' ? 'metres' : 'raw');

	let net: Network = createNetwork(mulberry32(readSeed()));
	let history: number[] = [accuracy(net)];
	let epochs = 0;
	let training = false;
	let worker: Worker | null = null;
	let scene: SceneHandle | null = null;
	let driving = false;
	let timer: number | null = null;
	let loopTimer: number | null = null;
	let avoidance = false;
	let latched = false;
	let visible = true;
	let lastHud = 0;

	const announce = (message: string) => {
		statusEl.textContent = message;
	};

	const refreshProgress = () => {
		const correct = accuracy(net);
		progressEl.textContent = training
			? `Epoch ${epochs.toLocaleString('en-GB')}: ${correct} of ${PATTERN_COUNT} correct`
			: `${correct} of ${PATTERN_COUNT} patterns correct`;
		chart.update(history);
	};

	const refreshTable = () => {
		rows.forEach((row, index) => {
			const { action } = classify(net, TRAINING_INPUTS[index][0]);
			const correct = action === TRAINING_TARGETS[index];
			const out = row.querySelector<HTMLElement>('[data-out]');
			const mark = row.querySelector<HTMLElement>('[data-mark]');
			if (out) out.textContent = ACTIONS[action];
			if (mark) mark.textContent = correct ? 'Correct' : 'Wrong';
			row.dataset.correct = String(correct);
		});
	};

	const refreshProbe = () => {
		const distance = Number(probeInput.value);
		const result = classify(net, distance);
		probeOut.textContent = `${distance} cm, ${(distance / 2.54).toFixed(1)} in: ${ACTIONS[result.action]}`;
		netView.update(net, distance / PROBE_SCALE, [...net.hidden], result.out);
	};

	const refreshAll = () => {
		refreshProgress();
		refreshTable();
		refreshProbe();
	};

	const refreshHud = (distance: number, action: number, interlock: boolean) => {
		hudDistance.textContent = `Reading: ${distance} cm`;
		hudAction.textContent = interlock ? 'Interlock: reverse and stop' : `Action: ${ACTIONS[action]}`;
		hudAvoidance.textContent = `Collision avoidance: ${avoidance ? 'on' : 'off'}`;
	};

	// --- training ----------------------------------------------------------

	const applyWeights = (weights: SerialisedWeights) => {
		const fresh = createNetwork(mulberry32(readSeed()));
		fresh.wInHidden = weights.wInHidden.map((row) => [...row]);
		fresh.wHiddenOut = weights.wHiddenOut.map((row) => [...row]);
		net = fresh;
	};

	const finishTraining = (epoch: number, correct: number, samples: number[], weights: SerialisedWeights) => {
		applyWeights(weights);
		epochs = epoch;
		history = samples;
		training = false;
		trainButton.disabled = false;
		resetButton.disabled = false;
		worker?.terminate();
		worker = null;
		refreshAll();
		announce(`Training finished after ${epoch.toLocaleString('en-GB')} epochs: ${correct} of ${PATTERN_COUNT} correct.`);
	};

	const onTrainMessage = (message: TrainMessage) => {
		if (message.type === 'progress') {
			epochs = message.epoch;
			history = message.history;
			progressEl.textContent = `Epoch ${epochs.toLocaleString('en-GB')}: ${message.correct} of ${PATTERN_COUNT} correct`;
			chart.update(history);
			return;
		}

		finishTraining(message.epoch, message.correct, message.history, message.weights);
	};

	/** Fallback when a module worker cannot be created: train in small slices. */
	const trainInline = () => {
		const step = readRule() === 'metres' ? trainEpochScaled : trainEpoch;
		let correct = accuracy(net);

		const chunk = () => {
			const started = performance.now();

			while (performance.now() - started < 10 && epochs < MAX_EPOCHS && correct < PATTERN_COUNT) {
				for (let i = 0; i < 25 && epochs < MAX_EPOCHS; i++) {
					step(net);
					epochs++;
				}
				correct = accuracy(net);
				history.push(correct);
			}

			progressEl.textContent = `Epoch ${epochs.toLocaleString('en-GB')}: ${correct} of ${PATTERN_COUNT} correct`;
			chart.update(history);

			if (epochs < MAX_EPOCHS && correct < PATTERN_COUNT) {
				requestAnimationFrame(chunk);
				return;
			}

			finishTraining(epochs, correct, history, { wInHidden: net.wInHidden, wHiddenOut: net.wHiddenOut });
		};

		requestAnimationFrame(chunk);
	};

	const startTraining = () => {
		if (training) return;

		stopDriving();
		training = true;
		trainButton.disabled = true;
		resetButton.disabled = true;
		net = createNetwork(mulberry32(readSeed()));
		epochs = 0;
		history = [accuracy(net)];
		refreshAll();
		announce('Training started.');

		try {
			worker = new Worker(new URL('./train.worker.ts', import.meta.url), { type: 'module' });
			worker.onmessage = (event: MessageEvent<TrainMessage>) => onTrainMessage(event.data);
			worker.onerror = () => {
				worker?.terminate();
				worker = null;
				trainInline();
			};
			worker.postMessage({ type: 'train', seed: readSeed(), maxEpochs: MAX_EPOCHS, rule: readRule() });
		} catch {
			trainInline();
		}
	};

	const resetWeights = () => {
		worker?.terminate();
		worker = null;
		training = false;
		trainButton.disabled = false;
		resetButton.disabled = false;
		net = createNetwork(mulberry32(readSeed()));
		epochs = 0;
		history = [accuracy(net)];
		refreshAll();
		announce('Weights reset to a fresh random start.');
	};

	// --- driving -----------------------------------------------------------

	const pumpLoop = () => {
		if (!scene || reducedMotion) return;
		scene.setRunning(true);
		if (loopTimer !== null) window.clearTimeout(loopTimer);
		loopTimer = window.setTimeout(() => {
			if (!driving) scene?.setRunning(false);
		}, 1500);
	};

	const applyAction = (action: number, pose: Pose): Pose => {
		const fx = Math.sin(pose.heading);
		const fz = Math.cos(pose.heading);

		switch (action) {
			case 1:
				return { x: pose.x - fx * STEP_METRES, z: pose.z - fz * STEP_METRES, heading: pose.heading };
			case 2:
				return { ...pose, heading: pose.heading + TURN_RADIANS };
			case 3:
				return { ...pose, heading: pose.heading - TURN_RADIANS };
			case 4:
				return { x: pose.x + fx * STEP_METRES, z: pose.z + fz * STEP_METRES, heading: pose.heading };
			default:
				return pose;
		}
	};

	const step = (announceResult: boolean) => {
		if (!scene) return;

		if (latched) {
			announce('The vehicle is latched in stop. Use resume to clear it.');
			return;
		}

		const distance = scene.distanceCm();
		const { action } = classify(net, distance);
		const inches = distance / 2.54;
		const interlock = avoidance && inches < INTERLOCK_INCHES;

		// The firmware reverses, stops, and latches a stop until the next command.
		scene.setTarget(applyAction(interlock ? 1 : action, scene.getPose()), reducedMotion);
		pumpLoop();
		refreshHud(distance, action, interlock);

		if (interlock) {
			latched = true;
			stopDriving();
			resumeButton.hidden = false;
			announce(`Collision avoidance stopped the vehicle at ${distance} cm, under 12 inches.`);
			return;
		}

		if (announceResult) {
			announce(`Reading ${distance} cm: ${ACTIONS[action]}.`);
		}
	};

	const stopDriving = () => {
		if (timer !== null) {
			window.clearInterval(timer);
			timer = null;
		}
		driving = false;
		driveButton.textContent = 'Start driving';
		driveButton.setAttribute('aria-pressed', 'false');
	};

	const startDriving = () => {
		if (!scene || latched) return;
		driving = true;
		driveButton.textContent = 'Pause driving';
		driveButton.setAttribute('aria-pressed', 'true');
		timer = window.setInterval(() => step(false), TICK_MS);
		pumpLoop();
		announce('Driving started.');
	};

	const clearLatch = () => {
		latched = false;
		resumeButton.hidden = true;
		announce('Stop cleared. The vehicle can move again.');
	};

	const resetVehicle = () => {
		if (!scene) return;
		latched = false;
		resumeButton.hidden = true;
		scene.reset();
		refreshHud(scene.distanceCm(), 0, false);
		pumpLoop();
		announce('Vehicle returned to its start position.');
	};

	// --- wiring ------------------------------------------------------------

	trainButton.addEventListener('click', startTraining);
	resetButton.addEventListener('click', resetWeights);
	seedInput.addEventListener('change', () => {
		if (!training) resetWeights();
	});

	driveButton.addEventListener('click', () => {
		if (driving) {
			stopDriving();
			announce('Driving paused.');
		} else {
			startDriving();
		}
	});

	stepButton.addEventListener('click', () => step(true));
	homeButton.addEventListener('click', resetVehicle);
	resumeButton.addEventListener('click', clearLatch);

	avoidanceInput.addEventListener('change', () => {
		avoidance = avoidanceInput.checked;
		hudAvoidance.textContent = `Collision avoidance: ${avoidance ? 'on' : 'off'}`;
		announce(`Collision avoidance ${avoidance ? 'on' : 'off'}.`);
	});

	probeInput.addEventListener('input', refreshProbe);

	refreshAll();

	// Loaded on demand so Three.js never lands in the page's first load.
	const { createScene } = await import('./scene');
	scene = createScene(canvas);

	if (posterMode()) {
		markPosterReady();
	}

	if (!scene) {
		canvas.hidden = true;
		fallback.hidden = false;
		driveButton.disabled = true;
		stepButton.disabled = true;
		homeButton.disabled = true;
		avoidanceInput.disabled = true;
		announce('The 3D view is not available on this device. Training and the reading probe still work.');
		return;
	}

	scene.onFrame = () => {
		const now = performance.now();
		if (driving && now - lastHud > 250 && scene) {
			lastHud = now;
			hudDistance.textContent = `Reading: ${scene.distanceCm()} cm`;
		}
	};

	refreshHud(scene.distanceCm(), 0, false);

	const syncVisibility = () => {
		const active = visible && !document.hidden;

		if (!active) {
			if (timer !== null) {
				window.clearInterval(timer);
				timer = null;
			}
			scene?.setRunning(false);
			return;
		}

		if (driving && timer === null) {
			timer = window.setInterval(() => step(false), TICK_MS);
		}
		pumpLoop();
	};

	const observer = new IntersectionObserver(
		(entries) => {
			visible = entries[0]?.isIntersecting ?? true;
			syncVisibility();
		},
		{ threshold: 0.05 },
	);

	observer.observe(stage);
	document.addEventListener('visibilitychange', syncVisibility);
}
