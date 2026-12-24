function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const publicUrls = [
    origin,
    `${origin}/en`,
    `${origin}/guides`,
    `${origin}/inu-omoide-zukuri`,
    `${origin}/dog-growth-record`,
    `${origin}/dog-trip-photos`,
    `${origin}/senior-dog-memories`,
    `${origin}/aiken-omoide-douga`,
    `${origin}/pet-loss-aiken-omoide`,
    `${origin}/pet-loss-inu-ihin`,
    `${origin}/aiken-shashin-douga`,
    `${origin}/aiken-shashin-seiri`,
    `${origin}/aiken-photo-goods`,
    `${origin}/uchinoko-illust`,
    `${origin}/aikenka-present`,
    `${origin}/uchinoko-kinenbi-douga`,
    `${origin}/dog-photo-guide`,
    `${origin}/dog-birthday-message`,
    `${origin}/dog-birthday-message-english`,
    `${origin}/dog-birthday-photo`,
    `${origin}/uchinoko-kinenbi-message`,
    `${origin}/film/moka-demo`,
    `${origin}/contact`,
    `${origin}/terms`,
    `${origin}/privacy`,
    `${origin}/legal`,
  ];
  const entries = publicUrls
    .map((url) => `<url><loc>${escapeXml(url)}</loc></url>`)
    .join("");
  const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`;

  return new Response(body, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
