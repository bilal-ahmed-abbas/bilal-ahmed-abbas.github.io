import { ACTIONS, ARCHITECTURE, type Network } from '../../lib/agv/network';

/**
 * The network diagram and the accuracy chart are plain SVG built once and
 * updated by attribute, so a training run never touches the DOM structure.
 * SVG rather than canvas because it scales cleanly, respects the page's colours
 * and can be labelled for assistive technology.
 */

const NS = 'http://www.w3.org/2000/svg';

function el<K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string | number>): SVGElementTagNameMap[K] {
	const node = document.createElementNS(NS, name);
	for (const [key, value] of Object.entries(attributes)) {
		node.setAttribute(key, String(value));
	}
	return node;
}

export interface NetView {
	/**
	 * @param inputA Normalised first input, 0 to 1.
	 * @param hidden Hidden activations.
	 * @param out Output activations.
	 */
	update(net: Network, inputA: number, hidden: readonly number[], out: readonly number[]): void;
}

const INPUT_Y = [110, 170];
const HIDDEN_Y = [50, 95, 140, 185, 230];
const OUTPUT_Y = [40, 90, 140, 190, 240];
const INPUT_X = 90;
const HIDDEN_X = 200;
const OUTPUT_X = 310;

export function createNetView(svg: SVGSVGElement): NetView {
	svg.setAttribute('viewBox', '0 0 400 280');
	svg.replaceChildren();

	const edges = el('g', { 'stroke-linecap': 'round' });
	const nodes = el('g', {});
	const labels = el('g', { 'font-size': 11, 'font-family': 'var(--font-mono)' });

	svg.append(edges, nodes, labels);

	const inputEdges: SVGLineElement[] = [];
	const hiddenEdges: SVGLineElement[] = [];

	for (let i = 0; i < ARCHITECTURE.inputs; i++) {
		for (let h = 0; h < ARCHITECTURE.hidden; h++) {
			const line = el('line', { x1: INPUT_X, y1: INPUT_Y[i], x2: HIDDEN_X, y2: HIDDEN_Y[h] });
			edges.append(line);
			inputEdges.push(line);
		}
	}

	for (let h = 0; h < ARCHITECTURE.hidden; h++) {
		for (let o = 0; o < ARCHITECTURE.outputs; o++) {
			const line = el('line', { x1: HIDDEN_X, y1: HIDDEN_Y[h], x2: OUTPUT_X, y2: OUTPUT_Y[o] });
			edges.append(line);
			hiddenEdges.push(line);
		}
	}

	const inputNodes: SVGCircleElement[] = [];
	const hiddenNodes: SVGCircleElement[] = [];
	const outputNodes: SVGCircleElement[] = [];

	for (let i = 0; i < ARCHITECTURE.inputs; i++) {
		const circle = el('circle', { cx: INPUT_X, cy: INPUT_Y[i], r: 13, 'stroke-width': 1.5 });
		nodes.append(circle);
		inputNodes.push(circle);
	}

	for (let h = 0; h < ARCHITECTURE.hidden; h++) {
		const circle = el('circle', { cx: HIDDEN_X, cy: HIDDEN_Y[h], r: 13, 'stroke-width': 1.5 });
		nodes.append(circle);
		hiddenNodes.push(circle);
	}

	for (let o = 0; o < ARCHITECTURE.outputs; o++) {
		const circle = el('circle', { cx: OUTPUT_X, cy: OUTPUT_Y[o], r: 13, 'stroke-width': 1.5 });
		nodes.append(circle);
		outputNodes.push(circle);
	}

	const inputLabels = ['A', 'B = 0'];
	inputLabels.forEach((text, i) => {
		const label = el('text', { x: INPUT_X - 22, y: INPUT_Y[i] + 4, 'text-anchor': 'end', fill: 'var(--muted)' });
		label.textContent = text;
		labels.append(label);
	});

	const outputLabels: SVGTextElement[] = [];
	ACTIONS.forEach((action, o) => {
		const label = el('text', { x: OUTPUT_X + 22, y: OUTPUT_Y[o] + 4, fill: 'var(--muted)' });
		label.textContent = action;
		labels.append(label);
		outputLabels.push(label);
	});

	const paintEdge = (line: SVGLineElement, weight: number, max: number) => {
		const ratio = max > 0 ? Math.min(1, Math.abs(weight) / max) : 0;
		line.setAttribute('stroke', weight >= 0 ? 'var(--accent)' : 'var(--warn)');
		line.setAttribute('stroke-opacity', (0.1 + 0.7 * ratio).toFixed(3));
		line.setAttribute('stroke-width', (0.5 + 2.6 * ratio).toFixed(2));
	};

	const paintNode = (circle: SVGCircleElement, activation: number) => {
		circle.setAttribute('fill', 'var(--accent)');
		circle.setAttribute('fill-opacity', (0.08 + 0.85 * Math.min(1, Math.max(0, activation))).toFixed(3));
		circle.setAttribute('stroke', 'var(--line-strong)');
	};

	return {
		update(net, inputA, hidden, out) {
			let max = 0;
			for (const row of net.wInHidden) {
				for (const weight of row) max = Math.max(max, Math.abs(weight));
			}
			for (const row of net.wHiddenOut) {
				for (const weight of row) max = Math.max(max, Math.abs(weight));
			}

			let index = 0;
			for (let i = 0; i < ARCHITECTURE.inputs; i++) {
				for (let h = 0; h < ARCHITECTURE.hidden; h++) {
					paintEdge(inputEdges[index++], net.wInHidden[i][h], max);
				}
			}

			index = 0;
			for (let h = 0; h < ARCHITECTURE.hidden; h++) {
				for (let o = 0; o < ARCHITECTURE.outputs; o++) {
					paintEdge(hiddenEdges[index++], net.wHiddenOut[h][o], max);
				}
			}

			paintNode(inputNodes[0], inputA);
			paintNode(inputNodes[1], 0);

			for (let h = 0; h < ARCHITECTURE.hidden; h++) {
				paintNode(hiddenNodes[h], hidden[h] ?? 0);
			}

			let best = 0;
			for (let o = 0; o < ARCHITECTURE.outputs; o++) {
				if (out[o] >= out[best]) best = o;
			}

			for (let o = 0; o < ARCHITECTURE.outputs; o++) {
				paintNode(outputNodes[o], out[o] ?? 0);
				const winner = o === best;
				outputNodes[o].setAttribute('stroke', winner ? 'var(--text)' : 'var(--line-strong)');
				outputNodes[o].setAttribute('stroke-width', winner ? '2.5' : '1.5');
				outputLabels[o].setAttribute('fill', winner ? 'var(--text)' : 'var(--muted)');
				outputLabels[o].setAttribute('font-weight', winner ? '650' : '400');
			}
		},
	};
}

