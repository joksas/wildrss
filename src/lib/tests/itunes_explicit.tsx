import * as z from "zod";
import { formatInteger } from "../number";
import type { Test, TestArgs, TestOutput } from "./_index";
import {
	checkTag,
	getParents,
	ITEM_LEVELS,
	type UnanchoredOutput,
} from "./_utils";

const TRUE_FALSE = z.stringbool({ truthy: ["true"], falsy: ["false"] });
const YES_NO = z.stringbool({ truthy: ["yes"], falsy: ["no"] });

export default {
	key: "explicit",
	group: "itunes",
	name: <code>&lt;itunes:explicit&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		let explicitEpisodes = 0;
		for (const { level, tag, path } of getParents(xml, [
			"channel",
			...ITEM_LEVELS,
		]))
			outputs.push(
				...checkTag(tag["itunes:explicit"], "itunes:explicit", path, {
					limits: { min: level === "channel" ? 1 : 0, max: 1 },
					text: ({ text }) => {
						const explicit = TRUE_FALSE.safeParse(text?.trim()).data;
						if (level !== "channel") {
							if (explicit) explicitEpisodes++;
							return _checkValue(text);
						}
						if (explicit === undefined) return _checkValue(text);
						return [
							{
								status: "info",
								message: explicit
									? "Feed is marked as containing explicit content"
									: "Feed is marked as not containing explicit content",
							},
						];
					},
				}),
			);

		if (explicitEpisodes > 0)
			outputs.push({
				status: "info",
				message: `${formatInteger(explicitEpisodes)} ${explicitEpisodes === 1 ? "episode is" : "episodes are"} marked as explicit`,
				anchors: [],
			});
		return outputs;
	},
} satisfies Test;

function _checkValue(text: string | undefined): UnanchoredOutput[] {
	const value = text?.trim();
	if (TRUE_FALSE.safeParse(value).success) return [];
	if (YES_NO.safeParse(value).success)
		return [
			{
				status: "warn",
				message: (
					<>
						Apple's guide uses <code>true</code> or <code>false</code> - found{" "}
						<code>{value}</code>
					</>
				),
			},
		];
	return [
		{
			status: "error",
			message: (
				<>
					Expected <code>true</code> or <code>false</code>
				</>
			),
		},
	];
}
