import * as z from "zod";
import type { Test, TestArgs, TestOutput } from "./_index";
import { checkTag, getParents, optionalTagAbsent } from "./_utils";

const ALLOWED_PROTOCOLS = ["irc", "xmpp", "nostr", "matrix"] as const;
const NONEMPTY = z.string().trim().nonempty();

export default {
	key: "podcast:chat",
	group: "podcast",
	name: <code>&lt;podcast:chat&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		let numChats = 0;
		for (const { tag, path } of getParents(xml, [
			"channel",
			"item",
			"podcast:liveItem",
		])) {
			const chats = tag["podcast:chat"];
			numChats += chats?.length ?? 0;
			outputs.push(
				...checkTag(chats, "podcast:chat", path, {
					limits: { min: 0, max: 1 },
					attributes: [
						{ name: "server", requirement: "required", schema: NONEMPTY },
						{
							name: "protocol",
							requirement: "required",
							schema: z.enum(ALLOWED_PROTOCOLS).meta({
								aliases: { jabber: "xmpp" },
							}),
						},
						{ name: "accountId", requirement: "optional", schema: NONEMPTY },
						{ name: "space", requirement: "optional", schema: NONEMPTY },
					],
				}),
			);
		}

		if (numChats === 0) outputs.push(optionalTagAbsent("podcast:chat"));
		return outputs;
	},
} satisfies Test;
