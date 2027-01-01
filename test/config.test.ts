// pi-mermaid.json: the saved settings, including both shortcuts, over the defaults.
import assert from "node:assert/strict";
import { test } from "node:test";

import { parseConfig } from "../src/index.ts";

const defaults = { showSource: false, sourceKey: "ctrl+shift+m", copyKey: "ctrl+alt+m" };

test("no file or a non-object gives the defaults", () => {
	assert.deepEqual(parseConfig(undefined), defaults);
	assert.deepEqual(parseConfig("ctrl+x"), defaults);
});

test("saved keys replace the defaults; wrong types and empty keys are ignored", () => {
	assert.deepEqual(parseConfig({ showSource: true, copyKey: "ctrl+shift+y" }), {
		...defaults,
		showSource: true,
		copyKey: "ctrl+shift+y",
	});
	assert.deepEqual(parseConfig({ showSource: "yes", sourceKey: 5, copyKey: "" }), defaults);
});
