import { describe, expect, it } from "vitest";
import type { TestOutput } from "./_index";
import { problems, runOnChannel } from "./_testing";

async function lengthOutputs(length: string): Promise<TestOutput[]> {
	const outputs = await runOnChannel(
		"enclosure",
		`<item><enclosure url="https://example.com/a.mp3" length="${length}" type="audio/mpeg"/></item>`,
	);
	return outputs.filter((output) =>
		output.anchors.some(
			(anchor) =>
				(anchor.kind === "attribute" || anchor.kind === "absentAttribute") &&
				anchor.name === "length",
		),
	);
}

describe("enclosure length", () => {
	it("accepts a positive byte count", async () => {
		expect(await lengthOutputs("5650889")).toEqual([]);
	});

	it("warns when the size is marked unknown with 0", async () => {
		const outputs = await lengthOutputs("0");
		expect(outputs.map((output) => output.status)).toEqual(["warn"]);
	});

	it.each(["", " ", "-1", "1.5", "abc"])("rejects %j", async (length) => {
		const outputs = await lengthOutputs(length);
		expect(outputs.map((output) => output.status)).toEqual(["error"]);
	});
});

describe("enclosure type", () => {
	const run = async (url: string, type: string) =>
		problems(
			await runOnChannel(
				"enclosure",
				`<item><enclosure url="${url}" length="1" type="${type}"/></item>`,
			),
		);

	it("ignores the case of the file extension", async () => {
		expect(await run("https://a.test/A.MP3", "audio/mpeg")).toEqual([]);
		expect(await run("https://a.test/A.MP3", "video/mp4")).toEqual([
			"error: Expected one of audio/mpeg, audio/mp3 for mp3 extension",
		]);
	});

	it("reports blank attributes", async () => {
		expect(await run("", "")).toEqual([
			"error: Attribute url is empty",
			"error: Attribute type is empty",
		]);
	});
});
