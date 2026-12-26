import { getSecret } from "astro:env/server";
import { SarvamAIClient } from "sarvamai";

let cachedClient: SarvamAIClient | null = null;

export function getSarvamClient(): SarvamAIClient {
  if (cachedClient) return cachedClient;

  // Read when the server runs, so the key is never copied into the build.
  const apiKey = getSecret("SARVAM_API_KEY");

  if (!apiKey || apiKey.trim().length < 8) {
    throw new Error(
      "Missing SARVAM_API_KEY in server environment. Add it to .env on the server."
    );
  }

  cachedClient = new SarvamAIClient({
    apiSubscriptionKey: apiKey.trim(),
  });
  return cachedClient;
}
