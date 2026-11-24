import type { Test, TestArgs } from "./_index";
import { CHANNEL_PATH, checkTag } from "./_utils";

export default {
	key: "itunes:owner",
	group: "itunes",
	name: <code>&lt;itunes:owner&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const owners = xml.rss?.at(0)?.channel?.at(0)?.["itunes:owner"];
		const outputs = checkTag(owners, "itunes:owner", CHANNEL_PATH, {
			limits: { min: 0, max: 1, reportAbsent: true },
			children: [
				{ name: "itunes:name", min: 1, max: 1 },
				{ name: "itunes:email", min: 1, max: 1 },
			],
		});
		if (owners?.length)
			outputs.push({
				status: "info",
				message:
					"Apple's current guide no longer lists this tag - other directories may still read its email",
				anchors: [
					{ kind: "element", path: [...CHANNEL_PATH, ["itunes:owner", 0]] },
				],
			});
		return outputs;
	},
} satisfies Test;
