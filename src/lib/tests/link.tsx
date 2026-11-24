import { WebURL } from "../url";
import type { Test, TestArgs, TestOutput } from "./_index";
import { checkSchema, checkTag, getParents, ITEM_LEVELS } from "./_utils";

export default {
	key: "link",
	group: "rss",
	name: <code>&lt;link&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		for (const { level, tag, path } of getParents(xml, [
			"channel",
			...ITEM_LEVELS,
		]))
			outputs.push(
				...checkTag(tag.link, "link", path, {
					limits: { min: 0, max: 1, reportAbsent: level === "channel" },
					text: ({ text }) => checkSchema(WebURL, text?.trim()),
				}),
			);
		return outputs;
	},
} satisfies Test;
