const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

export class ApiError extends Error {
  constructor(message, { status, code, data } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export const apiRequest = async (path, options = {}) => {
  const {
    responseType = "json",
    headers = {},
    body,
    ...fetchOptions
  } = options;

  const requestHeaders = new Headers(headers);
  let requestBody = body;

  // Automatically serialize ordinary JavaScript objects.
  // FormData must be sent without manually setting Content-Type.
  if (
    body !== undefined &&
    typeof body === "object" &&
    !(body instanceof FormData) &&
    !(body instanceof Blob)
  ) {
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${BACKEND_URL}${path}`, {
    ...fetchOptions,
    headers: requestHeaders,
    body: requestBody,
    credentials: fetchOptions.credentials ?? "include",
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    const mutation = !["GET", "HEAD"].includes((fetchOptions.method || "GET").toUpperCase());
    throw new ApiError(mutation
      ? "Connection lost. Check whether the operation was saved before trying again."
      : "Unable to reach the server. Check your connection and try again.", { code: "NETWORK_ERROR" });
  }

  let data;

  if (responseType === "blob" && response.ok) {
    data = await response.blob();
  } else {
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => "");
    }
  }

  if (!response.ok) {
    if (path !== "/api/users/login" && path !== "/api/users/me" &&
        (response.status === 401 || (response.status === 403 &&
          ["Your account has been blocked.", "Your account is no longer available."].includes(data?.message)))) {
      window.dispatchEvent(new Event("gardenia:session-invalid"));
    }
    throw new ApiError(response.status >= 500
      ? "Server error. Please try again later. For a write operation, check whether it was saved first."
      : data?.message || `Request failed (${response.status})`, {
      status: response.status,
      code: data?.code,
      data,
    });
  }

  if (responseType === "json" && response.status !== 204 &&
      (data === null || typeof data !== "object")) {
    throw new ApiError("Unexpected server response. Check whether the operation completed before retrying.", { status: response.status, code: "INVALID_RESPONSE" });
  }
  return data;
};
