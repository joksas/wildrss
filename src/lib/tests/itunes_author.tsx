import type { Test, TestArgs, TestOutput } from "./_index";
import { ALL_LEVELS, getParents } from "./_parents";
import { checkTag } from "./_tags";
import { checkSchema, NONEMPTY } from "./_values";

export default {
	key: "itunes:author",
	group: "itunes",
	name: <code>&lt;itunes:author&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		for (const { tag, path } of getParents(xml, ALL_LEVELS))
			outputs.push(
				...checkTag(tag["itunes:author"], "itunes:author", path, {
					limits: { min: 0, max: 1 },
					text: ({ text }) => checkSchema(NONEMPTY, text),
				}),
			);
		return outputs;
	},
} satisfies Test;
