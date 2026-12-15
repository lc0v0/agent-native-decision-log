import { fail } from "@agent-native/core/action";

export function requireUserEmail(email: string | undefined): string {
  if (!email) {
    fail("Authentication required.", {
      errorCode: "authentication_required",
      statusCode: 401,
    });
  }
  return email;
}
