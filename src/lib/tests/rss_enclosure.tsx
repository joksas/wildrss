import * as z from "zod";
import {
	APPLE_PODCASTS_ENCLOSURE_EXTENSIONS,
	checkAllowedMimetype,
} from "../files";
import { formatInteger } from "../number";
import { getUrlExtension, WebURL } from "../url";
import type { Test, TestArgs, TestOutput } from "./_index";
import {
	checkTag,
	getParents,
	type Parent,
	type UnanchoredOutput,
} from "./_utils";

export default {
	key: "enclosure",
	group: "rss",
	name: <code>&lt;enclosure&gt;</code>,
	test: async ({ xml }: TestArgs) => {
		const outputs: TestOutput[] = [];
		for (const level of ["podcast:liveItem", "item"] as const)
			outputs.push(..._checkEnclosures(getParents(xml, [level]), level));
		return outputs;
	},
} satisfies Test;

function _checkEnclosures(
	parents: Parent[],
	kind: "item" | "podcast:liveItem",
): TestOutput[] {
	const outputs: TestOutput[] = [];

	let numEnclosures = 0;
	for (const { tag, path } of parents) {
		const enclosures = tag.enclosure;
		numEnclosures += (enclosures ?? []).length;
		outputs.push(
			...checkTag(enclosures, "enclosure", path, {
				limits: { min: 1, max: 1 },
				attributes: [
					{
						name: "url",
						requirement: "required",
						validator: ({ attributes }) => {
							const outputs: UnanchoredOutput[] = [];

							const url = attributes.url;
							if (!url) return [];

							const error = WebURL.safeParse(url).error;
							if (error) outputs.push({ status: "error", message: error });

							return outputs;
						},
					},
					{
						name: "length",
						requirement: kind === "item" ? "required" : "optional",
						validator: ({ attributes }) => {
							const outputs: UnanchoredOutput[] = [];

							const length = attributes.length;
							if (length === undefined) return [];

							const result = z
								.string()
								.trim()
								.min(1)
								.pipe(z.coerce.number<string>().int().nonnegative())
								.safeParse(length);
							if (result.error)
								outputs.push({ status: "error", message: result.error });
							else if (result.data === 0)
								outputs.push({
									status: "warn",
									message: (
										<>
											Length <code>0</code> marks the file size as unknown. The
											size in bytes lets apps show listeners how large a
											download is.
										</>
									),
								});

							return outputs;
						},
					},
					{
						name: "type",
						requirement: "required",
						validator: ({ attributes }) => {
							const outputs: UnanchoredOutput[] = [];

							const url = attributes.url;
							const mimetype = attributes.type;
							if (!url || !mimetype) return [];

							const extension = getUrlExtension(url);
							if (!extension) return [];

							// Check mimetype
							const allowedRes = checkAllowedMimetype({
								extension,
								mimetype,
							});
							if (allowedRes.isErr()) {
								const allowed = allowedRes.error;
								outputs.push({
									status: "error",
									message: (
										<>
											Expected{" "}
											{allowed.length > 1 ? (
												<>
													one of <code>{allowed.join(", ")}</code>
												</>
											) : (
												<code>{allowed.at(0)}</code>
											)}{" "}
											for <code>{extension}</code> extension
										</>
									),
								});
							}

							// Check Apple Podcasts compatibility
							if (
								kind === "item" &&
								!(
									APPLE_PODCASTS_ENCLOSURE_EXTENSIONS as readonly string[]
								).includes(extension)
							) {
								const supported = (
									<code>{APPLE_PODCASTS_ENCLOSURE_EXTENSIONS.join(", ")}</code>
								);
								outputs.push({
									status: "warn",
									message:
										extension === "m3u8" ? (
											<>
												Apple Podcasts does not accept <code>m3u8</code>{" "}
												enclosures in RSS. HLS video reaches Apple only through{" "}
												<a
													href="https://podcasters.apple.com/support/5593-how-to-publish-video"
													target="_blank"
													rel="noreferrer"
												>
													a supporting hosting provider
												</a>
												. The enclosure should be one of {supported}.
											</>
										) : (
											<>
												<code>{extension}</code> files are not supported on
												Apple Podcasts. You can use one of {supported}.
											</>
										),
								});
							}

							return outputs;
						},
					},
				],
			}),
		);
	}

	if (kind === "item" || numEnclosures > 0)
		outputs.push({
			status: "info",
			message: (
				<>
					Found {formatInteger(numEnclosures)}{" "}
					<code>
						{"<"}
						{kind}
						{">"}
					</code>{" "}
					{numEnclosures === 1 ? "enclosure" : "enclosures"}
				</>
			),
			anchors: [],
		});

	return outputs;
}
