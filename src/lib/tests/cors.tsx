import { WEBSITE_URL } from "../site";
import type { Test, TestArgs } from "./_index";

export default {
	key: "permissive-cors",
	group: "basic",
	name: "Permissive CORS",
	test: async ({ response }: TestArgs) => {
		const allowedOrigin = new Headers(response.headers).get(
			"access-control-allow-origin",
		);
		// A server that allows every origin may echo the one the request came from
		if (allowedOrigin === "*" || allowedOrigin === WEBSITE_URL) return [];
		if (allowedOrigin === null)
			return [
				{
					status: "warn",
					message: (
						<>
							Feed HTTP response is missing{" "}
							<code>Access-Control-Allow-Origin</code> header. Webpages without
							server infrastructure may be unable to parse the feed.
						</>
					),
					anchors: [],
				},
			];
		return [
			{
				status: "error",
				message: (
					<>
						Feed HTTP response <code>Access-Control-Allow-Origin</code> header
						has a value of <code>{allowedOrigin}</code>. Unless it is set to{" "}
						<code>*</code>, webpages without server infrastructure may be unable
						to parse the feed.
					</>
				),
				anchors: [],
			},
		];
	},
} satisfies Test;
