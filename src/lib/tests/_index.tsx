import type { ReactNode } from "react";
import { match } from "ts-pattern";
import type * as z from "zod";
import type { XML } from "../feed";

export const TEST_GROUPS = ["basic", "rss", "itunes", "podcast"] as const;
export type TestGroup = (typeof TEST_GROUPS)[number];

/** Identifier of every test in the suite */
export type TestKey =
	| "fetching"
	| "permissive-cors"
	| "rss"
	| "title"
	| "description"
	| "link"
	| "language"
	| "enclosure"
	| "guid"
	| "pubDate"
	| "lastBuildDate"
	| "image"
	| "other-rss"
	| "itunes:namespace"
	| "itunes:image"
	| "itunes:category"
	| "explicit"
	| "itunes:author"
	| "itunes:owner"
	| "itunes:title"
	| "itunes:type"
	| "itunes:episode"
	| "itunes:season"
	| "itunes:episodeType"
	| "itunes:duration"
	| "itunes:block"
	| "itunes:complete"
	| "itunes:new-feed-url"
	| "itunes:applepodcastsverify"
	| "itunes:outdated"
	| "podcast:namespace"
	| "podcast:guid"
	| "podcast:medium"
	| "podcast:locked"
	| "podcast:block"
	| "podcast:funding"
	| "podcast:image"
	| "podcast:person"
	| "podcast:location"
	| "podcast:license"
	| "podcast:transcript"
	| "podcast:chapters"
	| "podcast:soundbite"
	| "podcast:season"
	| "podcast:episode"
	| "podcast:trailer"
	| "podcast:alternateEnclosure"
	| "podcast:value"
	| "podcast:liveItem"
	| "podcast:contentLink"
	| "podcast:chat"
	| "podcast:socialInteract"
	| "podcast:podroll"
	| "podcast:publisher"
	| "podcast:updateFrequency"
	| "podcast:podping"
	| "podcast:txt";

/** Test for an RSS feed */
export type Test = {
	key: TestKey;
	group: TestGroup;
	name: ReactNode;
	test: (args: TestArgs) => Promise<TestOutput[]>;
};

/** Test arguments */
export type TestArgs = {
	xml: XML;
	feed_url: string;
	fetching_info: {
		success: boolean;
		time_ms: number;
		headers: Record<string, string>;
	};
};

/** Position of an element as tag name and index pairs from the root */
export type Path = [tag: string, index: number][];

/** A place in the feed that an output refers to, marked in its excerpt */
export type Anchor =
	| { kind: "element"; path: Path; note?: string }
	| { kind: "attribute"; path: Path; name: string; note?: string }
	| { kind: "text"; path: Path; note?: string }
	| { kind: "absentElement"; parent: Path; name: string; note?: string }
	| { kind: "absentAttribute"; path: Path; name: string; note?: string };

/** Severity of an output; absent reports an optional feature the feed does not use */
export type OutputStatus = "error" | "warn" | "info" | "absent";

/** A statement about the feed with every place it applies, or no anchors when it covers the whole feed */
export type TestOutput = {
	status: OutputStatus;
	message: ReactNode | z.ZodError;
	anchors: Anchor[];
};

/** Sort priority */
const STATUS_PRIORITY: Record<OutputStatus, number> = {
	error: 0,
	warn: 1,
	info: 2,
	absent: 2,
};

/** Outputs ordered by severity, most severe first */
export function sortTestOutputs(outputs: TestOutput[]): TestOutput[] {
	return [...outputs].sort(
		(a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status],
	);
}

/** Overall verdict of a single test */
export type TestVerdict = "error" | "warn" | "passed" | "passed-optional";

/** Derive a test's verdict from its outputs */
export function getTestVerdict(outputs: TestOutput[]): TestVerdict {
	if (outputs.some((output) => output.status === "error")) return "error";
	if (outputs.some((output) => output.status === "warn")) return "warn";
	if (outputs.some((output) => output.status === "absent"))
		return "passed-optional";
	return "passed";
}

export function getTestGroupName(group: TestGroup): string {
	return match(group)
		.with("basic", () => "Basic tests")
		.with("rss", () => "RSS namespace tests")
		.with("itunes", () => "Apple Podcasts namespace tests")
		.with("podcast", () => "Podcast namespace tests")
		.exhaustive();
}
