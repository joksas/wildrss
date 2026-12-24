import { formatInteger, pluralize } from "../number";
import { getUrlExtension, WebURL } from "../url";
import type { Test, TestArgs, TestOutput, UnanchoredOutput } from "./_index";
import { countTags, getParents } from "./_parents";
import { type Attributes, checkTag } from "./_tags";
import { checkSchema, NATURAL_NUMBER } from "./_values";

/** MIME types that suit each enclosure file extension */
const MIME_TYPES = new Map([
	["mp3", ["audio/mpeg", "audio/mp3"]],
	["m4a", ["audio/mp4", "audio/x-m4a", "audio/m4a"]],
	["mov", ["video/quicktime"]],
	["mp4", ["video/mp4"]],
	["m4v", ["video/x-m4v"]],
	["m3u8", ["application/x-mpegURL", "application/vnd.apple.mpegurl"]],
	["pdf", ["application/pdf"]],
]);
const APPLE_PODCASTS_EXTENSIONS = ["mp3", "m4a", "mov", "mp4", "m4v", "pdf"];

export default {
	key: "enclosure",
	group: "rss",
	name: <code>&lt;enclosure&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		for (const level of ["podcast:liveItem", "item"] as const) {
			const isItem = level === "item";
			for (const { tag, path } of getParents(xml, [level]))
				outputs.push(
					...checkTag(tag.enclosure, "enclosure", path, {
						limits: { min: 1, max: 1 },
						attributes: [
							{ name: "url", requirement: "required", schema: WebURL },
							{
								name: "length",
								requirement: isItem ? "required" : "optional",
								validator: ({ attributes }) => _checkLength(attributes.length),
							},
							{
								name: "type",
								requirement: "required",
								validator: ({ attributes }) => _checkType(attributes, isItem),
							},
						],
					}),
				);

			const count = countTags(xml, "enclosure", [level]);
			if (isItem || count > 0)
				outputs.push({
					status: "info",
					message: (
						<>
							Found {formatInteger(count)} <code>{`<${level}>`}</code>{" "}
							{pluralize(count, "enclosure")}
						</>
					),
					anchors: [],
				});
		}
		return outputs;
	},
} satisfies Test;

function _checkLength(value: string | undefined): UnanchoredOutput[] {
	if (value === undefined) return [];
	const problems = checkSchema(NATURAL_NUMBER, value);
	if (problems.length > 0 || Number(value) !== 0) return problems;
	return [
		{
			status: "warn",
			message: (
				<>
					Length <code>0</code> marks the file size as unknown. The size in
					bytes lets apps show listeners how large a download is.
				</>
			),
		},
	];
}

/** Check that the MIME type suits the file extension and, in an item, that Apple Podcasts plays such files */
function _checkType(
	{ url, type }: Attributes,
	isItem: boolean,
): UnanchoredOutput[] {
	const extension = url && getUrlExtension(url);
	if (!extension || type === undefined) return [];
	const outputs: UnanchoredOutput[] = [];

	const expected = MIME_TYPES.get(extension);
	const essence = type.split(";")[0].trim().toLowerCase();
	if (expected && !expected.some((known) => known.toLowerCase() === essence))
		outputs.push({
			status: "error",
			message: (
				<>
					Expected {expected.length > 1 && "one of "}
					<code>{expected.join(", ")}</code> for <code>{extension}</code>{" "}
					extension
				</>
			),
		});

	if (isItem && !APPLE_PODCASTS_EXTENSIONS.includes(extension))
		outputs.push({
			status: "warn",
			message: _unsupportedByApple(extension),
		});
	return outputs;
}

function _unsupportedByApple(extension: string) {
	const supported = <code>{APPLE_PODCASTS_EXTENSIONS.join(", ")}</code>;
	if (extension !== "m3u8")
		return (
			<>
				<code>{extension}</code> files are not supported on Apple Podcasts. You
				can use one of {supported}.
			</>
		);
	return (
		<>
			Apple Podcasts does not accept <code>m3u8</code> enclosures in RSS. HLS
			video reaches Apple only through{" "}
			<a
				href="https://podcasters.apple.com/support/5593-how-to-publish-video"
				target="_blank"
				rel="noreferrer"
			>
				a supporting hosting provider
			</a>
			. The enclosure should be one of {supported}.
		</>
	);
}
