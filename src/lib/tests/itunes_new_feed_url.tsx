import { WebURL } from "../url";
import type { Test, TestArgs, UnanchoredOutput } from "./_index";
import { checkTagAtLevels } from "./_tags";
import { checkSchema } from "./_values";

export default {
	key: "itunes:new-feed-url",
	group: "itunes",
	name: <code>&lt;itunes:new-feed-url&gt;</code>,
	test: async ({ xml, feedURL }: TestArgs) =>
		checkTagAtLevels(xml, "itunes:new-feed-url", ["channel"], {
			max: 1,
			text: ({ text }) => _checkNewFeedURL(text?.trim() ?? "", feedURL),
		}),
} satisfies Test;

function _checkNewFeedURL(url: string, feedURL: string): UnanchoredOutput[] {
	const problems = checkSchema(WebURL, url);
	if (problems.length > 0) return problems;
	if (url === feedURL)
		return [{ status: "info", message: "Points to this feed" }];
	return [
		{
			status: "info",
			message: (
				<>
					Apple Podcasts will move followers to <code>{url}</code>
				</>
			),
		},
	];
}
