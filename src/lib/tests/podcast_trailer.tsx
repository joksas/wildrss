import { WebURL } from "../url";
import type { Test, TestArgs } from "./_index";
import { checkTagAtLevels } from "./_tags";
import {
	checkMimeType,
	checkRFC2822,
	checkSchema,
	NATURAL_NUMBER,
	NONEMPTY,
	WHOLE_SEASON_NUMBER,
} from "./_values";

export default {
	key: "podcast:trailer",
	group: "podcast",
	name: <code>&lt;podcast:trailer&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:trailer", ["channel"], {
			attributes: [
				{ name: "url", requirement: "required", schema: WebURL },
				{
					name: "pubdate",
					requirement: "required",
					validator: ({ attributes }) => checkRFC2822(attributes.pubdate),
				},
				{ name: "length", requirement: "optional", schema: NATURAL_NUMBER },
				{
					name: "type",
					requirement: "optional",
					validator: ({ attributes }) => checkMimeType(attributes.type),
				},
				{
					name: "season",
					requirement: "optional",
					schema: WHOLE_SEASON_NUMBER,
				},
			],
			text: ({ text }) => checkSchema(NONEMPTY, text),
		}),
} satisfies Test;
