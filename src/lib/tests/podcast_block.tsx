import type { Test, TestArgs, TestOutput } from "./_index";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkSchema, YES_NO } from "./_values";

/** Platform identifiers of serviceslugs.txt in the podcast namespace repository */
const SERVICE_SLUGS = new Set(
	"acast amazon anchor apple audible audioboom backtracks bitcoin blubrry buzzsprout captivate castos castopod facebook fireside fyyd google gpodder hypercatcher kasts libsyn mastodon megafono megaphone omnystudio overcast paypal pinecast podbean podcastaddict podcastguru podcastindex podcasts podchaser podcloud podfriend podiant podigee podnews podomatic podserve podverse redcircle relay resonaterecordings rss shoutengine simplecast slack soundcloud spotify spreaker tiktok transistor twitter whooshkaa youtube zencast".split(
		" ",
	),
);

export default {
	key: "podcast:block",
	group: "podcast",
	name: <code>&lt;podcast:block&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs = checkTagAtLevels(xml, "podcast:block", ["channel"], {
			attributes: [
				{
					name: "id",
					requirement: "optional",
					validator: ({ attributes }) =>
						attributes.id === undefined ||
						SERVICE_SLUGS.has(attributes.id.trim())
							? []
							: [
									{
										status: "warn",
										message: "Not in the namespace's service slug list",
									},
								],
				},
			],
			text: ({ text }) => checkSchema(YES_NO, text?.trim()),
		});

		const blocks = getChannel(xml)?.["podcast:block"] ?? [];
		const allowed = blocks.flatMap((block) => {
			const id = block["@attributes"]?.[0]?.id?.trim();
			return id && block["@text"]?.trim() === "no" ? [id] : [];
		});
		blocks.forEach((block, i) => {
			if (block["@text"]?.trim() !== "yes" || block["@attributes"]?.[0]?.id)
				return;
			outputs.push({
				status: "warn",
				message:
					allowed.length > 0
						? `Feed asks every platform except ${allowed.join(", ")} to leave it out`
						: "Feed asks every platform to leave it out",
				anchors: [
					{ kind: "text", path: [...CHANNEL_PATH, ["podcast:block", i]] },
				],
			} satisfies TestOutput);
		});
		return outputs;
	},
} satisfies Test;
