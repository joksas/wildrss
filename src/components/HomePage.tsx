import { useQueryClient } from "@tanstack/react-query";
import { TEST_GROUPS, type TestKey, type TestOutput } from "@tests/_index";
import { TESTS } from "@tests/_suite";
import { Result, ResultAsync } from "neverthrow";
import { useQueryState } from "nuqs";
import { useEffect, useRef, useState } from "react";
import { useDocumentTitle } from "usehooks-ts";
import * as z from "zod";
import { en } from "zod/locales";
import { TestGroupDisplay } from "@/components/TestGroupDisplay";
import type { TestProgress } from "@/components/TestResultDisplay";
import {
	cancelFeedQueries,
	fetchFeed,
	parseFeed,
	prefetchFeed,
	type XML,
} from "@/lib/feed";
import { useRecentValidations, useUpsertRecentValidation } from "@/lib/recent";
import { WEBSITE_NAME } from "@/lib/site";
import { mergeRepeatedOutputs } from "@/lib/tests/_utils";
import { isWebURL } from "@/lib/url";
import { FeedSearchInput } from "./FeedSearchInput";

z.config(en());

/** Progress of validating one feed URL */
type Validation =
	| { phase: "idle" }
	| { phase: "fetching" | "parsing"; url: string }
	| { phase: "testing"; url: string; xml: XML }
	| {
			phase: "complete";
			url: string;
			xml: XML;
			results: Record<TestKey, TestOutput[]>;
	  }
	| { phase: "failed"; url: string; message: string };

const IDLE: Validation = { phase: "idle" };

