import * as z from "zod";
import type { XML } from "../feed";
import { WebURL } from "../url";
import type { ElementName } from "./_elements";
import type { Path, Test, TestArgs, TestOutput } from "./_index";
import {
	CHANNEL_PATH,
	checkSchema,
	checkTag,
	getParents,
	ITEM_LEVELS,
	NATURAL_NUMBER,
	NONEMPTY,
	type UnanchoredOutput,
} from "./_utils";

const DAYS = [
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
	"Sunday",
];
const DAY = z.enum(DAYS).meta({
	aliases: Object.fromEntries(
		DAYS.flatMap((day) => {
			const abbreviations = [day.slice(0, 3)];
			if (day === "Tuesday") abbreviations.push("Tues");
			if (day === "Thursday") abbreviations.push("Thur", "Thurs");
			return abbreviations.map((short) => [short.toLowerCase(), day]);
		}),
	),
});
const HOUR = z
	.string()
	.trim()
	.regex(/^(?:1?\d|2[0-3])$/, "Expected an hour from 0 to 23");

type TextCheck = (text: string | undefined) => UnanchoredOutput[];

const nonempty: TextCheck = (text) => checkSchema(NONEMPTY, text);
const webURL: TextCheck = (text) => checkSchema(WebURL, text?.trim());

/** Optional channel tags that hold a single value */
const CHANNEL_VALUES: [ElementName, TextCheck][] = [
	["copyright", nonempty],
	["managingEditor", nonempty],
	["webMaster", nonempty],
	["generator", nonempty],
	["docs", webURL],
	["ttl", (text) => checkSchema(NATURAL_NUMBER, text)],
	["rating", nonempty],
];

/** Optional item tags that hold a single value */
const ITEM_VALUES: [ElementName, TextCheck][] = [["comments", webURL]];

export default {
	key: "other-rss",
	group: "rss",
	name: "Other RSS tags",
	test: async ({ xml }: TestArgs) => {
		const channel = xml.rss?.at(0)?.channel?.at(0);
		if (!channel) return [];
		const outputs: TestOutput[] = [];

		for (const [name, check] of CHANNEL_VALUES)
			outputs.push(
				...checkTag(channel[name], name, CHANNEL_PATH, {
					limits: { min: 0, max: 1 },
					text: ({ text }) => check(text),
				}),
			);
		outputs.push(
			..._checkCategories(channel, CHANNEL_PATH),
			..._checkCloud(channel),
			..._checkTextInput(channel),
			..._checkSkipped(channel),
		);

		for (const { tag, path } of getParents(xml, ITEM_LEVELS)) {
			for (const [name, check] of ITEM_VALUES)
				outputs.push(
					...checkTag(tag[name], name, path, {
						limits: { min: 0, max: 1 },
						text: ({ text }) => check(text),
					}),
				);
			outputs.push(
				..._checkCategories(tag, path),
				...checkTag(tag.source, "source", path, {
					limits: { min: 0, max: 1 },
					attributes: [
						{ name: "url", requirement: "required", schema: WebURL },
					],
					text: ({ text }) => nonempty(text),
				}),
			);
		}

		if (!_usesAny(xml))
			outputs.push({
				status: "absent",
				message: "No other RSS 2.0 tags found (optional)",
				anchors: [],
			});
		return outputs;
	},
} satisfies Test;

function _checkCategories(parent: XML, path: Path): TestOutput[] {
	return checkTag(parent.category, "category", path, {
		attributes: [{ name: "domain", requirement: "optional", schema: NONEMPTY }],
		text: ({ text }) => nonempty(text),
	});
}

function _checkCloud(channel: XML): TestOutput[] {
	const required = (name: "domain" | "path" | "registerProcedure") =>
		({ name, requirement: "required", schema: NONEMPTY }) as const;
	return checkTag(channel.cloud, "cloud", CHANNEL_PATH, {
		limits: { min: 0, max: 1 },
		attributes: [
			required("domain"),
			{ name: "port", requirement: "required", schema: NATURAL_NUMBER },
			required("path"),
			required("registerProcedure"),
			{
				name: "protocol",
				requirement: "required",
				schema: z.enum(["xml-rpc", "soap", "http-post"]),
			},
		],
	});
}

function _checkTextInput(channel: XML): TestOutput[] {
	const outputs = checkTag(channel.textInput, "textInput", CHANNEL_PATH, {
		limits: { min: 0, max: 1 },
		children: (["title", "description", "name", "link"] as const).map(
			(name) => ({
				name,
				min: 1,
				max: 1,
			}),
		),
	});
	const textInput = channel.textInput?.at(0);
	if (!textInput) return outputs;
	const path: Path = [...CHANNEL_PATH, ["textInput", 0]];
	for (const name of ["title", "description", "name"] as const)
		outputs.push(
			...checkTag(textInput[name], name, path, {
				text: ({ text }) => nonempty(text),
			}),
		);
	outputs.push(
		...checkTag(textInput.link, "link", path, {
			text: ({ text }) => webURL(text),
		}),
	);
	return outputs;
}

function _checkSkipped(channel: XML): TestOutput[] {
	const outputs: TestOutput[] = [
		...checkTag(channel.skipHours, "skipHours", CHANNEL_PATH, {
			limits: { min: 0, max: 1 },
			children: [{ name: "hour", min: 1, max: 24 }],
		}),
		...checkTag(channel.skipDays, "skipDays", CHANNEL_PATH, {
			limits: { min: 0, max: 1 },
			children: [{ name: "day", min: 1, max: 7 }],
		}),
	];
	const skipHours = channel.skipHours?.at(0);
	if (skipHours)
		outputs.push(
			...checkTag(skipHours.hour, "hour", [...CHANNEL_PATH, ["skipHours", 0]], {
				text: ({ text }) => checkSchema(HOUR, text),
			}),
		);
	const skipDays = channel.skipDays?.at(0);
	if (skipDays)
		outputs.push(
			...checkTag(skipDays.day, "day", [...CHANNEL_PATH, ["skipDays", 0]], {
				text: ({ text }) => checkSchema(DAY, text?.trim()),
			}),
		);
	return outputs;
}

/** Whether the feed uses any tag this test checks */
function _usesAny(xml: XML): boolean {
	const channel = xml.rss?.at(0)?.channel?.at(0);
	const channelTags = [
		...CHANNEL_VALUES.map(([name]) => name),
		"category",
		"cloud",
		"textInput",
		"skipHours",
		"skipDays",
	];
	const itemTags = [...ITEM_VALUES.map(([name]) => name), "category", "source"];
	return (
		channelTags.some((name) => channel?.[name]?.length) ||
		getParents(xml, ITEM_LEVELS).some(({ tag }) =>
			itemTags.some((name) => tag[name]?.length),
		)
	);
}
