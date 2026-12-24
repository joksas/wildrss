import { describe, expect, it } from "vitest";
import { isRFC2822 } from "./rfc2822";

describe("isRFC2822", () => {
	it.each([
		["numeric offset", "Sun, 6 Jul 2014 13:00:00 -0700"],
		["named zone without weekday or seconds", "06 Jul 2014 13:00 PDT"],
		["leap day", "29 Feb 2024 13:00:00 GMT"],
	])("accepts a %s", (_, value) => {
		expect(isRFC2822(value)).toBe(true);
	});

	it.each([
		["ISO 8601", "2014-07-06T13:00:00Z"],
		["full weekday name", "Sunday, 06 Jul 2014 13:00:00 GMT"],
		["12-hour clock", "Sun, 06 Jul 2014 1:00:00 PM GMT"],
		["missing zone", "Sun, 06 Jul 2014 13:00:00"],
		["day past the end of the month", "31 Feb 2014 13:00:00 GMT"],
		["hour past 23", "06 Jul 2014 24:00:00 GMT"],
		["two-digit year", "06 Jul 14 13:00:00 GMT"],
	])("rejects a %s", (_, value) => {
		expect(isRFC2822(value)).toBe(false);
	});
});
