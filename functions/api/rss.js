const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return new Response("Supabase environment variables not found", { status: 500 });

  const cache = caches.default;
  const cached = await cache.match(request);
  if (cached) return cached;

  const site = "https://www.realdocs1.com";
  try {
    const r = await fetch(
      `${url}/rest/v1/posts?select=id,title,excerpt,image_url,category,created_at&order=created_at.desc&limit=20`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } }
    );
    if (!r.ok) return new Response(`Supabase responded ${r.status}`, { status: r.status });
    const posts = await r.json();

    const items = posts.map((p) => `
    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(`${site}/?post=${p.id}`)}</link>
      <guid isPermaLink="false">realdocs-${esc(p.id)}</guid>
      <pubDate>${new Date(p.created_at).toUTCString()}</pubDate>
      <description>${esc(p.excerpt)}</description>${p.category ? `
      <category>${esc(p.category)}</category>` : ""}${p.image_url ? `
      <enclosure url="${esc(p.image_url)}" length="0" type="image/jpeg" />` : ""}
    </item>`).join("");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>REALDOCS</title>
    <link>${site}</link>
    <description>Latest football news, match stories and transfers from Rwanda, Africa and the world.</description>
    <language>en</language>${items}
  </channel>
</rss>`;

    const res = new Response(xml, {
      headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=300" },
    });
    context.waitUntil(cache.put(request, res.clone()));
    return res;
  } catch (e) {
    return new Response("Could not build feed", { status: 500 });
  }
}