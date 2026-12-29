export function streamHeaders(path) {
  return {
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Robots-Tag": "noindex",
    "Content-Type": path.endsWith(".m3u8") ? "application/vnd.apple.mpegurl" : "audio/mp4",
  };
}

// Discourage navigation and hotlinking. These browser headers are not DRM.
export function allowPlayback(method, site, destination, referer, host) {
  if (method !== "GET" && method !== "HEAD") return false;
  if (destination && !["empty", "audio", "video"].includes(destination)) return false;
  if (site) return site === "same-origin";
  // Some mobile players send only a Referer on media requests.
  try {
    return new URL(referer).host === host;
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/stream/")) {
      const headers = request.headers;
      if (!allowPlayback(request.method, headers.get("sec-fetch-site"), headers.get("sec-fetch-dest"),
        headers.get("referer"), url.host)) {
        return new Response(null, { status: 403 });
      }
      const asset = await env.ASSETS.fetch(request);
      const media = new Response(asset.body, asset);
      for (const [key, value] of Object.entries(streamHeaders(url.pathname))) media.headers.set(key, value);
      return media;
    }
    const response = await env.ASSETS.fetch(request);
    const acceptsHtml = request.headers.get("accept")?.includes("text/html");

    if (response.status !== 404 || !acceptsHtml || !["GET", "HEAD"].includes(request.method)) {
      return response;
    }

    const indexUrl = new URL(request.url);
    indexUrl.pathname = "/index.html";
    indexUrl.search = "";
    return env.ASSETS.fetch(new Request(indexUrl, request));
  },
};
