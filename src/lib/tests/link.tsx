import { WebURL } from "../url";
import type { Test, TestArgs, TestOutput } from "./_index";
import { ALL_LEVELS, getParents } from "./_parents";
import { checkTag } from "./_tags";
import { checkSchema } from "./_values";

export default {
	key: "link",
	group: "rss",
	name: <code>&lt;link&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		for (const { level, tag, path } of getParents(xml, ALL_LEVELS))
			outputs.push(
				...checkTag(tag.link, "link", path, {
					limits: { min: 0, max: 1, reportAbsent: level === "channel" },
					text: ({ text }) => checkSchema(WebURL, text?.trim()),
				}),
			);
		return outputs;
	},
} satisfies Test;
