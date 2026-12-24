import * as z from "zod";
import type { Test, TestArgs } from "./_index";
import { ALL_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { NONEMPTY } from "./_values";

const PROTOCOL = z
	.enum(["irc", "xmpp", "nostr", "matrix"])
	.meta({ aliases: { jabber: "xmpp" } });

export default {
	key: "podcast:chat",
	group: "podcast",
	name: <code>&lt;podcast:chat&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:chat", ALL_LEVELS, {
			max: 1,
			attributes: [
				{ name: "server", requirement: "required", schema: NONEMPTY },
				{ name: "protocol", requirement: "required", schema: PROTOCOL },
				{ name: "accountId", requirement: "optional", schema: NONEMPTY },
				{ name: "space", requirement: "optional", schema: NONEMPTY },
			],
		}),
} satisfies Test;