export function HomePage() {
	const client = useQueryClient();

	// State
	const [url, setURL] = useQueryState("url", {
		defaultValue: "",
		parse: (raw: string | null) => (raw ? decodeURIComponent(raw) : ""),
		serialize: (value: string) => encodeURIComponent(value),
	});
	const isProperURL = isWebURL(url);
	// A feed URL in the query string starts in the fetching phase, so server-rendered HTML shows progress
	const [latest, setLatest] = useState<Validation>(
		isProperURL ? { phase: "fetching", url } : IDLE,
	);
	const validation =
		latest.phase !== "idle" && latest.url === url ? latest : IDLE;
	const recentValidations = useRecentValidations();
	const feedInfo = recentValidations.find(
		(recent) => recent.url.trim() === url.trim(),
	);
	const upsertRecentValidation = useUpsertRecentValidation();

	useEffect(() => {
		if (!isProperURL) return;
		cancelFeedQueries(client).then(() => prefetchFeed(client, url));
	}, [client, url, isProperURL]);

	const latestRun = useRef(0);
	const validate = async (targetURL: string = url) => {
		if (!isWebURL(targetURL)) return;
		const run = ++latestRun.current;
		const update = (next: Validation) => {
			if (run === latestRun.current) setLatest(next);
		};
		const superseded = () => run !== latestRun.current;

		// Fetch
		update({ phase: "fetching", url: targetURL });
		await new Promise((resolve) => setTimeout(resolve, 1));
		const fetchRes = await ResultAsync.fromPromise(
			fetchFeed(client, targetURL),
			(e) => e,
		);
		if (superseded()) return;
		if (fetchRes.isErr())
			return update({
				phase: "failed",
				url: targetURL,
				message: "Failed to download",
			});

		// Parse
		update({ phase: "parsing", url: targetURL });
		const { content, time_ms, headers } = fetchRes.value;
		const parseRes = Result.fromThrowable(parseFeed)(content);
		if (parseRes.isErr())
			return update({
				phase: "failed",
				url: targetURL,
				message: "This does not look like an RSS feed",
			});
		const xml = parseRes.value;
		const channel = xml.rss?.at(0)?.channel?.at(0);
		upsertRecentValidation({
			url: targetURL,
			title: channel?.title?.at(0)?.["@text"],
			author: channel?.["itunes:author"]?.at(0)?.["@text"],
			image: channel?.["itunes:image"]?.at(0)?.["@attributes"]?.[0]?.href,
			updated: new Date().toISOString(),
		});

		// Run tests
		update({ phase: "testing", url: targetURL, xml });
		const entries = await Promise.all(
			TESTS.map(async (test): Promise<[TestKey, TestOutput[]]> => {
				try {
					const outputs = await test.test({
						xml,
						feed_url: targetURL,
						fetching_info: { success: true, time_ms, headers },
					});
					return [test.key, mergeRepeatedOutputs(outputs)];
				} catch (error) {
					console.error(`Test ${test.key} failed`, error);
					return [
						test.key,
						[
							{
								status: "error",
								message:
									"This check failed to run on this feed - the feed may have an unexpected structure",
								anchors: [],
							},
						],
					];
				}
			}),
		);
		update({
			phase: "complete",
			url: targetURL,
			xml,
			results: Object.fromEntries(entries) as Record<TestKey, TestOutput[]>,
		});
	};

	// Validate on load
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs once on mount; later runs start from the search input
	useEffect(() => {
		if (!isProperURL) return;
		validate();
	}, []);

	// HTML Title
	useDocumentTitle(
		feedInfo?.title ? `${feedInfo.title} - ${WEBSITE_NAME}` : WEBSITE_NAME,
	);

	const loading =
		validation.phase === "fetching" ||
		validation.phase === "parsing" ||
		validation.phase === "testing";
	const progress = _getProgress(validation);
	const xml = "xml" in validation ? validation.xml : undefined;

	return (
		<div className="flex flex-col items-center pt-[calc(1.75rem+env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] sm:pt-[calc(2.25rem+env(safe-area-inset-top))]">
			<header className="flex w-full flex-col items-center gap-5">
				<h1 className="font-display text-ink text-center text-5xl [text-shadow:0_1px_0_#fbe3bf] sm:text-6xl">
					Wild RSS
				</h1>
				<FeedSearchInput
					url={url}
					setURL={setURL}
					error={
						url.trim().length > 0 && !isProperURL ? "Not a URL" : undefined
					}
					loading={loading}
					onSubmit={validate}
				/>
			</header>

			<section
				aria-busy={loading}
				className="paper-surface border-ink relative mt-[136px] w-full max-w-4xl border-[3px] shadow-[0_28px_60px_-24px_#5a2e1299]"
			>
				<div className="border-ink pointer-events-none absolute inset-[5px] border" />
				<div className="relative flex flex-col gap-10 px-6 pt-6 pb-3 sm:px-12 sm:pt-12 sm:pb-9">
					{validation.phase === "complete" && feedInfo?.title && (
						<div
							key={feedInfo.url}
							className="masthead-reveal flex items-center gap-5"
						>
							{feedInfo.image && (
								<div className="border-ink size-16 flex-none border sm:size-20">
									<img
										src={feedInfo.image}
										alt=""
										className="size-full object-cover object-center sepia-[0.6]"
										loading="lazy"
									/>
								</div>
							)}
							<div className="flex min-w-0 flex-col gap-1">
								<h2 className="font-serif text-2xl leading-tight font-bold sm:text-3xl">
									{feedInfo.title}
								</h2>
								{feedInfo.author && (
									<span className="text-ink-muted text-sm">
										{feedInfo.author}
									</span>
								)}
							</div>
						</div>
					)}

					<div className="flex flex-col gap-10">
						{TEST_GROUPS.map((group) => (
							<TestGroupDisplay
								key={group}
								progress={progress}
								tests={TESTS}
								group={group}
								xml={xml}
								startIndex={TESTS.findIndex((test) => test.group === group)}
							/>
						))}
					</div>
				</div>
			</section>

			<footer className="text-ink mt-10 text-sm">
				Made by{" "}
				<a
					href="https://dovydas.com"
					target="_blank"
					rel="noopener noreferrer"
					className="decoration-rule underline underline-offset-[0.2em] transition-[text-decoration-color] duration-150 ease-out pointer-fine:hover:decoration-current"
				>
					Dovydas Joksas
				</a>
			</footer>
		</div>
	);
}

/** Progress of each test, given the progress of the whole validation */
function _getProgress(validation: Validation): (key: TestKey) => TestProgress {
	switch (validation.phase) {
		case "idle":
			return () => ({ phase: "waiting" });
		case "fetching":
		case "parsing":
		case "testing":
			return () => ({ phase: "running" });
		case "failed":
			return (key) =>
				key === "fetching"
					? {
							phase: "complete",
							outputs: [
								{ status: "error", message: validation.message, anchors: [] },
							],
						}
					: { phase: "waiting" };
		case "complete":
			return (key) => ({ phase: "complete", outputs: validation.results[key] });
	}
}
