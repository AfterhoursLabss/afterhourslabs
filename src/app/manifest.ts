import type { MetadataRoute } from "next";
import { studio } from "@/content/studio";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: studio.name,
    short_name: "AfterHours",
    description: studio.description,
    start_url: "/",
    display: "browser",
    background_color: "#15142b",
    theme_color: "#15142b",
    icons: [
      { src: "/mark.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
