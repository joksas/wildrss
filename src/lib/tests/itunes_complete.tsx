import type { Test, TestArgs } from "./_index";
import { checkTagAtLevels } from "./_tags";
import { checkAppleYes, isAppleYes } from "./_values";

export default {
	key: "itunes:complete",
	group: "itunes",
	name: <code>&lt;itunes:complete&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "itunes:complete", ["channel"], {
			max: 1,
			text: ({ text }) =>
				isAppleYes(text)
					? [
							{
								status: "info",
								message:
									"Show is marked complete - no further episodes are expected",
							},
						]
					: checkAppleYes(text),
		}),
} satisfies Test;
