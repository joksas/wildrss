import { isValidElement, type ReactNode } from "react";
import * as z from "zod";
import { findClosestMatch } from "../closest_match";
import type { XML } from "../feed";
import {
	KNOWN_MIME_TYPES,
	MIME_TYPE_ALIASES,
	MIME_TYPE_FORMAT,
} from "../mime_types";
import { formatInteger } from "../number";
import { parseRFC2822, RFC_2822_EXAMPLE } from "../rfc2822";
import type { AttributeName, ElementName } from "./_elements";
import type { Anchor, OutputStatus, Path, TestOutput } from "./_index";

declare module "zod" {
	interface GlobalMeta {
		/** Common wrong values, in lower case, mapped to the option they stand for in this field */
		aliases?: Record<string, string>;
	}
}

/** An output before the caller anchors it to a place in the feed */
export type UnanchoredOutput = {
	status: OutputStatus;
	message: TestOutput["message"];
	note?: string;
};

type Attributes = Record<string, string | undefined>;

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
			<span>
				No <code>{`<${name}>`}</code> tags found (optional)
			</span>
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
			index: number;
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
				index,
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
	const outputs: TestOutput[] = [];
	const value = attributes[name];
	const requirement = typeof rule === "function" ? rule(attributes) : rule;
	const anchor: Anchor =
		value === undefined
			? { kind: "absentAttribute", path, name }
			: { kind: "attribute", path, name };

	if (value === undefined && requirement === "required")
		outputs.push({
			status: "error",
			message: (
				<span>
					Attribute <code>{name}</code> is required
				</span>
			),
			anchors: [anchor],
		});

	if (validator)
		for (const output of validator({ text: tag["@text"], attributes }))
			outputs.push(_anchor(output, anchor));

	if (schema && value !== undefined)
		for (const output of checkSchema(schema, value))
			outputs.push(_anchor(output, anchor));

	return outputs;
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
					<span>
						Expected {!exactly && "at least "}
						{formatInteger(min)} {tag} {min === 1 ? "tag" : "tags"}
					</span>
				),
				anchors: [{ kind: "absentElement", parent, name }],
			},
		];
	if (max !== undefined && count > max)
		return [
			{
				status: "error",
				message: (
					<span>
						Expected {!exactly && "at most "}
						{formatInteger(max)} {tag} {max === 1 ? "tag" : "tags"}
					</span>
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

/** Path of the channel tag */
export const CHANNEL_PATH: Path = [
	["rss", 0],
	["channel", 0],
];

export type ParentLevel = "channel" | "item" | "podcast:liveItem";

export type Parent = { level: ParentLevel; tag: XML; path: Path };

/** List the channel, items and live items at the given levels, with their paths */
export function getParents(xml: XML, levels: ParentLevel[]): Parent[] {
	const channel = xml.rss?.at(0)?.channel?.at(0);
	if (!channel) return [];

	const parents: Parent[] = [];
	if (levels.includes("channel"))
		parents.push({ level: "channel", tag: channel, path: CHANNEL_PATH });
	for (const level of ["item", "podcast:liveItem"] as const) {
		if (!levels.includes(level)) continue;
		const tags = channel[level] ?? [];
		for (let i = 0; i < tags.length; i++)
			parents.push({
				level,
				tag: tags[i],
				path: [...CHANNEL_PATH, [level, i]],
			});
	}
	return parents;
}

/** Parent levels that hold episodes; a live item accepts every child of an item */
export const ITEM_LEVELS: ParentLevel[] = ["item", "podcast:liveItem"];

type CheckTagOptions<E extends ElementName> = Parameters<typeof checkTag<E>>[3];

/** Check the tags named `name` in every parent at the given levels, noting when the feed has none */
export function checkTagAtLevels<E extends ElementName>(
	xml: XML,
	name: E,
	levels: ParentLevel[],
	options: CheckTagOptions<E> & { max?: number },
): TestOutput[] {
	const { max, ...rest } = options;
	const outputs: TestOutput[] = [];
	let count = 0;
	for (const { tag, path } of getParents(xml, levels)) {
		count += tag[name]?.length ?? 0;
		outputs.push(
			...checkTag(tag[name], name, path, {
				...rest,
				limits: { min: 0, max },
			}),
		);
	}
	if (count === 0) outputs.push(optionalTagAbsent(name));
	return outputs;
}

/** Number of tags named `name` in every parent at the given levels */
export function countTags(
	xml: XML,
	name: string,
	levels: ParentLevel[],
): number {
	return getParents(xml, levels).reduce(
		(sum, { tag }) => sum + (tag[name]?.length ?? 0),
		0,
	);
}

/** An error output when the value does not match the schema, suggesting the intended option of an enum */
export function checkSchema(
	schema: z.ZodType,
	value: string | undefined,
): UnanchoredOutput[] {
	if (schema instanceof z.ZodEnum)
		return checkOption(value ?? "", schema.options as string[], {
			aliases: schema.meta()?.aliases,
		});
	const error = schema.safeParse(value).error;
	return error ? [{ status: "error", message: error }] : [];
}

/** An error when the value is not one of the options, suggesting the option an alias or near spelling stands for */
export function checkOption(
	value: string | undefined,
	options: readonly string[],
	{
		ignoreCase = false,
		aliases = {},
	}: { ignoreCase?: boolean; aliases?: Record<string, string> } = {},
): UnanchoredOutput[] {
	if (value === undefined) return [];
	const normalize = (option: string) =>
		ignoreCase ? option.toLowerCase() : option;
	if (options.some((option) => normalize(option) === normalize(value)))
		return [];

	const closest =
		aliases[value.trim().toLowerCase()] ?? findClosestMatch(value, options);
	return [
		{
			status: "error",
			message: closest ? (
				<>
					Unrecognized value - did you mean <code>{closest}</code>?
				</>
			) : (
				<>Expected {formatOptions(options)}</>
			),
		},
	];
}

/** Options as code joined with commas and a final "or" */
export function formatOptions(options: readonly string[]): ReactNode {
	return options.map((option, i) => (
		<span key={option}>
			{i === 0 ? "" : i === options.length - 1 ? " or " : ", "}
			<code>{option}</code>
		</span>
	));
}

export const NONEMPTY = z.string().trim().nonempty();

/** A URI of any scheme, such as https, ipfs or magnet */
export const URI = z
	.string()
	.trim()
	.refine((value) => URL.canParse(value), "Not a valid URI");

/** An error for a MIME type that is malformed or absent from the known list, with the likely intended type */
export function checkMimeType(value: string | undefined): UnanchoredOutput[] {
	if (value === undefined) return [];
	const trimmed = value.trim();
	const essence = trimmed.split(";")[0].trim().toLowerCase();
	if (KNOWN_MIME_TYPES.some((type) => type.toLowerCase() === essence))
		return [];

	const problem = MIME_TYPE_FORMAT.test(trimmed)
		? "Unrecognized MIME type"
		: "Malformed MIME type";
	const closest = MIME_TYPE_ALIASES[essence] ?? _closestMimeType(essence);
	return [
		{
			status: "error",
			message: closest ? (
				<>
					{problem} - did you mean <code>{closest}</code>?
				</>
			) : (
				problem
			),
		},
	];
}

/** The known type closest to `essence`, comparing subtypes when known types share its top-level type */
function _closestMimeType(essence: string): string | undefined {
	const prefix = essence.slice(0, essence.indexOf("/") + 1);
	const subtypes = KNOWN_MIME_TYPES.filter(
		(type) => prefix && type.toLowerCase().startsWith(prefix),
	).map((type) => type.slice(prefix.length));
	if (subtypes.length === 0) return findClosestMatch(essence, KNOWN_MIME_TYPES);
	const closest = findClosestMatch(essence.slice(prefix.length), subtypes);
	return closest && prefix + closest;
}

export const TRUE_FALSE = z
	.enum(["true", "false"])
	.meta({ aliases: { yes: "true", no: "false" } });
export const YES_NO = z
	.enum(["yes", "no"])
	.meta({ aliases: { true: "yes", false: "no" } });

/** A whole number of zero or more */
export const NATURAL_NUMBER = z
	.string()
	.trim()
	.regex(/^\d+$/, "Expected a whole number");

/** A non-zero whole number, as Apple requires for episode and season numbers */
export const NONZERO_INTEGER = z
	.string()
	.trim()
	.regex(/^[1-9]\d*$/, "Expected a non-zero whole number such as 1, 2 or 3");

/** A decimal number of zero or more, such as 12 or 12.5 */
export const DECIMAL_NUMBER = z
	.string()
	.trim()
	.regex(/^\d+(?:\.\d+)?$/, "Expected a number such as 12 or 12.5");

/** Whether a value is Yes, the only value Apple Podcasts acts on in block and complete tags */
export function isAppleYes(text: string | undefined): boolean {
	return text?.trim().toLowerCase() === "yes";
}

/** Warn about a value other than Yes or No, since Apple Podcasts acts only on Yes */
export function checkAppleYes(text: string | undefined): UnanchoredOutput[] {
	const value = text?.trim() ?? "";
	if (["yes", "no"].includes(value.toLowerCase())) return [];
	return [
		{
			status: "warn",
			message: ["true", "1"].includes(value.toLowerCase()) ? (
				<>
					Apple Podcasts acts only on <code>Yes</code> - did you mean{" "}
					<code>Yes</code>?
				</>
			) : (
				<>
					Apple Podcasts acts only on <code>Yes</code> - <code>{value}</code>{" "}
					has no effect
				</>
			),
		},
	];
}

const HYPERTEXT_URL = z.url({ protocol: /^https?$/ });

/** Validate a hypertext URL, warning on http since the namespace requires https */
export function checkHypertextURL(
	value: string | undefined,
): UnanchoredOutput[] {
	if (value === undefined) return [];
	const url = value.trim();
	if (!HYPERTEXT_URL.safeParse(url).success)
		return [{ status: "error", message: "Not a valid web URL" }];
	if (url.toLowerCase().startsWith("http:"))
		return [
			{
				status: "warn",
				message: "Expected an https URL - the specification requires https",
			},
		];
	return [];
}

/** Validate a date against RFC 2822, which Apple Podcasts requires */
export function checkRFC2822(value: string | undefined): UnanchoredOutput[] {
	const parsed = parseRFC2822(value ?? "");
	if (!parsed.valid)
		return [
			{
				status: "error",
				message: (
					<>
						Expected an RFC 2822 date such as <code>{RFC_2822_EXAMPLE}</code>
					</>
				),
			},
		];
	return [];
}

/** Validate a BCP 47 language tag such as en or pt-BR */
export function checkLanguageTag(
	value: string | undefined,
): UnanchoredOutput[] {
	if (value === undefined) return [];
	const intended = _intendedLanguageTag(value);
	const suggestion = intended && (
		<>
			{" "}
			- did you mean <code>{intended}</code>?
		</>
	);
	try {
		const [locale] = Intl.getCanonicalLocales(value.trim());
		if (locale && _languageName(locale) === undefined)
			return [
				{
					status: "warn",
					message: (
						<>
							<code>{value}</code> is well-formed, but its language code is not
							a known ISO 639 code{suggestion}
						</>
					),
				},
			];
		return [];
	} catch {
		return [
			{
				status: "error",
				message: intended ? (
					<>Expected a BCP 47 language tag{suggestion}</>
				) : (
					<>
						Expected a BCP 47 language tag such as <code>en</code> or{" "}
						<code>pt-BR</code> - found <code>{value}</code>
					</>
				),
			},
		];
	}
}

/** The tag a malformed or unknown language value stands for: a language name, or underscores in place of hyphens */
function _intendedLanguageTag(value: string): string | undefined {
	const trimmed = value.trim();
	const byName = LANGUAGE_CODES_BY_NAME.get(trimmed.toLowerCase());
	if (byName) return byName;
	if (!trimmed.includes("_")) return undefined;
	try {
		const [locale] = Intl.getCanonicalLocales(trimmed.replaceAll("_", "-"));
		return locale && _languageName(locale) !== undefined ? locale : undefined;
	} catch {
		return undefined;
	}
}

const LANGUAGE_NAMES = new Intl.DisplayNames(["en"], {
	type: "language",
	fallback: "none",
});

/** Current two-letter ISO 639-1 codes keyed by their lower-case English language names */
const LANGUAGE_CODES_BY_NAME: ReadonlyMap<string, string> = (() => {
	const letters = "abcdefghijklmnopqrstuvwxyz";
	const codes = new Map<string, string>();
	for (const first of letters)
		for (const second of letters) {
			const code = first + second;
			const name = LANGUAGE_NAMES.of(code);
			const key = name?.toLowerCase();
			if (key && !codes.has(key) && Intl.getCanonicalLocales(code)[0] === code)
				codes.set(key, code);
		}
	return codes;
})();

/** English name of a language tag's primary language, or undefined when the code is unknown */
function _languageName(locale: string): string | undefined {
	return LANGUAGE_NAMES.of(new Intl.Locale(locale).language);
}

/** English name of a well-formed language tag, such as English (United States) for en-US */
export function describeLanguage(value: string): string | undefined {
	try {
		const [locale] = Intl.getCanonicalLocales(value.trim());
		if (!locale || _languageName(locale) === undefined) return undefined;
		return LANGUAGE_NAMES.of(locale);
	} catch {
		return undefined;
	}
}

/** Merge outputs that repeat the same status and message into one output with every anchor */
export function mergeRepeatedOutputs(outputs: TestOutput[]): TestOutput[] {
	const groups = new Map<string | symbol, TestOutput>();
	for (const output of outputs) {
		const key =
			output.anchors.length === 0
				? Symbol()
				: `${output.status}|${_messageText(output.message)}`;
		const existing = groups.get(key);
		groups.set(
			key,
			existing
				? { ...existing, anchors: [...existing.anchors, ...output.anchors] }
				: output,
		);
	}
	return [...groups.values()];
}

/** Plain text of a message, used to detect repeated messages */
function _messageText(message: TestOutput["message"]): string {
	if (message instanceof z.ZodError)
		return message.issues.map((issue) => issue.message).join("; ");
	return _nodeText(message);
}

function _nodeText(node: ReactNode): string {
	if (node === null || node === undefined || typeof node === "boolean")
		return "";
	if (typeof node === "string" || typeof node === "number") return `${node}`;
	if (Array.isArray(node)) return node.map(_nodeText).join("");
	if (isValidElement<{ children?: ReactNode }>(node))
		return _nodeText(node.props.children);
	return "";
}
