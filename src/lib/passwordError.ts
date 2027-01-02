/** Plain wording when sign-in refuses a password because it appears in a known data leak. */
export const LEAKED_PASSWORD_MESSAGE =
  "This password has appeared in a data leak. Please choose a different one.";

export function isLeakedPasswordError(error: unknown): boolean {
  const { code, reasons } = (error ?? {}) as { code?: string; reasons?: string[] };
  return code === "weak_password" && !!reasons?.includes("pwned");
}
