import * as z from "zod";
import { WebURL } from "../url";
import type { Test, TestArgs } from "./_index";
import {
	checkMimeType,
	checkRFC2822,
	checkSchema,
	checkTagAtLevels,
	NATURAL_NUMBER,
	NONEMPTY,
} from "./_utils";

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
					validator: ({ attributes }) =>
						attributes.pubdate === undefined
							? []
							: checkRFC2822(attributes.pubdate),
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
					schema: z
						.string()
						.trim()
						.regex(/^-?\d+$/, "Expected a whole season number"),
				},
			],
			text: ({ text }) => [...checkSchema(NONEMPTY, text)],
		}),
} satisfies Test;
