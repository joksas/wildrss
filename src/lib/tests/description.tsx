import { formatInteger } from "../number";
import type { Path, Test, TestArgs, TestOutput } from "./_index";
import { getParents, ITEM_LEVELS, lengthNote } from "./_utils";

const FEED_DESCRIPTION_LIMIT = 4_000;
const ITEM_DESCRIPTION_LIMIT = 10_000;

export default {
	key: "description",
	group: "rss",
	name: <code>&lt;description&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];

		for (const { level, tag, path } of getParents(xml, [
			"channel",
			...ITEM_LEVELS,
		])) {
			const isChannel = level === "channel";
			const description = tag.description?.at(0);
			if (!description) {
				outputs.push({
					status: isChannel ? "error" : "warn",
					message: (
						<>
							Missing <code>&lt;description&gt;</code>
						</>
					),
					anchors: [
						{ kind: "absentElement", parent: path, name: "description" },
					],
				});
				continue;
			}

			const descriptionPath: Path = [...path, ["description", 0]];
			const text = description["@text"]?.trim();
			if (!text) {
				outputs.push({
					status: "error",
					message: (
						<>
							<code>&lt;description&gt;</code> is empty
						</>
					),
					anchors: [{ kind: "text", path: descriptionPath }],
				});
				continue;
			}

			const limit = isChannel ? FEED_DESCRIPTION_LIMIT : ITEM_DESCRIPTION_LIMIT;
			if (text.length > limit)
				outputs.push({
					status: "warn",
					message: isChannel
						? `Apple Podcasts may truncate descriptions longer than ${formatInteger(limit)} characters`
						: `Apple Podcasts truncates descriptions longer than ${formatInteger(limit)} characters`,
					anchors: [
						{ kind: "text", path: descriptionPath, note: lengthNote(text) },
					],
				});
		}

		return outputs;
	},
} satisfies Test;
