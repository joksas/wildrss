/** MIME types named by Apple's podcast RSS guide or the Podcasting 2.0 namespace documentation */
export const KNOWN_MIME_TYPES = [
	"audio/aac",
	"audio/m4a",
	"audio/mp3",
	"audio/mp4",
	"audio/mpeg",
	"audio/opus",
	"audio/x-m4a",
	"video/mp4",
	"video/quicktime",
	"video/x-m4v",
	"application/dash+xml",
	"application/vnd.apple.mpegurl",
	"application/x-mpegURL",
	"application/json",
	"application/json+chapters",
	"application/json+soundbites",
	"application/pdf",
	"application/rss+xml",
	"application/x-bittorrent",
	"application/x-subrip",
	"text/html",
	"text/plain",
	"text/vtt",
	"image/jpeg",
	"image/png",
	"image/webp",
] as const;

/** A type and subtype separated by a slash, optionally followed by parameters */
export const MIME_TYPE_FORMAT = /^[\w.+-]+\/[\w.+-]+(?:\s*;.*)?$/;
