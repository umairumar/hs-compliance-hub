/** Map Supabase Auth errors to clearer messages for end users. */
export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();

  if (m.includes("user not found") || m.includes("invalid login credentials")) {
    return "No account with that email and password. Check spelling, or ask an admin to create your user in Supabase → Authentication → Users.";
  }
  if (m.includes("email not confirmed")) {
    return "Please confirm your email first (check your inbox), or ask an admin to disable “Confirm email” in Supabase for testing.";
  }
  if (m.includes("invalid email")) {
    return "That email address does not look valid.";
  }
  if (m.includes("too many requests") || m.includes("rate limit")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (m.includes("fetch") || m.includes("network")) {
    return "Could not reach the authentication server. Check your internet and that Supabase URL/keys in .env.local are correct.";
  }

  return message;
}
