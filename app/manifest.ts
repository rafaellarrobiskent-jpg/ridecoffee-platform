import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kafélia",
    short_name: "Kafélia",
    description:
      "Discover independent coffee shops, customize specialty drinks and food, collect profile borders, and manage your own coffee storefront.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF6F0",
    theme_color: "#2F1204",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
