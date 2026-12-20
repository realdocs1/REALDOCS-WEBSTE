$key = Read-Host "eefa02a9ff4b43628a9ad866d598e8bc ya football-data.org"
$ftpHost = Read-Host "FTP host (urugero ftp.realdocs1.com)"
$cred = Get-Credential -Message "FTP username na password"
$folder = "public_html"
$dir = "$env:USERPROFILE\Desktop\scores"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$utf8 = New-Object System.Text.UTF8Encoding($false)

$php = @'
<?php
const API_KEY = 'eefa02a9ff4b43628a9ad866d598e8bc';
const ALLOWED = ['PL', 'ELC'];
const CACHE_SECONDS = 30;
header('Content-Type: application/json; charset=utf-8');
$c = $_GET['competition'] ?? 'PL';
if (!in_array($c, ALLOWED, true)) {
    http_response_code(400);
    echo '{"error":"Competition not allowed"}';
    exit;
}
$cache = sys_get_temp_dir() . "/fd_$c.json";
if (is_file($cache) && time() - filemtime($cache) < CACHE_SECONDS) {
    readfile($cache);
    exit;
}
$from = gmdate('Y-m-d', strtotime('-3 days'));
$to   = gmdate('Y-m-d', strtotime('+7 days'));
$ch = curl_init("https://api.football-data.org/v4/competitions/$c/matches?dateFrom=$from&dateTo=$to");
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ['X-Auth-Token: ' . API_KEY],
    CURLOPT_TIMEOUT => 10,
]);
$body = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
if ($code === 200) { file_put_contents($cache, $body); } else { http_response_code($code ?: 502); }
echo $body ?: '{"error":"Upstream unavailable"}';
'@
$php = $php.Replace('YOUR_API_KEY', $key)
[System.IO.File]::WriteAllText("$dir\scores-proxy.php", $php, $utf8)

$html = @'
<!DOCTYPE html>
<html lang="rw"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Live scores</title>
<style>
:root{--bg:#eef1f4;--card:#fff;--ink:#14213d;--muted:#5b6577;--line:#d9dee6;--live:#d62839}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.4 system-ui,sans-serif}
main{max-width:680px;margin:0 auto;padding:20px 14px 40px}
h1{font:700 30px/1 Impact,sans-serif;margin:0 0 14px}
.tabs{display:flex;gap:8px;margin-bottom:18px}
.tabs button{font:600 15px sans-serif;padding:9px 16px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;cursor:pointer}
.tabs button[aria-selected=true]{background:var(--ink);color:#fff}
h2{font:600 15px sans-serif;color:var(--muted);margin:22px 0 8px}
.m{display:grid;grid-template-columns:62px 1fr 70px 1fr;align-items:center;gap:8px;background:var(--card);border-left:4px solid var(--line);padding:12px;margin-bottom:6px}
.m.live{border-left-color:var(--live)}
.st{font-weight:600;font-size:14px;color:var(--muted)}
.live .st{color:var(--live)}
.t{font-weight:600}.t.h{text-align:right}
.sc{font:700 24px/1 Impact,sans-serif;text-align:center;white-space:nowrap}
.sch .sc{color:var(--muted);font-size:18px}
.note{color:var(--muted);font-size:14px;margin-top:20px}
.err{background:#fde8ea;color:#7a1420;padding:12px;margin-top:12px}
@media(max-width:420px){.m{grid-template-columns:48px 1fr 58px 1fr;padding:10px 8px}.t{font-size:14px}}
</style></head><body><main>
<h1>Live scores</h1>
<div class="tabs" role="tablist">
<button role="tab" aria-selected="true" data-c="PL">Premier League</button>
<button role="tab" aria-selected="false" data-c="ELC">Championship</button>
</div>
<div id="out" aria-live="polite">Biri gufungura...</div>
<p class="note" id="upd"></p>
</main>
<script>
var PROXY='scores-proxy.php',comp='PL',out=document.getElementById('out');
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function status(m){var s=m.status;if(s==='IN_PLAY')return'LIVE';if(s==='PAUSED')return'HT';if(s==='FINISHED')return'FT';if(s==='POSTPONED')return'PP';if(s==='SUSPENDED'||s==='CANCELLED')return'Off';return new Date(m.utcDate).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
function row(m){var live=m.status==='IN_PLAY'||m.status==='PAUSED',fin=m.status==='FINISHED';var h=m.score.fullTime.home,a=m.score.fullTime.away;if(live){h=h!=null?h:(m.score.halfTime.home||0);a=a!=null?a:(m.score.halfTime.away||0)}var sc=(live||fin)&&h!=null?h+' - '+a:'vs';return'<div class="m '+(live?'live':fin?'fin':'sch')+'"><span class="st">'+esc(status(m))+'</span><span class="t h">'+esc(m.homeTeam.shortName||m.homeTeam.name)+'</span><span class="sc">'+sc+'</span><span class="t">'+esc(m.awayTeam.shortName||m.awayTeam.name)+'</span></div>'}
function render(list){if(!list.length){out.innerHTML='<p>Nta mikino iri muri iyi minsi.</p>';return}var days={},order=[];list.forEach(function(m){var d=new Date(m.utcDate).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});if(!days[d]){days[d]=[];order.push(d)}days[d].push(m)});out.innerHTML=order.map(function(d){return'<h2>'+esc(d)+'</h2>'+days[d].map(row).join('')}).join('')}
function load(){fetch(PROXY+'?competition='+comp).then(function(r){return r.json()}).then(function(j){if(!j.matches){throw new Error(j.message||j.error||'Amakuru ntiyaje')}render(j.matches);document.getElementById('upd').textContent='Bivuguruwe saa '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'. Bivugururwa buri munota.'}).catch(function(e){out.innerHTML='<div class="err">Scores ntizabonetse: '+esc(e.message)+'</div>'})}
document.querySelectorAll('.tabs button').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.tabs button').forEach(function(x){x.setAttribute('aria-selected','false')});b.setAttribute('aria-selected','true');comp=b.dataset.c;out.textContent='Biri gufungura...';load()})});
load();setInterval(load,60000);
</script></body></html>
'@
[System.IO.File]::WriteAllText("$dir\scores.html", $html, $utf8)

$wc = New-Object System.Net.WebClient
$wc.Credentials = $cred.GetNetworkCredential()
foreach ($f in "scores.html","scores-proxy.php") {
    $wc.UploadFile("ftp://$ftpHost/$folder/$f", "$dir\$f") | Out-Null
    "Byoherejwe: $f"
}
