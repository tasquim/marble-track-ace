const APPROVED_STONE_IMAGE_HOSTS = [
  "wixstatic.com",
  "ingamarmarmores.com.br",
  "dprrevestimentos.com.br",
  "marmorariasaojose.com.br",
] as const;

/**
 * Restricts server-side image fetching to known catalogue image providers
 * and the app's own Supabase Storage host. This prevents the texture proxy
 * from becoming an arbitrary server-side request endpoint.
 */
export function isAllowedStoneTextureUrl(value: string, supabaseHost?: string | null): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return false;
    if (url.port && url.port !== "443") return false;

    const hostname = url.hostname.toLowerCase();
    const approvedRemoteHost = APPROVED_STONE_IMAGE_HOSTS.some(
      (host) => hostname === host || hostname.endsWith(`.${host}`),
    );
    return approvedRemoteHost || Boolean(supabaseHost && hostname === supabaseHost.toLowerCase());
  } catch {
    return false;
  }
}
