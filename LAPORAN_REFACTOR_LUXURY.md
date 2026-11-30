# LAPORAN REFACTOR — LUXURY WHATSAPP BOT

Tanggal: 29 November 2026 (WIB)
Project: `/home/rifai/Downloads/vanxone_V8`
Backup sebelum perubahan: `/home/rifai/Downloads/vanxone_V8_BACKUP_20261129_181850.tar.gz` (488 MB, 51.544 file, tanpa node_modules)
Backup plugin yang dihapus (bisa dikembalikan): `/home/rifai/Downloads/vanxone_V8/.refactor-removed/` (di luar semua path scan loader)

## 1. Kategori yang dihapus
NSFW, Panel, Rich, RPG, Survival, VPS, dan CEK.
Pada awal pengerjaan folder kategori tersebut sudah tidak ada di checkout ini; saya verifikasi lewat audit registri efektif (bukan grep) lalu membersihkan sisa referensinya:
- `lib/categories.json`: 8 alias kategori (`cek`, `nsfw`, `panel`, `rich`, `rpg`, `survival`, `vps`, `linode`) dihapus.
- `plugins/owner/setmenu.js`: kategori `panel`/`nsfw` dibuang dari `POLL_MENU_CATEGORIES`.
- `plugins/info/menuhsn.js`: emoji/kategori `cek`, `panel`, `vps` dan pengecualian mode dibersihkan.
- `plugins/info/benefitowner.js`: klaim "Manajemen VPS & server" dihapus.
- `settings.js`: konfigurasi Pterodactyl (Panel) dan DigitalOcean (VPS) dihapus; SMM dipertahankan.
- `lib/kernel/config.js`: `paircode` tetap dan konfigurasi related dibersihkan.
- `lib/kernel/lib/engine/plugins.js`: `rich`/`rpg` dibuang dari daftar kategori tersembunyi kernel.
- `plugins/downloader/tiktoksc.js`: kategori internal `rich` → `downloader` (plugin downloader tetap aktif).

## 2. Plugin JS / command yang dihapus
Target FUN (12): Cek Gay, Cek Dosa, Cek Paha, Cek Pacar, Cek Kontol, Cek Sange, Cek Setan, Cek Memek, Cek Lesbi, Cek Watak, Cek Komik Ngising, Namagen.
File aslinya sudah terhapus sebelum sesi ini; saya menemukan dan memindahkan 2 varian akhir yang masih terdaftar:
- `plugins/fun/pacarcheck.js` → varian "Cek Pacar" (command `pacarcheck`, `pacaranrate`)
- `plugins/fun/gay.js` → varian "Cek Gay" (command `gay`, `howgay`)
Referensi teks `.cekpacar` di `plugins/fun/gachawaifu.js` dan `gachahusbu.js` juga dibersihkan.

Pendukung kategori yang dihapus (4 file lagi):
- `plugins/owner/ganti-vanxone-rpg.js` (setter thumbnail RPG)
- `lib/kernel/plugins/premium/ewe.js`, `lib/kernel/plugins/premium/ewepaksa.js` (bercategory `rpg`)
- `lib/ext/plugins/e1/rpg/idolku.js` (tidak punya wrapper aktif)

Total 6 file dipindahkan ke `.refactor-removed/`, tidak dihapus permanen.

## 3. Rebranding VanXone → LUXURY
Identitas utama (`settings.js`, `config.js`, `package.json`, `index.js`, banner/console) sudah LUXURY pada awal pengerjaan; saya menyelesaikan sisa teks tampilan pada 61 file:
- caption `*VANXONE - MOVIE*` (14 file search) dan `*VANXONE - MAKER*` (10 file maker) → LUXURY.
- judul kartu/canvas anime kernel (7 file) → LUXURY.
- persona auto-AI (`autoai-persona.js`), `PLAY VANXONE`, teks typing test, PM2 ecosystem name.
- teks promosi/contoh perintah: `.vanxone-ai` → `.luxury` (alias `luxury-ai` ditambahkan), `.vanxoneaivn` → `.aivn`, `.vanxonebanana` → `.bananaedit`, contoh username/NPM/produk, flag `--vanxonemode` → `--luxurymode` (flag lama tetap diterima).
- 17 plugin setter aset owner: deskripsi/usage dan alias LUXURY ditambahkan; nama file aset internal sengaja tidak diganti agar tidak merusak path.
- kernel AI `gemini-vanxone.js`: instruksi tampilan → `luxury-chat`, alias `luxury-chat` ditambahkan, command lama tetap ada.
- `ANALISIS_FITUR.md` diberi catatan sebagai snapshot pra-refactor.

