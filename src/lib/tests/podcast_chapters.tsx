import { formatInteger } from "../number";
import type { Test, TestArgs, TestOutput } from "./_index";
import {
	checkHypertextURL,
	checkTag,
	getParents,
	optionalTagAbsent,
	type UnanchoredOutput,
} from "./_utils";

const CHAPTERS_TYPE = "application/json+chapters";

export default {
	key: "podcast:chapters",
	group: "podcast",
	name: <code>&lt;podcast:chapters&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		const parents = getParents(xml, ["item", "podcast:liveItem"]);
		let numParentsWithChapters = 0;
		for (const { tag, path } of parents) {
			const chapters = tag["podcast:chapters"];
			if (chapters) numParentsWithChapters++;
			outputs.push(
				...checkTag(chapters, "podcast:chapters", path, {
					limits: { min: 0, max: 1 },
					attributes: [
						{
							name: "url",
							requirement: "required",
							validator: ({ attributes }) => checkHypertextURL(attributes.url),
						},
						{
							name: "type",
							requirement: "required",
							validator: ({ attributes }) => _checkType(attributes.type),
						},
					],
				}),
			);
		}

		if (numParentsWithChapters === 0)
			return [...outputs, optionalTagAbsent("podcast:chapters")];

		outputs.push({
			status: "info",
			message: (
				<>
					Found chapters in {formatInteger(numParentsWithChapters)} of{" "}
					{formatInteger(parents.length)}{" "}
					{parents.length === 1 ? "episode" : "episodes"}
				</>
			),
			anchors: [],
		});
		return outputs;
	},
} satisfies Test;

function _checkType(value: string | undefined): UnanchoredOutput[] {
	if (value === undefined || value.trim().toLowerCase() === CHAPTERS_TYPE)
		return [];
	return [
		{
			status: "warn",
			message: (
				<>
					Expected <code>{CHAPTERS_TYPE}</code> - found <code>{value}</code>.
					The specification names this type for JSON chapter files
				</>
			),
		},
	];
}
