import { Buffer } from "node:buffer";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

const DEV_ALLOWED_IMAGE_HOSTS = new Set(["ws-tcg.com", "en.ws-tcg.com"]);
const DEV_ALLOWED_PREFIXES = ["/wordpress/wp-content/images/", "/wp/wp-content/images/"];
const DEV_IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif)$/i;

function devCardImageProxy() {
	return {
		name: "dev-card-image-proxy",
		configureServer(server) {
			server.middlewares.use("/_dev/image-proxy", async (req, res) => {
				try {
					const reqUrl = new URL(req.url || "", "http://localhost");
					const target = reqUrl.searchParams.get("url") || "";
					const parsed = new URL(target);
					const decodedPath = decodeURIComponent(parsed.pathname);
					const valid =
						parsed.protocol === "https:" &&
						!parsed.username &&
						!parsed.password &&
						!parsed.port &&
						DEV_ALLOWED_IMAGE_HOSTS.has(parsed.hostname) &&
						!decodedPath.includes("\0") &&
						!decodedPath.includes("..") &&
						!decodedPath.includes("\\") &&
						DEV_ALLOWED_PREFIXES.some((p) => parsed.pathname.startsWith(p)) &&
						DEV_IMAGE_EXT_RE.test(parsed.pathname);
					if (!valid) {
						res.statusCode = 400;
						res.end("Invalid image URL");
						return;
					}
					const upstream = await fetch(parsed.toString(), {
						headers: { "User-Agent": "Mozilla/5.0" },
						redirect: "error",
						signal: AbortSignal.timeout(10000),
					});
					if (!upstream.ok) {
						res.statusCode = upstream.status === 404 ? 404 : 502;
						res.end();
						return;
					}
					const ct = (upstream.headers.get("content-type") || "").toLowerCase();
					if (!ct.startsWith("image/")) {
						res.statusCode = 502;
						res.end("Not an image");
						return;
					}
					const buf = Buffer.from(await upstream.arrayBuffer());
					res.setHeader("Content-Type", ct);
					res.setHeader("Cache-Control", "public, max-age=86400");
					res.end(buf);
				} catch (err) {
					res.statusCode = 502;
					res.end(String(err?.message || err));
				}
			});
		},
	};
}

// https://vite.dev/config/
export default defineConfig({
	plugins: [
		react(),
		devCardImageProxy(),
		VitePWA({
			registerType: "autoUpdate",
			workbox: {
				maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
				globPatterns: ["**/*.{js,css,html,ico,woff2}"],
				runtimeCaching: [
					{
						urlPattern: /\.(?:png|webp|jpg|jpeg|gif|svg)$/i,
						handler: "CacheFirst",
						options: {
							cacheName: "images-cache",
							expiration: {
								maxEntries: 200,
								maxAgeSeconds: 30 * 24 * 60 * 60,
							},
						},
					},
				],
			},
			manifest: {
				name: "CardToolBox",
				short_name: "CardToolBox",
				description: "卡牌与桌游多合一工具集",
				theme_color: "#ffffff",
				background_color: "#ffffff",
				display: "standalone",
				start_url: "/",
				icons: [
					{
						src: "/web-app-manifest-192x192.png",
						sizes: "192x192",
						type: "image/png",
						purpose: "maskable",
					},
					{
						src: "/web-app-manifest-512x512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "maskable",
					},
					{
						src: "/favicon-96x96.png",
						sizes: "96x96",
						type: "image/png",
					},
				],
			},
		}),
	],
	build: {
		rollupOptions: {
			output: {
				manualChunks: {
					"react-vendor": ["react", "react-dom", "react-router-dom"],
					"motion-vendor": ["framer-motion"],
				},
			},
		},
		chunkSizeWarningLimit: 500,
	},
	server: {
		port: 3000,
		open: true,
		headers: {
			"Content-Security-Policy": "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
		},
		watch: {
			usePolling: true,
			interval: 300,
		},
		proxy: {
			"/api": {
				target: "http://localhost:4000",
				changeOrigin: true,
				secure: false,
			},
			"/audios": {
				target: "http://localhost:4000",
				changeOrigin: true,
				secure: false,
			},
		},
	},
});
