import { formatInteger } from "../number";
import type { Test, TestArgs } from "./_index";

const SLOW_MS = 1000;
const FAST_MS = 200;

export default {
	key: "fetching",
	group: "basic",
	name: "Downloading RSS feed",
	test: async ({ response: { timeMs } }: TestArgs) => {
		const time = `${formatInteger(timeMs)}ms`;
		if (timeMs > SLOW_MS)
			return [
				{
					status: "warn",
					message: `Download took ${time}; for optimal results aim to keep it under 500ms`,
					anchors: [],
				},
			];
		return [
			{
				status: "info",
				message: `Downloaded in ${time}${timeMs > FAST_MS ? "" : " - that's fast!"}`,
				anchors: [],
			},
		];
	},
} satisfies Test;
