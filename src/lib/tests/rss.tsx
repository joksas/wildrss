import * as z from "zod";
import type { Path, Test, TestArgs, TestOutput } from "./_index";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkTag } from "./_tags";

const ROOT: Path = [];

export default {
	key: "rss",
	group: "rss",
	name: <code>&lt;rss&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs = checkTag(xml.rss, "rss", ROOT, {
			limits: { min: 1, max: 1 },
			attributes: [
				{
					name: "version",
					requirement: "required",
					schema: z.literal("2.0", {
						error: "Expected 2.0 - Apple Podcasts requires RSS 2.0",
					}),
				},
			],
			children: [{ name: "channel", min: 1, max: 1 }],
		});

		const channel = getChannel(xml);
		if (channel && (channel.item?.length ?? 0) === 0)
			outputs.push({
				status: "error",
				message: "Feed has no episodes - Apple Podcasts requires at least one",
				anchors: [
					{ kind: "absentElement", parent: CHANNEL_PATH, name: "item" },
				],
			} satisfies TestOutput);
		return outputs;
	},
} satisfies Test;
