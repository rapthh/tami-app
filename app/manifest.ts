import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TAMI",
    short_name: "TAMI",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F7FC",
    theme_color: "#646C91",
    icons: [192, 512].flatMap((s) =>
      (["any", "maskable"] as const).map((purpose) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose })),
    ),
  };
}
