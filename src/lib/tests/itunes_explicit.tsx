import { formatInteger } from "../number";
import type { Test, TestArgs, TestOutput, UnanchoredOutput } from "./_index";
import { ALL_LEVELS, getParents } from "./_parents";
import { checkTag } from "./_tags";
import { checkOption } from "./_values";

export default {
	key: "itunes:explicit",
	group: "itunes",
	name: <code>&lt;itunes:explicit&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		let explicitEpisodes = 0;
		const outputs = getParents(xml, ALL_LEVELS).flatMap(
			({ level, tag, path }): TestOutput[] => {
				const isChannel = level === "channel";
				return checkTag(tag["itunes:explicit"], "itunes:explicit", path, {
					limits: { min: isChannel ? 1 : 0, max: 1 },
					text: ({ text }) => {
						const value = text?.trim() ?? "";
						const isExplicit = value.toLowerCase() === "true";
						if (!isChannel && isExplicit) explicitEpisodes++;
						const problems = _checkValue(value);
						if (!isChannel || problems.length > 0) return problems;
						return [
							{
								status: "info",
								message: `Feed is marked as ${isExplicit ? "" : "not "}containing explicit content`,
							},
						];
					},
				});
			},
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

function _checkValue(value: string): UnanchoredOutput[] {
	if (["yes", "no"].includes(value.toLowerCase()))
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
	return checkOption(value, ["true", "false"], {
		ignoreCase: true,
		aliases: { explicit: "true", clean: "false" },
	});
}
