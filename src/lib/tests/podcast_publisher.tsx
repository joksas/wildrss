import type { Path, Test, TestArgs, TestOutput } from "./_index";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkRemoteItems } from "./_remote_item";
import { checkTag, optionalTagAbsent } from "./_tags";

export default {
	key: "podcast:publisher",
	group: "podcast",
	name: <code>&lt;podcast:publisher&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const publishers = getChannel(xml)?.["podcast:publisher"];
		if (!publishers?.length) return [optionalTagAbsent("podcast:publisher")];
		const outputs: TestOutput[] = checkTag(
			publishers,
			"podcast:publisher",
			CHANNEL_PATH,
			{
				limits: { min: 0, max: 1 },
				children: [{ name: "podcast:remoteItem", min: 1, max: 1 }],
			},
		);
		publishers.forEach((publisher, i) => {
			const path: Path = [...CHANNEL_PATH, ["podcast:publisher", i]];
			const remoteItems = publisher["podcast:remoteItem"];
			outputs.push(...checkRemoteItems(remoteItems, path));
			remoteItems?.forEach((remoteItem, j) => {
				const attributes = remoteItem["@attributes"]?.[0] ?? {};
				const remotePath: Path = [...path, ["podcast:remoteItem", j]];
				if (attributes.medium !== "publisher")
					outputs.push({
						status: "error",
						message: (
							<>
								A publisher's remote item must have{" "}
								<code>medium="publisher"</code>
							</>
						),
						anchors: [
							attributes.medium === undefined
								? { kind: "absentAttribute", path: remotePath, name: "medium" }
								: { kind: "attribute", path: remotePath, name: "medium" },
						],
					});
			});
		});
		return outputs;
	},
} satisfies Test;
