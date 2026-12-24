import { derivePodcastGUID, getUUIDVersion } from "../uuid";
import type { Anchor, Test, TestArgs } from "./_index";
import { CHANNEL_PATH, getChannel } from "./_parents";
import { checkTag } from "./_tags";

const EXPECTED_VERSION = 5;

export default {
	key: "podcast:guid",
	group: "podcast",
	name: <code>&lt;podcast:guid&gt;</code>,
	test: async ({ xml, feedURL }: TestArgs) => {
		const tags = getChannel(xml)?.["podcast:guid"];
		const outputs = checkTag(tags, "podcast:guid", CHANNEL_PATH, {
			limits: { min: 0, max: 1, reportAbsent: true },
		});

		const tag = tags?.at(0);
		if (!tag) return outputs;

		const guid = tag["@text"]?.trim() ?? "";
		const anchor: Anchor = {
			kind: "text",
			path: [...CHANNEL_PATH, ["podcast:guid", 0]],
		};
		const version = getUUIDVersion(guid);
		if (version === undefined) {
			outputs.push({
				status: "error",
				message: "Must be a UUID",
				anchors: [anchor],
			});
			return outputs;
		}
		if (version !== EXPECTED_VERSION) {
			outputs.push({
				status: "warn",
				message: `Should be UUIDv${EXPECTED_VERSION}`,
				anchors: [{ ...anchor, note: `found UUIDv${version}` }],
			});
			return outputs;
		}

		// A feed that moved keeps the GUID derived from its original URL, so a mismatch is informational only
		const derivedGUID = await derivePodcastGUID(feedURL);
		outputs.push(
			{
				status: "info",
				message: (
					<>
						Found GUID value of <code>{guid}</code>
					</>
				),
				anchors: [anchor],
			},
			{
				status: "info",
				message:
					derivedGUID === guid.toLowerCase() ? (
						"GUID matches the value derived from this feed's URL"
					) : (
						<>
							GUID differs from the value derived from this feed's URL (
							<code>{derivedGUID}</code>). This is expected if the feed has
							moved: the GUID is derived once from the original feed URL and
							must stay unchanged afterwards
						</>
					),
				anchors: [anchor],
			},
		);
		return outputs;
	},
} satisfies Test;
