import { Resend } from "resend";

export function hasResendConfig() {
  return Boolean(
    process.env.RESEND_API_KEY &&
      process.env.RESEND_FROM_EMAIL,
  );
}

export function createResendClient() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("Resend is not configured");
  }
  return new Resend(process.env.RESEND_API_KEY);
}
