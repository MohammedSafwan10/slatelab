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
    body?: { error?: { message?: string } };
  };

  const status = anyErr?.statusCode ?? anyErr?.status ?? 500;
  if (status === 402) {
    return {
      status: 402,
      code: "INSUFFICIENT_CREDITS",
      message: "This demo has used up its Sarvam credits.",
    };
  }
  if (status === 401 || status === 403) {
    return {
      status: 403,
      code: "AUTH_ERROR",
      message: "The teacher is not set up on this server.",
    };
  }
  if (status === 429) {
    return {
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many requests. Wait a few seconds and try again.",
    };
  }

  // The details stay in the server log. The learner gets a plain sentence.
  console.error("sarvam", status, anyErr?.body?.error?.message ?? anyErr?.message);
  return { status: 502, code: "UPSTREAM_ERROR", message: "Your teacher could not answer just now. Try again." };
}
