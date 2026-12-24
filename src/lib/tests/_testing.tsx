import { renderToStaticMarkup } from "react-dom/server";
import { parseFeed, type XML } from "../feed";
import type { TestArgs, TestKey, TestOutput } from "./_index";
import { runTests } from "./_suite";

/** Parse a feed whose channel has the given content */
export function parseChannel(content: string): XML {
	return parseFeed(
		`<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:podcast="https://podcastindex.org/namespace/1.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>${content}</channel></rss>`,
	);
}

/** Outputs of one test on a feed whose channel has the given content */
export async function runOnChannel(
	key: TestKey,
	content: string,
	response: TestArgs["response"] = { timeMs: 100, headers: {} },
): Promise<TestOutput[]> {
	const results = await runTests({
		xml: parseChannel(content),
		feedURL: "https://a.test/feed.xml",
		response,
	});
	return results[key];
}

/** Text of an output's message as the page shows it */
export function plainText({ message }: Pick<TestOutput, "message">): string {
	return renderToStaticMarkup(message)
		.replace(/<[^>]+>/g, "")
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">")
		.replaceAll("&quot;", '"')
		.replaceAll("&#x27;", "'")
		.replaceAll("&amp;", "&");
}

/** Status and text of each output, leaving out informational ones */
export function problems(outputs: TestOutput[]): string[] {
	return outputs
		.filter(({ status }) => status === "error" || status === "warn")
		.map((output) => `${output.status}: ${plainText(output)}`);
}
