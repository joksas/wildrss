import type { Test, TestArgs } from "./_index";
import { checkTagAtLevels } from "./_tags";
import { checkSchema, NONEMPTY } from "./_values";

export default {
	key: "itunes:applepodcastsverify",
	group: "itunes",
	name: <code>&lt;itunes:applepodcastsverify&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "itunes:applepodcastsverify", ["channel"], {
			max: 1,
			text: ({ text }) => checkSchema(NONEMPTY, text),
		}),
} satisfies Test;
