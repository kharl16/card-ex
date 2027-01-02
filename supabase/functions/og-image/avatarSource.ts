/** True only for files in this project's public storage. */
export function isOwnStorageImage(input: string, projectUrl: string): boolean {
  try {
    const url = new URL(input);
    return url.origin === new URL(projectUrl).origin && url.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}
