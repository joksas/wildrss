import { describe, expect, it } from "vitest";
import * as z from "zod";
import type { UnanchoredOutput } from "./_index";
import { checkLanguageTag } from "./_language";
import { plainText } from "./_testing";
import {
	checkAppleYes,
	checkMimeType,
	checkOption,
	checkSchema,
	TRUE_FALSE,
	URI,
	YES_NO,
} from "./_values";

/** Plain text of each output message */
function plain(outputs: UnanchoredOutput[]): string[] {
	return outputs.map(plainText);
}

describe("checkMimeType", () => {
	const messages = (value: string) => plain(checkMimeType(value));

	it.each([
		"application/x-mpegURL",
		"APPLICATION/X-MPEGURL",
		"application/vnd.apple.mpegURL",
		"audio/mpeg; codecs=mp3",
	])("accepts %s", (value) => {
		expect(messages(value)).toEqual([]);
	});

	it("suggests the intended type for a malformed value", () => {
		expect(messages("application.x-mpegURL")).toEqual([
			"Malformed MIME type - did you mean application/x-mpegURL?",
		]);
	});

	it("reports a malformed value without a suggestion when nothing is close", () => {
		expect(messages("mp3")).toEqual(["Malformed MIME type"]);
	});

	it("suggests the intended type for a well-formed typo", () => {
		expect(messages("image/jpg")).toEqual([
			"Unrecognized MIME type - did you mean image/jpeg?",
		]);
	});

	it("reports a well-formed unknown type without a suggestion", () => {
		expect(messages("foo/bar")).toEqual(["Unrecognized MIME type"]);
	});

	it("compares subtypes so a shared top-level type does not make unrelated types close", () => {
		expect(messages("application/xml")).toEqual(["Unrecognized MIME type"]);
	});
});

describe("checkOption", () => {
	const SHOW_TYPES = ["episodic", "serial"];

	it("accepts an option in a different case only when told to ignore case", () => {
		expect(checkOption("Serial", SHOW_TYPES, { ignoreCase: true })).toEqual([]);
		expect(plain(checkOption("Serial", SHOW_TYPES))).toEqual([
			"Unrecognized value - did you mean serial?",
		]);
	});

	it("suggests the intended option for a typo", () => {
		expect(plain(checkOption("serail", SHOW_TYPES))).toEqual([
			"Unrecognized value - did you mean serial?",
		]);
	});

	it("lists the options when none is close", () => {
		expect(plain(checkOption("weekly", ["full", "trailer", "bonus"]))).toEqual([
			"Expected full, trailer or bonus",
		]);
	});

	it("handles enum schemas through checkSchema", () => {
		expect(
			plain(checkSchema(z.enum(["pending", "live", "ended"]), "endd")),
		).toEqual(["Unrecognized value - did you mean ended?"]);
		expect(plain(checkSchema(z.enum(["yes", "no"]), undefined))).toEqual([
			"Expected yes or no",
		]);
	});
});

describe("aliases", () => {
	it("maps yes and no to the boolean spelling each field expects", () => {
		expect(plain(checkSchema(TRUE_FALSE, "yes"))).toEqual([
			"Unrecognized value - did you mean true?",
		]);
		expect(plain(checkSchema(YES_NO, "false"))).toEqual([
			"Unrecognized value - did you mean no?",
		]);
	});

	it("points true at Yes for Apple fields that act only on Yes", () => {
		expect(plain(checkAppleYes("true"))).toEqual([
			"Apple Podcasts acts only on Yes - did you mean Yes?",
		]);
	});

	it("suggests nothing for a value named after an object property", () => {
		expect(plain(checkSchema(YES_NO, "constructor"))).toEqual([
			"Expected yes or no",
		]);
		expect(plain(checkMimeType("constructor"))).toEqual([
			"Malformed MIME type",
		]);
	});

	it("prefers an alias over the closest spelling", () => {
		expect(
			plain(
				checkOption("Teaser", ["full", "trailer"], {
					aliases: { teaser: "trailer" },
				}),
			),
		).toEqual(["Unrecognized value - did you mean trailer?"]);
	});

	it("maps unofficial MIME spellings to the known type", () => {
		expect(plain(checkMimeType("audio/mpeg3"))).toEqual([
			"Unrecognized MIME type - did you mean audio/mpeg?",
		]);
	});

	it("maps a language name or underscore locale to its tag", () => {
		expect(plain(checkLanguageTag("English"))).toEqual([
			"English is well-formed, but its language code is not a known ISO 639 code - did you mean en?",
		]);
		expect(plain(checkLanguageTag("en_US"))).toEqual([
			"Expected a BCP 47 language tag - did you mean en-US?",
		]);
		expect(plain(checkLanguageTag("Hebrew"))).toEqual([
			"Hebrew is well-formed, but its language code is not a known ISO 639 code - did you mean he?",
		]);
	});
});

describe("URI", () => {
	it.each([
		"https://a.test/post",
		"magnet:?xt=urn:btih:abc",
		"at://did:plc:pzznkrzajsaqev3ffamg3jnr/app.bsky.feed.post/3n5fvk7sna42q",
	])("accepts %s", (value) => {
		expect(checkSchema(URI, value)).toEqual([]);
	});

	it("rejects text without a scheme", () => {
		expect(plain(checkSchema(URI, "a.test/post"))).toEqual(["Not a valid URI"]);
	});
});
