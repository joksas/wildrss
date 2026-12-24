import * as z from "zod";
import type { Path, Test, TestArgs } from "./_index";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkTag } from "./_tags";
import { checkSchema, NONEMPTY } from "./_values";

export default {
	key: "itunes:owner",
	group: "itunes",
	name: <code>&lt;itunes:owner&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const owners = getChannel(xml)?.["itunes:owner"];
		const outputs = checkTag(owners, "itunes:owner", CHANNEL_PATH, {
			limits: { min: 0, max: 1, reportAbsent: true },
			children: [
				{ name: "itunes:name", min: 1, max: 1 },
				{ name: "itunes:email", min: 1, max: 1 },
			],
		});
		const owner = owners?.at(0);
		if (owner) {
			const path: Path = [...CHANNEL_PATH, ["itunes:owner", 0]];
			outputs.push(
				...checkTag(owner["itunes:name"], "itunes:name", path, {
					text: ({ text }) => checkSchema(NONEMPTY, text),
				}),
				...checkTag(owner["itunes:email"], "itunes:email", path, {
					text: ({ text }) => checkSchema(z.email(), text?.trim()),
				}),
				{
					status: "info",
					message:
						"Apple's current guide no longer lists this tag - other directories may still read its email",
					anchors: [{ kind: "element", path }],
				},
			);
		}
		return outputs;
	},
} satisfies Test;
