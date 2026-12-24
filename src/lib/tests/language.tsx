import type { Test, TestArgs, UnanchoredOutput } from "./_index";
import { checkLanguageTag, describeLanguage } from "./_language";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkTag } from "./_tags";

export default {
	key: "language",
	group: "rss",
	name: <code>&lt;language&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTag(getChannel(xml)?.language, "language", CHANNEL_PATH, {
			limits: { min: 1, max: 1 },
			text: ({ text }) => _checkLanguage(text ?? ""),
		}),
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
