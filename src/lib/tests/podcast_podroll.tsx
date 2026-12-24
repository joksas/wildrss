import type { Path, Test, TestArgs } from "./_index";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkRemoteItems } from "./_remote_item";
import { checkTag, optionalTagAbsent } from "./_tags";

export default {
	key: "podcast:podroll",
	group: "podcast",
	name: <code>&lt;podcast:podroll&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const podrolls = getChannel(xml)?.["podcast:podroll"];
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
