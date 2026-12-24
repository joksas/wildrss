import type { XML } from "@/lib/feed";
import { formatInteger } from "@/lib/number";
import type { Anchor, Path } from "@/lib/tests/_index";

/** XML source text with the character ranges to mark */
export type XmlExcerpt = {
	code: string;
	marks: [start: number, end: number][];
};

/** What to mark on an element */
type Target =
	| { kind: "element" }
	| { kind: "text" }
	| { kind: "attribute"; name: string }
	| { kind: "absentAttribute"; name: string }
	| { kind: "absentElement"; name: string };

type PathNode = {
	tag: string;
	index: number;
	notes: string[];
	targets: Target[];
	children: Map<string, PathNode>;
};

type Part = string | { marked: string };

const INDENT = "  ";
const ITEM_TAGS = new Set(["item", "podcast:liveItem"]);
const ITEM_CONTEXT_TAGS = ["title", "guid"];
const TEXT_LIMIT = 120;
const CHILD_LIMIT = 5;

/** Render the elements at the given anchors as one XML excerpt, printing shared ancestors once */
export function buildXmlExcerpt(
	root: XML,
	anchors: Anchor[],
	options: { limit?: number } = {},
): XmlExcerpt {
	const { limit = anchors.length } = options;
	const shown = anchors.slice(0, limit);
	const omitted = anchors.length - shown.length;
	const tree = _buildTree(shown);
	const anchorDepth =
		omitted > 0 ? _sharedPrefixLength(anchors.map(_elementPath)) : -1;

	let code = "";
	const marks: XmlExcerpt["marks"] = [];

	function line(depth: number, parts: Part[]): void {
		code += INDENT.repeat(depth);
		for (const part of parts) {
			if (typeof part === "string") {
				code += part;
				continue;
			}
			marks.push([code.length, code.length + part.marked.length]);
			code += part.marked;
		}
		code += "\n";
	}

	/** Opening tag, marked whole for an element target or per attribute for attribute targets */
	function openingTag(
		tag: string,
		element: XML,
		targets: Target[],
		ending: ">" | " />",
	): Part[] {
		const markedNames = targets.flatMap((target) =>
			target.kind === "attribute" ? [target.name] : [],
		);
		const record = element["@attributes"]?.[0] ?? {};
		const keys = Object.keys(record);
		const ordered = [
			...markedNames.filter((name) => keys.includes(name)),
			...keys.filter((key) => !markedNames.includes(key)),
		];
		const markWhole = targets.some(
			(target) =>
				target.kind === "element" ||
				(target.kind === "text" && !_hasText(element)),
		);

		const parts: Part[] = [`<${tag}`];
		for (const key of ordered) {
			const source = `${key}="${_escapeAttribute(record[key] ?? "")}"`;
			parts.push(
				" ",
				!markWhole && markedNames.includes(key) ? { marked: source } : source,
			);
		}
		parts.push(ending);
		return markWhole ? [{ marked: parts.join("") }] : parts;
	}

	/** Print a whole element with its descendants */
	function whole(
		tag: string,
		element: XML,
		depth: number,
		targets: Target[],
	): void {
		const children = _childElements(element);
		const value = element["@text"]?.trim();
		if (children.length > 0) {
			line(depth, openingTag(tag, element, _containerTargets(targets), ">"));
			for (const [childTag, child] of children.slice(0, CHILD_LIMIT))
				whole(childTag, child, depth + 1, []);
			if (children.length > CHILD_LIMIT)
				line(depth + 1, [_omissionComment(children.length - CHILD_LIMIT)]);
			line(depth, [`</${tag}>`]);
			return;
		}
		if (!value) {
			line(depth, openingTag(tag, element, targets, " />"));
			return;
		}
		const content = _excerptText(value);
		const markText = targets.some((target) => target.kind === "text");
		const opening = openingTag(tag, element, targets, ">");
		const wholeMarked = opening.length === 1 && typeof opening[0] !== "string";
		if (wholeMarked) {
			line(depth, [{ marked: `${_partText(opening)}${content}</${tag}>` }]);
			return;
		}
		line(depth, [
			...opening,
			markText ? { marked: content } : content,
			`</${tag}>`,
		]);
	}

	function itemContext(element: XML, node: PathNode, depth: number): void {
		for (const tag of ITEM_CONTEXT_TAGS) {
			if ([...node.children.values()].some((child) => child.tag === tag))
				continue;
			const value = element[tag]?.at(0)?.["@text"];
			if (value) line(depth, [`<${tag}>`, _excerptText(value), `</${tag}>`]);
		}
	}

	function emit(
		parent: XML,
		node: PathNode,
		depth: number,
		onAnchorChain: boolean,
	): void {
		const element = parent[node.tag]?.at(node.index);
		if (!element) {
			line(depth, [{ marked: _comment(`no <${node.tag}> tag`) }]);
			return;
		}
		for (const note of node.notes) line(depth, [_comment(note)]);
		for (const target of node.targets)
			if (target.kind === "absentAttribute")
				line(depth, [{ marked: _comment(`no ${target.name} attribute`) }]);

		const absentChildren = node.targets.flatMap((target) =>
			target.kind === "absentElement" ? [target.name] : [],
		);
		const isItem = ITEM_TAGS.has(node.tag);
		const isContainer =
			node.children.size > 0 || isItem || absentChildren.length > 0;
		if (!isContainer) {
			whole(node.tag, element, depth, node.targets);
			return;
		}

		const showAttributes = node.tag !== "rss" || node.targets.length > 0;
		const targets = _containerTargets(node.targets);
		line(
			depth,
			showAttributes
				? openingTag(node.tag, element, targets, ">")
				: [`<${node.tag}>`],
		);
		if (isItem) itemContext(element, node, depth + 1);
		for (const child of node.children.values())
			emit(element, child, depth + 1, onAnchorChain && depth < anchorDepth - 1);
		for (const name of absentChildren)
			line(depth + 1, [{ marked: _comment(`no <${name}> tag`) }]);
		if (onAnchorChain && depth === anchorDepth - 1)
			line(depth + 1, [_omissionComment(omitted)]);
		line(depth, [`</${node.tag}>`]);
	}

	for (const node of tree.values()) emit(root, node, 0, true);
	if (anchorDepth === 0) line(0, [_omissionComment(omitted)]);
	return { code: code.trimEnd(), marks };
}

