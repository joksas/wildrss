import * as z from "zod";
import type { Test, TestArgs } from "./_index";
import { checkSchema, checkTagAtLevels, ITEM_LEVELS } from "./_utils";

const SEASON = z
	.string()
	.trim()
	.regex(/^-?\d+$/, "Expected a whole season number");

export default {
	key: "podcast:season",
	group: "podcast",
	name: <code>&lt;podcast:season&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:season", ITEM_LEVELS, {
			max: 1,
			attributes: [
				{
					name: "name",
					requirement: "optional",
				},
			],
			text: ({ text }) => checkSchema(SEASON, text),
		}),
} satisfies Test;
