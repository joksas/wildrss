import * as z from "zod";
import { findAlias } from "../closest_match";
import { COUNTRY_CODE_ALIASES, COUNTRY_CODES } from "../countries";
import type { Test, TestArgs, UnanchoredOutput } from "./_index";
import { ALL_LEVELS } from "./_parents";
import { checkTagAtLevels } from "./_tags";
import { checkSchema, NONEMPTY } from "./_values";

/** A geo URI of RFC 5870 such as geo:30.2672,97.7431 */
const GEO_URI =
	/^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,-?\d+(?:\.\d+)?)?(?:;.*)?$/i;

/** An OpenStreetMap type letter and identifier such as R113314 */
const OSM = z
	.string()
	.trim()
	.regex(
		/^[NWR]\d+(?:#\d+)?$/,
		"Expected an OpenStreetMap type and ID such as R113314",
	);

export default {
	key: "podcast:location",
	group: "podcast",
	name: <code>&lt;podcast:location&gt;</code>,
	test: async ({ xml }: TestArgs) =>
		checkTagAtLevels(xml, "podcast:location", ALL_LEVELS, {
			attributes: [
				{
					name: "rel",
					requirement: "optional",
					schema: z.enum(["subject", "creator"]),
				},
				{
					name: "geo",
					requirement: "optional",
					validator: ({ attributes }) => _checkGeo(attributes.geo),
				},
				{ name: "osm", requirement: "optional", schema: OSM },
				{
					name: "country",
					requirement: "optional",
					validator: ({ attributes }) => _checkCountry(attributes.country),
				},
			],
			text: ({ text }) => checkSchema(NONEMPTY, text),
		}),
} satisfies Test;

function _checkGeo(value: string | undefined): UnanchoredOutput[] {
	if (value === undefined) return [];
	const match = GEO_URI.exec(value.trim());
	const latitude = Number(match?.[1]);
	const longitude = Number(match?.[2]);
	if (match && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)
		return [];
	return [
		{
			status: "error",
			message: (
				<>
					Expected a geo URI with a valid latitude and longitude such as{" "}
					<code>geo:30.2672,97.7431</code>
				</>
			),
		},
	];
}

function _checkCountry(value: string | undefined): UnanchoredOutput[] {
	if (value === undefined) return [];
	const code = value.trim();
	if (COUNTRY_CODES.has(code.toUpperCase())) return [];
	const intended = findAlias(code, COUNTRY_CODE_ALIASES);
	return [
		{
			status: "error",
			message: intended ? (
				<>
					Expected a two-letter ISO 3166-1 country code - did you mean{" "}
					<code>{intended}</code>?
				</>
			) : (
				<>
					Expected a two-letter ISO 3166-1 country code such as <code>US</code>
				</>
			),
		},
	];
}
