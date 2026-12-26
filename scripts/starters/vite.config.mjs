import { fileURLToPath } from "node:url";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));

export default { resolve: { alias: { "astro:env/server": at("./env-stub.mjs"), "@": at("../../src") } } };
