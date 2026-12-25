export interface NormalizedApiError {
  status: number;
  code: string;
  message: string;
}

export function normalizeSarvamError(err: unknown): NormalizedApiError {
  const anyErr = err as {
    statusCode?: number;
    status?: number;
    message?: string;
    body?: { error?: { message?: string; code?: string } };
  };

  const status = anyErr?.statusCode ?? anyErr?.status ?? 500;
  const rawMessage =
    anyErr?.body?.error?.message ?? anyErr?.message ?? "Unexpected Sarvam API error";

  if (status === 402) {
    return {
      status: 402,
      code: "INSUFFICIENT_CREDITS",
      message: "Sarvam API credits exhausted. Please check your Indus balance.",
    };
  }
  if (status === 401 || status === 403) {
    return {
      status: 403,
      code: "AUTH_ERROR",
      message: "Sarvam API authentication failed. Verify SARVAM_API_KEY.",
    };
  }
  if (status === 429) {
    return {
      status: 429,
      code: "RATE_LIMITED",
      message: "Sarvam API rate limit hit. Please wait a few seconds and try again.",
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    code: anyErr?.body?.error?.code ?? "UPSTREAM_ERROR",
    message: rawMessage.slice(0, 260),
  };
}
