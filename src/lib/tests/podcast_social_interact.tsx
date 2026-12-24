import * as z from "zod";
import { WebURL } from "../url";
import type { Test, TestArgs } from "./_index";
import { ALL_LEVELS } from "./_parents";
import { type Attributes, checkTagAtLevels } from "./_tags";
import { NATURAL_NUMBER, NONEMPTY, URI } from "./_values";

/** Protocols of socialprotocols.txt in the podcast namespace repository */
const PROTOCOL = z
	.enum([
		"disabled",
		"activitypub",
		"twitter",
		"lightning",
		"atproto",
		"hive",
		"matrix",
		"nostr",
	])
	.meta({
		aliases: {
			mastodon: "activitypub",
			fediverse: "activitypub",
			bluesky: "atproto",
			x: "twitter",
		},
	});

/** A disabled tag only turns comments off, so it needs no other attributes */
const requiredUnlessDisabled = ({ protocol }: Attributes) =>
	protocol === "disabled" ? "optional" : "required";

export default {
	key: "podcast:socialInteract",
	group: "podcast",
	name: <code>&lt;podcast:socialInteract&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:socialInteract", ALL_LEVELS, {
			attributes: [
				{ name: "protocol", requirement: "required", schema: PROTOCOL },
				{ name: "uri", requirement: requiredUnlessDisabled, schema: URI },
				{ name: "accountId", requirement: "optional", schema: NONEMPTY },
				{ name: "accountUrl", requirement: "optional", schema: WebURL },
				{ name: "priority", requirement: "optional", schema: NATURAL_NUMBER },
			],
		}),
} satisfies Test;
