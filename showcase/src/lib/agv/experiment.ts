// The `.ts` extension is deliberate: it lets Node run this file directly in
// the tests, which plain ESM resolution would otherwise refuse.
import { ARCHITECTURE, PATTERN_COUNT, TRAINING_INPUTS, TRAINING_TARGETS, load, targetRow, type Network } from './network.ts';

/**
 * The experiment: same network, same order of operations, same learning rate
 * and momentum, but the input-to-hidden weight update uses the same units as
 * the forward pass.
 *
 * It is kept out of `network.ts` so the faithful port stays a single readable
 * file. The result is counter-intuitive and worth showing: with the gradient
 * in metres the network barely moves in twenty thousand epochs, because the
 * raw-centimetre gradient is effectively what makes a learning rate of 0.0076
 * usable at all. The fix is not simply to correct the units.
 */
export function learnScaled(net: Network, patternIndex: number): void {
	const { inputs, hidden, outputs, learningRate, momentum, inputScale } = ARCHITECTURE;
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
			net.dInHidden[y][x] =
				learningRate * (pattern[y] / inputScale) * net.deltaHidden[x] + momentum * net.dInHidden[y][x];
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

export function trainEpochScaled(net: Network): void {
	for (let p = 0; p < PATTERN_COUNT; p++) {
		load(net, [TRAINING_INPUTS[p][0] / ARCHITECTURE.inputScale, 0], targetRow(TRAINING_TARGETS[p]));
		learnScaled(net, p);
	}
}
