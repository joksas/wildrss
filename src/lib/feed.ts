import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { XMLParser } from "fast-xml-parser";
import * as z from "zod";
import { decodeXML } from "@/lib/encoding";
import { USER_AGENT, WEBSITE_URL } from "@/lib/site";

/** An XML element: its text, its attributes and its children keyed by tag name */
export type XML = {
	"@text": string | undefined;
	"@attributes": [Record<string, string>] | undefined;
} & {
	[tag in Exclude<string, "@text" | "@attributes">]: XML[] | undefined;
};

export type FeedResponse = {
	content: string;
	headers: Record<string, string>;
	timeMs: number;
};

const STALE_TIME_MS = 10_000;

const PARSER = new XMLParser({
	ignoreAttributes: false,
	alwaysCreateTextNode: true,
	attributesGroupName: "@attributes",
	textNodeName: "@text",
	parseTagValue: false,
	attributeNamePrefix: "",
	// Numeric character references such as &#8217; are decoded only with this option
	htmlEntities: true,
	isArray: () => true,
});

function feedQuery(url: string) {
	return queryOptions({
		staleTime: STALE_TIME_MS,
		queryKey: ["feed", url],
		queryFn: async ({ signal }): Promise<FeedResponse> => {
			const start = performance.now();
			const response = await downloadFeed({ data: url, signal });
			return { ...response, timeMs: Math.ceil(performance.now() - start) };
		},
		retry: 1,
	});
}

/** Fetch RSS feed */
export function fetchFeed(
	client: QueryClient,
	url: string,
): Promise<FeedResponse> {
	return client.fetchQuery(feedQuery(url));
}

/** Prefetch RSS feed */
export function prefetchFeed(client: QueryClient, url: string): Promise<void> {
	return client.prefetchQuery(feedQuery(url));
}

/** Cancel the download of a feed */
export function cancelFeed(client: QueryClient, url: string): Promise<void> {
	return client.cancelQueries({ queryKey: feedQuery(url).queryKey });
}

/** Parse RSS feed */
export function parseFeed(content: string): XML {
	const xml = PARSER.parse(content) as XML;
	if (!xml.rss?.length) throw Error("Missing <rss> tag");
	return xml;
}

/** Read the first title of a feed without parsing the rest of it */
export function extractTitle(content: string): string | undefined {
	const title = /<title[\s>][\s\S]*?<\/title>/.exec(content)?.[0];
	if (!title) return undefined;
	const xml = PARSER.parse(title) as XML;
	return xml.title?.at(0)?.["@text"]?.trim() || undefined;
}

const downloadFeed = createServerFn()
	.validator(z.string())
	.handler(
		async ({
			data: url,
		}): Promise<Pick<FeedResponse, "content" | "headers">> => {
			const response = await fetch(url, {
				headers: { Origin: WEBSITE_URL, "User-Agent": USER_AGENT },
			});
			if (response.status !== 200) throw Error(`Status ${response.status}`);
			return {
				content: decodeXML(
					await response.arrayBuffer(),
					response.headers.get("content-type"),
				),
				headers: Object.fromEntries(response.headers),
			};
		},
	);
