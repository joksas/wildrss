import { formatInteger } from "../number";
import type { Test, TestArgs } from "./_index";
import { checkTagAtLevels, ITEM_LEVELS } from "./_utils";

const TYPES = ["full", "trailer", "bonus"] as const;
type EpisodeType = (typeof TYPES)[number];

export default {
	key: "itunes:episodeType",
	group: "itunes",
	name: <code>&lt;itunes:episodeType&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const counts: Record<EpisodeType, number> = {
			full: 0,
			trailer: 0,
			bonus: 0,
		};
		const outputs = checkTagAtLevels(xml, "itunes:episodeType", ITEM_LEVELS, {
			max: 1,
			text: ({ text }) => {
				const type = TYPES.find((type) => type === text?.trim().toLowerCase());
				if (type) {
					counts[type]++;
					return [];
				}
				return [
					{
						status: "error",
						message: (
							<>
								Expected <code>full</code>, <code>trailer</code> or{" "}
								<code>bonus</code>
							</>
						),
					},
				];
			},
		});
		const special = (["trailer", "bonus"] as const).filter(
			(type) => counts[type] > 0,
		);
		if (special.length > 0)
			outputs.push({
				status: "info",
				message: `Feed has ${special.map((type) => `${formatInteger(counts[type])} ${type}${counts[type] === 1 ? "" : "s"}`).join(" and ")}`,
				anchors: [],
			});
		return outputs;
	},
} satisfies Test;
