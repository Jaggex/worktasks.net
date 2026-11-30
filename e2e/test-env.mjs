// Fixed settings for the E2E run. The app is started against a throwaway
// in-memory MongoDB (see e2e/test-server.mjs), so none of these are secrets.
export const E2E_PORT = 3100;
export const E2E_BASE_URL = `http://localhost:${E2E_PORT}`;
export const E2E_DB_NAME = "worktasks-e2e";
export const E2E_NEXTAUTH_SECRET = "e2e-only-not-a-real-secret";
export const E2E_USER_EMAIL = "e2e-user@example.com";
export const E2E_USER_PASSWORD = "e2e-password-123";
