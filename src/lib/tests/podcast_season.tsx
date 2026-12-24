import type { Test, TestArgs } from "./_index";
import { ITEM_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkSchema, WHOLE_SEASON_NUMBER } from "./_values";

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
			text: ({ text }) => checkSchema(WHOLE_SEASON_NUMBER, text),
		}),
} satisfies Test;
