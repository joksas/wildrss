import * as z from "zod";
import type { Test, TestArgs, TestOutput } from "./_index";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkRemoteItems, MEDIUMS } from "./_remote_item";
import { checkTag } from "./_tags";
import { checkSchema } from "./_values";

export default {
	key: "podcast:medium",
	group: "podcast",
	name: <code>&lt;podcast:medium&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const channel = getChannel(xml);
		if (!channel) return [];
		const tags = channel["podcast:medium"];
		const outputs = checkTag(tags, "podcast:medium", CHANNEL_PATH, {
			limits: { min: 0, max: 1 },
			text: ({ text }) => checkSchema(z.enum(MEDIUMS), text?.trim()),
		});

		const value = tags?.at(0)?.["@text"]?.trim();
		const medium = MEDIUMS.find((medium) => medium === value);
		if (medium)
			outputs.push({
				status: "info",
				message: `Feed medium is ${medium}`,
				anchors: [],
			});
		if (!tags?.length)
			outputs.push({
				status: "absent",
				message: "No <podcast:medium> tag - apps assume podcast (optional)",
				anchors: [],
			});

		const remoteItems = channel["podcast:remoteItem"];
		const isList =
			medium !== undefined && (medium === "mixed" || medium.endsWith("L"));
		outputs.push(...checkRemoteItems(remoteItems, CHANNEL_PATH));
		if (isList && !remoteItems?.length)
			outputs.push({
				status: "error",
				message: "A list feed must contain at least one remote item",
				anchors: [
					{
						kind: "absentElement",
						parent: CHANNEL_PATH,
						name: "podcast:remoteItem",
					},
				],
			} satisfies TestOutput);
		if (isList && channel.item?.length)
			outputs.push({
				status: "warn",
				message:
					"Apps do not expect episodes in a list feed - it should hold only remote items",
				anchors: channel.item.map((_, i) => ({
					kind: "element",
					path: [...CHANNEL_PATH, ["item", i]],
				})),
			});
		if (!isList && remoteItems?.length)
			outputs.push({
				status: "warn",
				message: (
					<>
						Remote items in <code>&lt;channel&gt;</code> are meant for list
						mediums such as <code>podcastL</code> or <code>mixed</code>
					</>
				),
				anchors: remoteItems.map((_, i) => ({
					kind: "element",
					path: [...CHANNEL_PATH, ["podcast:remoteItem", i]],
				})),
			});
		return outputs;
	},
} satisfies Test;
