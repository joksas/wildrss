import * as z from "zod";
import { parseDuration } from "../duration";
import type { XML } from "../feed";
import { formatInteger } from "../number";
import type {
	Path,
	Test,
	TestArgs,
	TestOutput,
	UnanchoredOutput,
} from "./_index";
import { ALL_LEVELS, countTags, getParents } from "./_parents";
import { checkRemoteItems } from "./_remote_item";
import {
	checkTag,
	elementAnchors,
	lengthNote,
	optionalTagAbsent,
} from "./_tags";
import { checkSchema, TRUE_FALSE_ANY_CASE } from "./_values";

const KEYSEND_ADDRESS_LENGTH = 66;
const RECIPIENT_TYPES = z.enum(["node", "lnaddress"]).meta({
	aliases: { keysend: "node", "lightning address": "lnaddress" },
});
const PERCENTAGE = z
	.string()
	.trim()
	.regex(/^-?\d+(?:\.\d+)?$/, "Expected a percentage such as 90");
const VALUE_RECIPIENT = <code>&lt;podcast:valueRecipient&gt;</code>;
const REMOTE_ITEM = <code>&lt;podcast:remoteItem&gt;</code>;

export default {
	key: "podcast:value",
	group: "podcast",
	name: <code>&lt;podcast:value&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		for (const { level, tag, path } of getParents(xml, ALL_LEVELS)) {
			const duration =
				level === "item"
					? parseDuration(tag["itunes:duration"]?.at(0)?.["@text"])
					: undefined;
			outputs.push(
				..._checkValues(
					tag["podcast:value"],
					path,
					level === "channel",
					duration,
				),
			);
		}

		if (countTags(xml, "podcast:value", ALL_LEVELS) === 0)
			outputs.push(optionalTagAbsent("podcast:value"));
		return outputs;
	},
} satisfies Test;

function _checkValues(
	tags: XML[] | undefined,
	parent: Path,
	isChannel: boolean,
	duration: number | undefined,
): TestOutput[] {
	const outputs = checkTag(tags, "podcast:value", parent, {
		attributes: [
			{ name: "type", requirement: "required" },
			{ name: "method", requirement: "required" },
			{ name: "suggested", requirement: "optional" },
		],
		children: [{ name: "podcast:valueRecipient", min: 1 }],
	});
	if (!tags) return outputs;

	outputs.push(..._checkDuplicateValues(tags, parent));
	tags.forEach((tag, i) => {
		const path: Path = [...parent, ["podcast:value", i]];
		outputs.push(
			..._checkRecipients(tag["podcast:valueRecipient"], path, isChannel),
			..._checkTimeSplits(tag["podcast:valueTimeSplit"], path, duration),
		);
	});
	return outputs;
}

/** Warn about value blocks under the same parent that share a type and method */
function _checkDuplicateValues(tags: XML[], parent: Path): TestOutput[] {
	const indicesByKind = new Map<string, number[]>();
	tags.forEach((tag, i) => {
		const attributes = tag["@attributes"]?.[0] ?? {};
		const kind = `${attributes.type}|${attributes.method}`;
		indicesByKind.set(kind, [...(indicesByKind.get(kind) ?? []), i]);
	});

	return [...indicesByKind.values()]
		.filter((indices) => indices.length > 1)
		.map((indices) => ({
			status: "warn",
			message: (
				<>
					Several <code>&lt;podcast:value&gt;</code> tags in the same parent
					share a type and method - apps may use any one of them
				</>
			),
			anchors: indices.map((i) => ({
				kind: "element",
				path: [...parent, ["podcast:value", i]],
			})),
		}));
}

function _checkRecipients(
	tags: XML[] | undefined,
	parent: Path,
	isChannel: boolean,
): TestOutput[] {
	return checkTag(tags, "podcast:valueRecipient", parent, {
		attributes: [
			{ name: "name", requirement: "optional" },
			{
				name: "customKey",
				requirement: "optional",
				validator: ({ attributes }) =>
					attributes.customValue && !attributes.customKey
						? [_requiredTogether("customValue", "customKey")]
						: [],
			},
			{
				name: "customValue",
				requirement: "optional",
				validator: ({ attributes }) =>
					attributes.customKey && !attributes.customValue
						? [_requiredTogether("customKey", "customValue")]
						: [],
			},
			{
				name: "type",
				requirement: "required",
				schema: RECIPIENT_TYPES,
				validator: ({ attributes }) =>
					isChannel && attributes.type === "node"
						? [
								{
									status: "info",
									message: (
										<>
											Lightning addresses are now supported in {VALUE_RECIPIENT}
											, consider changing to <code>lnaddress</code>
										</>
									),
								},
							]
						: [],
			},
			{
				name: "address",
				requirement: "required",
				validator: ({ attributes }) => _checkAddress(attributes),
			},
			{
				name: "split",
				requirement: "required",
				schema: z.coerce.number().int().positive(),
			},
			{ name: "fee", requirement: "optional", schema: TRUE_FALSE_ANY_CASE },
		],
	});
}

