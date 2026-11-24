import { findClosestMatch } from "../closest_match";
import { WebURL } from "../url";
import type { Test, TestArgs } from "./_index";
import {
	checkSchema,
	checkTagAtLevels,
	ITEM_LEVELS,
	NONEMPTY,
	type UnanchoredOutput,
} from "./_utils";

/** Identifiers of docs/examples/license/licenseslugs.txt */
const KNOWN_LICENSES = [
	"arr",
	"cc-by-4.0",
	"cc-by-nc-4.0",
	"cc-by-nc-nd-4.0",
	"pod-v4v-1.0",
];
const LICENSE_ALIASES: Record<string, string> = {
	"all rights reserved": "arr",
};

export default {
	key: "podcast:license",
	group: "podcast",
	name: <code>&lt;podcast:license&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:license", ["channel", ...ITEM_LEVELS], {
			max: 1,
			attributes: [{ name: "url", requirement: "optional", schema: WebURL }],
			text: ({ text, attributes }) => _checkLicense(text, attributes.url),
		}),
} satisfies Test;

function _checkLicense(
	text: string | undefined,
	url: string | undefined,
): UnanchoredOutput[] {
	const problems = [...checkSchema(NONEMPTY, text)];
	if (problems.length > 0 || url !== undefined) return problems;
	if (KNOWN_LICENSES.includes(text?.trim().toLowerCase() ?? "")) return [];
	const closest =
		LICENSE_ALIASES[text?.trim().toLowerCase() ?? ""] ??
		findClosestMatch(text ?? "", KNOWN_LICENSES);
	return [
		{
			status: "warn",
			message: closest ? (
				<>
					Unrecognized license - did you mean <code>{closest}</code>? Custom
					licenses must give a <code>url</code>
				</>
			) : (
				<>
					Not in the namespace's license list - custom licenses must give a{" "}
					<code>url</code>
				</>
			),
		},
	];
}
