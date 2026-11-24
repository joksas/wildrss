import { describe, expect, it } from "vitest";
import { parseFeed } from "../feed";
import { buildXmlExcerpt } from "../xml_excerpt";
import { ELEMENTS, type ElementName } from "./_elements";
import type { Anchor, Path, TestArgs } from "./_index";
import { TESTS } from "./_suite";

/** A feed that breaks many rules at every level, so that tests emit every kind of anchor */
const FEED = `<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:podcast="https://podcastindex.org/namespace/1.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
	<title></title>
	<description></description>
	<atom:link href="https://a.test/feed.xml" rel="self"/>
	<itunes:explicit>yes</itunes:explicit>
	<itunes:image>https://a.test/cover.gif</itunes:image>
	<itunes:category text="Documentary"/>
	<itunes:category text="Arts"><itunes:category text="Politics"/></itunes:category>
	<itunes:category text="News"/>
	<itunes:category text="History"/>
	<itunes:summary>Summary</itunes:summary>
	<itunes:owner><itunes:name>N</itunes:name><itunes:new-feed-url>https://b.test</itunes:new-feed-url></itunes:owner>
	<podcast:guid>not-a-uuid</podcast:guid>
	<podcast:chat server="irc.a.test" protocol="irc" embedUrl="https://a.test/chat"/>
	<podcast:person role="wizard" group="cast">Host</podcast:person>
	<podcast:chapters url="https://a.test/c.json" type="application/json+chapters"/>
	<podcast:mystery/>
	<Link>https://a.test</Link>
	<podcast:value type="lightning" method="keysend">
		<podcast:valueRecipient name="A" type="node" address="short" split="1" customKey="k" customvalue="v"/>
		<podcast:valueTimeSplit startTime="9999" duration="10" remotePercentage="150"/>
		<podcast:valueTimeSplit startTime="0" duration="10"><podcast:remoteItem feedGuid="x"/><podcast:remoteItem feedGuid="y"/></podcast:valueTimeSplit>
	</podcast:value>
	<podcast:value type="lightning" method="keysend"/>
	<item>
		<title>One</title>
		<guid>same</guid>
		<enclosure url="https://a.test/1.mp3" length="-1"/>
		<itunes:duration>10:75</itunes:duration>
		<podcast:transcript url="http://a.test/1.srt" type="application/srt" rel="subtitles"/>
		<podcast:person role="guest">Guest</podcast:person>
		<podcast:value type="lightning" method="keysend">
			<podcast:valueRecipient type="lnaddress" address="nope" split="1"/>
			<podcast:valueTimeSplit startTime="100" duration="10"/>
		</podcast:value>
	</item>
	<item>
		<guid isPermaLink="maybe">same</guid>
		<description>${"x".repeat(10_001)}</description>
		<link>one</link><link>two</link>
		<itunes:image href="not a url"/>
	</item>
	<podcast:liveItem status="ended" start="2999-01-01T00:00:00Z" end="1999-01-01T00:00:00Z">
		<title>Live</title>
		<itunes:duration>100</itunes:duration>
		<podcast:chat protocol="carrier-pigeon"/>
	</podcast:liveItem>
	<podcast:liveItem status="live">
		<podcast:contentLink/>
	</podcast:liveItem>
</channel>
</rss>`;

async function collectAnchors(
	feed = FEED,
): Promise<{ test: string; anchor: Anchor }[]> {
	const xml = parseFeed(feed);
	const args: TestArgs = {
		xml,
		feed_url: "https://a.test/feed.xml",
		fetching_info: { success: true, time_ms: 100, headers: {} },
	};
	const results = await Promise.all(
		TESTS.map(async (test) => {
			const outputs = await test.test(args);
			return outputs.flatMap((output) =>
				output.anchors.map((anchor) => ({ test: test.key, anchor })),
			);
		}),
	);
	return results.flat();
}

describe("test suite", () => {
	it("emits every kind of anchor on the fixture feed", async () => {
		const kinds = new Set(
			(await collectAnchors()).map(({ anchor }) => anchor.kind),
		);
		expect([...kinds].sort()).toEqual([
			"absentAttribute",
			"absentElement",
			"attribute",
			"element",
			"text",
		]);
	});

	it("marks every anchor in its excerpt", async () => {
		const xml = parseFeed(FEED);
		const unmarked = (await collectAnchors()).filter(
			({ anchor }) => buildXmlExcerpt(xml, [anchor]).marks.length === 0,
		);
		expect(unmarked).toEqual([]);
	});

	it("does not call a misplaced tag absent", async () => {
		const test = TESTS.find(({ key }) => key === "itunes:new-feed-url");
		const outputs = await test?.test({
			xml: parseFeed(FEED),
			feed_url: "https://a.test/feed.xml",
			fetching_info: { success: true, time_ms: 100, headers: {} },
		});
		expect(outputs?.map(({ status }) => status)).toEqual(["warn"]);
	});

	it.each(_liveItemChildren())(
		"checks <%s> the same in a live item as in an item",
		async (name) => {
			let total = 0;
			for (const element of [
				`<${name}/>`,
				`<${name}>x x</${name}>`,
				`<${name} purpose="ai-content">x x</${name}>`,
			]) {
				const inItem = await _countAnchorsWithin(
					`<item>${element}</item>`,
					"item",
					name,
				);
				const inLiveItem = await _countAnchorsWithin(
					`<podcast:liveItem>${element}</podcast:liveItem>`,
					"podcast:liveItem",
					name,
				);
				expect(inLiveItem).toBe(inItem);
				total += inItem;
			}
			expect(total).toBeGreaterThan(0);
		},
	);
});

/** Elements a live item accepts only because an item does */
function _liveItemChildren(): ElementName[] {
	return (Object.keys(ELEMENTS) as ElementName[]).filter((name) => {
		const parents: Record<string, unknown> = ELEMENTS[name].parents;
		return "item" in parents && !("podcast:liveItem" in parents);
	});
}

/** Number of anchors any test places on or inside the first `name` tag of the first `parent` */
async function _countAnchorsWithin(
	body: string,
	parent: string,
	name: string,
): Promise<number> {
	const feed = `<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:podcast="https://podcastindex.org/namespace/1.0"><channel>${body}</channel></rss>`;
	const prefix: Path = [
		["rss", 0],
		["channel", 0],
		[parent, 0],
		[name, 0],
	];
	return (await collectAnchors(feed)).filter(({ anchor }) => {
		const path = anchor.kind === "absentElement" ? anchor.parent : anchor.path;
		return prefix.every(
			([tag, index], i) => path[i]?.[0] === tag && path[i]?.[1] === index,
		);
	}).length;
}
