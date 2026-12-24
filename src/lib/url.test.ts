import { describe, expect, it } from "vitest";
import { decodeSharedURL, getUrlExtension, isWebURL } from "./url";

describe("isWebURL", () => {
	it.each([
		["https://a.test/feed", true],
		["https://пример.рф/feed", true],
		["ftp://a.test/feed", false],
		["https://localhost/feed", false],
	])("%s is %s", (url, expected) => {
		expect(isWebURL(url)).toBe(expected);
	});
});

describe("decodeSharedURL", () => {
	it.each([
		["https%3A%2F%2Fa.test%2Ff%3Fq%3Da%2520b", "https://a.test/f?q=a%20b"],
		["https://a.test/f?q=a%20b", "https://a.test/f?q=a%20b"],
		["https://a.test/100%", "https://a.test/100%"],
		["https%3A%2F%2Fa.test%2F100%", "https%3A%2F%2Fa.test%2F100%"],
	])("turns %s into %s", (url, expected) => {
		expect(decodeSharedURL(url)).toBe(expected);
	});
});

describe("getUrlExtension", () => {
	it.each([
		["https://a.test/A.MP3?x=1.5", "mp3"],
		["https://a.test/abc?.jpg", "jpg"],
		["https://a.test/v1.2/play", undefined],
		["not a url", undefined],
	])("%s has extension %s", (url, expected) => {
		expect(getUrlExtension(url)).toBe(expected);
	});
});
