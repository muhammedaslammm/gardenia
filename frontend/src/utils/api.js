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

  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...fetchOptions,
    headers: requestHeaders,
    body: requestBody,
    credentials: fetchOptions.credentials ?? "include",
  });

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
    throw new ApiError(data?.message || `Request failed (${response.status})`, {
      status: response.status,
      code: data?.code,
      data,
    });
  }

  return data;
};
