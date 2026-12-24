import { describe, expect, it } from "vitest";
import type { Path, TestOutput } from "./_index";
import { mergeRepeatedOutputs } from "./_merge";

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
