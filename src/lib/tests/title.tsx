import * as z from "zod";
import { formatInteger } from "../number";
import type { Test, TestArgs, TestOutput } from "./_index";
import { checkTag, getParents, type ParentLevel } from "./_utils";

const TITLE = z.string().trim().nonempty();

export default {
	key: "title",
	group: "rss",
	name: <code>&lt;title&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		const counts: Record<ParentLevel, number> = {
			channel: 0,
			"podcast:liveItem": 0,
			item: 0,
		};

		for (const { level, tag, path } of getParents(xml, [
			"channel",
			"item",
			"podcast:liveItem",
		]))
			outputs.push(
				...checkTag(tag.title, "title", path, {
					limits: { min: 1, max: 1 },
					text: ({ text }) => {
						const error = TITLE.safeParse(text).error;
						if (error) return [{ status: "error", message: error }];
						counts[level]++;
						return [];
					},
				}),
			);

		for (const [level, count] of Object.entries(counts))
			outputs.push({
				status: "info",
				message: (
					<>
						Found {formatInteger(count)} <code>{`<${level}>`}</code>{" "}
						{count === 1 ? "title" : "titles"}
					</>
				),
				anchors: [],
			});

		return outputs;
	},
} satisfies Test;
