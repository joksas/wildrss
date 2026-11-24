import { describe, expect, it } from "vitest";
import { parseRFC2822 } from "./rfc2822";

describe("parseRFC2822", () => {
	it("applies a numeric offset", () => {
		expect(parseRFC2822("Sun, 6 Jul 2014 13:00:00 -0700")).toEqual({
			valid: true,
			date: new Date("2014-07-06T20:00:00Z"),
		});
	});

	it("applies a named zone and accepts a missing weekday and seconds", () => {
		expect(parseRFC2822("06 Jul 2014 13:00 PDT")).toEqual({
			valid: true,
			date: new Date("2014-07-06T20:00:00Z"),
		});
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
		expect(parseRFC2822(value)).toEqual({ valid: false });
	});
});
