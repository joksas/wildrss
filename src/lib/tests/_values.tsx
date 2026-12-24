import type { ReactNode } from "react";
import * as z from "zod";
import { findAlias, findClosestMatch } from "../closest_match";
import {
	KNOWN_MIME_TYPES,
	MIME_TYPE_ALIASES,
	MIME_TYPE_FORMAT,
} from "../mime_types";
import { isRFC2822, RFC_2822_EXAMPLE } from "../rfc2822";
import type { UnanchoredOutput } from "./_index";

declare module "zod" {
	interface GlobalMeta {
		/** Common wrong values, in lower case, mapped to the option they stand for in this field */
		aliases?: Record<string, string>;
	}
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
	if (!error) return [];
	const message = error.issues.map((issue) => issue.message).join("; ");
	return [{ status: "error", message }];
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

	const closest = findAlias(value, aliases) ?? findClosestMatch(value, options);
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

export const NONEMPTY = z.string().trim().nonempty("Value is empty");

/** An AT Protocol URI, whose DID authority is not a valid URL host (atproto.com/specs/at-uri-scheme) */
const AT_URI = /^at:\/\/did:[a-z]+:[\w.:%-]+(?:\/\S*)?$/;

/** A URI of any scheme, such as https, ipfs, magnet or at */
export const URI = z
	.string()
	.trim()
	.refine(
		(value) => URL.canParse(value) || AT_URI.test(value),
		"Not a valid URI",
	);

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
	const closest =
		findAlias(essence, MIME_TYPE_ALIASES) ?? _closestMimeType(essence);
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
/** Either boolean in any case, such as True */
export const TRUE_FALSE_ANY_CASE = z.stringbool({
	truthy: ["true"],
	falsy: ["false"],
});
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

/** A season number of the podcast namespace, which may be zero or negative */
export const WHOLE_SEASON_NUMBER = z
	.string()
	.trim()
	.regex(/^-?\d+$/, "Expected a whole season number");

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
	if (value === "") return [{ status: "warn", message: "Tag is empty" }];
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
	if (isRFC2822(value ?? "")) return [];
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
}
