import { describe, expect, it } from "vitest";
import { parseFeed, type XML } from "@/lib/feed";
import type { Anchor, Path } from "@/lib/tests/_index";
import { buildXmlExcerpt } from "@/lib/xml_excerpt";

const FEED = {
	rss: [
		{
			"@attributes": [{ version: "2.0" }],
			channel: [
				{
					item: [0, 1, 2, 3].map((n) => ({
						title: [{ "@text": `Episode ${n}` }],
						guid: [{ "@text": `guid-${n}` }],
						"podcast:transcript": [
							{
								"@attributes": [
									{
										url: `https://a.test/${n}?x=1&y=2`,
										type: "application/srt",
									},
								],
							},
						],
					})),
				},
			],
		},
	],
} as unknown as XML;

function itemPath(item: number): Path {
	return [
		["rss", 0],
		["channel", 0],
		["item", item],
	];
}

function transcriptPath(item: number): Path {
	return [...itemPath(item), ["podcast:transcript", 0]];
}

function typeAnchor(item: number, note?: string): Anchor {
	return { kind: "attribute", path: transcriptPath(item), name: "type", note };
}

const TYPE_ANCHORS = [0, 1, 2, 3].map((item) => typeAnchor(item));

function markedText(anchors: Anchor[], feed: XML = FEED): string[] {
	const { code, marks } = buildXmlExcerpt(feed, anchors);
	return marks.map(([start, end]) => code.slice(start, end));
}

