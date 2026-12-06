import test from 'node:test';
import assert from 'node:assert/strict';

import {
	ACTIONS,
	ARCHITECTURE,
	PATTERN_COUNT,
	TRAINING_INPUTS,
	TRAINING_TARGETS,
	accuracy,
	argmax,
	classify,
	createNetwork,
	mulberry32,
	trainEpoch,
} from '../src/lib/agv/network.ts';
import { trainEpochScaled } from '../src/lib/agv/experiment.ts';

/**
 * These tests pin the behaviour the AGV exhibit and case study describe. If one
 * fails, a claim on the site is wrong.
 */

test('the architecture matches the firmware', () => {
	assert.equal(ARCHITECTURE.inputs, 2);
	assert.equal(ARCHITECTURE.hidden, 5);
	assert.equal(ARCHITECTURE.outputs, 5);
	assert.equal(ARCHITECTURE.learningRate, 0.0076);
	assert.equal(ARCHITECTURE.momentum, 0.024);
	assert.equal(ARCHITECTURE.initWeight, 0.44);
	assert.equal(PATTERN_COUNT, 25);
	assert.deepEqual([...ACTIONS], ['stop', 'back', 'left', 'right', 'forward']);
});

test('weights are seeded inside the firmware range and biases start at zero', () => {
	const net = createNetwork(mulberry32(1));

	assert.equal(net.wInHidden.length, ARCHITECTURE.inputs + 1);
	assert.equal(net.wInHidden[0].length, ARCHITECTURE.hidden);
	assert.equal(net.wHiddenOut.length, ARCHITECTURE.hidden + 1);
	assert.equal(net.wHiddenOut[0].length, ARCHITECTURE.outputs);

	for (const row of [net.wInHidden[0], net.wInHidden[1], ...net.wHiddenOut.slice(0, ARCHITECTURE.hidden)]) {
		for (const weight of row) {
			assert.ok(Math.abs(weight) <= ARCHITECTURE.initWeight, `${weight} is outside the seeded range`);
		}
	}

	assert.deepEqual(net.wInHidden[ARCHITECTURE.inputs], [0, 0, 0, 0, 0]);
	assert.deepEqual(net.wHiddenOut[ARCHITECTURE.hidden], [0, 0, 0, 0, 0]);
});

test('argmax resolves ties to the highest index, as the firmware does', () => {
	assert.equal(argmax([0.1, 0.9, 0.4]), 1);
	assert.equal(argmax([0.5, 0.5, 0.5]), 2);
	assert.equal(argmax([0.2, 0.7, 0.7]), 2);
});

test('inference scales to metres and never reads the second input', () => {
	const net = createNetwork(mulberry32(7));
	const distance = 45;

	classify(net, distance);

	const expected =
		1 / (1 + Math.exp(-(net.wInHidden[ARCHITECTURE.inputs][0] + (distance / 1000) * net.wInHidden[0][0])));
	assert.ok(Math.abs(net.hidden[0] - expected) < 1e-12, 'hidden activation should use centimetres divided by 1000');

	// The second input's weights can be anything at all without changing an output.
	const before = classify(net, distance);
	net.wInHidden[1] = net.wInHidden[1].map(() => 999);
	const after = classify(net, distance);
	assert.deepEqual(after.out, before.out);
	assert.equal(after.action, before.action);
});

test('the committed training set is separable from the first sensor column alone', () => {
	const byReading = new Map();

	TRAINING_INPUTS.forEach((pattern, index) => {
		const reading = pattern[0];
		const action = TRAINING_TARGETS[index];
		if (byReading.has(reading)) {
			assert.equal(byReading.get(reading), action, `reading ${reading} cm maps to two different actions`);
		}
		byReading.set(reading, action);
	});

	// 25 patterns, 19 distinct first-column readings, and no reading that
	// maps to two different actions.
	assert.equal(byReading.size, 19);
});

test('training plateaus at 24 of 25, always missing the 29 cm stop pattern', () => {
	for (const seed of [1, 42]) {
		const net = createNetwork(mulberry32(seed));

		// The plateau is reached well before this, but accuracy wobbles
		// between epochs on the way there, so the test waits for it to settle.
		for (let epoch = 0; epoch < 20000; epoch++) {
			trainEpoch(net);
		}

		assert.equal(accuracy(net), 24, `seed ${seed} should reach 24 of 25`);

		const wrong = TRAINING_INPUTS.map((pattern, index) => ({
			index,
			correct: classify(net, pattern[0]).action === TRAINING_TARGETS[index],
		})).filter((entry) => !entry.correct);

		assert.deepEqual(
			wrong.map((entry) => entry.index),
			[5],
			'pattern 6, the 29 cm stop reading, should be the only miss',
		);
	}
});

test('training is deterministic for a given seed', () => {
	const a = createNetwork(mulberry32(1234));
	const b = createNetwork(mulberry32(1234));

	for (let epoch = 0; epoch < 500; epoch++) {
		trainEpoch(a);
		trainEpoch(b);
	}

	assert.deepEqual(a.wInHidden, b.wInHidden);
	assert.deepEqual(a.wHiddenOut, b.wHiddenOut);
});

test('the metres experiment is worse, not better', () => {
	const raw = createNetwork(mulberry32(42));
	const metres = createNetwork(mulberry32(42));

	for (let epoch = 0; epoch < 8000; epoch++) {
		trainEpoch(raw);
		trainEpochScaled(metres);
	}

	assert.ok(
		accuracy(metres) < accuracy(raw),
		`metres gradient (${accuracy(metres)}) should be worse than the shipped rule (${accuracy(raw)})`,
	);
});
