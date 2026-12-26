import type { MetadataRoute } from "next";
import messages from "../../messages/en.json";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Resonance", short_name: "Resonance", description: messages.meta.description, start_url: "/app", display: "standalone", background_color: "#06162b", theme_color: "#06162b",
    icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
