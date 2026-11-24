import type { Path, Test, TestArgs } from "./_index";
import { checkRemoteItems } from "./_remote_item";
import { CHANNEL_PATH, checkTag, optionalTagAbsent } from "./_utils";

export default {
	key: "podcast:podroll",
	group: "podcast",
	name: <code>&lt;podcast:podroll&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const podrolls = xml.rss?.at(0)?.channel?.at(0)?.["podcast:podroll"];
		if (!podrolls?.length) return [optionalTagAbsent("podcast:podroll")];
		const outputs = checkTag(podrolls, "podcast:podroll", CHANNEL_PATH, {
			limits: { min: 0, max: 1 },
			children: [{ name: "podcast:remoteItem", min: 1 }],
		});
		podrolls.forEach((podroll, i) => {
			const path: Path = [...CHANNEL_PATH, ["podcast:podroll", i]];
			outputs.push(...checkRemoteItems(podroll["podcast:remoteItem"], path));
		});
		return outputs;
	},
} satisfies Test;
