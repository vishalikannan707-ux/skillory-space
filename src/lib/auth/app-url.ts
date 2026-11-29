export const PRODUCTION_APP_URL = "https://the-skillory-space.vercel.app";

export function getSafeNextPath(value: string | null | undefined, fallback = "/dashboard") {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    value.includes("\r") ||
    value.includes("\n")
  ) {
    return fallback;
  }

  try {
    const url = new URL(value, "https://skillory.invalid");
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function getAppUrl() {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (
        (url.protocol === "http:" || url.protocol === "https:") &&
        (process.env.VERCEL_ENV !== "production" || url.protocol === "https:")
      ) {
        return url.origin;
      }
    } catch {
      // Use the deployment-specific fallback below.
    }
  }

  if (process.env.VERCEL_ENV === "production") return PRODUCTION_APP_URL;

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return "http://localhost:3000";
}
