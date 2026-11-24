import { findClosestMatch } from "../closest_match";
import type { Path, Test, TestArgs } from "./_index";
import {
	CHANNEL_PATH,
	checkTagAtLevels,
	TRUE_FALSE,
	type UnanchoredOutput,
} from "./_utils";

const FREQUENCIES = [
	"SECONDLY",
	"MINUTELY",
	"HOURLY",
	"DAILY",
	"WEEKLY",
	"MONTHLY",
	"YEARLY",
];
/** An ISO 8601 date such as 2023-04-01, optionally followed by a time */
const ISO_DATE =
	/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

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
						validator: ({ attributes }) => _checkStart(attributes.dtstart),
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

		const tag = xml.rss
			?.at(0)
			?.channel?.at(0)
			?.["podcast:updateFrequency"]?.at(0);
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

function _checkStart(value: string | undefined): UnanchoredOutput[] {
	if (value === undefined) return [];
	const text = value.trim();
	if (ISO_DATE.test(text) && !Number.isNaN(Date.parse(text))) return [];
	return [
		{
			status: "error",
			message: (
				<>
					Expected an ISO 8601 date or date-time such as{" "}
					<code>2023-04-01T00:00:00Z</code>
				</>
			),
		},
	];
}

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
