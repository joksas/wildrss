import type { Test, TestArgs } from "./_index";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkTag } from "./_tags";
import { checkRFC2822 } from "./_values";

export default {
	key: "lastBuildDate",
	group: "rss",
	name: <code>&lt;lastBuildDate&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTag(getChannel(xml)?.lastBuildDate, "lastBuildDate", CHANNEL_PATH, {
			limits: { min: 0, max: 1 },
			text: ({ text }) => checkRFC2822(text),
		}),
} satisfies Test;
