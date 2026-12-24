import { describe, expect, it } from "vitest";
import { extractTitle, parseFeed } from "./feed";

describe("parseFeed", () => {
	it("decodes character references once in text and attributes", () => {
		const { rss } = parseFeed(
			'<rss a="1&#38;2">It&#8217;s &#x2019; &amp;#39;</rss>',
		);
		expect(rss?.[0]["@text"]).toBe("It’s ’ &#39;");
		expect(rss?.[0]["@attributes"]?.[0].a).toBe("1&2");
	});

	it("rejects a document without an rss tag", () => {
		expect(() => parseFeed("<html></html>")).toThrow("Missing <rss> tag");
	});
});

describe("extractTitle", () => {
	it.each([
		["CDATA", "<title><![CDATA[Tom & Jerry]]></title>"],
		["entities", "<title>Tom &amp; Jerry</title>"],
	])("reads the channel title from %s", (_, title) => {
		const feed = `<rss><channel>${title}<item><title>Episode</title></item></channel></rss>`;
		expect(extractTitle(feed)).toBe("Tom & Jerry");
	});

	it("returns nothing for a blank title", () => {
		expect(extractTitle("<rss><channel><title/></channel></rss>")).toBe(
			undefined,
		);
	});
});
