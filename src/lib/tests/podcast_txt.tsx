import type { Test, TestArgs } from "./_index";
import { ALL_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkSchema, TRUE_FALSE } from "./_values";

export default {
	key: "podcast:txt",
	group: "podcast",
	name: <code>&lt;podcast:txt&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:txt", ALL_LEVELS, {
			attributes: [
				{
					name: "purpose",
					requirement: "optional",
				},
			],
			text: ({ text, attributes }) =>
				attributes.purpose === "ai-content"
					? checkSchema(TRUE_FALSE, text?.trim())
					: [],
		}),
} satisfies Test;
