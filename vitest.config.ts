import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import viteTsConfigPaths from "vite-tsconfig-paths";

// The Cloudflare and TanStack Start plugins in vite.config.ts cannot start under Vitest
export default defineConfig({
	plugins: [
		viteTsConfigPaths({ projects: ["./tsconfig.json"] }),
		viteReact(),
	],
	test: { include: ["src/**/*.test.{ts,tsx}"] },
});
