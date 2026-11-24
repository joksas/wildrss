import type { Test, TestArgs, TestOutput } from "./_index";
import { CHANNEL_PATH, checkTag, getParents } from "./_utils";

const TYPES = ["episodic", "serial"];

export default {
	key: "itunes:type",
	group: "itunes",
	name: <code>&lt;itunes:type&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const types = xml.rss?.at(0)?.channel?.at(0)?.["itunes:type"];
		const type = types?.at(0)?.["@text"]?.trim().toLowerCase();
		const outputs = checkTag(types, "itunes:type", CHANNEL_PATH, {
			limits: { min: 0, max: 1 },
			text: ({ text }) =>
				TYPES.includes(text?.trim().toLowerCase() ?? "")
					? [
							{
								status: "info",
								message: `Show type is ${text?.trim().toLowerCase()}`,
							},
						]
					: [
							{
								status: "error",
								message: (
									<>
										Expected <code>episodic</code> or <code>serial</code>
									</>
								),
							},
						],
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
