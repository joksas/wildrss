import * as z from "zod";
import type { XML } from "../feed";
import { WebURL } from "../url";
import type { Path, TestOutput } from "./_index";
import { checkTag } from "./_utils";

const BASE_MEDIUMS = [
	"podcast",
	"music",
	"video",
	"film",
	"audiobook",
	"newsletter",
	"blog",
	"publisher",
	"course",
] as const;

/** Values allowed in podcast:medium, including list variants */
export const MEDIUMS = [
	...BASE_MEDIUMS,
	...BASE_MEDIUMS.map((medium) => `${medium}L` as const),
	"mixed",
] as const;

const NONEMPTY = z.string().trim().nonempty();

/** Check podcast:remoteItem tags under the given parent path */
export function checkRemoteItems(
	tags: XML[] | undefined,
	path: Path,
): TestOutput[] {
	return checkTag(tags, "podcast:remoteItem", path, {
		attributes: [
			{ name: "feedGuid", requirement: "required", schema: z.uuid() },
			{ name: "feedUrl", requirement: "optional", schema: WebURL },
			{ name: "itemGuid", requirement: "optional", schema: NONEMPTY },
			{ name: "medium", requirement: "optional", schema: z.enum(MEDIUMS) },
			{ name: "title", requirement: "optional", schema: NONEMPTY },
		],
	});
}
