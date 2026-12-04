/**
 * Eigenständige Wartungsseite als HTML-String (ohne React, ohne Netzwerkabruf).
 * Wird vom Proxy mit HTTP 503 ausgeliefert, solange der Wartungsmodus aktiv ist. Bilder und Schriften sind statische Dateien
 * (/brand/*, /fonts/*), das Aussehen entspricht der Seite /wartung.
 */
export type MaintenanceContent = {
  title: string;
  message: string;
  until: string;
  company: string;
  phone: string;
  phoneHref: string;
  email: string;
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const safeTel = (h: string) => (/^tel:\+?[0-9 ()\-]{5,25}$/.test(h) ? h : '');

export function buildMaintenanceHtml(c: MaintenanceContent): string {
  const year = new Date().getFullYear();
  const message = esc(c.message).replace(/\n/g, '<br>');
  const tel = safeTel(c.phoneHref);
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="only light">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#191919">
<title>Wartungsarbeiten | ${esc(c.company)}</title>
<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">
<style>
@font-face{font-family:Hanken;src:url(/fonts/hanken.woff2) format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:Bricolage;src:url(/fonts/bricolage.woff2) format("woff2");font-weight:200 800;font-display:swap}
*{box-sizing:border-box}
html{color-scheme:only light;-webkit-text-size-adjust:100%}
body{margin:0;min-height:100vh;display:flex;flex-direction:column;background:#191919;color:#faf7ef;font-family:Hanken,"Segoe UI",system-ui,sans-serif;font-size:17px;line-height:1.65}
.bar{height:4px;background:#d4a017}
.wrap{width:100%;max-width:1240px;margin:0 auto;padding:0 20px}
header .wrap{display:flex;align-items:center;height:80px}
header img{height:44px;width:auto;display:block}
main{flex:1;display:grid;align-items:center;gap:32px;padding-top:24px;padding-bottom:32px}
.eyebrow{display:flex;align-items:center;gap:12px;font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#f2cc60}
.eyebrow:before{content:"";width:32px;height:2px;background:currentColor}
h1{font-family:Bricolage,"Segoe UI",system-ui,sans-serif;font-weight:700;letter-spacing:-.02em;line-height:1.05;font-size:clamp(2.3rem,7vw,4.6rem);margin:18px 0 0;text-wrap:balance}
.msg{margin:22px 0 0;max-width:34em;color:#e4ddcd;font-size:1.1rem}
.until{display:inline-block;margin-top:22px;padding:12px 16px;border-left:4px solid #d4a017;background:rgba(255,255,255,.06)}
.until b{color:#f2cc60}
.actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:12px 24px;border-radius:3px;border:2px solid #d4a017;font-weight:700;font-size:1rem;text-decoration:none;word-break:break-word}
.btn-p{background:#d4a017;color:#191919}
.btn-o{background:transparent;border-color:#faf7ef;color:#faf7ef}
.art{width:100%;max-width:440px;margin:0 auto}
.art img{width:100%;height:auto;display:block}
footer{border-top:1px solid rgba(255,255,255,.12);color:#a19d93;font-size:14px}
footer .wrap{display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:space-between;padding-top:18px;padding-bottom:18px}
footer a{color:inherit}
footer ul{display:flex;gap:24px;margin:0;padding:0;list-style:none}
@media (min-width:960px){main{grid-template-columns:1.1fr .9fr;gap:48px}.wrap{padding:0 40px}.art{max-width:none}}
@media (max-width:520px){.btn{width:100%}}
</style>
</head>
<body>
<div class="bar"></div>
<header><div class="wrap"><img src="/brand/logo-horizontal-dark.svg" alt="${esc(c.company)}" width="220" height="44"></div></header>
<main class="wrap">
  <div>
    <p class="eyebrow">Wartungsarbeiten</p>
    <h1>${esc(c.title)}</h1>
    ${message ? `<p class="msg">${message}</p>` : ''}
    ${c.until ? `<p class="until"><b>Voraussichtlich wieder online:</b> ${esc(c.until)}</p>` : ''}
    <div class="actions">
      ${tel ? `<a class="btn btn-p" href="${tel}">${esc(c.phone)}</a>` : ''}
      ${c.email ? `<a class="btn btn-o" href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}
    </div>
  </div>
  <div class="art"><img src="/brand/maintenance-art.svg" alt="" width="520" height="560"></div>
</main>
<footer><div class="wrap"><span>© ${year} ${esc(c.company)}</span><ul><li><a href="/impressum">Impressum</a></li><li><a href="/datenschutz">Datenschutz</a></li></ul></div></footer>
</body>
</html>`;
}
