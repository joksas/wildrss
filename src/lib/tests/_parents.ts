import type { XML } from "../feed";
import type { Path } from "./_index";

/** Path of the channel tag */
export const CHANNEL_PATH: Path = [
	["rss", 0],
	["channel", 0],
];

export type ParentLevel = "channel" | "item" | "podcast:liveItem";

export type Parent = { level: ParentLevel; tag: XML; path: Path };

/** Parent levels that hold episodes; a live item accepts every child of an item */
export const ITEM_LEVELS: ParentLevel[] = ["item", "podcast:liveItem"];

export const ALL_LEVELS: ParentLevel[] = ["channel", ...ITEM_LEVELS];

/** The feed's channel, or undefined when it has none */
export function getChannel(xml: XML): XML | undefined {
	return xml.rss?.at(0)?.channel?.at(0);
}

/** List the channel, items and live items at the given levels, with their paths */
export function getParents(xml: XML, levels: ParentLevel[]): Parent[] {
	const channel = getChannel(xml);
	if (!channel) return [];
	return levels.flatMap((level): Parent[] =>
		level === "channel"
			? [{ level, tag: channel, path: CHANNEL_PATH }]
			: (channel[level] ?? []).map((tag, i) => ({
					level,
					tag,
					path: [...CHANNEL_PATH, [level, i]],
				})),
	);
}

/** Number of tags named `name` in every parent at the given levels */
export function countTags(
	xml: XML,
	name: string,
	levels: ParentLevel[],
): number {
	return getParents(xml, levels).reduce(
		(sum, { tag }) => sum + (tag[name]?.length ?? 0),
		0,
	);
}
