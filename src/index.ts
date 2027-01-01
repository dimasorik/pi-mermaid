/**
 * pi-mermaid: draws ```mermaid blocks as pictures (Unicode art where the terminal has no images), in
 * the colors of the pi theme, and optionally shows each diagram's source under it.
 * Based on @adeildo/pi-diagrams 7.3.1 (MIT, see LICENSE.pi-diagrams), without its pi-kit framework.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import {
	copyToClipboard,
	type ExtensionAPI,
	type ExtensionContext,
	getAgentDir,
	SettingsManager,
} from "@earendil-works/pi-coding-agent";
import {
	getCapabilities,
	getCellDimensions,
	type KeyId,
	type TerminalColors,
	type TUI,
} from "@earendil-works/pi-tui";

import { drawFile } from "./draw.ts";
import { diagramsSection } from "./prompt.ts";
import { formatOf, lastDiagram } from "./save.ts";
import { diagramTransformer } from "./transform.ts";

const PROBE = "pi-mermaid:probe";
const COLOR_REPLY_MS = 1000;
const FALLBACK_ROWS = 40;
/** Rows of the screen a diagram leaves to the editor and the footer. */
const RESERVED_ROWS = 6;

interface Config {
	showSource: boolean;
	/** Expands and collapses the source under every diagram. */
	sourceKey: string;
	/** Copies the source of the last diagram to the clipboard. */
	copyKey: string;
}

const DEFAULTS: Config = { showSource: false, sourceKey: "ctrl+shift+m", copyKey: "ctrl+alt+m" };

function configPath(): string {
	return join(getAgentDir(), "pi-mermaid.json");
}

/** The saved config over the defaults; a value of the wrong type keeps its default. */
export function parseConfig(saved: unknown): Config {
	const config = { ...DEFAULTS };
	if (typeof saved !== "object" || saved === null) return config;
	for (const key of Object.keys(DEFAULTS) as (keyof Config)[]) {
		const value = (saved as Record<string, unknown>)[key];
		if (typeof value === typeof DEFAULTS[key] && value !== "") (config as Record<string, unknown>)[key] = value;
	}
	return config;
}

function readConfig(): Config {
	try {
		const path = configPath();
		return parseConfig(existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined);
	} catch {
		return { ...DEFAULTS };
	}
}

function writeConfig(config: Config): void {
	writeFileSync(configPath(), `${JSON.stringify(config, null, 2)}\n`);
}

/** Pi's own Mermaid art runs before every extension, so it would take every block first. */
function piDrawsMermaid(ctx: ExtensionContext): boolean {
	const settings = SettingsManager.create(ctx.cwd, getAgentDir(), {
		projectTrusted: ctx.isProjectTrusted(),
	});
	return settings.getMermaidRenderingMode() !== "off";
}

export default function piMermaid(pi: ExtensionAPI): void {
	const config = readConfig();
	let session: ExtensionContext | undefined;
	let tui: TUI | undefined;
	let terminal: TerminalColors = {};

	pi.on("session_start", (_event, ctx) => {
		session = ctx;
		if (ctx.mode !== "tui") return;
		if (getCapabilities().images !== null && piDrawsMermaid(ctx))
			ctx.ui.notify(
				"pi-mermaid: pi turns Mermaid blocks into text art first. Set Mermaid rendering to off in /settings to see pictures.",
				"warning",
			);
		// Pi asks the terminal for its colors at start and keeps them; a widget is the one way to the
		// TUI, and it draws nothing.
		ctx.ui.setWidget(PROBE, (ui) => {
			tui = ui;
			void ui.queryTerminalColors({ timeoutMs: COLOR_REPLY_MS }).then((colors) => {
				terminal = colors;
				if (session === ctx) ctx.ui.setWidget(PROBE, undefined);
			});
			return { render: () => [], invalidate: () => {} };
		});
	});

	pi.on("session_shutdown", () => {
		session = undefined;
		tui = undefined;
	});

	pi.on("before_agent_start", (event) => {
		if (event.systemPromptOptions.customPrompt) return;
		event.systemPromptOptions.sections.diagrams = diagramsSection();
	});

	pi.registerMarkdownTransformer(
		diagramTransformer({
			theme: () => (session?.mode === "tui" ? session.ui.theme : undefined),
			terminal: () => terminal,
			images: () => getCapabilities().images,
			hyperlinks: () => getCapabilities().hyperlinks,
			cell: getCellDimensions,
			rows: () => Math.max(8, (tui?.terminal.rows ?? FALLBACK_ROWS) - RESERVED_ROWS),
			showSource: () => config.showSource,
			sourceKey: config.sourceKey,
			copyKey: config.copyKey,
		}),
		{ messageTypes: ["user", "assistant", "summary"] },
	);

	/** Expand or collapse the source under every diagram, remember it, and redraw the transcript. */
	function setSource(open: boolean): void {
		config.showSource = open;
		writeConfig(config);
		tui?.invalidate();
		tui?.requestRender(true);
	}

	pi.registerShortcut(config.sourceKey as KeyId, {
		description: "Expand or collapse the Mermaid source under diagrams",
		handler: async () => setSource(!config.showSource),
	});

	pi.registerShortcut(config.copyKey as KeyId, {
		description: "Copy the last Mermaid diagram's source to the clipboard",
		handler: async (ctx) => {
			const source = lastDiagram(ctx.sessionManager.getBranch());
			if (source === undefined) {
				ctx.ui.notify("No Mermaid diagram in this conversation yet", "warning");
				return;
			}
			try {
				await copyToClipboard(source);
				ctx.ui.notify("Copied the diagram's Mermaid source", "info");
			} catch (error) {
				ctx.ui.notify(`Not copied: ${error instanceof Error ? error.message : String(error)}`, "error");
			}
		},
	});

	pi.registerCommand("diagram-save", {
		description: "Save the last Mermaid diagram to a file: /diagram-save [name.svg|name.png] (default diagram.svg)",
		handler: async (args, ctx) => {
			const name = args.trim() || "diagram.svg";
			const format = formatOf(name);
			if (format === undefined) {
				ctx.ui.notify("Usage: /diagram-save [name.svg|name.png]", "warning");
				return;
			}
			const source = lastDiagram(ctx.sessionManager.getBranch());
			if (source === undefined) {
				ctx.ui.notify("No Mermaid diagram in this conversation yet", "warning");
				return;
			}
			const path = resolve(ctx.cwd, name);
			if (existsSync(path)) {
				ctx.ui.notify(`${path} already exists; pick another name`, "warning");
				return;
			}
			try {
				writeFileSync(path, drawFile(source, format));
				ctx.ui.notify(`Saved the diagram to ${path}`, "info");
			} catch (error) {
				ctx.ui.notify(`Diagram not saved: ${error instanceof Error ? error.message : String(error)}`, "error");
			}
		},
	});

	pi.registerCommand("diagram-source", {
		description: "Expand or collapse the Mermaid source under diagrams: on | off (no argument toggles)",
		getArgumentCompletions: (prefix: string) =>
			["on", "off"]
				.filter((value) => value.startsWith(prefix))
				.map((value) => ({ value, label: value })),
		handler: async (args, ctx) => {
			const arg = args.trim().toLowerCase();
			if (arg !== "" && arg !== "on" && arg !== "off") {
				ctx.ui.notify("Usage: /diagram-source [on|off]", "warning");
				return;
			}
			setSource(arg === "" ? !config.showSource : arg === "on");
			ctx.ui.notify(`Diagram source: ${config.showSource ? "on" : "off"}`, "info");
		},
	});
}
