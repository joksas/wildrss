import { defineConfig } from "vitest/config";

// The Cloudflare and TanStack Start plugins in vite.config.ts cannot start under Vitest
export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: { include: ["src/**/*.test.{ts,tsx}"] },
});
