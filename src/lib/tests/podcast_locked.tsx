import * as z from "zod";
import type { Test, TestArgs } from "./_index";
import { checkSchema, checkTagAtLevels, YES_NO } from "./_utils";

export default {
	key: "podcast:locked",
	group: "podcast",
	name: <code>&lt;podcast:locked&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:locked", ["channel"], {
			max: 1,
			attributes: [
				{ name: "owner", requirement: "optional", schema: z.email() },
			],
			text: ({ text }) => {
				const problems = checkSchema(YES_NO, text?.trim());
				if (problems.length > 0) return problems;
				return [
					{
						status: "info",
						message:
							text?.trim() === "yes"
								? "Other hosting platforms must not import this feed"
								: "Other hosting platforms may import this feed",
					},
				];
			},
		}),
} satisfies Test;
