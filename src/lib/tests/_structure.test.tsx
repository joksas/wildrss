import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as z from "zod";
import { parseFeed } from "../feed";
import type { TestKey, TestOutput } from "./_index";
import { checkStructure } from "./_structure";
import { CHANNEL_PATH } from "./_utils";

function run(channel: string) {
	return checkStructure(
		parseFeed(
			`<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:podcast="https://podcastindex.org/namespace/1.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>T</title>${channel}</channel></rss>`,
		),
	);
}

function text(output: TestOutput): string {
	return output.message instanceof z.ZodError
		? output.message.message
		: renderToStaticMarkup(output.message)
				.replaceAll("&lt;", "<")
				.replaceAll("&gt;", ">")
				.replaceAll("&quot;", '"')
				.replaceAll("&#x27;", "'")
				.replace(/<\/?(code|span)>/g, "");
}

/** Owner and plain message of every finding */
function summarize(findings: ReturnType<typeof run>): [TestKey, string][] {
	return Object.entries(findings).flatMap(([owner, outputs]) =>
		(outputs ?? []).map((output): [TestKey, string] => [
			owner as TestKey,
			text(output),
		]),
	);
}

describe("checkStructure", () => {
	it("reports nothing for known tags in their parents", () => {
		expect(
			run("<link>https://a.test</link><item><title>A</title></item>"),
		).toEqual({});
	});

	it("reports an unknown tag to the test of its namespace", () => {
		expect(summarize(run("<podcast:mystery/><mystery/>"))).toEqual([
			[
				"podcast:namespace",
				"<podcast:mystery> is not part of the podcast namespace - apps will likely ignore it in <channel>",
			],
			[
				"rss",
				"<mystery> is not part of RSS 2.0 - apps will likely ignore it in <channel>",
			],
		]);
	});

	it("suggests the intended name for a misspelled tag and attribute", () => {
		expect(
			summarize(
				run(
					'<podcast:fundng url="https://a.test">F</podcast:fundng><itunes:image hreff="https://a.test/a.jpg"/>',
				),
			),
		).toEqual([
			[
				"podcast:namespace",
				"<podcast:fundng> is not part of the podcast namespace - apps will likely ignore it in <channel>. Did you mean <podcast:funding>?",
			],
			[
				"itunes:image",
				"<itunes:image> has no hreff attribute - apps will likely ignore it. Did you mean href?",
			],
		]);
	});

	it("compares tag names without their shared namespace prefix", () => {
		expect(summarize(run("<podcast:liveValue/>"))).toEqual([
			[
				"podcast:namespace",
				"<podcast:liveValue> is not part of the podcast namespace - apps will likely ignore it in <channel>",
			],
		]);
	});

	it("reports a misplaced tag to its own test and marks it", () => {
		const findings = run(
			"<itunes:owner><itunes:name>N</itunes:name><itunes:new-feed-url>https://b.test</itunes:new-feed-url></itunes:owner>",
		);
		expect(findings["itunes:new-feed-url"]).toMatchObject([
			{
				status: "warn",
				anchors: [
					{
						kind: "element",
						path: [
							...CHANNEL_PATH,
							["itunes:owner", 0],
							["itunes:new-feed-url", 0],
						],
					},
				],
			},
		]);
		expect(summarize(findings)[0][1]).toBe(
			"<itunes:new-feed-url> belongs in <channel> - apps will likely ignore it in <itunes:owner>",
		);
	});

	it("reports a wrongly cased tag as an error to the test of the intended tag", () => {
		const findings = run("<Link>https://a.test</Link>");
		expect(findings.link?.[0].status).toBe("error");
		expect(summarize(findings)).toEqual([
			[
				"link",
				"Tag names are case-sensitive - apps will not read <Link> as <link>",
			],
		]);
	});

	it("reports wrongly cased and unknown attributes to the tag's test", () => {
		const findings = run(
			'<podcast:value type="lightning" method="keysend"><podcast:valueRecipient type="node" address="a" split="1" customKey="k" customvalue="v" colour="red"/></podcast:value>',
		);
		const recipient = [
			...CHANNEL_PATH,
			["podcast:value", 0],
			["podcast:valueRecipient", 0],
		];
		expect(findings["podcast:value"]).toMatchObject([
			{
				status: "error",
				anchors: [{ kind: "attribute", path: recipient, name: "customvalue" }],
			},
			{
				status: "warn",
				anchors: [{ kind: "attribute", path: recipient, name: "colour" }],
			},
		]);
	});

	it("ignores namespace declarations and prefixed attributes", () => {
		expect(run('<link xml:lang="en">https://a.test</link>')).toEqual({});
	});

	it("names other namespaces once, marking the first tag of each", () => {
		const findings = run(
			'<atom:link href="https://a.test" rel="self"/><item><title>A</title><atom:link href="https://b.test"/></item>',
		);
		expect(summarize(findings)).toEqual([
			["rss", "Wild RSS does not check tags of other namespaces: atom"],
		]);
		expect(findings.rss?.[0].anchors).toEqual([
			{
				kind: "element",
				path: [...CHANNEL_PATH, ["atom:link", 0]],
				note: "first atom: tag",
			},
		]);
	});
});
