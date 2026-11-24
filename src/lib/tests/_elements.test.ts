import { describe, expect, it } from "vitest";
import { ELEMENTS, getPlacement, isElementName } from "./_elements";

describe("ELEMENTS", () => {
	it("names only registered elements as parents", () => {
		const unknownParents = Object.entries(ELEMENTS).flatMap(
			([name, { parents }]) =>
				Object.keys(parents)
					.filter((parent) => !isElementName(parent))
					.map((parent) => `${parent} (parent of ${name})`),
		);
		expect(unknownParents).toEqual([]);
	});
});

describe("getPlacement", () => {
	it("gives a live item's child to the test that owns it in an item", () => {
		expect(getPlacement("itunes:image", "podcast:liveItem")).toMatchObject({
			kind: "allowed",
			owner: "itunes:image",
		});
	});

	it("leaves tags of other namespaces to no test", () => {
		expect(getPlacement("atom:link", "channel")).toEqual({
			kind: "foreign",
			prefix: "atom",
		});
	});

	it("sends a misplaced tag to its home test and an unknown tag to its namespace test", () => {
		expect(getPlacement("itunes:new-feed-url", "itunes:owner")).toMatchObject({
			kind: "misplaced",
			owner: "itunes:new-feed-url",
		});
		expect(getPlacement("itunes:new-feed-uri", "channel")).toEqual({
			kind: "unrecognized",
			owner: "itunes:namespace",
		});
		expect(getPlacement("mystery", "channel")).toEqual({
			kind: "unrecognized",
			owner: "rss",
		});
	});
});
