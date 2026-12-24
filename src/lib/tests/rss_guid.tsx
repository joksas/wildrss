import { formatInteger, pluralize } from "../number";
import { isWebURL } from "../url";
import type {
	Path,
	Test,
	TestArgs,
	TestOutput,
	UnanchoredOutput,
} from "./_index";
import { getParents } from "./_parents";
import { checkTag } from "./_tags";
import { checkSchema, NONEMPTY, TRUE_FALSE_ANY_CASE } from "./_values";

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
					const value = guid["@text"]?.trim();
					if (!value) return;
					const paths = pathsByGUID.get(value) ?? [];
					pathsByGUID.set(value, [...paths, [...path, ["guid", i]]]);
				});
				outputs.push(
					...checkTag(guids, "guid", path, {
						limits: { min: 1, max: 1 },
						attributes: [
							{
								name: "isPermaLink",
								requirement: "optional",
								validator: ({ attributes, text }) =>
									_checkPermalink(attributes.isPermaLink, text?.trim() ?? ""),
							},
						],
						text: ({ text }) => checkSchema(NONEMPTY, text),
					}),
				);
			}

			if (level === "item" || count > 0)
				outputs.push({
					status: "info",
					message: (
						<>
							Found {formatInteger(count)} <code>{`<${level}>`}</code>{" "}
							{pluralize(count, "GUID")}
						</>
					),
					anchors: [],
				});
		}

		for (const paths of pathsByGUID.values())
			if (paths.length > 1)
				outputs.push({
					status: "error",
					message: "GUID is shared with another item",
					anchors: paths.map((path) => ({
						kind: "text",
						path,
						note: `used ${formatInteger(paths.length)} times`,
					})),
				});

		return outputs;
	},
} satisfies Test;

function _checkPermalink(
	isPermaLink: string | undefined,
	guid: string,
): UnanchoredOutput[] {
	if (isPermaLink !== undefined) {
		const problems = checkSchema(TRUE_FALSE_ANY_CASE, isPermaLink);
		if (problems.length > 0) return problems;
	}
	if (guid === "" || isWebURL(guid) || isPermaLink?.toLowerCase() === "false")
		return [];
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