export interface Chart {
	update(history: readonly number[]): void;
}

const PLOT = { left: 34, right: 392, top: 14, bottom: 104 };

export function createChart(svg: SVGSVGElement): Chart {
	svg.setAttribute('viewBox', '0 0 400 124');
	svg.replaceChildren();

	const axis = el('g', { stroke: 'var(--line)', 'stroke-width': 1 });
	const top = el('line', { x1: PLOT.left, y1: PLOT.top, x2: PLOT.right, y2: PLOT.top, 'stroke-dasharray': '3 4' });
	const bottom = el('line', { x1: PLOT.left, y1: PLOT.bottom, x2: PLOT.right, y2: PLOT.bottom });
	axis.append(top, bottom);

	const labels = el('g', { 'font-size': 10, 'font-family': 'var(--font-mono)', fill: 'var(--muted)' });
	const topLabel = el('text', { x: PLOT.left - 8, y: PLOT.top + 4, 'text-anchor': 'end' });
	topLabel.textContent = '25';
	const bottomLabel = el('text', { x: PLOT.left - 8, y: PLOT.bottom + 4, 'text-anchor': 'end' });
	bottomLabel.textContent = '0';
	labels.append(topLabel, bottomLabel);

	const line = el('polyline', {
		fill: 'none',
		stroke: 'var(--accent)',
		'stroke-width': 2,
		'stroke-linejoin': 'round',
		'stroke-linecap': 'round',
	});

	const dot = el('circle', { r: 3.5, fill: 'var(--text)' });

	svg.append(axis, labels, line, dot);

	return {
		update(history) {
			if (history.length === 0) {
				line.setAttribute('points', '');
				dot.setAttribute('r', '0');
				return;
			}

			const span = Math.max(1, history.length - 1);
			const points = history.map((value, i) => {
				const x = PLOT.left + ((PLOT.right - PLOT.left) * i) / span;
				const y = PLOT.bottom - ((PLOT.bottom - PLOT.top) * value) / 25;
				return `${x.toFixed(1)},${y.toFixed(1)}`;
			});

			line.setAttribute('points', points.join(' '));

			const last = points[points.length - 1].split(',');
			dot.setAttribute('r', '3.5');
			dot.setAttribute('cx', last[0]);
			dot.setAttribute('cy', last[1]);
		},
	};
}
