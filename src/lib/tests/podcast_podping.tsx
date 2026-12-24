import type { Test, TestArgs } from "./_index";
import { checkTagAtLevels } from "./_tags";
import { TRUE_FALSE } from "./_values";

export default {
	key: "podcast:podping",
	group: "podcast",
	name: <code>&lt;podcast:podping&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:podping", ["channel"], {
			max: 1,
			attributes: [
				{
					name: "usesPodping",
					requirement: "optional",
					schema: TRUE_FALSE,
					validator: ({ attributes }) =>
						attributes.usesPodping === "true"
							? [
									{
										status: "info",
										message: "Feed announces its updates through Podping",
									},
								]
							: [],
				},
			],
		}),
} satisfies Test;
