import { describe, expect, it } from "vitest";
import { WEBSITE_URL } from "../site";
import type { TestKey } from "./_index";
import { plainText, problems, runOnChannel } from "./_testing";

const NONE: string[] = [];

describe("problems reported by a test", () => {
	it.each<[string, TestKey, string, string[]]>([
		[
			"a blank image address",
			"itunes:image",
			'<itunes:image href=""/>',
			["error: Attribute href is empty"],
		],
		[
			"an upper-case GIF",
			"itunes:image",
			'<itunes:image href="https://a.test/a.GIF"/>',
			[
				"warn: GIFs take up a large amount of listeners' storage and are not supported on all apps",
			],
		],
		[
			"a blank GUID",
			"guid",
			'<item><guid isPermaLink="false"/></item>',
			["error: Value is empty"],
		],
		[
			"a blank owner",
			"itunes:owner",
			"<itunes:owner><itunes:name/><itunes:email/></itunes:owner>",
			["error: Value is empty", "error: Invalid email address"],
		],
		[
			"a blank block",
			"itunes:block",
			"<itunes:block/>",
			["warn: Tag is empty"],
		],
		[
			"a repeated description",
			"description",
			"<description>a</description><description>b</description>",
			["error: Expected at most 1 <description> tag"],
		],
		[
			"a date outside the calendar",
			"podcast:updateFrequency",
			'<podcast:updateFrequency dtstart="2023-02-31"/>',
			[
				"error: Expected an ISO 8601 date or date-time such as 2023-04-01T00:00:00Z",
			],
		],
		[
			"a live item start without seconds",
			"podcast:liveItem",
			'<podcast:liveItem status="ended" start="2023-04-01T10:00+0500"><podcast:contentLink/></podcast:liveItem>',
			NONE,
		],
	])("%s", async (_, key, channel, expected) => {
		expect(problems(await runOnChannel(key, channel))).toEqual(expected);
	});
});

describe("informational outputs", () => {
	it("pluralizes bonus episodes", async () => {
		const bonus = "<item><itunes:episodeType>bonus</itunes:episodeType></item>";
		const outputs = await runOnChannel("itunes:episodeType", bonus + bonus);
		expect(outputs.map(plainText)).toEqual(["Feed has 2 bonuses"]);
	});

	it("counts an item author among the other RSS tags", async () => {
		const outputs = await runOnChannel(
			"other-rss",
			"<item><author>a@a.test</author></item>",
		);
		expect(outputs).toEqual([]);
	});
});

describe("permissive CORS", () => {
	it.each([
		["*", []],
		[WEBSITE_URL, []],
		["https://other.test", ["error"]],
	])("checks an allowed origin of %s", async (origin, statuses) => {
		const outputs = await runOnChannel("permissive-cors", "", {
			timeMs: 100,
			headers: { "access-control-allow-origin": origin },
		});
		expect(outputs.map(({ status }) => status)).toEqual(statuses);
	});
});
