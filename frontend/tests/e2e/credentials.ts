export function adminPassword(): string {
  const password = process.env.APP_E2E_ADMIN_PASSWORD || process.env.APP_ADMIN_PASSWORD;
  if (!password) throw new Error('Set APP_ADMIN_PASSWORD for the test application and browser suite.');
  return password;
}
