import * as z from "zod";
import { ISO_DATETIME } from "../iso8601";
import { formatInteger, pluralize } from "../number";
import type { Test, TestArgs, UnanchoredOutput } from "./_index";
import { CHANNEL_PATH, getChannel, getParents } from "./_parents";
import { type Attributes, checkTag } from "./_tags";

const LIVE_STATUSES = ["pending", "live", "ended"] as const;
const STALE_MS = 24 * 3600 * 1000;

export default {
	key: "podcast:liveItem",
	group: "podcast",
	name: <code>&lt;podcast:liveItem&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const liveItems = getParents(xml, ["podcast:liveItem"]);
		const outputs = checkTag(
			getChannel(xml)?.["podcast:liveItem"],
			"podcast:liveItem",
			CHANNEL_PATH,
			{
				limits: { min: 0, reportAbsent: true },
				attributes: [
					{
						name: "status",
						requirement: "required",
						schema: z.enum(LIVE_STATUSES).meta({
							aliases: {
								upcoming: "pending",
								scheduled: "pending",
								ongoing: "live",
								finished: "ended",
								completed: "ended",
							},
						}),
					},
					{
						name: "start",
						requirement: "required",
						schema: ISO_DATETIME,
						validator: ({ attributes }) => _checkPendingStart(attributes),
					},
					{
						name: "end",
						requirement: "optional",
						schema: ISO_DATETIME,
						validator: ({ attributes }) => _checkEnd(attributes),
					},
				],
			},
		);
		if (liveItems.length === 0) return outputs;

		for (const { tag, path } of liveItems) {
			outputs.push(
				...checkTag(tag["podcast:contentLink"], "podcast:contentLink", path, {
					limits: { min: 1 },
				}),
			);

			const timing = _checkStatusTiming(tag["@attributes"]?.[0] ?? {});
			if (timing) {
				const { note, ...rest } = timing;
				outputs.push({
					...rest,
					anchors: [{ kind: "attribute", path, name: "status", note }],
				});
			}
		}

		for (const status of LIVE_STATUSES) {
			const paths = liveItems
				.filter(({ tag }) => tag["@attributes"]?.[0]?.status === status)
				.map(({ path }) => path);
			outputs.push({
				status: "info",
				message: (
					<>
						Found {formatInteger(paths.length)}{" "}
						<code>&lt;podcast:liveItem&gt;</code>{" "}
						{pluralize(paths.length, "tag")} with status <code>{status}</code>
					</>
				),
				anchors: paths.map((path) => ({
					kind: "attribute",
					path,
					name: "status",
				})),
			});
		}

		return outputs;
	},
} satisfies Test;

function _checkPendingStart(attributes: Attributes): UnanchoredOutput[] {
	const start = _parseDate(attributes.start);
	if (attributes.status !== "pending" || !start) return [];
	if (start.getTime() >= Date.now() - STALE_MS) return [];
	return [
		{
			status: "warn",
			message:
				"Start time of a pending livestream should not be more than 24 hours in the past",
			note: `starts ${_formatDate(start)}`,
		},
	];
}

function _checkEnd(attributes: Attributes): UnanchoredOutput[] {
	const start = _parseDate(attributes.start);
	const end = _parseDate(attributes.end);
	if (!start || !end || end.getTime() > start.getTime()) return [];
	return [{ status: "warn", message: "End time must be after start time" }];
}

/** Check that a live item's status agrees with its scheduled start and end times */
function _checkStatusTiming(
	attributes: Attributes,
): UnanchoredOutput | undefined {
	const start = _parseDate(attributes.start);
	const end = _parseDate(attributes.end);
	const now = Date.now();

	if (attributes.status === "ended" && start && start.getTime() > now)
		return {
			status: "warn",
			message:
				"Livestream is marked as ended, but its start time is in the future",
			note: `starts ${_formatDate(start)}`,
		};

	if (attributes.status === "live" && start && start.getTime() > now + STALE_MS)
		return {
			status: "warn",
			message:
				"Livestream is marked as live, but its start time is more than 24 hours in the future",
			note: `starts ${_formatDate(start)}`,
		};

	if (attributes.status === "live" && end && end.getTime() < now - STALE_MS)
		return {
			status: "warn",
			message:
				"Livestream is marked as live, but its end time was more than 24 hours ago. Apps rely on status, so it will keep appearing as live",
			note: `ended ${_formatDate(end)}`,
		};

	return undefined;
}

function _parseDate(value: string | undefined): Date | undefined {
	const parsed = ISO_DATETIME.safeParse(value);
	return parsed.success ? new Date(parsed.data) : undefined;
}

function _formatDate(date: Date): string {
	return new Intl.DateTimeFormat("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		timeZoneName: "shortGeneric",
	}).format(date);
}