function _requiredTogether(present: string, absent: string): UnanchoredOutput {
	return {
		status: "error",
		message: (
			<>
				If <code>{present}</code> is provided, <code>{absent}</code> must be
				specified too
			</>
		),
	};
}

function _checkAddress(
	attributes: Record<string, string | undefined>,
): UnanchoredOutput[] {
	const { type, address } = attributes;
	if (!address) return [];
	if (type === "node" && address.length !== KEYSEND_ADDRESS_LENGTH)
		return [
			{
				status: "error",
				message: (
					<>
						If <code>type</code> is <code>node</code>, <code>address</code> must
						be {formatInteger(KEYSEND_ADDRESS_LENGTH)} characters long
					</>
				),
				note: lengthNote(address),
			},
		];
	if (type === "lnaddress" && !z.email().safeParse(address).success)
		return [
			{
				status: "error",
				message: (
					<>
						If <code>type</code> is <code>lnaddress</code>, <code>address</code>{" "}
						must look like an email, i.e. <code>username@domain.com</code>
					</>
				),
			},
		];
	return [];
}

function _checkTimeSplits(
	tags: XML[] | undefined,
	parent: Path,
	duration: number | undefined,
): TestOutput[] {
	const outputs = checkTag(tags, "podcast:valueTimeSplit", parent, {
		attributes: [
			{
				name: "startTime",
				requirement: "required",
				schema: z.coerce.number().nonnegative(),
				validator: ({ attributes }) =>
					_checkStartTime(attributes.startTime, duration),
			},
			{
				name: "duration",
				requirement: "required",
				schema: z.coerce.number().positive(),
			},
			{
				name: "remoteStartTime",
				requirement: "optional",
				schema: z.coerce.number().nonnegative(),
			},
			{
				name: "remotePercentage",
				requirement: "optional",
				validator: ({ attributes }) =>
					_checkRemotePercentage(attributes.remotePercentage),
			},
		],
	});

	tags?.forEach((tag, i) => {
		const path: Path = [...parent, ["podcast:valueTimeSplit", i]];
		const recipients = tag["podcast:valueRecipient"];
		const remoteItems = tag["podcast:remoteItem"];
		const numRemoteItems = remoteItems?.length ?? 0;

		if (recipients && remoteItems)
			outputs.push({
				status: "error",
				message: (
					<>
						Must contain either {VALUE_RECIPIENT} tags or a single {REMOTE_ITEM}
						, not both
					</>
				),
				anchors: [{ kind: "element", path }],
			});
		else if (numRemoteItems > 1)
			outputs.push({
				status: "error",
				message: <>Expected at most 1 {REMOTE_ITEM} tag</>,
				anchors: elementAnchors(path, "podcast:remoteItem", numRemoteItems),
			});
		else if (!recipients && !remoteItems)
			outputs.push({
				status: "error",
				message: (
					<>
						Must contain at least one {VALUE_RECIPIENT} tag or a single{" "}
						{REMOTE_ITEM}
					</>
				),
				anchors: [
					{
						kind: "absentElement",
						parent: path,
						name: "podcast:valueRecipient",
					},
				],
			});

		outputs.push(
			..._checkRecipients(recipients, path, false),
			...checkRemoteItems(remoteItems, path),
		);
	});
	return outputs;
}

function _checkStartTime(
	value: string | undefined,
	duration: number | undefined,
): UnanchoredOutput[] {
	const startTime = z.coerce.number().safeParse(value).data;
	if (
		startTime === undefined ||
		duration === undefined ||
		startTime <= duration
	)
		return [];
	return [
		{
			status: "error",
			message: "Start time cannot be greater than the item duration",
			note: `item duration ${formatInteger(duration)} seconds`,
		},
	];
}

function _checkRemotePercentage(value: string | undefined): UnanchoredOutput[] {
	if (value === undefined) return [];
	const problems = checkSchema(PERCENTAGE, value);
	if (problems.length > 0) return problems;
	const percentage = Number(value);
	if (percentage < 0)
		return [
			{
				status: "warn",
				message:
					"Remote percentage must be at least 0 - most apps will assume 0% in this case",
			},
		];
	if (percentage > 100)
		return [
			{
				status: "warn",
				message:
					"Remote percentage must be at most 100 - most apps will assume 100% in this case",
			},
		];
	return [];
}
