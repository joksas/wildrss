const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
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
];
/** Zone names RFC 2822 section 4.3 still defines */
const ZONES = "UT GMT EST EDT CST CDT MST MDT PST PDT".split(" ");

const PATTERN = new RegExp(
	`^(?:(?:${WEEKDAYS.join("|")}),\\s*)?(\\d{1,2})\\s+(${MONTHS.join("|")})\\s+(\\d{4})\\s+(\\d{2}):(\\d{2})(?::(\\d{2}))?\\s+(?:[+-]\\d{4}|${ZONES.join("|")})$`,
);

/** Example given in error messages */
export const RFC_2822_EXAMPLE = "Sun, 6 Jul 2014 13:00:00 -0700";

/** Whether a value is a valid RFC 2822 date such as Sun, 6 Jul 2014 13:00:00 -0700 */
export function isRFC2822(value: string): boolean {
	const match = PATTERN.exec(value.trim());
	if (!match) return false;
	const [, day, month, year, hour, minute, second = "0"] = match;

	const monthIndex = MONTHS.indexOf(month);
	const date = new Date(Date.UTC(Number(year), monthIndex, Number(day)));
	return (
		date.getUTCDate() === Number(day) &&
		date.getUTCMonth() === monthIndex &&
		Number(hour) <= 23 &&
		Number(minute) <= 59 &&
		Number(second) <= 60
	);
}
