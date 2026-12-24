import type * as z from "zod";
import type { XML } from "../feed";
import { formatInteger, pluralize } from "../number";
import type { AttributeName, ElementName } from "./_elements";
import type { Anchor, Path, TestOutput, UnanchoredOutput } from "./_index";
import { countTags, getParents, type ParentLevel } from "./_parents";
import { checkSchema } from "./_values";

export type Attributes = Record<string, string | undefined>;

type Requirement = "optional" | "required";

type AttributeRule<E extends ElementName> = {
	name: AttributeName<E>;
	/** How strongly the attribute is expected, or a function of the tag's attributes when that depends on them */
	requirement: Requirement | ((attributes: Attributes) => Requirement);
	validator?: (props: {
		text: string | undefined;
		attributes: Attributes;
	}) => UnanchoredOutput[];
	schema?: z.ZodType;
};

type ChildRule = { name: ElementName; min: number; max?: number };

/** Output marking an optional tag as absent from the whole feed */
export function optionalTagAbsent(name: string): TestOutput {
	return {
		status: "absent",
		message: (
			<>
				No <code>{`<${name}>`}</code> tags found (optional)
			</>
		),
		anchors: [],
	};
}

/** Validate the count, attributes, child counts and text of the tags named `name` under `parent` */
export function checkTag<E extends ElementName>(
	tags: XML[] | undefined,
	name: E,
	parent: Path,
	options: {
		limits?: { min: number; max?: number; reportAbsent?: boolean };
		attributes?: AttributeRule<E>[];
		children?: ChildRule[];
		text?: (props: {
			text: string | undefined;
			attributes: Attributes;
		}) => UnanchoredOutput[];
	},
): TestOutput[] {
	const outputs: TestOutput[] = [];
	const count = tags?.length ?? 0;

	if (options.limits) {
		const { min, max, reportAbsent } = options.limits;
		outputs.push(..._checkCount(parent, name, count, min, max));
		if (count === 0 && min === 0 && reportAbsent)
			outputs.push(optionalTagAbsent(name));
	}

	for (let index = 0; index < count; index++) {
		const tag = (tags as XML[])[index];
		const path: Path = [...parent, [name, index]];
		const attributes: Attributes = tag["@attributes"]?.[0] ?? {};

		for (const rule of options.attributes ?? [])
			outputs.push(..._checkAttribute(tag, path, attributes, rule));

		for (const { name: child, min, max } of options.children ?? [])
			outputs.push(
				..._checkCount(path, child, tag[child]?.length ?? 0, min, max),
			);

		if (options.text)
			for (const output of options.text({
				text: tag["@text"],
				attributes,
			}))
				outputs.push(_anchor(output, { kind: "text", path }));
	}

	return outputs;
}

function _checkAttribute<E extends ElementName>(
	tag: XML,
	path: Path,
	attributes: Attributes,
	{ name, requirement: rule, validator, schema }: AttributeRule<E>,
): TestOutput[] {
	const value = attributes[name];
	const requirement = typeof rule === "function" ? rule(attributes) : rule;
	const anchor: Anchor =
		value === undefined
			? { kind: "absentAttribute", path, name }
			: { kind: "attribute", path, name };

	if (requirement === "required" && !value?.trim())
		return [
			{
				status: "error",
				message: (
					<>
						Attribute <code>{name}</code> is{" "}
						{value === undefined ? "required" : "empty"}
					</>
				),
				anchors: [anchor],
			},
		];

	const problems = [
		...(validator?.({ text: tag["@text"], attributes }) ?? []),
		...(schema && value !== undefined ? checkSchema(schema, value) : []),
	];
	return problems.map((problem) => _anchor(problem, anchor));
}

/** Errors for fewer than `min` or more than `max` tags named `name` under `parent` */
function _checkCount(
	parent: Path,
	name: string,
	count: number,
	min: number,
	max: number | undefined,
): TestOutput[] {
	const tag = <code>{`<${name}>`}</code>;
	const exactly = min === max;
	if (count < min)
		return [
			{
				status: "error",
				message: (
					<>
						Expected {!exactly && "at least "}
						{formatInteger(min)} {tag} {pluralize(min, "tag")}
					</>
				),
				anchors: [{ kind: "absentElement", parent, name }],
			},
		];
	if (max !== undefined && count > max)
		return [
			{
				status: "error",
				message: (
					<>
						Expected {!exactly && "at most "}
						{formatInteger(max)} {tag} {pluralize(max, "tag")}
					</>
				),
				anchors: elementAnchors(parent, name, count),
			},
		];
	return [];
}

function _anchor(output: UnanchoredOutput, anchor: Anchor): TestOutput {
	const { note, ...rest } = output;
	return {
		...rest,
		anchors: [note === undefined ? anchor : { ...anchor, note }],
	};
}

/** Element anchors for the first `count` tags named `name` under `parent` */
export function elementAnchors(
	parent: Path,
	name: string,
	count: number,
): Anchor[] {
	return Array.from({ length: count }, (_, i) => ({
		kind: "element",
		path: [...parent, [name, i]],
	}));
}

/** Note stating the length of a value */
export function lengthNote(value: string): string {
	return `found ${formatInteger(value.length)} characters`;
}

type CheckTagOptions<E extends ElementName> = Parameters<typeof checkTag<E>>[3];

/** Check the tags named `name` in every parent at the given levels, noting when the feed has none */
export function checkTagAtLevels<E extends ElementName>(
	xml: XML,
	name: E,
	levels: ParentLevel[],
	options: CheckTagOptions<E> & { max?: number },
): TestOutput[] {
	const { max, ...rest } = options;
	if (countTags(xml, name, levels) === 0) return [optionalTagAbsent(name)];
	return getParents(xml, levels).flatMap(({ tag, path }) =>
		checkTag(tag[name], name, path, { ...rest, limits: { min: 0, max } }),
	);
}
