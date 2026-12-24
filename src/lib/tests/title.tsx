import { formatInteger, pluralize } from "../number";
import type { Test, TestArgs } from "./_index";
import { ALL_LEVELS, getParents, type ParentLevel } from "./_parents";
import { checkTag } from "./_tags";
import { checkSchema, NONEMPTY } from "./_values";

const COUNTED_LEVELS: ParentLevel[] = ["channel", "podcast:liveItem", "item"];

export default {
	key: "title",
	group: "rss",
	name: <code>&lt;title&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const counts = new Map<ParentLevel, number>();
		const outputs = getParents(xml, ALL_LEVELS).flatMap(
			({ level, tag, path }) =>
				checkTag(tag.title, "title", path, {
					limits: { min: 1, max: 1 },
					text: ({ text }) => {
						const problems = checkSchema(NONEMPTY, text);
						if (problems.length === 0)
							counts.set(level, (counts.get(level) ?? 0) + 1);
						return problems;
					},
				}),
		);

		for (const level of COUNTED_LEVELS) {
			const count = counts.get(level) ?? 0;
			outputs.push({
				status: "info",
				message: (
					<>
						Found {formatInteger(count)} <code>{`<${level}>`}</code>{" "}
						{pluralize(count, "title")}
					</>
				),
				anchors: [],
			});
		}
		return outputs;
	},
} satisfies Test;
