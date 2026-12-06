/** Messages between the exhibit and the training worker. */

export type Rule = 'raw' | 'metres';

export interface TrainRequest {
	type: 'train';
	seed: number;
	maxEpochs: number;
	rule: Rule;
}

export interface TrainProgress {
	type: 'progress';
	epoch: number;
	correct: number;
	/** Correct classifications out of 25, sampled so far. */
	history: number[];
}

export interface SerialisedWeights {
	wInHidden: number[][];
	wHiddenOut: number[][];
}

export interface TrainDone {
	type: 'done';
	epoch: number;
	correct: number;
	/** Correct classifications out of 25, sampled through the run. */
	history: number[];
	weights: SerialisedWeights;
}

export type TrainMessage = TrainProgress | TrainDone;

export interface Pose {
	x: number;
	z: number;
	heading: number;
}
