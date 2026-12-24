import type { Test, TestArgs } from "./_index";
import { ALL_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkSchema, NONEMPTY } from "./_values";

export default {
	key: "itunes:title",
	group: "itunes",
	name: <code>&lt;itunes:title&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "itunes:title", ALL_LEVELS, {
			max: 1,
			text: ({ text }) => checkSchema(NONEMPTY, text),
		}),
} satisfies Test;
