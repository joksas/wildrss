import { formatInteger } from "../number";
import type { Test, TestArgs } from "./_index";
import { ITEM_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkSchema, NONZERO_INTEGER } from "./_values";

export default {
	key: "itunes:season",
	group: "itunes",
	name: <code>&lt;itunes:season&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const seasons = new Set<string>();
		const outputs = checkTagAtLevels(xml, "itunes:season", ITEM_LEVELS, {
			max: 1,
			text: ({ text }) => {
				const problems = checkSchema(NONZERO_INTEGER, text);
				if (problems.length === 0) seasons.add(`${Number(text)}`);
				return problems;
			},
		});
		if (seasons.size > 0)
			outputs.push({
				status: "info",
				message:
					seasons.size === 1
						? "Feed has 1 season - Apple Podcasts shows season numbers once there are 2"
						: `Feed has ${formatInteger(seasons.size)} seasons`,
				anchors: [],
			});
		return outputs;
	},
} satisfies Test;
