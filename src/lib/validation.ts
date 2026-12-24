import {
	isCancelledError,
	type QueryClient,
	useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
	cancelFeed,
	type FeedResponse,
	fetchFeed,
	parseFeed,
	type XML,
} from "./feed";
import { type FeedInfo, getFeedInfo, useRecentFeeds } from "./recent";
import { runTests, type TestResults } from "./tests/_suite";
import { isWebURL } from "./url";

/** Progress of validating one feed URL */
export type Validation =
	| { phase: "idle" }
	| { phase: "running"; url: string }
	| {
			phase: "complete";
			url: string;
			xml: XML;
			feed: FeedInfo;
			results: TestResults;
	  }
	| { phase: "failed"; url: string; message: string };

const IDLE: Validation = { phase: "idle" };

/** Validate the feed at `url` on load, and any feed on request */
export function useValidation(url: string): {
	validation: Validation;
	validate: (targetURL?: string) => Promise<void>;
} {
	const client = useQueryClient();
	const [, recordFeed] = useRecentFeeds();
	// A feed URL in the query string starts as running, so server-rendered HTML shows progress
	const [latest, setLatest] = useState<Validation>(
		isWebURL(url) ? { phase: "running", url } : IDLE,
	);

	const latestRun = useRef(0);
	const validate = async (targetURL = url) => {
		if (!isWebURL(targetURL)) return;
		const run = ++latestRun.current;
		setLatest({ phase: "running", url: targetURL });
		const outcome = await validateFeed(client, targetURL);
		if (run !== latestRun.current) return;
		setLatest(outcome);
		if (outcome.phase === "complete") recordFeed(outcome.feed);
	};

	useEffect(() => {
		return () => {
			cancelFeed(client, url);
		};
	}, [client, url]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: runs once on mount; later runs start from the search input
	useEffect(() => {
		validate();
	}, []);

	const isCurrent = latest.phase !== "idle" && latest.url === url;
	return { validation: isCurrent ? latest : IDLE, validate };
}

/** Download a feed, parse it and run every test on it */
async function validateFeed(
	client: QueryClient,
	url: string,
): Promise<Validation> {
	// Parsing a cached feed blocks the page, so the running state must paint first
	await new Promise((resolve) => setTimeout(resolve, 1));

	let response: FeedResponse;
	try {
		response = await fetchFeed(client, url);
	} catch (error) {
		if (isCancelledError(error)) return IDLE;
		return { phase: "failed", url, message: "Failed to download" };
	}

	let xml: XML;
	try {
		xml = parseFeed(response.content);
	} catch {
		const message = "This does not look like an RSS feed";
		return { phase: "failed", url, message };
	}

	const results = await runTests({ xml, feedURL: url, response });
	return { phase: "complete", url, xml, feed: getFeedInfo(url, xml), results };
}
