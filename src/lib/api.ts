/** `fetch` for our own API. A refusal for not being signed in opens the sign-in box. */
export const SIGN_IN_EVENT = "slatelab:sign-in";

export async function apiFetch(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (res.status === 401) window.dispatchEvent(new Event(SIGN_IN_EVENT));
  return res;
}
