import { WebURL } from "../url";
import type { Test, TestArgs } from "./_index";
import { checkTagAtLevels, ITEM_LEVELS } from "./_utils";

export default {
	key: "podcast:funding",
	group: "podcast",
	name: <code>&lt;podcast:funding&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:funding", ["channel", ...ITEM_LEVELS], {
			attributes: [{ name: "url", requirement: "required", schema: WebURL }],
		}),
} satisfies Test;
