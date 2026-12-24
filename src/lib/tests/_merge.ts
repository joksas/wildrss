import { isValidElement, type ReactNode } from "react";
import type { TestOutput } from "./_index";

/** Merge outputs that repeat the same status and message into one output with every anchor */
export function mergeRepeatedOutputs(outputs: TestOutput[]): TestOutput[] {
	const merged: TestOutput[] = [];
	const byMessage = new Map<string, TestOutput>();
	for (const output of outputs) {
		const key = `${output.status}|${_nodeText(output.message)}`;
		const existing = byMessage.get(key);
		if (existing && output.anchors.length > 0) {
			existing.anchors.push(...output.anchors);
			continue;
		}
		const copy = { ...output, anchors: [...output.anchors] };
		merged.push(copy);
		if (output.anchors.length > 0) byMessage.set(key, copy);
	}
	return merged;
}

/** Plain text of a message, used to detect repeated messages */
function _nodeText(node: ReactNode): string {
	if (node === null || node === undefined || typeof node === "boolean")
		return "";
	if (typeof node === "string" || typeof node === "number") return `${node}`;
	if (Array.isArray(node)) return node.map(_nodeText).join("");
	if (isValidElement<{ children?: ReactNode }>(node))
		return _nodeText(node.props.children);
	return "";
}
