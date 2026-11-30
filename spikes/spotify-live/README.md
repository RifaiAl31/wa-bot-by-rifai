# Spike: Spotify Live di AIRich — LUXURY Bot

Tujuan: mengetahui apakah `.spotifylive <judul>` bisa menghasilkan SATU pesan HTML Rich di bubble WhatsApp yang benar-benar memutar audio, sebelum mengintegrasikan apa pun ke bot utama.

Status: spike terpisah di `spikes/spotify-live/`. Kode bot utama TIDAK diubah.

## Dekomposisi (order sesuai risiko)

| # | Spike | Given / When / Then | Risiko |
|---|---|---|---|
| 001 | Wire AIRich & satu pesan | Given proto Baileys terpasang, saat `buildPayload()` dipakai, maka satu `relayMessage` berisi `richResponseMessage` dengan `GenAIaeacdsnwHtmlPrimitive` | Sedang |
| 002 | HTML + JS di renderer | Given HTML kartu, saat dirender, maka elemen/tombol/progres muncul dan JS berjalan | Sedang |
| 003 | Pencarian tanpa API key | Given query asli, saat iTunes Search API dipanggil, maka metadata/cover nyata didapat & error ditangani | Rendah |
| 004 | Audio benar-benar terdengar di WA | Given `<audio>` di kartu, saat tombol Play diketuk di WhatsApp Android, maka suara terdengar | **Tinggi — pembunuh ide** |
| 005 | Satu pesan | Given alur lengkap, saat perintah dijalankan, maka hanya satu pesan yang dikirim | Rendah |
| 006 | Keamanan | Given hasil pencarian eksternal, saat dirender, maka tidak ada secret/JS/injeksi | Sedang |

## Cara menjalankan

```bash
cd spikes/spotify-live
node search-itunes.js "Bohemian Rhapsody Queen"   # metadata ASLI dari iTunes
node build-card.js                                # satu payload + card.html
node verify-wire.js                               # round-trip proto + cek secret
node render-probe.js                              # jsdom WebView-like probe
```

Fixture: `fixtures/original-tone.mp3` = nada 440 Hz 8 detik yang dibuat dengan ffmpeg (original, bukan lagu berhak cipta). `fixtures/search-result.json` = respons iTunes sungguhan.

## Audit kompatibilitas

| Item | Temuan |
|---|---|
| Node | v24.22.3, npm 11.19.1 |
| Baileys | `@itsliaaa/baileys@0.5.6` (alias `@whiskeysockets/baileys`) |
| Casileys | **Tidak terpasang** (tidak ada di `node_modules`, tidak ada referensi di source). Casileys adalah fork terpisah `kyleee-max/casileys` yang menyediakan `sock.createAIRich()` / `addHtml()`. Project ini tidak memakainya. |
| AIRich | `WAProto.AIRichResponseMessage` tersedia. `lib/MessageBuilder.js` berisi `class AIRich`; `lib/richsend.js` membangun wire format manual dan mengirim via `sock.relayMessage()`. |
| `addHtml()` | Tidak ada API `addHtml()`/`createAIRich()` di project. Fungsinya diganti `richsend.buildPayload(html, label, botJid)`. |
| HTML/JS interaktif | JS berjalan di jsdom dan Chromium. Namun kanal aksi kartu hanya `window.sendPrompt` → clipboard → `wa.me`; tidak ada host bridge yang dijamin di WebView WhatsApp. Tanpa kanal itu, tombol Next/Prev hanya mengubah teks petunjuk. |
| Audio di renderer WhatsApp | **Tidak ada bukti.** Tidak bisa diuji tanpa ponsel. `<audio>` tidak ditemukan di template rich project; tidak ada dukungan media yang terdokumentasi untuk primitive HTML ini. |
| Event Play/Pause | Di kartu, keduanya murni JS lokal (`audio.play()`/`audio.pause()`), tidak butuh event server. Perlu user gesture asli: klik JS sintetis ditolak `NotAllowedError`, klik mouse asli berhasil. |
| Realtime | `ws` terpasang; contoh WebSocket ada di dokumentasi Casileys. Tidak diperlukan untuk spike ini (audio disimpan inline). Tidak diuji di renderer WhatsApp. |

## Hasil pengujian (output nyata)

