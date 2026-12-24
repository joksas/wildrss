import type { Test, TestArgs } from "./_index";
import { ITEM_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { URI } from "./_values";

export default {
	key: "podcast:contentLink",
	group: "podcast",
	name: <code>&lt;podcast:contentLink&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:contentLink", ITEM_LEVELS, {
			attributes: [{ name: "href", requirement: "required", schema: URI }],
		}),
} satisfies Test;
