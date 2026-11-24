import type { Test, TestArgs, TestOutput } from "./_index";
import {
	CHANNEL_PATH,
	checkRFC2822,
	checkTag,
	getParents,
	ITEM_LEVELS,
} from "./_utils";

export default {
	key: "pubDate",
	group: "rss",
	name: <code>&lt;pubDate&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = checkTag(
			xml.rss?.at(0)?.channel?.at(0)?.pubDate,
			"pubDate",
			CHANNEL_PATH,
			{
				limits: { min: 0, max: 1 },
				text: ({ text }) => checkRFC2822(text),
			},
		);

		for (const { level, tag, path } of getParents(xml, ITEM_LEVELS)) {
			const dates = tag.pubDate;
			if (!dates?.length && level === "item")
				outputs.push({
					status: "warn",
					message:
						"Episode has no publication date - Apple Podcasts shows it on episodic shows",
					anchors: [{ kind: "absentElement", parent: path, name: "pubDate" }],
				});
			outputs.push(
				...checkTag(dates, "pubDate", path, {
					limits: { min: 0, max: 1 },
					text: ({ text }) => checkRFC2822(text),
				}),
			);
		}
		return outputs;
	},
} satisfies Test;
