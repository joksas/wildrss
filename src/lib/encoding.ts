const DECLARED_ENCODING = /^<\?xml[^>]*\sencoding\s*=\s*["']([^"']+)["']/;
const DECLARATION_LENGTH = 200;

/** Decode an XML document as UTF-8 or, when it is not valid UTF-8, in the encoding it declares */
export function decodeXML(
	bytes: ArrayBuffer,
	contentType: string | null,
): string {
	try {
		return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
	} catch {
		return decodeAs(bytes, getDeclaredEncoding(bytes, contentType));
	}
}

function getDeclaredEncoding(
	bytes: ArrayBuffer,
	contentType: string | null,
): string {
	const start = new TextDecoder("latin1").decode(
		bytes.slice(0, DECLARATION_LENGTH),
	);
	return (
		DECLARED_ENCODING.exec(start)?.[1] ??
		/charset\s*=\s*"?([^\s;"]+)/i.exec(contentType ?? "")?.[1] ??
		"utf-8"
	);
}

function decodeAs(bytes: ArrayBuffer, encoding: string): string {
	try {
		return new TextDecoder(encoding).decode(bytes);
	} catch {
		return new TextDecoder().decode(bytes);
	}
}
