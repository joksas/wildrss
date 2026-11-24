import type { Test, TestArgs } from "./_index";
import {
	CHANNEL_PATH,
	checkLanguageTag,
	checkTag,
	describeLanguage,
	type UnanchoredOutput,
} from "./_utils";

export default {
	key: "language",
	group: "rss",
	name: <code>&lt;language&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTag(
			xml.rss?.at(0)?.channel?.at(0)?.language,
			"language",
			CHANNEL_PATH,
			{
				limits: { min: 1, max: 1 },
				text: ({ text }) => _checkLanguage(text ?? ""),
			},
		),
} satisfies Test;

function _checkLanguage(value: string): UnanchoredOutput[] {
	const problems = checkLanguageTag(value);
	if (problems.length > 0) return problems;
	return [
		{
			status: "info",
			message: `Feed language is ${describeLanguage(value) ?? value.trim()}`,
		},
	];
}
