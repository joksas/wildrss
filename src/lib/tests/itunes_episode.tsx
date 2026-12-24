import { formatInteger } from "../number";
import type { Test, TestArgs, TestOutput } from "./_index";
import { getParents, ITEM_LEVELS } from "./_parents";
import { checkTag } from "./_tags";
import { checkSchema, NONZERO_INTEGER } from "./_values";

export default {
	key: "itunes:episode",
	group: "itunes",
	name: <code>&lt;itunes:episode&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		let numbered = 0;
		const items = getParents(xml, ["item"]);

		for (const { level, tag, path } of getParents(xml, ITEM_LEVELS)) {
			const episodes = tag["itunes:episode"];
			outputs.push(
				...checkTag(episodes, "itunes:episode", path, {
					limits: { min: 0, max: 1 },
					text: ({ text }) => checkSchema(NONZERO_INTEGER, text),
				}),
			);
			const episode = episodes?.at(0)?.["@text"]?.trim();
			if (level === "item" && episode) numbered++;
		}

		outputs.push(
			numbered === 0
				? {
						status: "absent",
						message: "Episodes are not numbered (optional for episodic shows)",
						anchors: [],
					}
				: {
						status: "info",
						message: `${formatInteger(numbered)} of ${formatInteger(items.length)} episodes are numbered`,
						anchors: [],
					},
		);
		return outputs;
	},
} satisfies Test;
