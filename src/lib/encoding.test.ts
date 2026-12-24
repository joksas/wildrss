import { describe, expect, it } from "vitest";
import { decodeXML } from "./encoding";

function latin1(text: string): ArrayBuffer {
	return Uint8Array.from(text, (character) => character.charCodeAt(0)).buffer;
}

describe("decodeXML", () => {
	it("keeps UTF-8 even when the server declares another encoding", () => {
		const { buffer } = new TextEncoder().encode("<title>Café</title>");
		expect(decodeXML(buffer, "text/xml; charset=ISO-8859-1")).toBe(
			"<title>Café</title>",
		);
	});

	it("uses the encoding of the XML declaration, then of the content type", () => {
		const declared = '<?xml version="1.0" encoding="ISO-8859-1"?><t>Café</t>';
		expect(decodeXML(latin1(declared), null)).toBe(declared);
		expect(decodeXML(latin1("<t>Café</t>"), "text/xml; charset=latin1")).toBe(
			"<t>Café</t>",
		);
	});

	it("falls back to UTF-8 for an unknown encoding", () => {
		expect(decodeXML(latin1("<t>Café</t>"), "text/xml; charset=x")).toBe(
			"<t>Caf\uFFFD</t>",
		);
	});
});
