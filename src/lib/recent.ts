import { useLocalStorage } from "usehooks-ts";
import * as z from "zod";
import type { XML } from "./feed";
import { getChannel } from "./tests/_parents";
import { WebURL } from "./url";

const NAME = z.string().trim().nonempty().optional().catch(undefined);

const FeedInfo = z.object({
	url: WebURL,
	title: NAME,
	author: NAME,
	image: WebURL.optional().catch(undefined),
});
export type FeedInfo = z.infer<typeof FeedInfo>;

const STORAGE_KEY = "validations";
const MAX_FEEDS = 10;
const NO_FEEDS: FeedInfo[] = [];

const STORAGE_OPTIONS = {
	// The server cannot read storage, so the first client render must not either
	initializeWithValue: false,
	deserializer: (stored: string): FeedInfo[] => {
		const feeds = z.array(z.unknown()).parse(JSON.parse(stored));
		return feeds.flatMap((feed) => FeedInfo.safeParse(feed).data ?? []);
	},
};

/** Describe a feed by its channel's title, author and image, leaving out any that are invalid */
export function getFeedInfo(url: string, xml: XML): FeedInfo {
	const channel = getChannel(xml);
	return FeedInfo.parse({
		url,
		title: channel?.title?.at(0)?.["@text"],
		author: channel?.["itunes:author"]?.at(0)?.["@text"],
		image: channel?.["itunes:image"]?.at(0)?.["@attributes"]?.[0].href,
	});
}

/** Recently validated feeds, latest first, and a function that records one */
export function useRecentFeeds(): [FeedInfo[], (feed: FeedInfo) => void] {
	const [feeds, setFeeds] = useLocalStorage(
		STORAGE_KEY,
		NO_FEEDS,
		STORAGE_OPTIONS,
	);
	const record = (feed: FeedInfo) =>
		setFeeds((previous) =>
			[feed, ...previous.filter(({ url }) => url !== feed.url)].slice(
				0,
				MAX_FEEDS,
			),
		);
	return [feeds, record];
}
