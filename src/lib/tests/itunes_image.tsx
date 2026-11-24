import * as z from "zod";
import { getUrlExtension } from "../url";
import type { Test, TestArgs, TestOutput } from "./_index";
import {
	checkTag,
	getParents,
	ITEM_LEVELS,
	type UnanchoredOutput,
} from "./_utils";

const GIF_WARN_MESSAGE =
	"GIFs take up a large amount of listeners' storage and are not supported on all apps";

export default {
	key: "itunes:image",
	group: "itunes",
	name: <code>&lt;itunes:image&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		for (const { level, tag, path } of getParents(xml, [
			"channel",
			...ITEM_LEVELS,
		])) {
			const images = tag["itunes:image"];
			outputs.push(
				...checkTag(images, "itunes:image", path, {
					limits: { min: level === "channel" ? 1 : 0, max: 1 },
					attributes: [
						{
							name: "href",
							requirement: "required",
							validator: ({ attributes }) => _checkHref(attributes.href),
						},
					],
				}),
			);

			const image = images?.at(0);
			const textURL = image?.["@text"]?.trim();
			if (
				image &&
				!image["@attributes"]?.[0]?.href &&
				textURL &&
				z.url().safeParse(textURL).success
			)
				outputs.push({
					status: "error",
					message: (
						<>
							Image URL is given as text - it must be given in the{" "}
							<code>href</code> attribute instead
						</>
					),
					anchors: [{ kind: "text", path: [...path, ["itunes:image", 0]] }],
				});
		}
		return outputs;
	},
} satisfies Test;

function _checkHref(href: string | undefined): UnanchoredOutput[] {
	if (!href) return [];
	const parsed = z.url().safeParse(href);
	if (!parsed.success) return [{ status: "error", message: "Not a URL" }];

	const extension = getUrlExtension(parsed.data);
	if (!extension)
		return [{ status: "error", message: "URL is missing an extension" }];
	if (extension === "gif")
		return [{ status: "warn", message: GIF_WARN_MESSAGE }];
	return [];
}
