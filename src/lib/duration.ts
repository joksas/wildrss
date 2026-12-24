const DURATION = /^(?:(?:\d+:)?\d+:)?\d+(?:\.\d+)?$/;

/** Parse an itunes:duration value given as seconds, MM:SS or HH:MM:SS into seconds */
export function parseDuration(text: string | undefined): number | undefined {
	const value = text?.trim() ?? "";
	if (!DURATION.test(value)) return undefined;
	return value.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}
