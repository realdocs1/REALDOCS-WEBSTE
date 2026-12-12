// Vercel serverless function: /api/rss
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export default async function handler(req, res) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key =
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    return res.status(500).send("Supabase environment variables not found");
  }

  const site = "https://www.realdocs1.com";

  try {
    const r = await fetch(
      `${url}/rest/v1/posts?select=id,title,excerpt,image_url,category,created_at&order=created_at.desc&limit=20`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } }
    );
    if (!r.ok) return res.status(r.status).send(`Supabase responded ${r.status}`);
    const posts = await r.json();

    const items = posts
      .map((p) => {
        const link = `${site}/?post=${p.id}`;
        return `
    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="false">realdocs-${esc(p.id)}</guid>
      <pubDate>${new Date(p.created_at).toUTCString()}</pubDate>
      <description>${esc(p.excerpt)}</description>${p.category ? `
      <category>${esc(p.category)}</category>` : ""}${p.image_url ? `
      <enclosure url="${esc(p.image_url)}" length="0" type="image/jpeg" />` : ""}
    </item>`;
      })
      .join("");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>REALDOCS</title>
    <link>${site}</link>
    <description>Latest football news, match stories and transfers from Rwanda, Africa and the world.</description>
    <language>en</language>${items}
  </channel>
</rss>`;

    res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=300");
    return res.status(200).send(xml);
  } catch (e) {
    return res.status(500).send("Could not build feed");
  }
}