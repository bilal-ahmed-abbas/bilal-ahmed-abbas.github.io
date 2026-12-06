/**
 * A faithful JavaScript port of the neural network in the AGV firmware.
 *
 * Source of truth: "Automated Guided Vehicle with Neural Network.ino" from
 * https://github.com/bilibilal1/AGV (branch `main`). Every constant, the update
 * order and the scaling quirks below are copied from that file rather than
 * tidied up, because the point of the exhibit is to run the real thing.
 *
 * Three details in the original are easy to miss and are preserved on purpose:
 *
 * 1. The network has two inputs, but the firmware only ever writes the first
 *    one. `input_A_toCell` is initialised to 0 and never incremented, so
 *    `cells_in[1]` stays 0 during training and during driving. The second
 *    input's weights still receive gradient updates, which makes them dead
 *    weights: they train, and they can never change an output.
 *
 * 2. The forward pass reads inputs in metres (`distance / 1000`) while the
 *    input-to-hidden weight update multiplies by the raw centimetre value from
 *    `test_in`. The gradient is therefore scaled about 1000x against the
 *    forward pass.
 *
 * 3. `outvalue()` compares with `>=`, so a tie resolves to the highest index.
 *
 * Only erasable TypeScript syntax is used here so Node can run this file
 * directly for the tests.
 */

export const ACTIONS = ['stop', 'back', 'left', 'right', 'forward'] as const;

export type ActionName = (typeof ACTIONS)[number];

/** Constants read straight out of the firmware. */
export const ARCHITECTURE = {
	/** `cell_raster_in` */
	inputs: 2,
	/** `cell_raster_hidden`, which the firmware sets equal to the output count */
	hidden: 5,
	/** `cell_raster_out` */
	outputs: 5,
	/** `epsilon` */
	learningRate: 0.0076,
	/** `mom` */
	momentum: 0.024,
	/** `InitWeights` */
	initWeight: 0.44,
	/** `cells_in[x] = distance_cm / 1000` */
	inputScale: 1000,
} as const;

/** `test_in`: ultrasonic readings in centimetres, two columns, 25 patterns. */
export const TRAINING_INPUTS: readonly (readonly [number, number])[] = [
	[25, 14],
	[41, 33],
	[44, 44],
	[33, 41],
	[14, 25],
	[29, 22],
	[43, 33],
	[80, 90],
	[33, 43],
	[22, 29],
	[35, 26],
	[55, 35],
	[55, 55],
	[35, 55],
	[26, 35],
	[33, 25],
	[44, 32],
	[150, 150],
	[32, 44],
	[25, 33],
	[38, 23],
	[50, 36],
	[90, 100],
	[36, 50],
	[23, 38],
];

/**
 * `test_out`, stored as the index of the one-hot 1 rather than five columns.
 * The mapping to movement comes from `drive()`: 0 stop, 1 back, 2 left,
 * 3 right, 4 forward.
 */
export const TRAINING_TARGETS: readonly number[] = [
	4, 1, 1, 3, 4, 0, 1, 2, 3, 4, 3, 1, 1, 3, 4, 3, 1, 2, 3, 4, 3, 1, 2, 3, 4,
];

export const PATTERN_COUNT = TRAINING_INPUTS.length;

export interface Network {
	/** `[inputs + 1][hidden]`. The last row holds the hidden bias weights. */
	wInHidden: number[][];
	/** `[hidden + 1][outputs]`. The last row holds the output bias weights. */
	wHiddenOut: number[][];
	/** Momentum terms, same shapes as the weight matrices. */
	dInHidden: number[][];
	dHiddenOut: number[][];
	hidden: number[];
	out: number[];
	deltaHidden: number[];
	deltaOut: number[];
}

