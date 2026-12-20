// /diagram-save: finds the newest diagram on the branch and writes it as SVG or PNG.
import assert from "node:assert/strict";
import { test } from "node:test";

import { drawFile } from "../src/draw.ts";
import { formatOf, lastDiagram } from "../src/save.ts";

const message = (role: string, content: unknown) => ({ type: "message", message: { role, content } }) as any;
const block = (body: string) => "```mermaid\n" + body + "\n```";

test("lastDiagram takes the newest block of the newest message that has one", () => {
	const entries = [
		message("assistant", [{ type: "text", text: block("flowchart LR\n  old --> one") }]),
		message("user", block("flowchart LR\n  A --> B") + "\nand\n" + block("flowchart LR\n  C --> D")),
		{ type: "model_change", provider: "x" } as any,
		message("assistant", [{ type: "text", text: "no diagram here" }, { type: "toolCall", name: "bash" }]),
	];
	assert.equal(lastDiagram(entries), "flowchart LR\n  C --> D\n");
	assert.equal(lastDiagram([message("assistant", "```mermaid\nflowchart LR\n  unclosed")]), undefined);
	assert.equal(lastDiagram([]), undefined);
});

test("formatOf accepts .svg and .png only", () => {
	assert.equal(formatOf("out/Flow.SVG"), "svg");
	assert.equal(formatOf("flow.png"), "png");
	assert.equal(formatOf("flow.jpg"), undefined);
	assert.equal(formatOf("flow"), undefined);
});

test("drawFile writes a self-contained SVG and a PNG", () => {
	const svg = drawFile("flowchart LR\n  Build --> Deploy", "svg").toString();
	assert.match(svg, /^<svg/);
	assert.doesNotMatch(svg, /var\(--/);
	assert.match(svg, /Deploy/);
	const png = drawFile("flowchart LR\n  Build --> Deploy", "png");
	assert.deepEqual(png.subarray(0, 4), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
	assert.throws(() => drawFile("not a diagram", "svg"));
});
