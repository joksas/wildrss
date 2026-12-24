import { formatInteger, pluralize } from "../number";
import type { Test, TestArgs } from "./_index";
import { ITEM_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkOption } from "./_values";

const TYPES = ["full", "trailer", "bonus"] as const;
type EpisodeType = (typeof TYPES)[number];
const PLURALS = { trailer: "trailers", bonus: "bonuses" };
/** Words for Apple's episode types: a trailer is a short promotional piece, a bonus is extra content */
const EPISODE_TYPE_ALIASES: Record<string, EpisodeType> = {
	episode: "full",
	regular: "full",
	normal: "full",
	teaser: "trailer",
	preview: "trailer",
	promo: "trailer",
	extra: "bonus",
};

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
				return checkOption(text?.trim() ?? "", TYPES, {
					ignoreCase: true,
					aliases: EPISODE_TYPE_ALIASES,
				});
			},
		});
		const special = (["trailer", "bonus"] as const).filter(
			(type) => counts[type] > 0,
		);
		if (special.length > 0)
			outputs.push({
				status: "info",
				message: `Feed has ${special.map((type) => `${formatInteger(counts[type])} ${pluralize(counts[type], type, PLURALS[type])}`).join(" and ")}`,
				anchors: [],
			});
		return outputs;
	},
} satisfies Test;
