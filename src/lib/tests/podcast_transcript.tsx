import { findAlias, findClosestMatch } from "../closest_match";
import { MIME_TYPE_ALIASES } from "../mime_types";
import { formatInteger, pluralize } from "../number";
import type { Test, TestArgs, UnanchoredOutput } from "./_index";
import { checkLanguageTag } from "./_language";
import { countTags, getParents, ITEM_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkHypertextURL } from "./_values";

const TRANSCRIPT_TYPES = [
	"text/plain",
	"text/html",
	"text/vtt",
	"application/json",
	"application/x-subrip",
];
const CAPTIONS_REL = "captions";

export default {
	key: "podcast:transcript",
	group: "podcast",
	name: <code>&lt;podcast:transcript&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs = checkTagAtLevels(xml, "podcast:transcript", ITEM_LEVELS, {
			attributes: [
				{
					name: "url",
					requirement: "required",
					validator: ({ attributes }) => checkHypertextURL(attributes.url),
				},
				{
					name: "type",
					requirement: "required",
					validator: ({ attributes }) => _checkType(attributes.type),
				},
				{
					name: "language",
					requirement: "optional",
					validator: ({ attributes }) => checkLanguageTag(attributes.language),
				},
				{
					name: "rel",
					requirement: "optional",
					validator: ({ attributes }) => _checkRel(attributes.rel),
				},
			],
		});
		const count = countTags(xml, "podcast:transcript", ITEM_LEVELS);
		if (count === 0) return outputs;

		const parents = getParents(xml, ITEM_LEVELS);
		const parentCount = parents.filter(
			({ tag }) => tag["podcast:transcript"],
		).length;
		outputs.push({
			status: "info",
			message: (
				<>
					Found {formatInteger(count)} <code>&lt;podcast:transcript&gt;</code>{" "}
					{pluralize(count, "tag")} in {formatInteger(parentCount)} of{" "}
					{formatInteger(parents.length)} {pluralize(parents.length, "episode")}
				</>
			),
			anchors: [],
		});
		return outputs;
	},
} satisfies Test;

function _checkType(value: string | undefined): UnanchoredOutput[] {
	if (value === undefined) return [];
	const type = value.trim().toLowerCase();
	if (TRANSCRIPT_TYPES.includes(type)) return [];

	const alias = findAlias(type, MIME_TYPE_ALIASES);
	const correction =
		alias && TRANSCRIPT_TYPES.includes(alias)
			? alias
			: findClosestMatch(type, TRANSCRIPT_TYPES);
	return [
		{
			status: "warn",
			message: correction ? (
				<>
					Expected <code>{correction}</code> - found <code>{value}</code>
				</>
			) : (
				<>
					Expected one of <code>{TRANSCRIPT_TYPES.join(", ")}</code> - found{" "}
					<code>{value}</code>
				</>
			),
		},
	];
}

function _checkRel(value: string | undefined): UnanchoredOutput[] {
	if (value === undefined || value.trim() === CAPTIONS_REL) return [];
	return [
		{
			status: "warn",
			message: (
				<>
					Expected <code>{CAPTIONS_REL}</code> - found <code>{value}</code>.
					Apps will likely ignore this value
				</>
			),
		},
	];
}
