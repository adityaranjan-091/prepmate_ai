/**
 * Validates that an external link uses an explicit http: or https: scheme,
 * rejecting javascript:, data:, vbscript:, or malformed URIs.
 */
export const sanitizeExternalUrl = (rawUrl: string | undefined | null): string | null => {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
};
