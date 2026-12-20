// /diagram-save: writes the last Mermaid diagram of the conversation to an SVG or PNG file.
import type { SessionEntry } from "@earendil-works/pi-coding-agent";

const BLOCK = /^```mermaid[^\n]*\n([\s\S]*?)^```/gm;

function text(content: unknown): string {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	return content.map((part) => (part?.type === "text" ? String(part.text ?? "") : "")).join("\n");
}

/** The source of the last finished ```mermaid block on the current branch, newest message first. */
export function lastDiagram(entries: readonly SessionEntry[]): string | undefined {
	for (let index = entries.length - 1; index >= 0; index--) {
		const entry = entries[index];
		if (entry?.type !== "message") continue;
		const blocks = [...text((entry.message as { content?: unknown }).content).matchAll(BLOCK)];
		const source = blocks.at(-1)?.[1];
		if (source?.trim()) return source;
	}
	return undefined;
}

/** "svg" or "png" from the file name; anything else is refused. */
export function formatOf(path: string): "svg" | "png" | undefined {
	const extension = path.toLowerCase().match(/\.(svg|png)$/)?.[1];
	return extension as "svg" | "png" | undefined;
}