- `search-itunes.js "Bohemian Rhapsody Queen"` → 5 hasil, pertama: Bohemian Rhapsody / Queen, cover `is1-ssl.mzstatic.com/...600x600bb.jpg`, durasi 354947 ms. Pencarian artis `nirvana` → 5 hasil. Query mustahil → `count: 0`. Input `<script>`, URL, >120 char, kosong → ditolak. Timeout 10 s + batas 512 KB diterapkan.
- `build-card.js` → `relayCalls: 1`, primitive `GenAIaeacdsnwHtmlPrimitive`, HTML 68.754 byte, audio data-URI 48.501 byte.
- `verify-wire.js` → `WAProto.Message.encode/decode` berhasil (69.244 byte), round-trip `botForwardedMessage.message.richResponseMessage` benar, `messageType: 1`, 1 submessage, `forwardOrigin: 4`, `credentialLeaks: []`.
- `render-probe.js` (jsdom) → logo, LUXURY MUSIC, LIVE, cover, judul, artis, progress bar, 3 tombol hadir. Play → label `❚❚`, `playCalls: 1`; Pause → label `▶`, `pauseCalls: 1`; progress `25%` dan `0:50` setelah `timeupdate` 50/200. Tanpa `sendPrompt`, kanal Next/Prev kosong; dengan `sendPrompt`, dua perintah terkirim.
- Browser Chromium 390x844 (simulasi WebView, BUKAN WhatsApp) → kartu tampil benar. Klik mouse asli pada Play: `paused: false`, `currentTime` 0 → 1,81 s, durasi 8 s, progress 21%. Klik Pause terkontrol: `paused: true`, `currentTime` 0,97 s, progress 12%.

## Verdict per spike

- **001 — VALIDATED (wire):** proto terenkripsi/didekode, satu pesan, primitive HTML benar.
- **002 — PARTIAL:** HTML+JS berjalan di jsdom/Chromium; kanal aksi ke chat tidak terjamin di WhatsApp.
- **003 — VALIDATED:** pencarian iTunes ASLI tanpa API key; empty/timeout/ukuran/input ditangani.
- **004 — INVALIDATED untuk klaim "berhasil di WhatsApp":** tidak ada bukti `<audio>` diputar di bubble WhatsApp Android. Yang terbukti hanya Chrome WebView lokal dengan nada uji original. Sesuai syarat Anda, ukuran keberhasilan = suara terdengar di WhatsApp → **tidak bisa dinyatakan berhasil**.
- **005 — VALIDATED (produksi payload):** tepat satu `relayMessage`; pengiriman nyata belum diuji.
- **006 — VALIDATED (statik):** tidak ada secret di HTML, metadata di-escape, respons dibatasi, query divalidasi. Audit dinamis di WA belum dilakukan.

## Keterbatasan penting

1. Casileys tidak terpasang. Jika ingin `addHtml()`/`createAIRich()`, harus mengganti dependency utama — dampaknya ke ribuan plugin belum diaudit, jadi TIDAK dilakukan di spike ini.
2. WhatsApp Web/Desktop diketahui hanya menampilkan `submessages[].messageText` dari AIRich; Android bergantung versi klien. Tidak ada jaminan bubble HTML tampil.
3. Dua temuan nyata: (a) JS `.click()` sintetis ditolak autoplay `NotAllowedError`, jadi tombol hanya bekerja dengan user gesture asli; (b) tanpa `sendPrompt`/clipboard, tombol Next/Prev tidak melakukan apa pun selain mengubah teks.
4. Kiriman ini menyamar sebagai pesan AI (`forwardedAiBotMessageInfo.botJid`, `forwardOrigin: 4`) dengan metadata verifikasi tidak divalidasi. Pakai di grup produksi adalah keputusan risiko ToS/akun, bukan fitur yang sudah aman.
5. Audio uji adalah nada sintetis 8 detik; durasi metadata lagu (5:54) sengaja ditampilkan terpisah. Lagu asli tidak diunduh/didistribusikan.

## Alternatif yang benar-benar bisa dijalankan

Kirim kartu visual statis (tanpa JS/audio) lewat `richsend` + SATU pesan teks biasa via `sock.__rawSend` berisi URL Web Player. Kontrol Play/Pause/Next/Prev, progress, dan audio berada di halaman browser, di mana HTML5 Audio dan event bekerja normal. Ini pola yang sudah terbukti di referensi `music-player.md`; native WhatsApp audio tetap dikirim melalui socket yang ada. Jangan membuat tombol Play di kartu WhatsApp yang hanya kosmetik.

## Rekomendasi

Jangan integrasikan `.spotifylive` ke bot utama sekarang. Lanjutkan dengan uji perangkat nyata: kirim payload ini ke chat pribadi dari sesi uji, lihat apakah kartu HTML tampil, jalankan `.uitest` untuk memprobe `sendPrompt`/clipboard/share, lalu ketuk Play dan dengarkan. Hanya jika keempatnya lolos di Android sungguhan boleh dibangun command produksinya.
