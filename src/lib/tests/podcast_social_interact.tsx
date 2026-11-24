import * as z from "zod";
import { WebURL } from "../url";
import type { Test, TestArgs, TestOutput } from "./_index";
import {
	checkTag,
	getParents,
	ITEM_LEVELS,
	NATURAL_NUMBER,
	NONEMPTY,
	optionalTagAbsent,
	URI,
} from "./_utils";

/** Protocols of socialprotocols.txt in the podcast namespace repository */
const PROTOCOLS = [
	"disabled",
	"activitypub",
	"twitter",
	"lightning",
	"atproto",
	"hive",
	"matrix",
	"nostr",
] as const;

type Attributes = Record<string, string | undefined>;

/** A disabled tag only turns comments off, so it needs no other attributes */
const requiredUnlessDisabled = ({ protocol }: Attributes) =>
	protocol === "disabled" ? "optional" : "required";

export default {
	key: "podcast:socialInteract",
	group: "podcast",
	name: <code>&lt;podcast:socialInteract&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		let count = 0;
		for (const { tag, path } of getParents(xml, ["channel", ...ITEM_LEVELS])) {
			const tags = tag["podcast:socialInteract"] ?? [];
			count += tags.length;
			outputs.push(
				...checkTag(tags, "podcast:socialInteract", path, {
					attributes: [
						{
							name: "protocol",
							requirement: "required",
							schema: z.enum(PROTOCOLS).meta({
								aliases: {
									mastodon: "activitypub",
									fediverse: "activitypub",
									bluesky: "atproto",
									x: "twitter",
								},
							}),
						},
						{
							name: "uri",
							requirement: requiredUnlessDisabled,
							schema: URI,
						},
						{ name: "accountId", requirement: "optional", schema: NONEMPTY },
						{ name: "accountUrl", requirement: "optional", schema: WebURL },
						{
							name: "priority",
							requirement: "optional",
							schema: NATURAL_NUMBER,
						},
					],
				}),
			);
		}
		if (count === 0) outputs.push(optionalTagAbsent("podcast:socialInteract"));
		return outputs;
	},
} satisfies Test;
