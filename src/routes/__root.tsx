import ryeFont from "@fontsource/rye/files/rye-latin-400-normal.woff2?url";
import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import {
	createRootRouteWithContext,
	HeadContent,
	Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { Background } from "@/components/Background";
import {
	WEBSITE_DESCRIPTION,
	WEBSITE_IMAGE_URL,
	WEBSITE_NAME,
	WEBSITE_URL,
} from "@/lib/site";
import appCss from "@/styles.css?url";

export const Route = createRootRouteWithContext<{
	queryClient: QueryClient;
}>()({
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1, viewport-fit=cover",
			},
			{ name: "theme-color", content: "#f5c78e" },
			// Name
			{ title: WEBSITE_NAME },
			{ property: "og:site_name", content: WEBSITE_NAME },
			{ property: "og:title", content: WEBSITE_NAME },
			{ name: "twitter:card", content: "summary_large_image" },
			{ name: "twitter:title", content: WEBSITE_NAME },
			{ name: "apple-mobile-web-app-title", content: WEBSITE_NAME },
			// Description
			{ name: "description", content: WEBSITE_DESCRIPTION },
			{ property: "og:description", content: WEBSITE_DESCRIPTION },
			{ name: "twitter:description", content: WEBSITE_DESCRIPTION },
			// Image
			{ property: "og:image", content: WEBSITE_IMAGE_URL },
			{ property: "og:image:width", content: "1200" },
			{ property: "og:image:height", content: "630" },
			{ property: "og:image:type", content: "image/png" },
			{ name: "twitter:image", content: WEBSITE_IMAGE_URL },
			// URL
			{ property: "og:url", content: WEBSITE_URL },
			// Credits
			{
				name: "Favicon author link",
				content: "https://www.flaticon.com/free-icons/horse-riding",
			},
		],
		links: [
			// CSS
			{ rel: "stylesheet", href: appCss },
			// Fonts
			{
				rel: "preload",
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
				href: ryeFont,
			},
			// Favicon
			{
				rel: "icon",
				type: "image/png",
				href: "/favicon-96x96.png",
				sizes: "96x96",
			},
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg",
			},
			{
				rel: "shortcut icon",
				href: "/favicon.ico",
			},
			{
				rel: "apple-touch-icon",
				sizes: "180x180",
				href: "/apple-touch-icon.png",
			},
			{
				rel: "manifest",
				href: "/site.webmanifest",
			},
		],
	}),

	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" className="font-sans pointer-fine:overscroll-none">
			<head>
				<HeadContent />
			</head>
			<body>
				<Background />
				<main className="relative z-10">{children}</main>
				<TanStackDevtools
					config={{
						position: "bottom-right",
					}}
					plugins={[
						{
							name: "Tanstack Router",
							render: <TanStackRouterDevtoolsPanel />,
						},
						{
							name: "Tanstack Query",
							render: <ReactQueryDevtoolsPanel />,
						},
					]}
				/>
				<Scripts />
			</body>
		</html>
	);
}
