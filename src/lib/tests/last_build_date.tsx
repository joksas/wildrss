import type { Test, TestArgs } from "./_index";
import { CHANNEL_PATH, checkRFC2822, checkTag } from "./_utils";

export default {
	key: "lastBuildDate",
	group: "rss",
	name: <code>&lt;lastBuildDate&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTag(
			xml.rss?.at(0)?.channel?.at(0)?.lastBuildDate,
			"lastBuildDate",
			CHANNEL_PATH,
			{
				limits: { min: 0, max: 1 },
				text: ({ text }) => checkRFC2822(text),
			},
		),
} satisfies Test;
