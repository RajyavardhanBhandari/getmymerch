import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/** Lets people keep the store on their home screen, where it opens full screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GetMyMerch",
    short_name: "GetMyMerch",
    description: "Design custom T-shirts, mugs, bags and gifts, and see the price as you go.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Design a T-shirt", url: "/studio/classic-t-shirt/" },
      { name: "Shop", url: "/shop/" },
      { name: "Cart", url: "/cart/" },
    ],
  };
}
