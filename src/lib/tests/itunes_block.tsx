import type { Anchor, Test, TestArgs, TestOutput } from "./_index";
import { ALL_LEVELS, CHANNEL_PATH, getChannel, getParents } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkAppleYes, isAppleYes } from "./_values";

export default {
	key: "itunes:block",
	group: "itunes",
	name: <code>&lt;itunes:block&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs = checkTagAtLevels(xml, "itunes:block", ALL_LEVELS, {
			max: 1,
			text: ({ text }) => checkAppleYes(text),
		});

		const channel = getChannel(xml);
		if (isAppleYes(channel?.["itunes:block"]?.at(0)?.["@text"]))
			outputs.push({
				status: "warn",
				message: "Apple Podcasts hides this show",
				anchors: [
					{ kind: "text", path: [...CHANNEL_PATH, ["itunes:block", 0]] },
				],
			});

		const hidden: Anchor[] = getParents(xml, ["item"]).flatMap(
			({ tag, path }) =>
				isAppleYes(tag["itunes:block"]?.at(0)?.["@text"])
					? [{ kind: "element", path: [...path, ["itunes:block", 0]] }]
					: [],
		);
		if (hidden.length > 0)
			outputs.push({
				status: "info",
				message: "Apple Podcasts hides these episodes",
				anchors: hidden,
			} satisfies TestOutput);
		return outputs;
	},
} satisfies Test;
