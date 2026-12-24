import type { Test, TestArgs, TestOutput } from "./_index";
import { CHANNEL_PATH, getChannel, getParents } from "./_parents";
import { checkTag } from "./_tags";
import { checkOption } from "./_values";

const TYPES = ["episodic", "serial"];

export default {
	key: "itunes:type",
	group: "itunes",
	name: <code>&lt;itunes:type&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const types = getChannel(xml)?.["itunes:type"];
		const type = types?.at(0)?.["@text"]?.trim().toLowerCase();
		const outputs = checkTag(types, "itunes:type", CHANNEL_PATH, {
			limits: { min: 0, max: 1 },
			text: ({ text }) => {
				const problems = checkOption(text?.trim() ?? "", TYPES, {
					ignoreCase: true,
				});
				if (problems.length > 0) return problems;
				return [
					{
						status: "info",
						message: `Show type is ${text?.trim().toLowerCase()}`,
					},
				];
			},
		});
		if (!types?.length)
			outputs.push({
				status: "info",
				message: "Show type is episodic, the default",
				anchors: [],
			});

		if (type === "serial")
			for (const { tag, path } of getParents(xml, ["item"]))
				if (!tag["itunes:episode"]?.length)
					outputs.push({
						status: "error",
						message: "Serial shows must number every episode",
						anchors: [
							{ kind: "absentElement", parent: path, name: "itunes:episode" },
						],
					} satisfies TestOutput);
		return outputs;
	},
} satisfies Test;
