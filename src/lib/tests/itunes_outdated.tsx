import type { ElementName } from "./_elements";
import type { Anchor, Test, TestArgs, TestOutput } from "./_index";
import { getParents, ITEM_LEVELS } from "./_utils";

/** Tags of Apple's 2015 guide that its current guide no longer lists */
const OUTDATED: ElementName[] = [
	"itunes:summary",
	"itunes:subtitle",
	"itunes:keywords",
	"itunes:isClosedCaptioned",
	"itunes:order",
];

export default {
	key: "itunes:outdated",
	group: "itunes",
	name: "Outdated tags",
	test: async ({ xml }: TestArgs) => {
		const parents = getParents(xml, ["channel", ...ITEM_LEVELS]);
		return OUTDATED.flatMap((name): TestOutput[] => {
			const anchors: Anchor[] = parents.flatMap(({ tag, path }) =>
				(tag[name] ?? []).map((_, i) => ({
					kind: "element",
					path: [...path, [name, i]],
				})),
			);
			if (anchors.length === 0) return [];
			return [
				{
					status: "info",
					message: (
						<>
							Apple's current guide no longer lists <code>{`<${name}>`}</code> -
							other apps may still read it
						</>
					),
					anchors,
				},
			];
		});
	},
} satisfies Test;
