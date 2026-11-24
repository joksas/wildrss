const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
] as const;
/** Zone names RFC 2822 section 4.3 still defines, as minutes east of UTC */
const ZONE_OFFSETS: Record<string, number> = {
	UT: 0,
	GMT: 0,
	EST: -300,
	EDT: -240,
	CST: -360,
	CDT: -300,
	MST: -420,
	MDT: -360,
	PST: -480,
	PDT: -420,
};

const PATTERN = new RegExp(
	`^(?:(${WEEKDAYS.join("|")}),\\s*)?(\\d{1,2})\\s+(${MONTHS.join("|")})\\s+(\\d{4})\\s+(\\d{2}):(\\d{2})(?::(\\d{2}))?\\s+([+-]\\d{4}|${Object.keys(ZONE_OFFSETS).join("|")})$`,
);

/** Example given in error messages */
export const RFC_2822_EXAMPLE = "Sun, 6 Jul 2014 13:00:00 -0700";

export type RFC2822Date = { valid: true; date: Date } | { valid: false };

/** Parse an RFC 2822 date such as Sun, 6 Jul 2014 13:00:00 -0700 */
export function parseRFC2822(value: string): RFC2822Date {
	const match = PATTERN.exec(value.trim());
	if (!match) return { valid: false };
	const [, , day, month, year, hour, minute, second = "0", zone] = match;

	const monthIndex = MONTHS.indexOf(month as (typeof MONTHS)[number]);
	const calendarDay = new Date(Date.UTC(Number(year), monthIndex, Number(day)));
	if (
		calendarDay.getUTCMonth() !== monthIndex ||
		Number(hour) > 23 ||
		Number(minute) > 59 ||
		Number(second) > 60
	)
		return { valid: false };

	const offset =
		ZONE_OFFSETS[zone] ??
		(zone.startsWith("-") ? -1 : 1) *
			(Number(zone.slice(1, 3)) * 60 + Number(zone.slice(3, 5)));
	const date = new Date(
		calendarDay.getTime() +
			((Number(hour) * 60 + Number(minute) - offset) * 60 + Number(second)) *
				1000,
	);
	return { valid: true, date };
}
