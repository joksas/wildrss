import { WebURL } from "../url";
import type { Test, TestArgs } from "./_index";
import { ALL_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";

export default {
	key: "podcast:funding",
	group: "podcast",
	name: <code>&lt;podcast:funding&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:funding", ALL_LEVELS, {
			attributes: [{ name: "url", requirement: "required", schema: WebURL }],
		}),
} satisfies Test;
