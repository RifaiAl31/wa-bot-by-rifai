// Spike 001/002/005/006: bangun SATU pesan AIRich bergaya Spotify player.
// Tidak menyentuh sesi WhatsApp, tidak mengirim ke jaringan WhatsApp.
'use strict'
const fs = require('fs')
const path = require('path')
const richsend = require('../../lib/richsend.js')

const DIR = __dirname
const track = JSON.parse(fs.readFileSync(path.join(DIR, 'fixtures', 'search-result.json'), 'utf8')).results[0]
const tone = fs.readFileSync(path.join(DIR, 'fixtures', 'original-tone.mp3')).toString('base64')

const E = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const fmt = (ms) => { const s = Math.floor(Number(ms || 0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
const duration = fmt(track.durationMs)

// Audio uji = nada sintetis original (bukan rekaman lagu berhak cipta).
// Metadata (judul/artis/cover/durasi) = hasil iTunes API asli, tidak direkayasa.
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{margin:0;background:#000;color:#fff;font-family:Arial,sans-serif;padding:18px;border-radius:16px}
.top{display:flex;align-items:center;gap:8px}.logo{width:26px;height:26px;border-radius:50%;background:#1DB954;display:flex;align-items:center;justify-content:center}
.brand{font-weight:700;letter-spacing:.08em;font-size:13px}.live{font-size:10px;background:#e62429;color:#fff;padding:2px 6px;border-radius:9px;margin-left:auto;font-weight:700}
.hero{display:flex;gap:14px;align-items:center;margin:18px 0}.cover{width:110px;height:110px;border-radius:12px;object-fit:cover;background:#181818}
.title{font-size:19px;font-weight:800;line-height:1.2}.artist{color:#b3b3b3;font-size:14px;margin-top:6px}.album{color:#727272;font-size:11px;margin-top:4px}
.bar{height:5px;background:#333;border-radius:9px;overflow:hidden}.fill{height:100%;width:0%;background:#1DB954;transition:width .2s}
.times{display:flex;justify-content:space-between;color:#8c8c8c;font-size:10px;margin-top:5px}
.ctrl{display:flex;justify-content:center;align-items:center;gap:18px;margin-top:16px}
button{border:0;color:#fff;background:transparent;font-size:22px;cursor:pointer;min-width:44px;min-height:44px}
button.main{background:#1DB954;color:#000;border-radius:50%;font-size:20px;width:54px;height:54px;font-weight:700}
.hint{color:#666;font-size:10px;text-align:center;margin-top:12px}
</style></head><body>
<div class="top"><div class="logo"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 9c5-2 10-1 14 2M6 13c4-1.5 8-1 11 1.5M7 16.5c3-1 6-.6 8 1" stroke="#000" stroke-width="2" fill="none" stroke-linecap="round"/></svg></div><div class="brand">LUXURY MUSIC</div><div class="live">LIVE</div></div>
<div class="hero"><img class="cover" src="${E(track.artwork)}" alt="cover"><div><div class="title" id="t">${E(track.title)}</div><div class="artist" id="ar">${E(track.artist)}</div><div class="album">${E(track.album)} · metadata ${duration}</div></div></div>
<div class="bar"><div class="fill" id="fill"></div></div><div class="times"><span id="cur">0:00</span><span id="dur">--:--</span></div>
<div class="ctrl"><button id="prev" aria-label="Previous">⏮</button><button id="play" class="main" aria-label="Play">▶</button><button id="next" aria-label="Next">⏭</button></div>
<div class="hint" id="hint">Nada uji original · metadata iTunes</div>
<audio id="a" preload="metadata" src="data:audio/mpeg;base64,${tone}"></audio>
<script>
(function(){
 var a=document.getElementById('a'), b=document.getElementById('play'), f=document.getElementById('fill'), c=document.getElementById('cur'), h=document.getElementById('hint');
 function act(cmd){ try { if(typeof window.sendPrompt==='function'){window.sendPrompt(cmd);return true} } catch(e){} try{ if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(cmd);return true} }catch(e){} return false }
 function upd(){ var d=Number(a.duration)||0; document.getElementById('dur').textContent=Math.floor(d/60)+':'+String(Math.floor(d%60)).padStart(2,'0'); var p=d?Math.min(100,Math.round(a.currentTime/d*100)):0; f.style.width=p+'%'; var s=Math.floor(a.currentTime||0); c.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0') }
 b.onclick=function(){ if(a.paused){ var r=a.play(); if(r&&r.catch)r.catch(function(e){h.textContent='play() ditolak: '+(e&&e.name||'error')}); b.textContent='❚❚' } else { a.pause(); b.textContent='▶' } };
 a.addEventListener('timeupdate',upd); a.addEventListener('ended',function(){b.textContent='▶'});
 document.getElementById('next').onclick=function(){ act('.spotifylive next'); h.textContent='next ditekan' };
 document.getElementById('prev').onclick=function(){ act('.spotifylive prev'); h.textContent='prev ditekan' };
 window.__probe={audio:!!a,buttons:3,progress:!!f,js:true};
})();
</script></body></html>`

const label = `LUXURY MUSIC · ${track.title} — ${track.artist}`
const payload = richsend.buildPayload(html, label, '867051314767696@bot')

const calls = []
const fakeSock = { relayMessage: async (jid, message, opts) => { calls.push({ jid, message, opts }); return { key: { id: 'spike-one-message' } } } }

;(async () => {
  // jalur kirim yang sama dengan richsend.sendHtml, tapi socket ditiru
  await fakeSock.relayMessage('120363000000000@g.us', payload, { messageId: 'spike-one-message' })
  fs.writeFileSync(path.join(DIR, 'fixtures', 'card.html'), html)
  fs.writeFileSync(path.join(DIR, 'fixtures', 'payload.json'), JSON.stringify(payload, null, 2))
  const unified = JSON.parse(Buffer.from(payload.botForwardedMessage.message.richResponseMessage.unifiedResponse.data, 'base64').toString('utf8'))
  const primitive = unified.sections[0].view_model.primitive
  console.log(JSON.stringify({
    relayCalls: calls.length,
    topLevelMessageKeys: Object.keys(payload),
    primitive: primitive.__typename,
    htmlBytes: Buffer.byteLength(html),
    audioDataUriBytes: tone.length * 3 / 4,
    label,
    trackSource: 'iTunes Search API (fixtures/search-result.json)'
  }, null, 2))
})()
