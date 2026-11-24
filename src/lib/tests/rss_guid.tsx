import * as z from "zod";
import { formatInteger } from "../number";
import { isWebURL } from "../url";
import type { Path, Test, TestArgs, TestOutput } from "./_index";
import { checkTag, getParents, type UnanchoredOutput } from "./_utils";

const IS_PERMALINK = z
	.stringbool({ truthy: ["true"], falsy: ["false"] })
	.optional();

export default {
	key: "guid",
	group: "rss",
	name: <code>&lt;guid&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		const pathsByGUID = new Map<string, Path[]>();

		for (const level of ["podcast:liveItem", "item"] as const) {
			let count = 0;
			for (const { tag, path } of getParents(xml, [level])) {
				const guids = tag.guid ?? [];
				count += guids.length;
				guids.forEach((guid, i) => {
					const value = guid["@text"];
					if (value)
						pathsByGUID.set(value, [
							...(pathsByGUID.get(value) ?? []),
							[...path, ["guid", i]],
						]);
				});
				outputs.push(
					...checkTag(tag.guid, "guid", path, {
						limits: { min: 1, max: 1 },
						attributes: [
							{
								name: "isPermaLink",
								requirement: "optional",
								validator: ({ attributes, text }) =>
									_checkPermalink(attributes.isPermaLink, text),
							},
						],
					}),
				);
			}

			if (level === "item" || count > 0)
				outputs.push({
					status: "info",
					message: (
						<>
							Found {formatInteger(count)} <code>{`<${level}>`}</code>{" "}
							{count === 1 ? "GUID" : "GUIDs"}
						</>
					),
					anchors: [],
				});
		}

		for (const paths of pathsByGUID.values()) {
			if (paths.length <= 1) continue;
			for (const path of paths)
				outputs.push({
					status: "error",
					message: "GUID is shared with another item",
					anchors: [
						{
							kind: "text",
							path,
							note: `used ${formatInteger(paths.length)} times`,
						},
					],
				});
		}

		return outputs;
	},
} satisfies Test;

function _checkPermalink(
	isPermaLink: string | undefined,
	text: string | undefined,
): UnanchoredOutput[] {
	const result = IS_PERMALINK.safeParse(isPermaLink);
	if (result.error) return [{ status: "error", message: result.error }];
	if (isWebURL(text ?? "") || result.data === false) return [];
	return [
		{
			status: "error",
			message: (
				<>
					If GUID is not a URL, <code>isPermaLink</code> must be{" "}
					<code>false</code>
				</>
			),
		},
	];
}
