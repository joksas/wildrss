import type { Test, TestArgs } from "./_index";
import { checkSchema, checkTagAtLevels, ITEM_LEVELS, NONEMPTY } from "./_utils";

export default {
	key: "itunes:title",
	group: "itunes",
	name: <code>&lt;itunes:title&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "itunes:title", ["channel", ...ITEM_LEVELS], {
			max: 1,
			text: ({ text }) => checkSchema(NONEMPTY, text),
		}),
} satisfies Test;
