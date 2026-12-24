import { formatInteger, pluralize } from "../number";
import type { Test, TestArgs, UnanchoredOutput } from "./_index";
import { getParents, ITEM_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkHypertextURL } from "./_values";

const CHAPTERS_TYPE = "application/json+chapters";

export default {
	key: "podcast:chapters",
	group: "podcast",
	name: <code>&lt;podcast:chapters&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs = checkTagAtLevels(xml, "podcast:chapters", ITEM_LEVELS, {
			max: 1,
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
		});
		const parents = getParents(xml, ITEM_LEVELS);
		const count = parents.filter(({ tag }) => tag["podcast:chapters"]).length;
		if (count === 0) return outputs;

		outputs.push({
			status: "info",
			message: (
				<>
					Found chapters in {formatInteger(count)} of{" "}
					{formatInteger(parents.length)} {pluralize(parents.length, "episode")}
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
					Expected <code>{CHAPTERS_TYPE}</code> - found <code>{value}</code>
				</>
			),
		},
	];
}
