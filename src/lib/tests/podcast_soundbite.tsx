import type { Test, TestArgs } from "./_index";
import { checkTagAtLevels, DECIMAL_NUMBER, ITEM_LEVELS } from "./_utils";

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
