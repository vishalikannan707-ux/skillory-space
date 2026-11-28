export const PRODUCTION_APP_URL = "https://the-skillory-space.vercel.app";

export function getAppUrl() {
  if (process.env.VERCEL_ENV === "production") {
    return PRODUCTION_APP_URL;
  }

  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.origin;
      }
    } catch {
      // Fall through to the documented local-development origin.
    }
  }

  return "http://localhost:3000";
}
