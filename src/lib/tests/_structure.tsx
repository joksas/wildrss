import { findClosestMatch } from "../closest_match";
import type { XML } from "../feed";
import {
	ELEMENTS,
	type ElementSpecification,
	getHomeOwner,
	getPlacement,
	isElementName,
} from "./_elements";
import type { Path, TestKey, TestOutput } from "./_index";

/** Findings about tag and attribute names, grouped by the test that owns each element */
export type StructureFindings = Partial<Record<TestKey, TestOutput[]>>;

/** Walk the feed and report unrecognized, misplaced and wrongly cased tags and attributes */
export function checkStructure(xml: XML): StructureFindings {
	const findings: StructureFindings = {};
	const foreign = new Map<string, Path>();

	function report(owner: TestKey, output: TestOutput): void {
		findings[owner] = [...(findings[owner] ?? []), output];
	}

	function visit(element: XML, name: string, parent: string, path: Path): void {
		const placement =
			path.length === 1
				? ({
						kind: "allowed",
						specification: ELEMENTS.rss,
						owner: "rss",
					} as const)
				: getPlacement(name, parent);
		switch (placement.kind) {
			case "foreign":
				if (!foreign.has(placement.prefix)) foreign.set(placement.prefix, path);
				return;
			case "unrecognized": {
				const intended = _findIgnoringCase(Object.keys(ELEMENTS), name);
				if (intended && isElementName(intended))
					report(getHomeOwner(intended), _wrongCaseTag(name, intended, path));
				else
					report(
						placement.owner,
						_unrecognizedTag(name, parent, _closestElementName(name), path),
					);
				return;
			}
			case "misplaced":
				report(
					placement.owner,
					_misplacedTag(name, parent, placement.specification, path),
				);
				break;
		}

		for (const output of _checkAttributes(
			element,
			name,
			placement.specification,
			path,
		))
			report(placement.owner, output);
		for (const [childName, children] of Object.entries(element)) {
			if (childName === "@attributes" || childName === "@text") continue;
			(children as XML[]).forEach((child, i) => {
				visit(child, childName, name, [...path, [childName, i]]);
			});
		}
	}

	const rss = xml.rss?.at(0);
	if (rss) visit(rss, "rss", "", [["rss", 0]]);

	if (foreign.size > 0)
		report("rss", {
			status: "info",
			message: (
				<>
					Wild RSS does not check tags of other namespaces:{" "}
					{[...foreign.keys()].map((prefix, i) => (
						<span key={prefix}>
							{i > 0 && ", "}
							<code>{prefix}</code>
						</span>
					))}
				</>
			),
			anchors: [...foreign.entries()].map(([prefix, path]) => ({
				kind: "element",
				path,
				note: `first ${prefix}: tag`,
			})),
		});

	return findings;
}

function _wrongCaseTag(name: string, intended: string, path: Path): TestOutput {
	return {
		status: "error",
		message: (
			<>
				Tag names are case-sensitive - apps will not read{" "}
				<code>{`<${name}>`}</code> as <code>{`<${intended}>`}</code>
			</>
		),
		anchors: [{ kind: "element", path }],
	};
}

function _unrecognizedTag(
	name: string,
	parent: string,
	closest: string | undefined,
	path: Path,
): TestOutput {
	const prefix = name.includes(":") ? name.slice(0, name.indexOf(":")) : "";
	return {
		status: "warn",
		message: (
			<>
				<code>{`<${name}>`}</code> is not part of{" "}
				{prefix === "" ? (
					"RSS 2.0"
				) : (
					<>
						the <code>{prefix}</code> namespace
					</>
				)}{" "}
				- apps will likely ignore it in <code>{`<${parent}>`}</code>
				{closest && (
					<>
						. Did you mean <code>{`<${closest}>`}</code>?
					</>
				)}
			</>
		),
		anchors: [{ kind: "element", path }],
	};
}

function _misplacedTag(
	name: string,
	parent: string,
	specification: ElementSpecification,
	path: Path,
): TestOutput {
	return {
		status: "warn",
		message: (
			<>
				<code>{`<${name}>`}</code> belongs in{" "}
				{Object.keys(specification.parents).map((tag, i) => (
					<span key={tag}>
						{i > 0 && " or "}
						<code>{`<${tag}>`}</code>
					</span>
				))}{" "}
				- apps will likely ignore it in <code>{`<${parent}>`}</code>
			</>
		),
		anchors: [{ kind: "element", path }],
	};
}

/** Report attributes the specification does not define, ignoring namespace declarations */
function _checkAttributes(
	element: XML,
	name: string,
	specification: ElementSpecification,
	path: Path,
): TestOutput[] {
	const known = specification.attributes;
	const outputs: TestOutput[] = [];
	for (const attribute of Object.keys(element["@attributes"]?.[0] ?? {})) {
		if (known.includes(attribute)) continue;
		if (attribute === "xmlns" || attribute.includes(":")) continue;

		const anchors = [{ kind: "attribute", path, name: attribute }] as const;
		const intended = _findIgnoringCase(known, attribute);
		const closest = findClosestMatch(attribute, known);
		outputs.push(
			intended
				? {
						status: "error",
						message: (
							<>
								Attribute names are case-sensitive - apps will not read{" "}
								<code>{attribute}</code> as <code>{intended}</code>
							</>
						),
						anchors: [...anchors],
					}
				: {
						status: "warn",
						message: (
							<>
								<code>{`<${name}>`}</code> has no <code>{attribute}</code>{" "}
								attribute - apps will likely ignore it
								{closest && (
									<>
										. Did you mean <code>{closest}</code>?
									</>
								)}
							</>
						),
						anchors: [...anchors],
					},
		);
	}
	return outputs;
}

/** The known element of the same namespace closest to `name`, comparing names without their shared prefix */
function _closestElementName(name: string): string | undefined {
	const prefix = name.includes(":") ? name.slice(0, name.indexOf(":") + 1) : "";
	const localNames = Object.keys(ELEMENTS)
		.filter((known) =>
			prefix ? known.startsWith(prefix) : !known.includes(":"),
		)
		.map((known) => known.slice(prefix.length));
	const closest = findClosestMatch(name.slice(prefix.length), localNames);
	return closest && prefix + closest;
}

function _findIgnoringCase(
	names: readonly string[],
	name: string,
): string | undefined {
	const lower = name.toLowerCase();
	return names.find((candidate) => candidate.toLowerCase() === lower);
}
