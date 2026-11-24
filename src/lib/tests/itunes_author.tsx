import type { Test, TestArgs, TestOutput } from "./_index";
import {
	checkSchema,
	checkTag,
	getParents,
	ITEM_LEVELS,
	NONEMPTY,
} from "./_utils";

export default {
	key: "itunes:author",
	group: "itunes",
	name: <code>&lt;itunes:author&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		for (const { tag, path } of getParents(xml, ["channel", ...ITEM_LEVELS]))
			outputs.push(
				...checkTag(tag["itunes:author"], "itunes:author", path, {
					limits: { min: 0, max: 1 },
					text: ({ text }) => checkSchema(NONEMPTY, text),
				}),
			);
		return outputs;
	},
} satisfies Test;
