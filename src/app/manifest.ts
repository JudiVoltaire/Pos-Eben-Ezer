import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "POS Eben Ezer — Punto de Venta",
    short_name: "Eben Ezer POS",
    description: "Sistema ágil de punto de venta, control de caja y egresos para Eben Ezer Café Bistró.",
    start_url: "/",
    display: "standalone",
    background_color: "#EDF1F6",
    theme_color: "#162032",
    orientation: "any",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
