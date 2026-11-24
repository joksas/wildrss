import { WebURL } from "../url";
import type { Test, TestArgs } from "./_index";
import { checkTagAtLevels, type UnanchoredOutput } from "./_utils";

export default {
	key: "itunes:new-feed-url",
	group: "itunes",
	name: <code>&lt;itunes:new-feed-url&gt;</code>,
	test: async ({ xml, feed_url }: TestArgs) =>
		checkTagAtLevels(xml, "itunes:new-feed-url", ["channel"], {
			max: 1,
			text: ({ text }) => _checkNewFeedURL(text?.trim() ?? "", feed_url),
		}),
} satisfies Test;

function _checkNewFeedURL(url: string, feedURL: string): UnanchoredOutput[] {
	const error = WebURL.safeParse(url).error;
	if (error) return [{ status: "error", message: error }];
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
