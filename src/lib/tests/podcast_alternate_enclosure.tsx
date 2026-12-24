import * as z from "zod";
import type {
	Path,
	Test,
	TestArgs,
	TestOutput,
	UnanchoredOutput,
} from "./_index";
import { checkLanguageTag } from "./_language";
import { getParents, ITEM_LEVELS } from "./_parents";
import { checkTag, optionalTagAbsent } from "./_tags";
import {
	checkMimeType,
	DECIMAL_NUMBER,
	NATURAL_NUMBER,
	NONEMPTY,
	TRUE_FALSE,
	URI,
} from "./_values";

/** Subresource integrity hashes, each an algorithm and a base64 digest such as sha384-ExVq… */
const SRI = /^(?:sha256|sha384|sha512)-[A-Za-z0-9+/]+={0,2}(?:\?\S*)?$/;

export default {
	key: "podcast:alternateEnclosure",
	group: "podcast",
	name: <code>&lt;podcast:alternateEnclosure&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		let count = 0;
		for (const { tag, path } of getParents(xml, ITEM_LEVELS)) {
			const enclosures = tag["podcast:alternateEnclosure"] ?? [];
			count += enclosures.length;
			outputs.push(
				...checkTag(enclosures, "podcast:alternateEnclosure", path, {
					attributes: [
						{
							name: "type",
							requirement: "required",
							validator: ({ attributes }) => checkMimeType(attributes.type),
						},
						{
							name: "length",
							requirement: "optional",
							schema: NATURAL_NUMBER,
						},
						{
							name: "bitrate",
							requirement: "optional",
							schema: DECIMAL_NUMBER,
						},
						{ name: "height", requirement: "optional", schema: NATURAL_NUMBER },
						{
							name: "lang",
							requirement: "optional",
							validator: ({ attributes }) => checkLanguageTag(attributes.lang),
						},
						{
							name: "title",
							requirement: "optional",
						},
						{
							name: "rel",
							requirement: "optional",
						},
						{ name: "codecs", requirement: "optional", schema: NONEMPTY },
						{ name: "default", requirement: "optional", schema: TRUE_FALSE },
					],
					children: [
						{ name: "podcast:source", min: 1 },
						{ name: "podcast:integrity", min: 0, max: 1 },
					],
				}),
			);
			enclosures.forEach((enclosure, i) => {
				const enclosurePath: Path = [
					...path,
					["podcast:alternateEnclosure", i],
				];
				outputs.push(
					...checkTag(
						enclosure["podcast:source"],
						"podcast:source",
						enclosurePath,
						{
							attributes: [
								{ name: "uri", requirement: "required", schema: URI },
								{
									name: "contentType",
									requirement: "optional",
									validator: ({ attributes }) =>
										checkMimeType(attributes.contentType),
								},
							],
						},
					),
					...checkTag(
						enclosure["podcast:integrity"],
						"podcast:integrity",
						enclosurePath,
						{
							attributes: [
								{
									name: "type",
									requirement: "required",
									schema: z.enum(["sri", "pgp-signature"]).meta({
										aliases: {
											sha256: "sri",
											sha384: "sri",
											sha512: "sri",
											pgp: "pgp-signature",
										},
									}),
								},
								{
									name: "value",
									requirement: "required",
									schema: NONEMPTY,
									validator: ({ attributes }) => _checkIntegrity(attributes),
								},
							],
						},
					),
				);
			});
		}
		if (count === 0)
			outputs.push(optionalTagAbsent("podcast:alternateEnclosure"));
		return outputs;
	},
} satisfies Test;

function _checkIntegrity({
	type,
	value,
}: Record<string, string | undefined>): UnanchoredOutput[] {
	if (type !== "sri" || value === undefined || value.trim() === "") return [];
	if (
		value
			.trim()
			.split(/\s+/)
			.every((hash) => SRI.test(hash))
	)
		return [];
	return [
		{
			status: "error",
			message: (
				<>
					Expected an SRI string such as <code>sha384-ExVqijgYHm15…</code>
				</>
			),
		},
	];
}
