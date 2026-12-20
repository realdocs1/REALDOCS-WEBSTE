REALDOCS — UKO UYIFUNGURA NO KUYIKORESHA

1. EXTRACT ZIP
- Kuramo ZIP uyikuremo folder REALDOCS-SECURE.
- Fungura folder muri VS Code.
- Fungura Terminal muri VS Code, urebe ko uri muri folder irimo package.json.

2. SHYIRAHO .ENV
- Kora file nshya yitwa .env muri root folder (hamwe na package.json).
- Kopi ibiri muri .env.example uyishyiremo.
- Shyiramo Supabase publishable key ya project yawe aho handitse sb_publishable_SHYIRAMO_KEY_YAWE.
- GA4 ID uyishyiremo nyuma yo kuyihabwa na Google Analytics; itangira na G-.
- Ntukoreshe sb_secret_* cyangwa service_role key.
- Ntukohereze .env kuri GitHub. .gitignore iyirinda.

3. INSTALL / BUILD / RUN
Muri Terminal koresha:
npm install
npm run build
npm run dev

Niba npm run build igaragaje error, ntukomeze kuri deployment kugeza ikosowe.
Fungura localhost URL Vite iguhaye.

4. ADMIN LOGIN — AHO UZUZUZA AMAKURU YAWE
- Jya kuri http://localhost:5173/admin
- Mu mwanya wa Email, andika email nyayo wakoze muri Supabase > Authentication > Users.
- Mu mwanya wa Password, andika password washyiriyeho uwo mukoresha muri Supabase.
- Ibyo byombi ubishyira muri login form gusa. NTUBYANDIKE muri App.jsx, .env, README, ZIP, GitHub cyangwa chat.
- Account igomba kuba Confirmed kandi UUID yayo ikaba iri muri public.admin_users.
- Admin account imwe gusa ni yo igomba kuba muri admin_users.
- Niba ubonye Invalid login credentials, reba email na password.
- Niba ubonye email not confirmed, jya muri Supabase > Authentication > Users, fungura user, ukande Confirm email.
- Niba ubonye Access denied, account winjiyemo ntabwo iri muri admin_users.
- Niba ubonye too many requests, tegereza mbere yo kongera kugerageza.

5. SUPABASE DATABASE
- Muri Supabase Dashboard > SQL Editor, fungura supabase/schema.sql.
- Koresha SQL yose rimwe gusa niba ari setup nshya.
- Kora Admin user muri Authentication > Users.
- Kopi UUID y'uwo user, uyishyire muri SQL y'inyongera iri ku musozo wa schema.sql (usimbuze ADMIN_AUTH_USER_UUID).
- Ntukore public signup form kandi ntukongereho admin wa kabiri.

6. UMUTEKANO
- Admin access igenzurwa na admin_users muri database na RLS; guhisha dashboard muri React si byo byonyine birinda.
- Posts zisomwa na buri wese; gukora/kuhindura/gusiba bisaba Admin.
- Site settings zisomwa na buri wese; kwandika bisaba Admin.
- Amafoto agaragara ku mugaragaro; upload/update/delete bisaba Admin.
- Publishable key si secret, ariko RLS igomba kuba ikora neza.
- Ntukigere ukoresha sb_secret_* cyangwa service_role muri browser.
- Reba Supabase Auth rate limits, CAPTCHA/abuse protection, MFA na email configuration.

7. DOKIMANTASiyo Y'INGENZI
- PRE-LAUNCH-CHECKLIST-KINYARWANDA.txt: ibizamini byose mbere yo gutangaza.
- DEPLOY-VERCEL-KINYARWANDA.txt: intambwe zo gushyira kuri GitHub na Vercel.

8. IBYO UGOMBA KUZUZA
- Supabase publishable key: Supabase Dashboard > Project Settings > API Keys.
- Admin email/password: amakuru wakoze muri Supabase Auth; uyandika muri login form gusa.
- GA4 Measurement ID: Google Analytics Web stream, itangira na G-.
- Domain: domain Vercel yaguhaye cyangwa custom domain.
- Social media links: URL nyazo za REALDOCS.

Nta WordPress ikenewe. Ntutangaze website mbere yuko build test, login test, RLS test na checklist birangiye.


IMIBARE (VIEWS, LIKES NA COMMENTS):
1. Muri Supabase project ya REALDOCS (URL iri muri .env), fungura SQL Editor.
2. Fungura file supabase/analytics.sql iri muri iyi project.
3. Copy SQL yose uyishyire muri SQL Editor, ukande Run.
4. Fungura website, winjire muri /admin, uhitemo Statistics.
5. Views zibara gusura inkuru (once per browser session). Likes zibara browser imwe kuri buri nkuru. Comments zigaragara kuri inkuru no muri Admin > Statistics.

Icyitonderwa: Views ntizigaragaza amazina y'abantu. Website ibika random browser ID gusa. Comments ziriho ubu zoherezwa ku izina rusange "Umusomyi"; ntitubika email cyangwa telephone. Imibare itangira kubarwa nyuma yo gushyiraho analytics.sql; ntabwo izagarura ibikorwa byabaye mbere.


MENU NSHYA YO HEJURU
- Kanda ku kimenyetso cy'udukoni dutatu kiri hejuru kugira ngo ufungure menu.
- Kanda ahanditse Home, Documentary, Sport, News cyangwa About kugira ngo ujye ku gice ushaka.
- Kanda Escape kugira ngo ufunge menu kuri mudasobwa.

GUTANGIZA WEBSITE
1. Fungura terminal muri folder irimo package.json.
2. Andika: npm install
3. Kora kopi ya .env.example uyite .env, hanyuma ushyiremo Supabase Publishable Key yawe kuri VITE_SUPABASE_ANON_KEY.
4. Andika: npm run dev
5. Fungura URL ya localhost Vite iguhaye muri Chrome.

ICYITONDERWA
- Ntushyire VITE_SUPABASE_SECRET_KEY cyangwa service_role key muri frontend.
- ZIP ntishyirwamo .env yawe; subizamo .env yawe bwite nyuma yo kuyikuramo.
