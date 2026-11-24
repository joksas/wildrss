import { findClosestMatch } from "../closest_match";
import { formatInteger } from "../number";
import type { Test, TestArgs, TestOutput } from "./_index";
import {
	checkHypertextURL,
	checkLanguageTag,
	checkTag,
	getParents,
	optionalTagAbsent,
	type UnanchoredOutput,
} from "./_utils";

const TRANSCRIPT_TYPES = [
	"text/plain",
	"text/html",
	"text/vtt",
	"application/json",
	"application/x-subrip",
] as const;
const TRANSCRIPT_TYPE_CORRECTIONS: Record<string, string> = {
	"application/srt": "application/x-subrip",
	"text/srt": "application/x-subrip",
	"text/x-subrip": "application/x-subrip",
	"application/x-srt": "application/x-subrip",
	"application/vtt": "text/vtt",
	"text/json": "application/json",
};
const CAPTIONS_REL = "captions";

export default {
	key: "podcast:transcript",
	group: "podcast",
	name: <code>&lt;podcast:transcript&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		const parents = getParents(xml, ["item", "podcast:liveItem"]);
		let numTranscripts = 0;
		let numParentsWithTranscripts = 0;
		for (const { tag, path } of parents) {
			const transcripts = tag["podcast:transcript"];
			numTranscripts += transcripts?.length ?? 0;
			if (transcripts) numParentsWithTranscripts++;
			outputs.push(
				...checkTag(transcripts, "podcast:transcript", path, {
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
							validator: ({ attributes }) =>
								checkLanguageTag(attributes.language),
						},
						{
							name: "rel",
							requirement: "optional",
							validator: ({ attributes }) => _checkRel(attributes.rel),
						},
					],
				}),
			);
		}

		if (numTranscripts === 0)
			return [...outputs, optionalTagAbsent("podcast:transcript")];

		outputs.push({
			status: "info",
			message: (
				<>
					Found {formatInteger(numTranscripts)}{" "}
					<code>&lt;podcast:transcript&gt;</code>{" "}
					{numTranscripts === 1 ? "tag" : "tags"} in{" "}
					{formatInteger(numParentsWithTranscripts)} of{" "}
					{formatInteger(parents.length)}{" "}
					{parents.length === 1 ? "episode" : "episodes"}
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
	if ((TRANSCRIPT_TYPES as readonly string[]).includes(type)) return [];

	const correction =
		TRANSCRIPT_TYPE_CORRECTIONS[type] ??
		findClosestMatch(type, TRANSCRIPT_TYPES);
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
