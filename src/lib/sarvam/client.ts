import { SarvamAIClient } from "sarvamai";

let cachedClient: SarvamAIClient | null = null;

export function getSarvamClient(): SarvamAIClient {
  if (cachedClient) return cachedClient;

  const apiKey =
    process.env.SARVAM_API_KEY ||
    (import.meta.env?.SARVAM_API_KEY as string | undefined);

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
