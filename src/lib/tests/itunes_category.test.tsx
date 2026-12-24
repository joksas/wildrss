import { describe, expect, it } from "vitest";
import type { TestOutput } from "./_index";
import { plainText, runOnChannel } from "./_testing";

const run = (channel: string) => runOnChannel("itunes:category", channel);

function statuses(outputs: TestOutput[]): TestOutput["status"][] {
	return outputs.map((output) => output.status);
}

function messages(outputs: TestOutput[]): string {
	return outputs.map(plainText).join("\n");
}

describe("itunes:category", () => {
	it("reports an error when the channel has no category", async () => {
		const outputs = await run("<title>Show</title>");
		expect(statuses(outputs)).toEqual(["error"]);
	});

	it("accepts an escaped ampersand category with a valid subcategory", async () => {
		const outputs = await run(
			`<itunes:category text="Health &amp; Fitness"><itunes:category text="Mental Health"/></itunes:category><itunes:category text="True Crime"/>`,
		);
		expect(outputs).toEqual([
			{
				status: "info",
				message:
					"Feed is categorized as Health & Fitness › Mental Health, True Crime",
				anchors: [],
			},
		]);
	});

	it("names the category Apple renamed an old one to", async () => {
		const outputs = await run(`<itunes:category text="Games &amp; Hobbies"/>`);
		const errors = outputs.filter((output) => output.status === "error");
		expect(errors.map(plainText)).toEqual([
			"Apple renamed Games & Hobbies to Leisure in 2019",
		]);
	});

	it("rejects a category with the wrong case", async () => {
		const outputs = await run(`<itunes:category text="true crime"/>`);
		expect(statuses(outputs)).toEqual(["error"]);
		expect(messages(outputs)).toContain("True Crime");
	});

	it("names the parent when a subcategory is used at the top level", async () => {
		const outputs = await run(`<itunes:category text="Documentary"/>`);
		expect(statuses(outputs)).toEqual(["error"]);
		expect(messages(outputs)).toContain("Society & Culture");
	});

	it("names the correct parent when a subcategory is nested in the wrong one", async () => {
		const outputs = await run(
			`<itunes:category text="Arts"><itunes:category text="Politics"/></itunes:category>`,
		);
		expect(
			outputs.find((output) => output.status === "error")?.anchors,
		).toEqual([
			{
				kind: "attribute",
				path: [
					["rss", 0],
					["channel", 0],
					["itunes:category", 0],
					["itunes:category", 0],
				],
				name: "text",
			},
		]);
		expect(messages(outputs)).toContain("News");
		expect(messages(outputs)).toContain("Feed is categorized as Arts");
	});

	it("rejects a category missing from Apple's list", async () => {
		const outputs = await run(`<itunes:category text="Podcasts"/>`);
		expect(statuses(outputs)).toEqual(["error"]);
	});

	it("warns about categories Apple Podcasts ignores and lists all of them", async () => {
		const outputs = await run(
			`<itunes:category text="Arts"/><itunes:category text="News"/><itunes:category text="History"/>`,
		);
		expect(statuses(outputs)).toEqual(["warn", "info"]);
		expect(outputs[0].anchors).toEqual(
			["primary", "secondary", "ignored"].map((note, i) => ({
				kind: "element",
				path: [
					["rss", 0],
					["channel", 0],
					["itunes:category", i],
				],
				note,
			})),
		);
		expect(messages(outputs)).toContain(
			"Feed is categorized as Arts, News, History",
		);
	});

	it("warns about subcategories Apple Podcasts ignores and lists all of them", async () => {
		const outputs = await run(
			`<itunes:category text="Arts"><itunes:category text="Books"/><itunes:category text="Food"/></itunes:category>`,
		);
		expect(statuses(outputs)).toEqual(["warn", "info"]);
		expect(messages(outputs)).toContain(
			"Feed is categorized as Arts › Books, Arts › Food",
		);
	});
});
