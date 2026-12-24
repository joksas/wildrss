import { createFileRoute } from "@tanstack/react-router";
import * as z from "zod";
import { HomePage } from "@/components/HomePage";
import { extractTitle, fetchFeed, prefetchFeed } from "@/lib/feed";
import { WEBSITE_NAME, WEBSITE_URL } from "@/lib/site";
import { decodeSharedURL, WebURL } from "@/lib/url";

export const Route = createFileRoute("/")({
	validateSearch: z.object({
		url: z
			.string()
			.transform(decodeSharedURL)
			.pipe(WebURL)
			.optional()
			.catch(undefined),
	}),
	loaderDeps: ({ search: { url } }) => ({ url }),
	loader: ({ context: { queryClient }, deps: { url } }) => {
		if (url) prefetchFeed(queryClient, url);
	},
	head: async ({ match }) => {
		const { url } = match.search;
		if (!url) return {};

		// A feed that cannot be downloaded keeps the default metadata
		const feed = await fetchFeed(match.context.queryClient, url).catch(
			() => undefined,
		);
		const feedTitle = feed && extractTitle(feed.content);
		if (!feedTitle) return {};

		const title = `${feedTitle} - ${WEBSITE_NAME}`;
		const pageURL = `${WEBSITE_URL}/?url=${encodeURIComponent(url)}`;
		return {
			meta: [
				{ property: "og:title", content: title },
				{ name: "twitter:title", content: title },
				{ property: "og:url", content: pageURL },
			],
		};
	},
	component: HomePage,
});