describe("buildXmlExcerpt", () => {
	it("prints shared ancestors once and moves the marked attribute first", () => {
		const { code } = buildXmlExcerpt(FEED, TYPE_ANCHORS.slice(0, 2));
		expect(code).toBe(
			[
				"<rss>",
				"  <channel>",
				"    <item>",
				"      <title>Episode 0</title>",
				"      <guid>guid-0</guid>",
				'      <podcast:transcript type="application/srt" url="https://a.test/0?x=1&amp;y=2" />',
				"    </item>",
				"    <item>",
				"      <title>Episode 1</title>",
				"      <guid>guid-1</guid>",
				'      <podcast:transcript type="application/srt" url="https://a.test/1?x=1&amp;y=2" />',
				"    </item>",
				"  </channel>",
				"</rss>",
			].join("\n"),
		);
	});

	it("marks the attribute of every shown anchor", () => {
		expect(markedText(TYPE_ANCHORS)).toEqual(
			Array(4).fill('type="application/srt"'),
		);
	});

	it("marks the whole opening tag of an element anchor", () => {
		expect(markedText([{ kind: "element", path: transcriptPath(0) }])).toEqual([
			'<podcast:transcript url="https://a.test/0?x=1&amp;y=2" type="application/srt" />',
		]);
	});

	it("marks a whole text element for an element anchor on it", () => {
		expect(
			markedText([{ kind: "element", path: [...itemPath(2), ["title", 0]] }]),
		).toEqual(["<title>Episode 2</title>"]);
	});

	it("marks text content and skips item context the path already shows", () => {
		const { code, marks } = buildXmlExcerpt(FEED, [
			{ kind: "text", path: [...itemPath(2), ["title", 0]] },
		]);
		expect(code.match(/<title>/g)).toHaveLength(1);
		expect(marks.map(([start, end]) => code.slice(start, end))).toEqual([
			"Episode 2",
		]);
	});

	it("marks the opening tag for a text anchor on an element without text", () => {
		expect(markedText([{ kind: "text", path: transcriptPath(1) }])).toEqual([
			'<podcast:transcript url="https://a.test/1?x=1&amp;y=2" type="application/srt" />',
		]);
	});

	it("marks a placeholder above an element for an absent attribute", () => {
		const { code, marks } = buildXmlExcerpt(FEED, [
			{ kind: "absentAttribute", path: transcriptPath(0), name: "language" },
		]);
		const lines = code.split("\n");
		const placeholder = lines.indexOf("      <!-- no language attribute -->");
		expect(lines[placeholder + 1]).toContain("<podcast:transcript");
		expect(marks.map(([start, end]) => code.slice(start, end))).toEqual([
			"<!-- no language attribute -->",
		]);
	});

	it("marks a placeholder inside the parent where an absent tag would go", () => {
		const { code, marks } = buildXmlExcerpt(FEED, [
			{ kind: "absentElement", parent: itemPath(1), name: "itunes:duration" },
		]);
		expect(code).toBe(
			[
				"<rss>",
				"  <channel>",
				"    <item>",
				"      <title>Episode 1</title>",
				"      <guid>guid-1</guid>",
				"      <!-- no <itunes:duration> tag -->",
				"    </item>",
				"  </channel>",
				"</rss>",
			].join("\n"),
		);
		expect(marks.map(([start, end]) => code.slice(start, end))).toEqual([
			"<!-- no <itunes:duration> tag -->",
		]);
	});

	it("marks a placeholder for an anchor whose element does not exist", () => {
		expect(
			markedText([{ kind: "element", path: [...itemPath(9), ["title", 0]] }]),
		).toEqual(["<!-- no <item> tag -->"]);
	});

	it("marks the opening tag of a container for a text anchor", () => {
		expect(
			markedText([
				{ kind: "text", path: itemPath(0) },
				{ kind: "attribute", path: transcriptPath(0), name: "type" },
			]),
		).toEqual(["<item>", 'type="application/srt"']);
	});

	it("replaces anchors past the limit with a comment inside the shared ancestor", () => {
		const { code, marks } = buildXmlExcerpt(FEED, TYPE_ANCHORS, { limit: 1 });
		expect(marks).toHaveLength(1);
		expect(code).not.toContain("Episode 1");
		expect(code.split("\n").slice(-3)).toEqual([
			"    <!-- 3 more -->",
			"  </channel>",
			"</rss>",
		]);
	});

	it("prints each anchor's note as a comment above its element", () => {
		const { code } = buildXmlExcerpt(FEED, [
			typeAnchor(0, "found 2 tags"),
			typeAnchor(1),
		]);
		const lines = code.split("\n");
		const transcriptLines = lines.flatMap((line, i) =>
			line.includes("<podcast:transcript") ? [i] : [],
		);
		expect(lines[transcriptLines[0] - 1]).toBe("      <!-- found 2 tags -->");
		expect(lines[transcriptLines[1] - 1]).toBe("      <guid>guid-1</guid>");
	});

	it("flattens and shortens long text content", () => {
		const description = `<p>${"word ".repeat(100)}</p>\n<div>tail</div>`;
		const feed = {
			rss: [{ channel: [{ description: [{ "@text": description }] }] }],
		} as unknown as XML;
		const { code, marks } = buildXmlExcerpt(feed, [
			{
				kind: "text",
				path: [
					["rss", 0],
					["channel", 0],
					["description", 0],
				],
			},
		]);
		const [marked] = marks.map(([start, end]) => code.slice(start, end));
		expect(code.split("\n")).toHaveLength(5);
		expect(marked.startsWith("&lt;p>word word")).toBe(true);
		expect(marked.endsWith("…")).toBe(true);
		expect(marked).not.toContain("tail");
	});

	it("marks the opening tag for a text anchor on an element with mixed content", () => {
		const feed = parseFeed(
			"<rss><channel><description>Text <p>x</p></description></channel></rss>",
		);
		const path: Path = [
			["rss", 0],
			["channel", 0],
			["description", 0],
		];
		expect(markedText([{ kind: "text", path }], feed)).toEqual([
			"<description>",
		]);
	});

	it("prints the nested elements of a target element", () => {
		const feed = {
			rss: [
				{
					channel: [
						{
							"itunes:category": [
								{
									"@attributes": [{ text: "Society & Culture" }],
									"itunes:category": [
										{ "@attributes": [{ text: "Philosophy" }] },
									],
								},
							],
						},
					],
				},
			],
		} as unknown as XML;
		const { code } = buildXmlExcerpt(feed, [
			{
				kind: "element",
				path: [
					["rss", 0],
					["channel", 0],
					["itunes:category", 0],
				],
			},
		]);
		expect(code).toBe(
			[
				"<rss>",
				"  <channel>",
				'    <itunes:category text="Society &amp; Culture">',
				'      <itunes:category text="Philosophy" />',
				"    </itunes:category>",
				"  </channel>",
				"</rss>",
			].join("\n"),
		);
	});

	it("replaces nested elements past the limit with a comment", () => {
		const feed = {
			rss: [
				{
					channel: [
						{
							"podcast:value": [
								{
									"podcast:valueRecipient": Array.from(
										{ length: 7 },
										(_, n) => ({ "@attributes": [{ name: `R${n}` }] }),
									),
								},
							],
						},
					],
				},
			],
		} as unknown as XML;
		const { code } = buildXmlExcerpt(feed, [
			{
				kind: "element",
				path: [
					["rss", 0],
					["channel", 0],
					["podcast:value", 0],
				],
			},
		]);
		expect(code.match(/<podcast:valueRecipient/g)).toHaveLength(5);
		expect(code).toContain("      <!-- 2 more -->");
	});
});
