import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as z from "zod";
import type { Path, TestOutput } from "./_index";
import {
	checkMimeType,
	checkOption,
	checkSchema,
	mergeRepeatedOutputs,
	type UnanchoredOutput,
} from "./_utils";

function descriptionPath(item: number): Path {
	return [
		["rss", 0],
		["channel", 0],
		["item", item],
		["description", 0],
	];
}

describe("mergeRepeatedOutputs", () => {
	it("merges outputs that differ only in their anchors and keeps each anchor", () => {
		const outputs: TestOutput[] = [0, 1].map((item) => ({
			status: "warn",
			message: "Description exceeds 10000 characters",
			anchors: [
				{
					kind: "text",
					path: descriptionPath(item),
					note: `found ${10_001 + item} characters`,
				},
			],
		}));
		const merged = mergeRepeatedOutputs(outputs);
		expect(merged).toHaveLength(1);
		expect(merged[0].anchors).toEqual(
			outputs.flatMap((output) => output.anchors),
		);
	});

	it("keeps outputs apart when their status or message differs", () => {
		const anchors: TestOutput["anchors"] = [
			{ kind: "attribute", path: descriptionPath(0), name: "url" },
		];
		const merged = mergeRepeatedOutputs([
			{ status: "error", message: "Not a valid web URL", anchors },
			{ status: "warn", message: "Not a valid web URL", anchors },
			{
				status: "error",
				message: (
					<>
						Not a valid <code>href</code>
					</>
				),
				anchors,
			},
		]);
		expect(merged).toHaveLength(3);
	});

	it("never merges feed-wide outputs, which have no anchors", () => {
		const output: TestOutput = {
			status: "info",
			message: "Found 2",
			anchors: [],
		};
		expect(mergeRepeatedOutputs([output, output])).toHaveLength(2);
	});
});

/** Plain text of each output message */
function plain(outputs: UnanchoredOutput[]): string[] {
	return outputs.map(({ message }) =>
		message instanceof z.ZodError
			? message.message
			: renderToStaticMarkup(<span>{message}</span>).replace(/<[^>]+>/g, ""),
	);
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