Yang sengaja TIDAK diganti: path file aset (`assets/images/vanxone-*.jpg`), host API pihak ketiga (`api.vanxone.my.id`), alias command lama, dan nama internal modul (`lib/adapter/extmap.js`, `lib/ext/src/*`) — semuanya bukan identitas tampilan dan menggantinya dapat memutus fitur.

## 4. Perbaikan sistem Owner
- `lib/owners.js`: `normalizePhone()` sekarang membuang suffix JID (`@`, `:device`) sebelum mengambil digit. Sebelumnya `6285712563492:41@s.whatsapp.net` ternormalisasi jadi `628571256349241` dan owner gagal dikenali. `config.js` memakai normalisasi yang sama untuk `OWNER_NUMBER`/`OWNER_NUMBERS`.
- `lib/owners.js`: menghapus `if (msg.key.fromMe) return true` dari `resolveOwner()`. fromMe bukan bukti owner (sub-bot/pesan kirim sendiri ikut lolos). Sekarang akses hanya dari nomor/JID owner terdaftar.
- Resolusi LID tetap lewat Baileys `lidMapping` + metadata grup + cache terverifikasi; tidak memakai nama kontak/profil.
- Nomor owner: `settings.js` `global.ownernumber` = `6285712563492`, bisa ditimpa lewat env `OWNER_NUMBER` / `OWNER_NUMBERS` / `OWNERS`. Pertanyaan konfirmasi nomor tidak dijawab (timeout), jadi nomor yang sudah terkonfigurasi dipertahankan.
- `lib/kernel/config.js` getter `global.owners` juga menggabungkan daftar owner ini — konsisten untuk fitur kernel.

## 5. Pairing Code
- `lib/core/bot.js` sudah memanggil `sock.requestPairingCode(phoneNumber)` tanpa kode custom, retry 3x, dan menampilkan kode yang dikembalikan Baileys (diformat 4-4).
- Saya verifikasi di Baileys terpasang `@itsliaaa/baileys@0.5.6`: `requestPairingCode` dibuat di `lib/Socket/socket.js:593` dengan `bytesToCrockford(randomBytes(5))` bila argumen kedua tidak diberikan, lalu `return authState.creds.pairingCode`. Jadi kode acak setiap permintaan.
- `global.paircode = "LUXURYY"` di kernel config diset `''` agar tidak ada kode tetap.

