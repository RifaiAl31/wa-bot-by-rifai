# Riset: AIRich + Audio di Baileys (LUXURY V8)

Pertanyaan: apakah pesan AIRich HTML bisa benar-benar memutar audio di WhatsApp, dan apa yang sudah dibuktikan secara teknis?

## Jawaban singkat

Tidak ada bukti dari dokumentasi maupun skema proto bahwa AIRich menyediakan dukungan audio. Protokol `AIRichResponseMessage` hanya punya lima field — `messageType`, `submessages`, `unifiedResponse`, `contextInfo`, `originalRecipientMetadata` — tidak ada field audio, media, atau player.[12][14] Audio di Baileys/Kasileys adalah **jenis pesan native terpisah** (`sock.sendMessage(jid, { audio: ... })`), bukan bagian dari primitive HTML.[4]

Yang disebut "HTML Mini App" (`GenAIaeacdsnwHtmlPrimitive`) memang HTML/CSS/JS penuh yang dirender WebView native di WhatsApp **Android**, dengan batasan penting: primitive ini Android-only (Web/Desktop hanya menampilkan teks `label`, iOS belum teruji), dan WebView berjalan di origin opaque/offline sehingga remote resource gagal diam-diam, `fetch`/XHR/`sendBeacon`/`EventSource` sudah terukur mati, serta storage API melempar `SecurityError`.[2][36] Tidak ada satu pun dokumen yang menyebut `<audio>` didukung di renderer itu.

Jadi: **HTML-nya bisa memuat tag `<audio>` dengan data URI, tetapi tidak ada sumber yang membuktikan suaranya terdengar di WhatsApp.** Klaim "audio berhasil" hanya boleh dibuat setelah uji tap sungguhan di Android.

## 1. Bukti level protobuf

`AIRichResponseMessage` didefinisikan dengan field 1–5 di atas, tanpa field media/audio.[12] Halaman referensi WAProto juga hanya mencantumkan `contextInfo`, `messageType`, `submessages`, `unifiedResponse` sebagai properti.[14] HTML bukan field protobuf tersendiri; HTML adalah string `payload` di dalam JSON yang di-base64 kan ke `unifiedResponse.data`.

Kesimpulan: tidak ada jalur "audio di dalam AIRich" di level wire. Yang ada hanyalah HTML yang kebetulan bisa berisi elemen `<audio>` — itu ranah renderer, bukan protokol.

## 2. Bukti level renderer

Casileys menyatakan HTML dijalankan di renderer Rich Message klien, terpisah dari environment Node.js, dan ketersediaan API browser serta akses jaringan **bergantung pada klien WhatsApp**.[4]

Implementasi `checkHtmlApp()` dari fork Yudzxml memperlihatkan batasan yang terukur: remote subresource gagal silent karena origin opaque, HTTP stack mati, storage melempar `SecurityError`, dan byte budget 960 KB.[36] Data URI tidak dilarang, tetapi ada peringatan bila lebih dari 60% halaman berisi media tertanam.[36] Artinya secara statis `<audio src="data:audio/...">` bisa lewat audit, namun **dukungan decode/playback audio tidak dinyatakan**.

## 3. Autoplay dan user gesture

MDN menyatakan `play()` mengembalikan Promise dan bisa ditolak; browser dapat mengharuskan pengguna menekan tombol play secara eksplisit, dan playback yang dipicu skrip tanpa izin ditolak dengan `NotAllowedError`.[9] Ini sesuai dengan eksperimen spike sebelumnya di project ini: klik sintetis menghasilkan `NotAllowedError`, klik mouse asli membuat `currentTime` maju — tetapi itu di Chromium, bukan WhatsApp.

## 4. Temuan pada project LUXURY V8 (pengamatan lokal, bukan sumber eksternal)

- `lib/livecard.js` sudah membangun kartu pemutar dengan `<audio id="m" ... src="<data URI>">` dan ditujukan untuk `play2`, `ytlive`, `spotifylive`, `ttlive`.
- `lib/livecard.client.js` tidak hanya memanggil `audio.play()`: ada fallback WebAudio (`AudioContext.decodeAudioData` + `BufferSource`), deteksi "diam" setelah 1,5 detik, label "KETUK UNTUK MEMUTAR", dan penanganan `NotAllowedError`.
- Keberadaan fallback dan deteksi diam ini adalah indikasi kuat bahwa `<audio>` saja dianggap tidak cukup andal oleh penulis kode lama. Ini bukan bukti bahwa fallback itu berhasil di WhatsApp Android.
- Perintah `.spotifylive` sudah tidak ada di registry aktif V8 (dulu berada di kategori `rich` yang dihapus). Yang tersisa hanya infrastruktur `livecard`, dipakai `plugins/downloader/play2.js`.
- Spike `spikes/spotify-live/` sebelumnya membuktikan: payload AIRich satu pesan valid, pencarian iTunes nyata, kartu render di Chromium, audio nada uji berjalan di Chromium dengan klik asli — tetapi **tidak terverifikasi di bubble WhatsApp**.

## 5. Status klaim

| Klaim | Status |
|---|---|
| AIRich punya field audio | Tidak ada — proto hanya 5 field tanpa media [12][14] |
| HTML mini app jalan di Android | Ya, Android-only [2] |
| Web/Desktop menampilkan kartu HTML | Tidak — hanya teks `label` [2] |
| Remote `<audio src="https://...">` bisa dimuat di kartu | Tidak — remote subresource gagal silent [36] |
| Data URI audio bisa ditanam | Secara statis ya, dengan batas 960 KB [36] |
| `<audio>` terdengar di WhatsApp Android | Tidak terbukti oleh sumber mana pun |
| Play butuh user gesture | Ya [9] |
| Project V8 sudah punya fallback WebAudio | Ya (kode lokal, belum terverifikasi di WA) |

## 6. Rekomendasi praktis

1. Jangan menaruh tombol Play palsu di kartu. Jika belum ada bukti di perangkat, kartu dibuat statis (tanpa `<script>`), lalu audio dikirim sebagai **pesan audio native** lewat `sock.sendMessage(jid, { audio: ... })`.[4]
2. Untuk tampilan bergaya Spotify dengan kontrol nyata, pakai halaman Web Player di browser: HTML5 Audio, event, dan WebSocket bekerja normal di browser, bukan di bubble WA. Kirim URL-nya sebagai pesan teks biasa.
3. Jika tetap ingin mencoba eksperimen audio-di-kartu: pakai sesi uji terpisah, audio original/data URI, jalankan `checkHtmlApp()` sebelum kirim,[36] ketuk Play dengan jari sungguhan di Android, dan periksa apakah ada suara. Jangan pakai sesi produksi.
4. Jangan migrasi ke fork lain hanya untuk `addHtml()`/`createAIRich()` tanpa audit dependency dan persetujuan —Casileys dan Yudzxml adalah fork berbeda; project ini sudah membangun wire format manual lewat `lib/richsend.js`.

Sources:
[2] https://github.com/Yudzxml/Baileys/blob/main/README.md
[4] https://github.com/kyleee-max/casileys/blob/main/README.md
[9] https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play
[12] https://github.com/innovatorssoft/Baileys/blob/64565c95/WAProto/E2E/E2E.proto
[14] https://baileys.wiki/proto-reference/classes/AIRichResponseMessage
[36] https://raw.githubusercontent.com/Yudzxml/Baileys/main/lib/Utils/html-app.js
