import type { Test, TestArgs } from "./_index";
import { checkTagAtLevels, ITEM_LEVELS, URI } from "./_utils";

export default {
	key: "podcast:contentLink",
	group: "podcast",
	name: <code>&lt;podcast:contentLink&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:contentLink", ITEM_LEVELS, {
			attributes: [{ name: "href", requirement: "required", schema: URI }],
		}),
} satisfies Test;
