import { formatInteger } from "../number";
import { WebURL } from "../url";
import type { Path, Test, TestArgs, UnanchoredOutput } from "./_index";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkTag, optionalTagAbsent } from "./_tags";
import { checkSchema, NONEMPTY } from "./_values";

/** Largest sizes RSS 2.0 allows, in pixels */
const MAX_WIDTH = 144;
const MAX_HEIGHT = 400;

export default {
	key: "image",
	group: "rss",
	name: <code>&lt;image&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const channel = getChannel(xml);
		const images = channel?.image;
		if (!images?.length) return [optionalTagAbsent("image")];

		const outputs = checkTag(images, "image", CHANNEL_PATH, {
			limits: { min: 0, max: 1 },
			children: [
				{ name: "url", min: 1, max: 1 },
				{ name: "title", min: 1, max: 1 },
				{ name: "link", min: 1, max: 1 },
				{ name: "width", min: 0, max: 1 },
				{ name: "height", min: 0, max: 1 },
				{ name: "description", min: 0, max: 1 },
			],
		});

		const image = images[0];
		const path: Path = [...CHANNEL_PATH, ["image", 0]];
		const fields = [
			["url", (text: string | undefined) => checkSchema(WebURL, text?.trim())],
			["title", (text: string | undefined) => checkSchema(NONEMPTY, text)],
			["link", (text: string | undefined) => checkSchema(WebURL, text?.trim())],
			["width", (text: string | undefined) => _checkSize(text, MAX_WIDTH)],
			["height", (text: string | undefined) => _checkSize(text, MAX_HEIGHT)],
		] as const;
		for (const [name, check] of fields)
			outputs.push(
				...checkTag(image[name], name, path, {
					text: ({ text }) => check(text),
				}),
			);
		return outputs;
	},
} satisfies Test;

function _checkSize(text: string | undefined, max: number): UnanchoredOutput[] {
	const value = text?.trim() ?? "";
	if (!/^[1-9]\d*$/.test(value))
		return [{ status: "error", message: "Expected a whole number of pixels" }];
	if (Number(value) > max)
		return [
			{
				status: "error",
				message: `RSS 2.0 allows at most ${formatInteger(max)} pixels`,
			},
		];
	return [];
}
