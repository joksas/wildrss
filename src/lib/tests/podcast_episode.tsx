import * as z from "zod";
import type { Test, TestArgs } from "./_index";
import { ITEM_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkSchema } from "./_values";

const EPISODE = z
	.string()
	.trim()
	.regex(/^-?\d+(?:\.\d+)?$/, "Expected an episode number such as 3 or 315.5");

export default {
	key: "podcast:episode",
	group: "podcast",
	name: <code>&lt;podcast:episode&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:episode", ITEM_LEVELS, {
			max: 1,
			attributes: [
				{
					name: "display",
					requirement: "optional",
				},
			],
			text: ({ text }) => checkSchema(EPISODE, text),
		}),
} satisfies Test;
