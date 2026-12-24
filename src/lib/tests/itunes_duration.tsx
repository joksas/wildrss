import { parseDuration } from "../duration";
import { formatInteger, pluralize } from "../number";
import type { Test, TestArgs, TestOutput, UnanchoredOutput } from "./_index";
import { getParents } from "./_parents";
import { checkTag } from "./_tags";

const SEXAGESIMAL_LIMIT = 60;

export default {
	key: "itunes:duration",
	group: "itunes",
	name: <code>&lt;itunes:duration&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];

		const items = getParents(xml, ["item"]);
		let numDurations = 0;
		let numClockFormat = 0;
		for (const { tag, path } of items) {
			const durations = tag["itunes:duration"];
			if (!durations) {
				outputs.push({
					status: "warn",
					message: (
						<>
							Missing <code>&lt;itunes:duration&gt;</code> - apps may not show
							the episode length until it is downloaded
						</>
					),
					anchors: [
						{ kind: "absentElement", parent: path, name: "itunes:duration" },
					],
				});
				continue;
			}

			numDurations++;
			if (durations.at(0)?.["@text"]?.includes(":")) numClockFormat++;
			outputs.push(
				...checkTag(durations, "itunes:duration", path, {
					limits: { min: 0, max: 1 },
					text: ({ text }) => _checkDurationText(text),
				}),
			);
		}

		if (numClockFormat > 0)
			outputs.push({
				status: "info",
				message: (
					<>
						{formatInteger(numClockFormat)}{" "}
						{numClockFormat === 1 ? "duration uses" : "durations use"}{" "}
						<code>HH:MM:SS</code> format - Apple recommends giving the duration
						in seconds
					</>
				),
				anchors: [],
			});

		for (const { tag, path } of getParents(xml, ["podcast:liveItem"]))
			if (tag["itunes:duration"])
				outputs.push({
					status: "info",
					message:
						"A livestream has no fixed duration, so apps will likely ignore this value",
					anchors: [
						{ kind: "element", path: [...path, ["itunes:duration", 0]] },
					],
				});

		outputs.push({
			status: "info",
			message: (
				<>
					Found {formatInteger(numDurations)} of {formatInteger(items.length)}{" "}
					<code>&lt;item&gt;</code> {pluralize(items.length, "tag")} with a
					duration
				</>
			),
			anchors: [],
		});

		return outputs;
	},
} satisfies Test;

function _checkDurationText(text: string | undefined): UnanchoredOutput[] {
	const raw = text?.trim() ?? "";
	if (raw === "") return [{ status: "error", message: "Duration is empty" }];

	const seconds = parseDuration(raw);
	if (seconds === undefined)
		return [
			{
				status: "error",
				message: (
					<>
						Expected seconds (e.g. <code>1830</code>) or <code>HH:MM:SS</code>
					</>
				),
			},
		];

	const outputs: UnanchoredOutput[] = [];
	const [, ...subunits] = raw.split(":");
	if (subunits.some((part) => Number(part) >= SEXAGESIMAL_LIMIT))
		outputs.push({
			status: "warn",
			message: `Minutes and seconds should be below ${formatInteger(SEXAGESIMAL_LIMIT)}`,
		});
	if (seconds === 0)
		outputs.push({ status: "warn", message: "Duration is 0 seconds" });

	return outputs;
}
