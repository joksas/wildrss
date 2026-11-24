import * as z from "zod";
import type { Anchor, Test, TestArgs, TestOutput } from "./_index";
import {
	checkMimeType,
	checkTagAtLevels,
	getParents,
	ITEM_LEVELS,
	URI,
} from "./_utils";

/** A ratio in CSS syntax such as 1/1, 16/9 or 1.5 */
const ASPECT_RATIO = z
	.string()
	.trim()
	.regex(
		/^\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?$/,
		"Expected a ratio such as 1/1 or 16/9",
	);
const PIXELS = z
	.string()
	.trim()
	.regex(/^[1-9]\d*$/, "Expected a whole number of pixels");

export default {
	key: "podcast:image",
	group: "podcast",
	name: <code>&lt;podcast:image&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs = checkTagAtLevels(
			xml,
			"podcast:image",
			["channel", ...ITEM_LEVELS],
			{
				attributes: [
					{ name: "href", requirement: "required", schema: URI },
					{ name: "alt", requirement: "optional" },
					{
						name: "aspect-ratio",
						requirement: "optional",
						schema: ASPECT_RATIO,
					},
					{ name: "width", requirement: "optional", schema: PIXELS },
					{ name: "height", requirement: "optional", schema: PIXELS },
					{
						name: "type",
						requirement: "optional",
						validator: ({ attributes }) => checkMimeType(attributes.type),
					},
					{
						name: "purpose",
						requirement: "optional",
					},
				],
			},
		);

		const deprecated: Anchor[] = getParents(xml, [
			"channel",
			...ITEM_LEVELS,
		]).flatMap(({ tag, path }) =>
			(tag["podcast:images"] ?? []).map((_, i) => ({
				kind: "element",
				path: [...path, ["podcast:images", i]],
			})),
		);
		if (deprecated.length > 0)
			outputs.push({
				status: "info",
				message: (
					<>
						<code>&lt;podcast:images&gt;</code> is deprecated - use{" "}
						<code>&lt;podcast:image&gt;</code> instead
					</>
				),
				anchors: deprecated,
			} satisfies TestOutput);
		return outputs;
	},
} satisfies Test;
