import {
	findAlias,
	findClosestMatch,
	findIgnoringCase,
} from "../closest_match";
import { WebURL } from "../url";
import type { Test, TestArgs, UnanchoredOutput } from "./_index";
import { ALL_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkSchema, NONEMPTY } from "./_values";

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
		checkTagAtLevels(xml, "podcast:license", ALL_LEVELS, {
			max: 1,
			attributes: [{ name: "url", requirement: "optional", schema: WebURL }],
			text: ({ text, attributes }) => _checkLicense(text, attributes.url),
		}),
} satisfies Test;

function _checkLicense(
	text: string | undefined,
	url: string | undefined,
): UnanchoredOutput[] {
	const problems = checkSchema(NONEMPTY, text);
	if (problems.length > 0 || url !== undefined) return problems;
	const license = text ?? "";
	if (findIgnoringCase(license, KNOWN_LICENSES)) return [];
	const closest =
		findAlias(license, LICENSE_ALIASES) ??
		findClosestMatch(license, KNOWN_LICENSES);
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
