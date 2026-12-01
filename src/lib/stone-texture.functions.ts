import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isAllowedStoneTextureUrl } from "@/lib/stone-texture-url";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 40;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const textureCache = new Map<string, { dataUrl: string; expiresAt: number }>();

function getSupabaseHost(): string | null {
  try {
    const configuredUrl = process.env["SUPABASE_URL"];
    return configuredUrl ? new URL(configuredUrl).hostname : null;
  } catch {
    return null;
  }
}

function validateImageUrl(value: string, supabaseHost: string | null): URL {
  const url = new URL(value);
  if (!isAllowedStoneTextureUrl(value, supabaseHost)) {
    throw new Error("O domínio da foto não está autorizado para texturas 3D.");
  }
  return url;
}

async function fetchStoneImage(sourceUrl: URL, supabaseHost: string | null, refererUrl: URL | null) {
  let currentUrl = sourceUrl;

  // Validate every redirect destination as well, rather than allowing an
  // approved image host to redirect the server to an arbitrary address.
  for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
    const headers = new Headers({
      Accept: "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
    });
    // Some suppliers block image hotlinking unless the request includes the
    // catalogue page that originally displays the photo.
    if (refererUrl) headers.set("Referer", refererUrl.toString());

    const response = await fetch(currentUrl, {
      redirect: "manual",
      signal: AbortSignal.timeout(12_000),
      headers,
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || redirectCount === 3) throw new Error("A foto redirecionou muitas vezes.");
      currentUrl = validateImageUrl(new URL(location, currentUrl).toString(), supabaseHost);
      continue;
    }

    if (!response.ok) throw new Error(`A origem da foto respondeu HTTP ${response.status}.`);

    const contentType = (response.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase();
    if (!contentType || !ALLOWED_IMAGE_TYPES.has(contentType)) {
      throw new Error("O endereço informado não retornou uma imagem compatível.");
    }

    const announcedLength = Number(response.headers.get("content-length") ?? 0);
    if (announcedLength > MAX_IMAGE_BYTES) throw new Error("A foto excede o limite de 5 MB.");

    const bytes = await response.arrayBuffer();
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
      throw new Error("A foto está vazia ou excede o limite de 5 MB.");
    }

    return {
      dataUrl: `data:${contentType};base64,${Buffer.from(bytes).toString("base64")}`,
    };
  }

  throw new Error("Não foi possível obter a foto da pedra.");
}

// Manager-only: converts a catalogue photo into a data URL for Three.js.
// This runs on the server because WebGL texture loading is subject to CORS.
export const getStoneTextureDataUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { photoUrl: string; photoSource?: string | null }) => {
    if (
      typeof input?.photoUrl !== "string" ||
      input.photoUrl.length > 2048 ||
      !input.photoUrl.startsWith("https://")
    ) {
      throw new Error("Endereço de foto inválido.");
    }
    const photoSource = typeof input.photoSource === "string" ? input.photoSource.trim() : "";
    return { photoUrl: input.photoUrl.trim(), photoSource: photoSource.slice(0, 2048) };
  })
  .handler(async ({ data, context }) => {
    const { data: isManager, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "manager",
    });
    if (roleError || !isManager) throw new Error("Apenas gestores podem carregar texturas do catálogo.");

    const supabaseHost = getSupabaseHost();
    const sourceUrl = validateImageUrl(data.photoUrl, supabaseHost);
    // photo_source is only ever used as a Referer header, never fetched. Keep
    // it restricted to known catalogue providers to avoid reflecting arbitrary values.
    let refererUrl: URL | null = null;
    if (data.photoSource) {
      try {
        const parsedReferer = validateImageUrl(data.photoSource, supabaseHost);
        refererUrl = new URL(parsedReferer.origin + parsedReferer.pathname + parsedReferer.search);
      } catch {
        refererUrl = null;
      }
    }
    const cached = textureCache.get(sourceUrl.toString());
    if (cached && cached.expiresAt > Date.now()) return { dataUrl: cached.dataUrl };
    if (cached) textureCache.delete(sourceUrl.toString());

    const result = await fetchStoneImage(sourceUrl, supabaseHost, refererUrl);
    if (textureCache.size >= CACHE_MAX_ENTRIES) {
      const oldestKey = textureCache.keys().next().value;
      if (oldestKey) textureCache.delete(oldestKey);
    }
    textureCache.set(sourceUrl.toString(), {
      dataUrl: result.dataUrl,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return result;
  });
