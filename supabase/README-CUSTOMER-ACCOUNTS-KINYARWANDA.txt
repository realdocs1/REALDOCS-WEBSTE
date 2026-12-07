REALDOCS - CUSTOMER ACCOUNTS

Kugira ngo Create Account, Login na Saved Stories bikore:
1. Fungura Supabase project fpczezclypbiphgxrkja.
2. Jya muri SQL Editor > New query.
3. Fungura dosiye supabase/customer-accounts.sql, ukoporore SQL yose uyishyire muri SQL Editor.
4. Kanda Run. Igomba kurangira yerekana Success.
5. Muri Authentication > URL Configuration, shyiramo site URL yawe n'ama redirect URLs ukoresha (localhost mu gihe uri kugerageza, na domain nyayo igihe uzaba wayishyize kuri internet).
6. Muri Authentication > Providers, genzura ko Email provider ikora. Niba email confirmation iri ON, umukiriya agomba kwemeza email mbere yo kwinjira.

Umutekano:
- Customer ntahabwa uburenganzira bwa Admin.
- RLS kuri customer_profiles na saved_stories ituma umukiriya abona/ahindura ibye gusa.
- Ntushyire Supabase service_role/secret key muri .env ya Vite cyangwa muri browser.

Icyitonderwa: Iyi SQL yibwira ko public.posts.id ari UUID nk'uko schema.sql ibigaragaza.
