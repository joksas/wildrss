import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import type { Path, TestOutput } from "./_index";
import { checkMimeType, mergeRepeatedOutputs } from "./_utils";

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

describe("checkMimeType", () => {
	function messages(value: string): string[] {
		return checkMimeType(value).map(({ message }) =>
			message instanceof ZodError
				? message.message
				: renderToStaticMarkup(<span>{message}</span>).replace(/<[^>]+>/g, ""),
		);
	}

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
