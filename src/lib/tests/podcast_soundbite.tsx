import type { Test, TestArgs } from "./_index";
import { ITEM_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { DECIMAL_NUMBER } from "./_values";

export default {
	key: "podcast:soundbite",
	group: "podcast",
	name: <code>&lt;podcast:soundbite&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:soundbite", ITEM_LEVELS, {
			attributes: [
				{ name: "startTime", requirement: "required", schema: DECIMAL_NUMBER },
				{ name: "duration", requirement: "required", schema: DECIMAL_NUMBER },
			],
		}),
} satisfies Test;
