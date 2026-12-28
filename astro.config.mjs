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
    // A shared lesson carries its photos. Smaller limits for everything else are in src/middleware.ts.
    bodySizeLimit: 8 * 1024 * 1024,
  }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