## 6. File yang dimodifikasi (82 file)
### Core/config
- `ANALISIS_FITUR.md`
- `config.js`
- `settings.js`
### lib/ (22 file)
- `lib/categories.json`
- `lib/kernel/config.js`
- `lib/kernel/lib/engine/plugins.js`
- `lib/kernel/lib/services/autoai-persona.js`
- `lib/kernel/plugins/ai/gemini-vanxone.js`
- `lib/kernel/plugins/anime/animedate.js`
- `lib/kernel/plugins/anime/animereco.js`
- `lib/kernel/plugins/anime/animeseason.js`
- `lib/kernel/plugins/anime/animetrailer.js`
- `lib/kernel/plugins/anime/animewall.js`
- `lib/kernel/plugins/anime/anischedule.js`
- `lib/kernel/plugins/anime/character.js`
- `lib/kernel/plugins/download/playvanxone.js`
- `lib/kernel/plugins/download/tiktok.js`
- `lib/kernel/plugins/fun/cepatketik.js`
- `lib/kernel/plugins/search/pinterest2.js`
- `lib/kernel/plugins/search/pinterest3.js`
- `lib/kernel/plugins/search/pinterest.js`
- `lib/kernel/plugins/store/setkirim.js`
- `lib/kernel/plugins/store/tesscript.js`
- `lib/kernel/plugins/user/xp-register.js`
- `lib/owners.js`
### plugins/ (55 file)
- `plugins/ai/ai-vanxone-vortex.js`
- `plugins/ai/o-vanxonebanana.js`
- `plugins/ai/vanxone-ai-nimbus.js`
- `plugins/ai/vanxoneaivn.js`
- `plugins/downloader/tiktoksc.js`
- `plugins/fun/gachahusbu.js`
- `plugins/fun/gachawaifu.js`
- `plugins/group/autoai.js`
- `plugins/info/benefitowner.js`
- `plugins/info/menuhsn.js`
- `plugins/maker/beautifulmeme.js`
- `plugins/maker/fakecallios.js`
- `plugins/maker/fakeigprofile.js`
- `plugins/maker/fakelobbyff.js`
- `plugins/maker/igpost.js`
- `plugins/maker/iqcdark.js`
- `plugins/maker/photoqr.js`
- `plugins/maker/qcwa.js`
- `plugins/maker/systeminfo.js`
- `plugins/maker/timpateks.js`
- `plugins/owner/ganti-vanxone2-nimbus.js`
- `plugins/owner/ganti-vanxone3-nimbus.js`
- `plugins/owner/ganti-vanxone-demote-nimbus.js`
- `plugins/owner/ganti-vanxone-games.js`
- `plugins/owner/ganti-vanxone-goodbye.js`
- `plugins/owner/ganti-vanxone-large-nimbus.js`
- `plugins/owner/ganti-vanxone-levelup-nimbus.js`
- `plugins/owner/gantivanxonemenujpg.js`
- `plugins/owner/ganti-vanxone-mp3-nimbus.js`
- `plugins/owner/ganti-vanxone-mp4-nimbus.js`
- `plugins/owner/ganti-vanxone-nimbus.js`
- `plugins/owner/ganti-vanxone-promote-nimbus.js`
- `plugins/owner/ganti-vanxone-rules.js`
- `plugins/owner/ganti-vanxone-store.js`
- `plugins/owner/ganti-vanxone-v8-nimbus.js`
- `plugins/owner/ganti-vanxone-welcome.js`
- `plugins/owner/ganti-vanxone-winner-nimbus.js`
- `plugins/owner/setmenu.js`
- `plugins/search/dracinema.js`
- `plugins/search/hurawatch_detail.js`
- `plugins/search/hurawatch_home.js`
- `plugins/search/hurawatch_movies.js`
- `plugins/search/hurawatch_search.js`
- `plugins/search/hurawatch_tv.js`
- `plugins/search/moviebox_detail.js`
- `plugins/search/moviebox_filter.js`
- `plugins/search/moviebox_home.js`
- `plugins/search/moviebox_ranking.js`
- `plugins/search/moviebox_search.js`
- `plugins/search/moviebox_stream.js`
- `plugins/search/moviebox_trending.js`
- `plugins/search/stalk-tggroup.js`
- `plugins/search/viu.js`
- `plugins/stalker/npmstalk.js`
- `plugins/tools/cekusername.js`
### lain
- `bin/ecosystem.config.js`
- `tests/refactor-owner.test.js`

## 7. Fitur yang dipertahankan
29 kategori aktif: info, profil, ai, downloader, search, stalker, sticker, image, maker, anime, asupan, audio, video, dokumen, tools, primbon, fun, game, islam, group, channel, store, premium, broadcast, owner, berita, converter, information, other.
Menu FUN tetap 188 plugin (dari 190; hanya 2 varian target yang dipindah). Contoh yang masih aktif: `.gachaistri`, `.gachasuami`, `.pacarku`, `.bacakomik`, `.menu`, `.allmenu`.

## 8. Hasil pengujian
- Syntax: 78 file JS yang berubah (CJS + ESM) lolos `node --check` / `node --input-type=module --check`; 0 error.
- Load plugin di proses baru: 2.956 plugin unik, 7.288 command, 0 gagal dimuat, 0 kategori terhapus, 0 command terlarang.
- `node tests/refactor-owner.test.js`: LOLOS — normalisasi 7 format nomor/JID, owner dikenali, user biasa dan `fromMe` ditolak, LID→PN owner/non-owner benar, command terhapus tidak ada, FUN yang dipertahankan masih ada, gate owner lolos untuk owner dan ditolak untuk user biasa, pairing acak terkonfirmasi.
- Data runtime (`database/`, `data/`): konten identik dengan backup (hanya mtime berubah karena audit me-load plugin); `database/owners.json` dikembalikan persis.
- Tidak ada proses bot yang saya jalankan — sesuai kebiasaan Anda, bot dijalankan sendiri.

## 9. Yang belum bisa diverifikasi / catatan
- Pairing code aktual dan pengiriman command ke WhatsApp nyata memerlukan ponsel; tidak bisa diotomatisasi di sini.
- Perlu RESTART bot agar registry plugin, alias baru, dan global owner terpakai (perubahan file tidak memengaruhi proses yang sudah berjalan).
- Command lama dengan awalan `vanxone-` sengaja dipertahankan sebagai alias kompatibilitas; hapus sendiri jika ingin nama command juga bersih 100%.
- Jika nomor WhatsApp Anda bukan `6285712563492`, set `OWNER_NUMBER=628...` di environment (atau edit `global.ownernumber` di `settings.js`) lalu restart.
