import { findClosestMatch } from "../closest_match";
import { ISO_DATE_OR_DATETIME } from "../iso8601";
import type { Path, Test, TestArgs, UnanchoredOutput } from "./_index";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { TRUE_FALSE } from "./_values";

const FREQUENCIES = [
	"SECONDLY",
	"MINUTELY",
	"HOURLY",
	"DAILY",
	"WEEKLY",
	"MONTHLY",
	"YEARLY",
];

export default {
	key: "podcast:updateFrequency",
	group: "podcast",
	name: <code>&lt;podcast:updateFrequency&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs = checkTagAtLevels(
			xml,
			"podcast:updateFrequency",
			["channel"],
			{
				max: 1,
				attributes: [
					{ name: "complete", requirement: "optional", schema: TRUE_FALSE },
					{
						name: "dtstart",
						requirement: "optional",
						schema: ISO_DATE_OR_DATETIME,
					},
					{
						name: "rrule",
						requirement: "optional",
						validator: ({ attributes }) =>
							attributes.rrule === undefined
								? []
								: _checkRule(attributes.rrule),
					},
				],
			},
		);

		const tag = getChannel(xml)?.["podcast:updateFrequency"]?.at(0);
		const { rrule, dtstart } = tag?.["@attributes"]?.[0] ?? {};
		const parts = rrule ? _ruleParts(rrule) : new Map<string, string>();
		const path: Path = [...CHANNEL_PATH, ["podcast:updateFrequency", 0]];
		if (parts.has("COUNT") && dtstart === undefined)
			outputs.push({
				status: "error",
				message: (
					<>
						A rule with <code>COUNT</code> requires <code>dtstart</code>
					</>
				),
				anchors: [{ kind: "absentAttribute", path, name: "dtstart" }],
			});
		const until = parts.get("UNTIL");
		if (until && dtstart && /^\d{8}$/.test(until) !== !dtstart.includes("T"))
			outputs.push({
				status: "error",
				message: (
					<>
						<code>UNTIL</code> and <code>dtstart</code> must both be dates or
						both be date-times
					</>
				),
				anchors: [{ kind: "attribute", path, name: "rrule" }],
			});
		return outputs;
	},
} satisfies Test;

/** Rule parts of an iCalendar recurrence rule such as FREQ=WEEKLY;BYDAY=MO */
function _ruleParts(rule: string): Map<string, string> {
	return new Map(
		rule
			.trim()
			.split(";")
			.map((part): [string, string] => {
				const [key = "", value = ""] = part.split("=");
				return [key.toUpperCase(), value];
			}),
	);
}

function _checkRule(rule: string): UnanchoredOutput[] {
	const parts = _ruleParts(rule);
	const frequency = parts.get("FREQ");
	if (
		rule
			.trim()
			.split(";")
			.some((part) => !/^[A-Za-z-]+=[^=]+$/.test(part))
	)
		return [
			{
				status: "error",
				message: (
					<>
						Expected an RFC 5545 recurrence rule such as{" "}
						<code>FREQ=WEEKLY;BYDAY=MO</code>
					</>
				),
			},
		];
	if (!frequency || !FREQUENCIES.includes(frequency.toUpperCase())) {
		const closest = frequency && findClosestMatch(frequency, FREQUENCIES);
		return [
			{
				status: "error",
				message: closest ? (
					<>
						Unrecognized <code>FREQ</code> value - did you mean{" "}
						<code>{closest}</code>?
					</>
				) : (
					<>
						A recurrence rule needs <code>FREQ</code> set to one of{" "}
						{FREQUENCIES.join(", ")}
					</>
				),
			},
		];
	}
	if (parts.has("COUNT") && parts.has("UNTIL"))
		return [
			{
				status: "error",
				message: (
					<>
						A recurrence rule cannot have both <code>COUNT</code> and{" "}
						<code>UNTIL</code>
					</>
				),
			},
		];
	return [];
}
