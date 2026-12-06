/**
 * Loads the build report and fills the two tables.
 *
 * The tables are only an enhancement: if the report is missing or the fetch
 * fails, the status line says so and the rest of the exhibit still stands.
 */

interface ReportAsset {
	file: string;
	bytes: number;
	gzip: number;
}

interface ReportPage {
	path: string;
	html: number;
	htmlGzip: number;
	assets: ReportAsset[];
	totalBytes: number;
	totalGzip: number;
}

interface Report {
	generatedAt: string;
	pages: ReportPage[];
	chunks: ReportAsset[];
}

const root = document.querySelector<HTMLElement>('[data-build]');

if (root) {
	const status = root.querySelector<HTMLElement>('[data-report-status]');
	const pageRows = root.querySelector<HTMLElement>('[data-report-rows]');
	const chunkRows = root.querySelector<HTMLElement>('[data-report-chunks]');
	const reportUrl = root.dataset.reportUrl;

	const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

	const cell = (text: string, header = false) => {
		const element = document.createElement(header ? 'th' : 'td');
		if (header) element.scope = 'row';
		element.textContent = text;
		return element;
	};

	const fill = (body: HTMLElement | null, rows: HTMLTableRowElement[]) => {
		if (!body) return;
		body.replaceChildren(...rows);
	};

	if (reportUrl && status && pageRows && chunkRows) {
		fetch(reportUrl)
			.then((response) => {
				if (!response.ok) throw new Error(String(response.status));
				return response.json() as Promise<Report>;
			})
			.then((report) => {
				fill(
					pageRows,
					report.pages.map((page) => {
						const row = document.createElement('tr');
						row.append(
							cell(page.path, true),
							cell(kb(page.htmlGzip)),
							cell(kb(page.assets.reduce((sum, asset) => sum + asset.gzip, 0))),
							cell(kb(page.totalGzip)),
						);
						return row;
					}),
				);

				fill(
					chunkRows,
					report.chunks.map((chunk) => {
						const row = document.createElement('tr');
						row.append(cell(chunk.file, true), cell(kb(chunk.bytes)), cell(kb(chunk.gzip)));
						return row;
					}),
				);

				const date = new Date(report.generatedAt);
				status.textContent = `Measured from the build on ${date.toLocaleDateString('en-GB', {
					day: 'numeric',
					month: 'long',
					year: 'numeric',
				})}.`;
			})
			.catch(() => {
				status.textContent =
					'The build report is not available on this deployment. The rest of this exhibit still applies.';
				fill(pageRows, []);
				fill(chunkRows, []);
			});
	}
}

export {};
