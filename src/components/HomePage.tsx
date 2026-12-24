import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useDocumentTitle } from "usehooks-ts";
import { TestGroupDisplay } from "@/components/TestGroupDisplay";
import type { TestProgress } from "@/components/TestResultDisplay";
import { type FeedInfo, useRecentFeeds } from "@/lib/recent";
import { WEBSITE_NAME } from "@/lib/site";
import { TEST_GROUPS, type TestKey } from "@/lib/tests/_index";
import { TESTS } from "@/lib/tests/_suite";
import { isWebURL } from "@/lib/url";
import { useValidation, type Validation } from "@/lib/validation";
import { FeedSearchInput } from "./FeedSearchInput";

const TYPING_PAUSE_MS = 300;

export function HomePage() {
	const { url: sharedURL } = useSearch({ from: "/" });
	const [input, setInput] = useState(sharedURL ?? "");
	const url = input.trim();
	useSharedURL(isWebURL(url) ? url : undefined);

	const { validation, validate } = useValidation(url);
	const [recentFeeds] = useRecentFeeds();

	const isComplete = validation.phase === "complete";
	const feed = isComplete
		? validation.feed
		: recentFeeds.find((recent) => recent.url === url);
	useDocumentTitle(
		feed?.title ? `${feed.title} - ${WEBSITE_NAME}` : WEBSITE_NAME,
	);

	const isRunning = validation.phase === "running";
	const progress = getProgress(validation);

	return (
		<div className="flex flex-col items-center pt-[calc(1.75rem+env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] sm:pt-[calc(2.25rem+env(safe-area-inset-top))]">
			<header className="flex w-full flex-col items-center gap-5">
				<h1 className="font-display text-ink text-center text-5xl [text-shadow:0_1px_0_#fbe3bf] sm:text-6xl">
					{WEBSITE_NAME}
				</h1>
				<FeedSearchInput
					url={input}
					setURL={setInput}
					recentFeeds={recentFeeds}
					error={url && !isWebURL(url) ? "Not a URL" : undefined}
					loading={isRunning}
					onSubmit={validate}
				/>
			</header>

			<section
				aria-busy={isRunning}
				className="paper-surface border-ink relative mt-[136px] w-full max-w-4xl border-[3px] shadow-[0_28px_60px_-24px_#5a2e1299]"
			>
				<div className="border-ink pointer-events-none absolute inset-[5px] border" />
				<div className="relative flex flex-col gap-10 px-6 pt-6 pb-3 sm:px-12 sm:pt-12 sm:pb-9">
					{isComplete && <Masthead key={url} feed={validation.feed} />}

					<div className="flex flex-col gap-10">
						{TEST_GROUPS.map((group) => (
							<TestGroupDisplay
								key={group}
								progress={progress}
								tests={TESTS}
								group={group}
								xml={isComplete ? validation.xml : undefined}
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

/** Put the feed URL in the address bar once typing pauses, which also prefetches the feed */
function useSharedURL(url: string | undefined) {
	const navigate = useNavigate({ from: "/" });
	useEffect(() => {
		const timer = setTimeout(
			() => navigate({ search: { url }, replace: true, resetScroll: false }),
			TYPING_PAUSE_MS,
		);
		return () => clearTimeout(timer);
	}, [navigate, url]);
}

/** Title, author and artwork of the validated feed */
function Masthead({ feed: { title, author, image } }: { feed: FeedInfo }) {
	if (!title) return null;
	return (
		<div className="masthead-reveal flex items-center gap-5">
			{image && (
				<div className="border-ink size-16 flex-none border sm:size-20">
					<img
						src={image}
						alt=""
						className="size-full object-cover object-center sepia-[0.6]"
						loading="lazy"
					/>
				</div>
			)}
			<div className="flex min-w-0 flex-col gap-1">
				<h2 className="font-serif text-2xl leading-tight font-bold sm:text-3xl">
					{title}
				</h2>
				{author && <span className="text-ink-muted text-sm">{author}</span>}
			</div>
		</div>
	);
}

/** Progress of each test, given the progress of the whole validation */
function getProgress(validation: Validation): (key: TestKey) => TestProgress {
	switch (validation.phase) {
		case "idle":
			return () => ({ phase: "waiting" });
		case "running":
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
