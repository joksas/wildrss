import { formatInteger } from "../number";
import type { Test, TestArgs, TestOutput, UnanchoredOutput } from "./_index";
import { ALL_LEVELS, getParents } from "./_parents";
import { checkTag, lengthNote } from "./_tags";

const FEED_DESCRIPTION_LIMIT = 4_000;
const ITEM_DESCRIPTION_LIMIT = 10_000;

export default {
	key: "description",
	group: "rss",
	name: <code>&lt;description&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		getParents(xml, ALL_LEVELS).flatMap(
			({ level, tag, path }): TestOutput[] => {
				const isChannel = level === "channel";
				if (!tag.description?.length)
					return [
						{
							status: isChannel ? "error" : "warn",
							message: (
								<>
									Missing <code>&lt;description&gt;</code>
								</>
							),
							anchors: [
								{ kind: "absentElement", parent: path, name: "description" },
							],
						},
					];
				return checkTag(tag.description, "description", path, {
					limits: { min: 0, max: 1 },
					text: ({ text }) => _checkDescription(text?.trim() ?? "", isChannel),
				});
			},
		),
} satisfies Test;

function _checkDescription(
	text: string,
	isChannel: boolean,
): UnanchoredOutput[] {
	if (text === "")
		return [
			{
				status: "error",
				message: (
					<>
						<code>&lt;description&gt;</code> is empty
					</>
				),
			},
		];

	const limit = isChannel ? FEED_DESCRIPTION_LIMIT : ITEM_DESCRIPTION_LIMIT;
	if (text.length <= limit) return [];
	return [
		{
			status: "warn",
			message: `Apple Podcasts ${isChannel ? "may truncate" : "truncates"} descriptions longer than ${formatInteger(limit)} characters`,
			note: lengthNote(text),
		},
	];
}
