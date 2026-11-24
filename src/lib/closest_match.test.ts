import { describe, expect, it } from "vitest";
import { editDistance, findClosestMatch } from "./closest_match";

describe("editDistance", () => {
	it.each([
		["episodic", "episodic", 0],
		["episodicc", "episodic", 1],
		["Technolgy", "Technology", 1],
		["serail", "serial", 1],
		["audio/mp3", "audio/mpeg", 2],
		["", "abc", 3],
	])("%s to %s takes %i edits", (a, b, distance) => {
		expect(editDistance(a, b)).toBe(distance);
	});
});

describe("findClosestMatch", () => {
	it("suggests a candidate differing by a small share of its length", () => {
		expect(
			findClosestMatch("application.x-mpegURL", [
				"application/x-mpegURL",
				"application/json",
			]),
		).toBe("application/x-mpegURL");
	});

	it("ignores case and returns the candidate's own spelling", () => {
		expect(
			findClosestMatch("APPLICATION.X-MPEGURL", ["application/x-mpegURL"]),
		).toBe("application/x-mpegURL");
	});

	it("accepts one edit in four characters", () => {
		expect(findClosestMatch("ful", ["full", "trailer", "bonus"])).toBe("full");
	});

	it("rejects a short value where one edit changes half of it", () => {
		expect(findClosestMatch("UK", ["UA", "GB"])).toBeUndefined();
	});

	it("treats repeated candidates as one rather than a tie", () => {
		expect(findClosestMatch("producr", ["producer", "guest", "producer"])).toBe(
			"producer",
		);
	});

	it("rejects a tie between equally close candidates", () => {
		expect(
			findClosestMatch("audio/mp", ["audio/mp3", "audio/mp4"]),
		).toBeUndefined();
	});
});