/** Path of the element an anchor marks or, for an absent element, its parent */
function _elementPath(anchor: Anchor): Path {
	return anchor.kind === "absentElement" ? anchor.parent : anchor.path;
}

function _target(anchor: Anchor): Target {
	switch (anchor.kind) {
		case "element":
		case "text":
			return { kind: anchor.kind };
		case "attribute":
		case "absentAttribute":
		case "absentElement":
			return { kind: anchor.kind, name: anchor.name };
	}
}

/** Targets of an element with children, whose text is not printed, so a text target marks its opening tag instead */
function _containerTargets(targets: Target[]): Target[] {
	return targets.map((target) =>
		target.kind === "text" ? { kind: "element" } : target,
	);
}

/** Merge anchor paths into a tree keyed by tag and index, preserving first-seen order */
function _buildTree(anchors: Anchor[]): Map<string, PathNode> {
	const roots = new Map<string, PathNode>();
	for (const anchor of anchors) {
		let level = roots;
		let node: PathNode | undefined;
		for (const [tag, index] of _elementPath(anchor)) {
			const key = `${tag}#${index}`;
			node = level.get(key);
			if (!node) {
				node = { tag, index, notes: [], targets: [], children: new Map() };
				level.set(key, node);
			}
			level = node.children;
		}
		if (!node) continue;
		node.targets.push(_target(anchor));
		if (anchor.note) node.notes.push(anchor.note);
	}
	return roots;
}

/** Number of leading segments shared by every path, leaving at least one distinct segment */
function _sharedPrefixLength(paths: Path[]): number {
	const [first, ...rest] = paths;
	let length = Math.min(...paths.map((path) => path.length)) - 1;
	for (const path of rest) {
		let shared = 0;
		while (
			shared < length &&
			path[shared][0] === first[shared][0] &&
			path[shared][1] === first[shared][1]
		)
			shared++;
		length = shared;
	}
	return length;
}

/** Child elements of an element as tag and element pairs, grouped by tag */
function _childElements(element: XML): [tag: string, child: XML][] {
	return Object.entries(element).flatMap(([tag, children]) =>
		tag === "@attributes" || tag === "@text" || !Array.isArray(children)
			? []
			: (children as XML[]).map((child): [string, XML] => [tag, child]),
	);
}

function _hasText(element: XML): boolean {
	return Boolean(element["@text"]?.trim());
}

function _partText(parts: Part[]): string {
	return parts
		.map((part) => (typeof part === "string" ? part : part.marked))
		.join("");
}

function _omissionComment(count: number): string {
	return _comment(`${formatInteger(count)} more`);
}

function _comment(content: string): string {
	return `<!-- ${content} -->`;
}

/** Escaped text on one line, shortened to the first TEXT_LIMIT characters */
function _excerptText(value: string): string {
	const flat = value.replace(/\s+/g, " ");
	if (flat.length <= TEXT_LIMIT) return _escapeText(flat);
	return `${_escapeText(flat.slice(0, TEXT_LIMIT).trimEnd())}…`;
}

function _escapeAttribute(value: string): string {
	return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function _escapeText(value: string): string {
	return value.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}
