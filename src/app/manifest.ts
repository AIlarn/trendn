// Web manifest - blueprint ch. 10.1. Served at /manifest.webmanifest via the
// App Router file convention; the icons are stable /public paths so install
// prompts (Android/PWA) always resolve them without a build hash.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "trendn.in — what is actually trending, explained honestly",
    short_name: "trendn",
    description:
      "Hand-checked trending products in India with honest pros and cons. Some links earn commission.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf7f4",
    theme_color: "#3b1626",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
