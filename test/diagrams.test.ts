// Draws real diagrams with the bundled engines: as PNG pictures and as Unicode art.
import assert from "node:assert/strict";
import { test } from "node:test";

import { setCapabilityOverrides } from "@earendil-works/pi-tui";

import { draw, withColors } from "../src/draw.ts";
import { monoFont } from "../src/font.ts";
import { longestDrawable } from "../src/partial.ts";
import { asciiDiagram, codeSpan } from "../src/text.ts";
import { diagramTransformer } from "../src/transform.ts";

const FLOW = "flowchart LR\n  A[Build] --> B{Tests pass?}\n  B -->|yes| C[Deploy]\n  B -->|no| A";
const SEQUENCE = "sequenceDiagram\n  pi->>rex: run build\n  rex-->>pi: exit 0";
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const cell = { widthPx: 9, heightPx: 18 };

/** Every theme color is light grey; fg wraps the text in a marker so tests can find it. */
const theme = {
	appearance: "dark" as const,
	colors: new Proxy({}, { get: () => ({ kind: "rgb", r: 200, g: 200, b: 200 }) }) as any,
	getFgAnsi: () => "\x1b[38;2;200;200;200m",
	fg: (_color: string, text: string) => `<${text}>`,
};

const options = (maxColumns: number, maxRows: number) => ({
	colors: { fg: "#c8c8c8", bg: "#000000" },
	font: monoFont(),
	fontSize: cell.widthPx / 0.6,
	cell,
	maxColumns,
	maxRows,
});

test("draws a flowchart as a PNG of whole cells within the limits", () => {
	const picture = draw(FLOW, options(80, 30));
	assert.deepEqual(picture.png.subarray(0, 4), PNG);
	assert.ok(picture.columns > 0 && picture.columns <= 80, `columns ${picture.columns}`);
	assert.ok(picture.rows > 0 && picture.rows <= 30, `rows ${picture.rows}`);
	assert.equal(picture.png.readUInt32BE(16), picture.columns * cell.widthPx, "PNG width");
	assert.equal(picture.png.readUInt32BE(20), picture.rows * cell.heightPx, "PNG height");
});

test("shrinks a diagram to fit a small screen", () => {
	const picture = draw(SEQUENCE, options(20, 5));
	assert.ok(picture.columns <= 20 && picture.rows <= 5, `${picture.columns}x${picture.rows}`);
});

test("throws on text that is not a diagram", () => {
	assert.throws(() => draw("flowchart LR\n  A -->", options(80, 30)));
});

test("withColors resolves theme and nested CSS variables", () => {
	const svg = `<svg style="--x: var(--pele-fg)"><rect fill="var(--x)" stroke="var(--nope, var(--pele-bg))"/></svg>`;
	const out = withColors(svg, { fg: "#111111", bg: "#222222" });
	assert.match(out, /fill="#111111"/);
	assert.match(out, /stroke="#222222"/);
});

test("draws Unicode art that fits the column, and refuses when it does not", () => {
	const art = asciiDiagram(FLOW, theme, 120, false);
	assert.match(art, /Build/);
	assert.match(art, /Deploy/);
	assert.match(art, /[─│┌└]/);
	assert.throws(() => asciiDiagram(FLOW, theme, 10, false), /columns/);
});

test("codeSpan keeps backticks and empty rows", () => {
	assert.equal(codeSpan("a`b"), "``a`b``");
	assert.equal(codeSpan("`x"), "`` `x ``");
	assert.equal(codeSpan(""), "` `");
});

test("longestDrawable shows the lines of a diagram still being written", () => {
	const partial = "flowchart LR\n  A --> B\n  B --> C\n  C --";
	const found = longestDrawable(partial, false, (text) => draw(text, options(80, 30)));
	assert.equal(found?.lines, 3);
	assert.equal(longestDrawable("flowchart LR\n  A --", false, () => 1), undefined);
});

const surface = (images: "kitty" | null) => ({
	theme: () => theme,
	terminal: () => ({}),
	images: () => images,
	hyperlinks: () => false,
	cell: () => cell,
	rows: () => 30,
	showSource: () => false,
	sourceKey: "ctrl+shift+m",
	copyKey: "ctrl+alt+m",
});
// The picture path needs a terminal that shows images; CI has none, so say it is Kitty.
setCapabilityOverrides({ images: "kitty" });
const context = { messageType: "assistant" as const, isStreaming: false, availableWidth: 100 };
const message = `Here is the plan:\n\n\`\`\`mermaid\n${FLOW}\n\`\`\`\n\nDone.\n`;

test("the transformer turns a mermaid block into a picture and a folded source line", () => {
	const out = diagramTransformer(surface("kitty"))(message, context);
	assert.match(out, /^Here is the plan:/);
	assert.match(out, /\x1b_G/, "Kitty graphics sequence");
	assert.match(out, /<▸ Mermaid source \(ctrl\+shift\+m to expand, ctrl\+alt\+m copies the last\)>/);
	assert.match(out, /Done\.\n$/);
	assert.doesNotMatch(out, /flowchart LR/);
});

test("the transformer draws Unicode art where the terminal has no images", () => {
	const out = diagramTransformer(surface(null))(message, context);
	assert.match(out, /Deploy/);
	assert.doesNotMatch(out, /\x1b_G/);
});

test("the transformer keeps a broken diagram's source and says why", () => {
	const broken = "```mermaid\nflowchart LR\n  A -->\n```\n";
	const out = diagramTransformer(surface("kitty"))(broken, context);
	assert.match(out, /flowchart LR/);
	assert.match(out, /<Diagram not drawn: /);
});

test("the transformer leaves messages without diagrams alone", () => {
	const text = "```ts\nconst a = 1;\n```\n";
	assert.equal(diagramTransformer(surface("kitty"))(text, context), text);
});

// The README lists these as the types drawn as Unicode art: keep it true when lovely-mermaid changes.
const TEXT_TYPES = {
	flowchart: FLOW,
	sequence: SEQUENCE,
	class: "classDiagram\n  class Order {\n    +total() int\n  }\n  Order --> Line",
	state: "stateDiagram-v2\n  [*] --> Idle\n  Idle --> Busy : run\n  Busy --> [*]",
	er: "erDiagram\n  CUSTOMER ||--o{ ORDER : places",
	gitGraph: "gitGraph\n  commit\n  branch dev\n  commit\n  checkout main\n  merge dev",
	mindmap: "mindmap\n  root((pi))\n    rex\n    mermaid",
	timeline: "timeline\n  2025 : idea\n  2026 : release",
	pie: 'pie title Builds\n  "pass" : 9\n  "fail" : 1',
};
for (const [name, source] of Object.entries(TEXT_TYPES)) {
	test(`draws ${name} as Unicode art`, () => {
		assert.ok(asciiDiagram(source, theme, 120, false).split("\n").length > 2);
	});
}

test("a type without a text form says so", () => {
	assert.throws(() => asciiDiagram("gantt\n  title Plan\n  section A\n  Task : a1, 2026-01-01, 3d", theme, 120, false), /no text form/);
});