/** Small seeded generator so a training run in the browser is repeatable. */
export function mulberry32(seed: number): () => number {
	let state = seed >>> 0;

	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function sigmoid(sum: number): number {
	return 1 / (1 + Math.exp(-sum));
}

function zeros(rows: number, columns: number): number[][] {
	return Array.from({ length: rows }, () => new Array<number>(columns).fill(0));
}

/**
 * `seed()`. The firmware seeds only the non-bias rows, so both bias rows start
 * at zero. Weights land in `+-InitWeights`.
 */
export function createNetwork(rand: () => number = Math.random): Network {
	const { inputs, hidden, outputs, initWeight } = ARCHITECTURE;
	const wInHidden = zeros(inputs + 1, hidden);
	const wHiddenOut = zeros(hidden + 1, outputs);

	for (let x = 0; x < inputs; x++) {
		for (let y = 0; y < hidden; y++) {
			const tmp = Math.floor(rand() * 100) / 100;
			wInHidden[x][y] = 2 * (tmp - 0.5) * initWeight;
		}
	}

	for (let x = 0; x < hidden; x++) {
		for (let y = 0; y < outputs; y++) {
			const tmp = Math.floor(rand() * 100) / 100;
			wHiddenOut[x][y] = 2 * (tmp - 0.5) * initWeight;
		}
	}

	return {
		wInHidden,
		wHiddenOut,
		dInHidden: zeros(inputs + 1, hidden),
		dHiddenOut: zeros(hidden + 1, outputs),
		hidden: new Array<number>(hidden).fill(0),
		out: new Array<number>(outputs).fill(0),
		deltaHidden: new Array<number>(hidden).fill(0),
		deltaOut: new Array<number>(outputs).fill(0),
	};
}

/**
 * `load()`. Forward pass, plus the output-layer deltas when a target is given.
 * Passing `null` runs inference only.
 */
export function load(net: Network, cellsIn: readonly number[], target: readonly number[] | null): void {
	const { inputs, hidden, outputs } = ARCHITECTURE;

	for (let x = 0; x < hidden; x++) {
		let sum = net.wInHidden[inputs][x];
		for (let y = 0; y < inputs; y++) {
			sum += cellsIn[y] * net.wInHidden[y][x];
		}
		net.hidden[x] = sigmoid(sum);
	}

	for (let x = 0; x < outputs; x++) {
		let sum = net.wHiddenOut[hidden][x];
		for (let y = 0; y < hidden; y++) {
			sum += net.hidden[y] * net.wHiddenOut[y][x];
		}
		net.out[x] = sigmoid(sum);

		if (target) {
			net.deltaOut[x] = (target[x] - net.out[x]) * net.out[x] * (1 - net.out[x]);
		}
	}
}

/** `learning()`. Hidden deltas first, then both weight layers with momentum. */
export function learn(net: Network, patternIndex: number): void {
	const { inputs, hidden, outputs, learningRate, momentum } = ARCHITECTURE;
	const pattern = TRAINING_INPUTS[patternIndex];

	for (let x = 0; x < hidden; x++) {
		let accum = 0;
		for (let y = 0; y < outputs; y++) {
			accum += net.wHiddenOut[x][y] * net.deltaOut[y];
		}
		net.deltaHidden[x] = accum * net.hidden[x] * (1 - net.hidden[x]);
	}

	for (let x = 0; x < hidden; x++) {
		net.dInHidden[inputs][x] = learningRate * net.deltaHidden[x] + momentum * net.dInHidden[inputs][x];
		net.wInHidden[inputs][x] += net.dInHidden[inputs][x];

		for (let y = 0; y < inputs; y++) {
			// Deliberately the raw centimetre value, as in the firmware.
			net.dInHidden[y][x] = learningRate * pattern[y] * net.deltaHidden[x] + momentum * net.dInHidden[y][x];
			net.wInHidden[y][x] += net.dInHidden[y][x];
		}
	}

	for (let x = 0; x < outputs; x++) {
		net.dHiddenOut[hidden][x] = learningRate * net.deltaOut[x] + momentum * net.dHiddenOut[hidden][x];
		net.wHiddenOut[hidden][x] += net.dHiddenOut[hidden][x];

		for (let y = 0; y < hidden; y++) {
			net.dHiddenOut[y][x] = learningRate * net.hidden[y] * net.deltaOut[x] + momentum * net.dHiddenOut[y][x];
			net.wHiddenOut[y][x] += net.dHiddenOut[y][x];
		}
	}
}

export function targetRow(actionIndex: number): number[] {
	return Array.from({ length: ARCHITECTURE.outputs }, (_, i) => (i === actionIndex ? 1 : 0));
}

/**
 * `training()`. One pass over the 25 patterns, in order, updating after each
 * one. Only the first input is ever written, which is what the firmware does.
 */
export function trainEpoch(net: Network): void {
	for (let p = 0; p < PATTERN_COUNT; p++) {
		const cellsIn = [TRAINING_INPUTS[p][0] / ARCHITECTURE.inputScale, 0];
		load(net, cellsIn, targetRow(TRAINING_TARGETS[p]));
		learn(net, p);
	}
}

/** `outvalue()`. Highest output wins; ties go to the highest index. */
export function argmax(values: readonly number[]): number {
	let best = values[0];
	let index = 0;

	for (let i = 0; i < values.length; i++) {
		if (values[i] >= best) {
			best = values[i];
			index = i;
		}
	}

	return index;
}

export interface Classification {
	/** The five output activations, in order. */
	out: number[];
	/** Index into `ACTIONS`. */
	action: number;
}

/**
 * Inference for a single ultrasonic reading in centimetres, following the
 * firmware: scale to metres, leave the second input at zero, take the argmax.
 */
export function classify(net: Network, distanceCm: number): Classification {
	const cellsIn = [distanceCm / ARCHITECTURE.inputScale, 0];
	load(net, cellsIn, null);

	return { out: [...net.out], action: argmax(net.out) };
}

/** How many of the 25 training patterns the network currently gets right. */
export function accuracy(net: Network): number {
	let correct = 0;

	for (let p = 0; p < PATTERN_COUNT; p++) {
		if (classify(net, TRAINING_INPUTS[p][0]).action === TRAINING_TARGETS[p]) {
			correct++;
		}
	}

	return correct;
}
