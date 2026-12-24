import { getUrlExtension, isWebURL } from "../url";
import type { Test, TestArgs, TestOutput, UnanchoredOutput } from "./_index";
import { ALL_LEVELS, getParents } from "./_parents";
import { checkTag } from "./_tags";

const GIF_WARN_MESSAGE =
	"GIFs take up a large amount of listeners' storage and are not supported on all apps";

export default {
	key: "itunes:image",
	group: "itunes",
	name: <code>&lt;itunes:image&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		getParents(xml, ALL_LEVELS).flatMap(({ level, tag, path }): TestOutput[] =>
			checkTag(tag["itunes:image"], "itunes:image", path, {
				limits: { min: level === "channel" ? 1 : 0, max: 1 },
				attributes: [
					{
						name: "href",
						requirement: "required",
						validator: ({ attributes }) => _checkHref(attributes.href),
					},
				],
				text: ({ text, attributes }) =>
					!attributes.href && isWebURL(text ?? "")
						? [
								{
									status: "error",
									message: (
										<>
											Image URL is given as text - it must be given in the{" "}
											<code>href</code> attribute instead
										</>
									),
								},
							]
						: [],
			}),
		),
} satisfies Test;

function _checkHref(href: string | undefined): UnanchoredOutput[] {
	if (href === undefined) return [];
	if (!isWebURL(href))
		return [{ status: "error", message: "Not a valid web URL" }];

	const extension = getUrlExtension(href);
	if (!extension)
		return [{ status: "error", message: "URL is missing an extension" }];
	if (extension === "gif")
		return [{ status: "warn", message: GIF_WARN_MESSAGE }];
	return [];
}
