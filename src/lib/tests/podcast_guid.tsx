import { match } from "ts-pattern";
import { derivePodcastGUID, getUUIDInfo } from "../string";
import type { Anchor, Test, TestArgs, TestOutput } from "./_index";
import { CHANNEL_PATH, checkTag } from "./_utils";

export default {
	key: "podcast:guid",
	group: "podcast",
	name: <code>&lt;podcast:guid&gt;</code>,
	test: async ({ xml, feed_url }: TestArgs) => {
		const tags = xml.rss?.at(0)?.channel?.at(0)?.["podcast:guid"];
		const outputs = checkTag(tags, "podcast:guid", CHANNEL_PATH, {
			limits: { min: 0, max: 1, reportAbsent: true },
		});

		const guid = tags?.at(0)?.["@text"];
		if (guid === undefined) return outputs;

		const anchor: Anchor = {
			kind: "text",
			path: [...CHANNEL_PATH, ["podcast:guid", 0]],
		};
		const uuidInfo = getUUIDInfo(guid);
		outputs.push(
			match(uuidInfo)
				.returnType<TestOutput>()
				.with("v5", () => ({
					status: "info",
					message: (
						<>
							Found GUID value of <code>{guid}</code>
						</>
					),
					anchors: [anchor],
				}))
				.with(undefined, () => ({
					status: "error",
					message: "Must be a UUID",
					anchors: [anchor],
				}))
				.otherwise((version) => ({
					status: "warn",
					message: "Should be UUIDv5",
					anchors: [{ ...anchor, note: `found UUID${version}` }],
				})),
		);
		if (uuidInfo !== "v5") return outputs;

		// A feed that moved keeps the GUID derived from its original URL, so a mismatch is informational only
		const derivedGUID = await derivePodcastGUID(feed_url);
		outputs.push({
			status: "info",
			message:
				derivedGUID === guid.trim().toLowerCase() ? (
					"GUID matches the value derived from this feed's URL"
				) : (
					<>
						GUID differs from the value derived from this feed's URL (
						<code>{derivedGUID}</code>). This is expected if the feed has moved:
						the GUID is derived once from the original feed URL and must stay
						unchanged afterwards
					</>
				),
			anchors: [anchor],
		});
		return outputs;
	},
} satisfies Test;
