const UUID =
	/^[\da-f]{8}-[\da-f]{4}-([1-8])[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

/** Version number of a UUID, or undefined when the text is not one */
export function getUUIDVersion(text: string): number | undefined {
	const version = UUID.exec(text)?.[1];
	return version === undefined ? undefined : Number(version);
}

/** Namespace UUID from which podcast:guid values are derived */
const PODCAST_GUID_NAMESPACE = "ead4c236-bf58-58c6-a2c6-a6b28d128cb6";

/** Derive the podcast:guid UUIDv5 from a feed URL, ignoring its scheme and trailing slashes */
export async function derivePodcastGUID(feedURL: string): Promise<string> {
	const seed = feedURL
		.trim()
		.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
		.replace(/\/+$/, "");
	return generateUUIDv5(seed, PODCAST_GUID_NAMESPACE);
}

/** Generate a UUIDv5 (RFC 9562) from a name and a namespace UUID */
async function generateUUIDv5(
	name: string,
	namespace: string,
): Promise<string> {
	const namespaceBytes = (namespace.match(/[\da-f]{2}/gi) ?? []).map((byte) =>
		Number.parseInt(byte, 16),
	);
	const input = new Uint8Array([
		...namespaceBytes,
		...new TextEncoder().encode(name),
	]);
	const digest = await crypto.subtle.digest("SHA-1", input);
	const bytes = new Uint8Array(digest).slice(0, 16);
	bytes[6] = (bytes[6] & 0x0f) | 0x50;
	bytes[8] = (bytes[8] & 0x3f) | 0x80;

	const hex = Array.from(bytes, (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");
	return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}
