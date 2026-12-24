import * as z from "zod";

const MINUTE_PRECISION = -1;

/** Rewrite a basic UTC offset such as +0500 to the extended form +05:00 */
function extendOffset(value: string): string {
	return value.replace(/(T.*[+-]\d{2})(\d{2})$/, "$1:$2");
}

/** An ISO 8601 date-time with a UTC offset; seconds are optional */
export const ISO_DATETIME = z
	.string()
	.trim()
	.transform(extendOffset)
	.pipe(
		z.union(
			[
				z.iso.datetime({ offset: true }),
				z.iso.datetime({ offset: true, precision: MINUTE_PRECISION }),
			],
			"Expected an ISO 8601 date-time such as 2023-04-01T00:00:00Z",
		),
	);

/** An ISO 8601 date, or a date-time whose UTC offset is optional */
export const ISO_DATE_OR_DATETIME = z
	.string()
	.trim()
	.transform(extendOffset)
	.pipe(
		z.union(
			[
				z.iso.date(),
				z.iso.datetime({ offset: true, local: true }),
				z.iso.datetime({
					offset: true,
					local: true,
					precision: MINUTE_PRECISION,
				}),
			],
			"Expected an ISO 8601 date or date-time such as 2023-04-01T00:00:00Z",
		),
	);
