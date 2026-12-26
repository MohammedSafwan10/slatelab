import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://slatelab.nexdark.com",
  output: "server",
  // Behind Traefik the server is called by its public name; without this Astro rejects its own forms.
  security: { allowedDomains: [{ hostname: "slatelab.nexdark.com", protocol: "https" }] },
  devToolbar: { enabled: false },
  adapter: node({
    mode: "standalone",
    // The largest honest request is a translation of one lesson.
    bodySizeLimit: 256 * 1024,
  }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
