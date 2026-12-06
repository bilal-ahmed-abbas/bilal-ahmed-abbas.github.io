/// <reference lib="webworker" />
import { accuracy, createNetwork, mulberry32, trainEpoch } from '../../lib/agv/network';
import { trainEpochScaled } from '../../lib/agv/experiment';
import type { TrainRequest, TrainMessage } from './types';

/**
 * Training runs here so the page stays responsive while the network learns.
 * The main thread falls back to chunked training if a worker cannot be created.
 */

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.onmessage = (event: MessageEvent<TrainRequest>) => {
	const { seed, maxEpochs, rule } = event.data;
	const net = createNetwork(mulberry32(seed));
	const step = rule === 'metres' ? trainEpochScaled : trainEpoch;
	const history: number[] = [accuracy(net)];
	const sample = 50;

	let epoch = 0;
	let correct = history[0];

	while (epoch < maxEpochs && correct < 25) {
		for (let i = 0; i < sample && epoch < maxEpochs; i++) {
			step(net);
			epoch++;
		}

		correct = accuracy(net);
		history.push(correct);

		if (epoch % (sample * 5) === 0) {
			const progress: TrainMessage = { type: 'progress', epoch, correct, history };
			scope.postMessage(progress);
		}
	}

	const done: TrainMessage = {
		type: 'done',
		epoch,
		correct,
		history,
		weights: { wInHidden: net.wInHidden, wHiddenOut: net.wHiddenOut },
	};

	scope.postMessage(done);
};
