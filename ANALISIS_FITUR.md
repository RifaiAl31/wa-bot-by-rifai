// ANALISIS_FITUR.md — SNAPSHOT SEBELUM REFACTOR LUXURY.
// Dokumen ini dibuat sebelum penghapusan kategori NSFW/Panel/Rich/RPG/Survival/VPS/CEK
// dan sebelum rebranding VanXone → LUXURY. Angka dan daftar command di bawah SUDAH USANG;
// jangan dipakai sebagai sumber daftar menu. Sumber aktif: lib/categories.json + metadata plugin.


Dokumen ini dibuat dengan memindai seluruh file plugin dan metadata perintah di repository. Prefix perintah default: `.` (dapat diubah per chat/grup).

## 1. Ringkasan angka

- File plugin JS: **3868** (dari 37 kategori folder di `plugins/`).
- Plugin dengan metadata perintah terbaca: **3804**.
- Total alias perintah: **8454**; perintah unik: **8031**.
- Perintah yang terdaftar di lebih dari satu plugin: **423** (potensi benturan).

### Jumlah plugin & perintah per kategori

| Kategori | Plugin | Perintah unik | Owner-only | Premium | Admin |
|---|---:|---:|---:|---:|---:|
| tools | 546 | 1233 | 17 | 6 | 3 |
| rpg | 494 | 696 | 8 | 0 | 0 |
| game | 441 | 645 | 0 | 0 | 0 |
| owner | 383 | 1158 | 341 | 0 | 0 |
| ai | 216 | 512 | 0 | 12 | 1 |
| fun | 201 | 420 | 3 | 1 | 2 |
| group | 187 | 514 | 10 | 0 | 95 |
| search | 154 | 368 | 0 | 0 | 0 |
| image | 141 | 275 | 0 | 0 | 0 |
| cek | 136 | 201 | 0 | 2 | 0 |
| downloader | 135 | 246 | 0 | 0 | 0 |
| maker | 128 | 282 | 0 | 0 | 0 |
| sticker | 84 | 200 | 1 | 0 | 0 |
| info | 78 | 212 | 0 | 0 | 1 |
| anime | 72 | 149 | 2 | 0 | 1 |
| store | 72 | 167 | 32 | 0 | 0 |
| rich | 42 | 44 | 0 | 0 | 0 |
| premium | 41 | 77 | 8 | 22 | 0 |
| panel | 32 | 207 | 9 | 0 | 0 |
| stalker | 32 | 84 | 0 | 0 | 0 |
| broadcast | 32 | 78 | 32 | 0 | 0 |
| asupan | 31 | 57 | 0 | 0 | 0 |
| audio | 31 | 44 | 0 | 0 | 0 |
| islam | 26 | 73 | 0 | 0 | 0 |
| profil | 21 | 62 | 1 | 0 | 0 |
| channel | 16 | 34 | 8 | 0 | 0 |
| primbon | 12 | 36 | 0 | 0 | 0 |
| vps | 6 | 22 | 0 | 0 | 0 |
| tanpa-kategori | 6 | 15 | 0 | 0 | 0 |
| nsfw | 2 | 5 | 0 | 1 | 0 |
| berita | 2 | 6 | 0 | 0 | 0 |
| linode | 1 | 13 | 1 | 0 | 0 |
| other | 1 | 1 | 0 | 0 | 0 |
| converter | 1 | 4 | 0 | 0 | 0 |
| information | 1 | 3 | 0 | 0 | 0 |

## 2. Arsitektur & mesin inti

**Rangkuman:** CommonJS + Baileys fork (`@itsliaaa/baileys`), inti di `lib/core/bot.js`. Plugin CJS/ESM dimuat rekursif, dispatch terpusat lewat `handleUpsert`, hook pasif berjalan tiap pesan, ekonomi/mode survival (energi–limit–saldo), UI kartu rich, jembatan kernel ESM, dukungan PM2/VPS. Tidak ada server web panel mandiri; "panel" adalah perintah WhatsApp + klien REST ke panel eksternal.

| Sistem | Penjelasan | File kunci |
|---|---|---|
| Startup & koneksi | `index.js` → `lib/core/bot.js`. Urutan: banner/console → `bootstrap.js` (auto-install dependency) → `ffpath.js` (ffmpeg di PATH) → `quietlog`/`errorlog` → `config.js` + `settings.js` (`global.*`, owner dikunci) → DNS ipv4first + axios timeout 45 dtk → lock `session/.bot.pid` (`singleton.js`, tolak 2 proses agar tidak Bad MAC) → `loadPlugins()` → `startBot()`. `useMultiFileAuthState(session/)`, cek versi Baileys race 8 dtk, pairing code 8 karakter, identitas web saat pairing lalu Android/SMB_ANDROID setelah terdaftar (agar view-once masuk), `markOnlineOnConnect=false`. Saat `open`: scheduler, hook `init`, `voip`, `autojoin`; saat `close`: reconnect; `loggedOut`: exit. | `index.js`, `lib/core/bot.js`, `lib/bootstrap.js`, `config.js`, `settings.js`, `lib/singleton.js`, `lib/scheduler.js` |
| Lapisan kirim pesan | Patch berurutan: `richfix.js` → `thumb.js` → `richui.js` → `fmt.js` → `adapter/send.js`. | `lib/richfix.js`, `lib/richui.js`, `lib/fmt.js`, `lib/adapter/send.js` |
| Loader & dispatch | `walk()` rekursif `plugins/**/*.{js,mjs,cjs}` (abaikan folder dot), `esmload.js` memuat CJS+ESM, wajib ada `run`+`command` ATAU `hook:true` (`passive`/`onParticipants`/`init`). Kategori dirapikan `categories.js`. Plugin port diberi `__ported` (peringkat e1–e9) dan diurutkan belakang; command yang sudah ada tidak menimpa kecuali `override=true`. Command lowercase masuk `Map`; `__file` disimpan non-enumerable untuk `.addfitur`/`.delfitur`; statistik di `global.__vxStats`. `handleUpsert` dipakai bot utama & jadibot. `getBody` mengekstrak teks dari conversation/caption/tombol/list/interactiveResponse. Setelah gate prefix, regis, mode self, ban/mute: ctx lengkap (`sock`, `args`, `text`, `react`, `reply`, `saveSettings`, `reloadPlugins`), cek flag `owner/group/admin/botAdmin`, charge `survival`, catat `cmdstats`/exp, eksekusi lewat `richui.run` + `menuflow.wrap`. Reaksi ⏳ setelah 1,2 dtk, ✅/❌ di akhir; error dicatat & biaya survival direfund. | `lib/core/bot.js`, `lib/esmload.js`, `lib/categories.js`, `lib/richui.js`, `lib/menuflow.js`, `lib/pluginmgr.js`, `lib/cmdstats.js` |
| Plugin saat runtime | `.addfitur` menyimpan kode ke `plugins/.stage`, cek sintaks & bentrok command, backup ke `database/plugin-backup`, lalu reload. Ada `.delfitur`, `.enableplugin`/`.disableplugin`, `.reloadfitur`. | `lib/pluginmgr.js`, `plugins/owner/{addfitur,delfitur,reloadfitur}.js` |
| Prefix, regis & mode | Prefix dasar `config.prefix` (default `.`), bisa multi-prefix & custom per grup lewat `adapter/core.js` + `jstore.js`. `noprefixOwner` membuat owner tidak perlu prefix; mode tanpa prefix menolak kata pertama yang bukan command. `.setprefix`, `.noprfx`, `.regis`/`.daftar` (blokir user belum daftar kecuali command registrasi/verify), `.d-public`/`.d-self`, `settings.json` root untuk mode self/public, bypass grup via `adapter/owner.js`. | `config.js`, `lib/adapter/core.js`, `lib/jstore.js`, `plugins/owner/{prefix,noprfx,regis,d-self,d-public}.js` |
| Owner / admin / premium | Owner = `fromMe` + `global.owner` + `owners.json` dinamis (`.addowner`, `.claimowner`: kode 8 hex dari konsol, 30 menit, sekali pakai, `timingSafeEqual`, maks 5 percobaan/10 menit, dukung JID `@lid`). Premium & grup bypass self di `adapter/owner.js` (`.addprem`, `.addpremgc`, `.sprem`). Flag `admin`/`botAdmin` divalidasi lewat `getGroupInfo()`. Pembatas lain: `bans.json`, `guard.js` (mute), anti-link/badword/antispam, gate `needs.apikeys`. | `lib/owners.js`, `lib/adapter/owner.js`, `lib/guard.js`, `database/owners.json` |
| Cooldown, limit, energi, ekonomi | 3 lapis: (1) cooldown per-plugin (`lib/game.js`, `loader.js` preflight `pack:name:sender`, owner bebas; port umumnya 3–10 dtk); (2) limit (`lib/limit.js`, saldo awal 50, owner/premium bebas, arahkan `.buylimit`); (3) mode survival (`lib/survival.js`): charge otomatis sebelum semua command, biaya per kategori `e`/`c`/`l`, kategori FREE & `ESSENTIAL` gratis, diskon premium 0.5, kondisi tubuh (lapar/haus/energi/HP/pingsan) dihitung malas, refund saat gagal. `.setsurvival`, `warung`, `makan`, `minum`, `tidurlelap`, `rs`, `beg`, `kerja`, `daily`. Ekonomi inti `lib/db.js`: exp ambang `100000*(level+1)`, money/bank, `topUsers`. | `lib/game.js`, `lib/limit.js`, `lib/survival.js`, `lib/db.js`, `plugins/rpg` |
| Hook pasif & event | Plugin `hook:true` dikumpulkan terpisah: `passive(ctx)` tiap pesan (`return true` menghentikan command), `onParticipants(sock, ev)` untuk event anggota, `init(sock)` saat online (idempoten). `system/kernel-hook.js` → `adapter/e9.js` → `kernel/bridge.js` `runPassive` (jawaban game tanpa prefix, AFK, groupGuard, auto-download; pembatas busy>25). `system/hooks-a/b/c/baru.js` untuk engine lama. `group-participants.update` → `groups.js` (groupguard dulu, lalu welcome/leave) + hook. Tiap pesan grup juga lewat `grouptools.observe` (antidelete/autorespon), `handleAntiLink`, `handleBadWord`, `handleAfk`, antispam (8 dtk/6 pesan), `activity.js`. `messages.upsert` hanya notify/append, lewati status@broadcast, simpan pesan untuk `.vv`, dedupe 2000 ID terakhir. | `lib/core/bot.js`, `plugins/system/kernel-hook.js`, `lib/kernel/bridge.js`, `lib/groups.js`, `lib/grouptools.js`, `lib/antispam.js`, `lib/viewonce.js` |
| Arsitektur port e1–e9 & kernel ESM | `core.js` (wrap plugin gaya `handler(m,{sock})`: serialize, extendSock, fetchApi/postApi/getBuffer, addExif, tombol), `e2.js` (hook engine lama), `e3.js` (nimbus), `e4/e7/e8.js`, `e5/e6.js`, `e9.js` (jembatan kernel ESM via dynamic import). `loader.js` = adapter generik `makeAdapter(packName, rank)`; `modreg.js`/`registry.js`/`extmap.js` memetakan modul port; `dbshim.js` menyamakan API database lama. `kernel/bridge.js` membuat "turunan" sock agar helper kernel menempel tanpa mengubah metode vanXone; saldo/exp/level disamakan via `global.__vxGetUser`/`__vxSaveUsers`. `integrity.js` mengunci autojoin hanya Saluran/Grup. | `lib/adapter/{core,loader,e2,e3,e9,modreg,registry,extmap,dbshim}.js`, `lib/kernel/bridge.js` |
| Penyimpanan | Semua persistensi JSON di `database/`: `users.json` (exp/level/money/bank/limit, debounce 2 dtk), `store.js` (debounce 1 dtk + flush saat exit/SIGINT/SIGTERM), `jstore.js` (debounce 1,5 dtk + atomic write `.tmp`→rename). Konfigurasi grup: `groups.json`. Subfolder `cpanel/`, `engine1/`, `vanxone/`, `vanxone2/`, `other/`, `autoreply_media/`, `snippets_media/`, `plugin-backup/`; autentikasi multi-file di `session/`; log di `logs/error.js`. Kernel ESM bisa sqlite dengan fallback JSON. Mode self di `settings.json`. | `lib/db.js`, `lib/store.js`, `lib/jstore.js`, `lib/groups.js`, `database/` |
| Panel, web & VPS | Tidak ada server web panel bawaan. Fitur panel = perintah WA di `plugins/panel/**` (cpanel, belipanel, create/list server, cadmin, rolemanager, setvercel/vercel) dan `plugins/vps/**` (createvps, cekvps, listvps, sisavps, vpskontrol, delvps). `lib/autopanel.js` = klien REST ke panel Pterodactyl eksternal (order, QRIS, polling 8 dtk maks 20 menit, kirim kredensial otomatis, lanjut setelah restart via hook). `http.createServer` lokal hanya untuk relay live (ytlive/pinlive/spotifylive), bukan panel. Deploy: `bin/ecosystem.config.js` PM2 (1 instance, autorestart, restart di 500M, NODE_ENV=production), `bin/clean-session.js`. | `plugins/panel`, `plugins/vps`, `lib/autopanel.js`, `bin/ecosystem.config.js` |

## 3. Game & RPG

Sekitar 947 file di `plugins/game` (452) + `plugins/rpg` (495), tetapi bukan 947 fitur unik: banyak file adapter satu per command dari ±100+ fitur. Tiga lapisan sumber: file "engine-merge" e1–e8 berisi metadata + kode penuh dengan virtual path `lib/ext/plugins/<engine>/...`; file satu-baris via `e9.js` (sering placeholder generik); plugin lokal gaya baru (`wordle.js`, `rpg-core.js`). Mesin bersama: `lib/gamesession.js` (sesi chat+pemain dengan TTL), `lib/adapter/quiz.js` (jawaban tanpa prefix, normalisasi + Levenshtein), `lib/adapter/rpg.js` (status, cooldown, katalog & harga item), `lib/richgame.js` (tombol + fallback teks), `lib/quizdata.js`, `lib/db.js`. Mekanik khas: jawaban bebas divalidasi hook `*_ans.hook.js` (similarity ≥ 0,72); board/card game dipecah keluarga subcommand (`-join`, `-start`, `-hand`, `-board`, `-langkah`, `-draw`, `-vote`, `-top`).

- **Tebak-tebakan & kuis reaktif** — `.tebakgambar`, `.tebakanime`, `.tebaklagu`, `.caklontong`, `.family100`; hook `game-caklontong_ans.hook.js`, `tebakkartun_ans.hook.js`; `lib/adapter/quiz.js`. Satu sesi aktif per chat, jawasan pesan biasa/tanpa prefix, similarity ≥0,72, hadiah XP/uang, timeout hapus sesi.
- **Puzzle kata & logika** — `.wordle`, `.anagram`, `.susunkata`, `.riddle`, `.mastermind`, `.g2048`, `.game-minesweeper`, `.memory_match`, `.hangman`; state per `chat|user` di `lib/gamesession.js`.
- **Kartu, poker & kasino multiplayer** — `.poker`, `.blackjack`, `.bj-hit`/`-stand`, `.ceme-join`, `.gaple-play`, `.uno-card`, `.bonanza`, `.slotui`, `.casino`, `.coinflip`; meja = keluarga file join→start→kartu→hit/stand/draw/call/raise/all-in→stop, taruhan + papan skor sendiri.
- **Board game turn-based** — `.catur` (+ `-board`, `-langkah`, `-timer`, `-top10`), `.dam`, `.othello-hint`, `.ludo-roll`, `.monopoli-beli`, `.ulartangga`, `.tictactoev2`, `.connect4`, `.battleshipmp`, `.quoridormp`; challenge→terima/tolak, giliran, papan teks, remis, timer, riwayat.
- **Social deduction / peran rahasia** — `.mafia` (+ `-role`, `-aksi`, `-vote`), `.undercover-word`/`-vote`, `.werewolf`, `.wwkill`, `.wwprotect`, `.wwsee`; fase malam & voting siang, kemenangan dihitung dari peran hidup.
- **Arcade & mini-game interaktif** — `.allgame`, `.vanxonegames`, `.dino`, `.flappy`, `.snake`, `.tetris`, `.pac_man`, `.breakout`, `.mortal_kombat`, `.supermario`; kartu HTML/rich + tombol, fallback tombol jadi perintah teks via `lib/richgame.js`.
- **Simulasi karier/RPG role** — bajaklaut, esport, mafiakota (game) serta koboy, ninja, tycoon, zombie (rpg); alur daftar→peran→skill→pindah/kota→kerja/raid/daily→harta/top, masing-masing ekonomi & leaderboard sendiri (~120 file adapter).
- **RPG inti: status, inventory, economy** — `.rpg`, `.rpg-me`, `.inventory`, `.bank`, `.buy`, `.sellall`, `.rpg-claim`, `.rpg-leaderboard`; health/stamina/exp/uang/diamond, item & peti common→legendary, cooldown terpusat (claim 24 jam, hunt/mining 5 mnt, dungeon 10 mnt, dagang 20 mnt).
- **Combat PvE/PvP & progression** — `.duel`, `.arena`, `.boss`, `.bossbattle`, `.menara`, `.finaltrial`, `.invasion`, `.skilltree`, `.prestige`, `.reincarnate`, `.element`, `.buff`, `.death`, `.revive`; prestige/reincarnate = reset progres untuk hadiah permanen.
- **Gathering, produksi & crafting** — `.mine`, `.woodcut`, `.fish`, `.farm`, `.garden`, `.mulung`, `.forage`, `.expedition`, `.cook`, `.craft`, `.blacksmith`, `.alchemy`, `.enchant`, `.recycle`; loop resource→craft→equip.
- **Gacha & koleksi** — `.gacha`, `.summon`, `.collect`, `.codex`, `.codexitem`, `.loot`, `.treasure`, `.gachapet`, `.pet`, `.breeding`, `.mount`, `.spirit`, `.hero`; rarity common→legendary, duplikat jadi material.
- **Clan, guild & perang antarclan** — ~68 file: `.clan-create`, `.clanjoin`, `.clanpromote`, `.clanbank`, `.clanceckin`, `.clanwar`, `.clanraid`, `.clanboss`, `.clanleaderboard`, `.clan-tournament`; struktur leader–officer–member, bank bersama, check-in, misi, logo.
- **Sosial, pasangan & roleplay** — `.marry`, `.couple-card`, `.couple-date`, `.couple-level`, `.couple-tabungan`, `.couple-selingkuh`, `.couple-top`, `.divorce`, `.pasanganku`, `.idolku`, `.roleplay`, `.narrator`.
- **Leaderboard, harian & event** — `.top`, `.rpgtop`, `.rpg-lbmingguan`, `.daily`, `.dailybox`, `.hourly`, `.airdrop`, `.redeemcode`, `.medal`, `.pencapaian`, `.worldevent`, `.season`; dashboard HTML.
- **Database info game (bukan dimainkan)** — ~61 command lookup: `.gens-characters`, `.gens-weapons`, `.genshinprofile`, `.hsr-karakter`, `.ml-hero`, `.ff-senjata`, `.val-agent`, `.wuwa-resonator`, `.zzz-agent`, `.mc-item`.
- **Ekonomi, judi ringan & transfer** — `.balance`, `.deposit`, `.withdraw`, `.transfer`, `.work`, `.hourly`, `.bunga`, `.taruhdadu`, `.lotre`, `.judibola`, `.saham`, `.taxy`, `.trade`, `.marketplace`, `.sawer`; parser angka `5k/2jt/all` dari `lib/game.js`.

## 4. Administrasi, grup, toko, panel & premium

- **Administrasi & mode bot (owner)** — `.mode public|self|md|store`, `.setdelay`, `.maintenance`, `.botafk`, `.onlyowner`/`.onlyadmin`/`.onlygc`/`.onlypc`, `.blacklistgc`/`.whitelistgc`, `.prefix add !`, `.setppbot`, `.setbio`, `.setversi` — `plugins/owner/{mode,d-public,d-self,botmode,maintenance,prefix-vanxone}.js`, `lib/adapter/owner.js`.
- **Manajemen plugin, file & aset** — `.addfitur`, `.delfitur`, `.enableplugin`/`.disableplugin`, `.reloadfitur`, `.addjpg`/`.addmp3`/`.addmp4`, `.ganti-vx*` (≥40 file), `.getfile`/`.cat`, `.eval`/`.exec`, `.github`, `.updatescript`; backup sebelum hapus.
- **Monitoring, backup & kontrol proses** — `.backupsc`, `.savedb`/`.backupdb`, `.healthcheck`, `.systemstats`, `.errorlog`/`.errfitur`, `.pluginlog`, `.cekschedule`/`.startschedule`, `.restart`, `.stop`, `.integritest`, `.resetstats`.
- **User, premium, owner & sewa** — `.addprem`, `.addpremall`, `.addpremgc`, `.setprem`, `.premlist`, `.addowner`, `.listowner`, `.addvip`, `.ban`/`.unban`, `.bankategori`, `.sewaadd`/`.sewalist`/`.renewsewa`, `.checksewa`, `.trial`, `.akses`; `lib/adapter/sewa.js`.
- **Ekonomi: koin, saldo, energi, limit** — `.addkoin`/`.delkoin`/`.setkoin`, `.addexp`, `.addlevel`, `.addenergi`/`.delenergi`, `.addlimit`/`.addlimitall`, `.tambahsaldo`/`.kurangisaldo`, `.sistemenergi`, `.capenergi`/`.capfree`/`.capprem`, `.notiflimit`.
- **Moderasi grup: anti-*** — `.antilink on`, `.addantilink`, `.antilinkkick`, `.antibadword`/`.addtoxic`, `.antijudol`, `.antiphising`, `.antikudeta`, `.antifake`, `.antispam`, `.slowmode`, `.captcha`, `.groupsecurity`, `.guard`, hook `anti-unadmin.hook.js`; `lib/{antilink,antispam,groupguard,guard}.js`.
- **Administrasi grup** — `.promote`/`.demote`, `.kick`/`.kickall`/`.kickinaktif`, `.accreq`/`.joinreq`, `.warn`/`.unwarn`/`.cekwarn`, `.mute`/`.mutemember`, `.close`/`.open`, `.setname`/`.setdesc`/`.setppgc`/`.resetrules`, `.hidetag`/`.tagall`, `.linkgc`/`.revoke`, `.groupstats`.
- **Interaksi komunitas** — `.welcome`/`.setwelcome`, `.goodbye`, `.mulaiabsen`/`.absen`/`.cekabsen`, `.intro`, `.giveaway`/`.undi`, `.siapa`, `.topchat`/`.tam`/`.groupsummary`, `.notifsholat`/`.notifmakan`, `.autoreply`/`.autoai`; `lib/{absen,activity}.js`.
- **Broadcast & JPM** — `.jpm`, `.jpmbasic`, `.jpmalbum`, `.jpmht`, `.jpmch`, `.jpmupdate`, `.autojpm`/`.stopautojpm`, `.autoswgc`, `.pushkontak`, `.setdelayjpm`, `.blacklistjpm`, `.pilihgc`, `.bc`/`.bcgc`/`.bcpc`, `.jpmslide`, `.schedulebroadcast`; `lib/gcselect.js`.
- **Toko, autoorder & pembayaran** — `.produk`/`.addproduk`, `.addstok`, `.liststok`, `.beliproduk`, `.autobeli`, `.order`/`.confirmorder`/`.proses`/`.done`, `.payment`, `.bayarqris`/`.topup`, `.myorder`, `.nokos`/`.cekotp`/`.releasenokos`, `.omset`/`.rekap`, `.strukpdf`, `.simulatepay`; `lib/{autoorder,autopay,aonokos}.js`.
- **Panel Pterodactyl & VPS** — 5 versi (v1–v5): `.cpanel`, `.mypanel`, `.belipanel`, `.cadmin`/`.deladmin`/`.listadmin`, `.createvps`, `.listserver`/`.delserver`/`.serverinfo`, `.addseller`/`.gcseller`, `.rolemanager`, `.setpanel`, `.installtema*`/`.uninstalltema` via SSH, `.setvercel`/`.vercel`, `.jedacreate`, `.autodelete`; `lib/autopanel.js`, `lib/adapter/e7.js`.
- **Premium & jadibot** — `.jadibot`/`.stopjadibot`/`.bataljadibot`/`.jadibotcode`/`.jadibotqr`, `.trial`, `.pkproduk`/`.pkorder`/`.pkdeposit`, `.netflixprem`/`.nf-gen`, `.gpt2image`, `.talkingphoto`, `.ytsummarize`, preset Alight Motion & converter HD; `plugins/premium`, `plugins/owner/jadibotplan.js`.
- **Stalker** — 32 plugin: profil/target Instagram, TikTok, Free Fire, Mobile Legends, dll. (`plugins/stalker`).

## 5. Konten, AI, media & hiburan

Sumber eksternal dominan: `api.kyzzz.xyz` lewat `global.fetchApi('kyzz')`, `api-faa.my.id`, `api.neoxr.eu` / `api.nexray.*`, `api.cuki.biz.id`, `api.jikan.moe`, telegra.ph, upload `uguu.se`/`catbox.moe`, serta ffmpeg + `@napi-rs/canvas` untuk olah media lokal.

- **AI — chat & agen** — `.gemini`, `.gpt5`, `.claude`, `.deepseek`, `.kimi`, `.copilot`, `.sakana`, `.venice`, `.termai-chat` (alias gpt3/deepseek-r1/bard via `api-faa.my.id`), `.aileaderboard` (LMArena), `.addai`; juga Qwen3, Grok, Mistral, Blackbox, Dola, Zai, Shizuku, Simi, Robin. Path: `plugins/ai/{gemini,termai-chat,sakana,kimi}.js`.
- **AI — gambar/video/musik/utilitas** — `.text2img`, `.arta`, `.aicard`, `.sora2`, `.aivideo`, `.img2video`, `.sunomusic` (`api.nexray.eu.cc/ai/suno`), `.termai-elevenlabs`, `.voiceclone`, `.text2speech`, `.summarize`, `.humanize`, `.turnitin`, `.promptgen`; filter `.to*` (~60 command: `.toghibli`, `.tomanga`, `.tocilik`, `.tofigure`, `.tohijab`) via `api-faa.my.id/faa/editfoto`.
- **Downloader** — YouTube/YT Music (`.ytdl`, `.ytmp3`, `.ytmp4`, `.ytsave`), TikTok (`.tiktokdl`, `.ttmp3`, `.ttslide`), Instagram/Threads (`.igdl`, `.reelsvideo`, `.threaddl`), Facebook/X (`.facebookdl`, `.ssstweet`), Spotify/Apple Music/SoundCloud, Pinterest, Bilibili/Douyin/CapCut/RedNote/Shopee, host file Terabox/Mediafire/Drive/Sfile, APK & preset AM, all-in-one `.aio`/`.mediadl`/`.omnify`; `lib/ext/src/scraper/*`, `api tikwm.com`.
- **Search** — `.google`, `.bingimage`, `.yts`, `.searchthatsong`, `.lirik`, `.film`/`.moviebox_*`, `.dracinema`, `.komiku`, `.apkpure`/`.gsmarena`, `.pin`, `.tiktoks`, `.whatanime` (trace.moe), quran/loker/resep/wallpaper/wiki; `api.neoxr.eu`, `api.cuki.biz.id`, `api.jikan.moe`.
- **Image** — generator kartu/fake identitas (`.fakeigstory`, `.fakeml`, `.fakeijazah`, `.ektp`, `.boardingpass`, `.musiccard`), quote/poster, cecan; editor lokal `.imgfx` (26 subcommand: blur, pixelate, sepia, sharpen, glitch, vignette, polaroid, border), `.imgfx2` (sensor/exif), `.imgtools` (ratio, splitgrid, palette, ascii), `.imgplus` (hd, scan, pasfoto, removebg, watermark), `.colorkit`, `.designkit`.
- **Sticker** — ekstrem brat (`.brat`, `.bratanime*`, `.bratvid`, `.bratfilter`), pack WA native (`.stickerpack`, `.albumpack`, `.tostickerpack`), konversi Telegram/Line/Stickerly (`.telestick`, `.linesticker`), `.attp`, `.smeme`, `.swm`/`.slock`/`.anticolong`, `.emojimix`; `brat.siputzx.my.id`, `@napi-rs/canvas`.
- **Maker / hoka & text-art** — `.fakecallandro`/`.fakecallios`, `.iqcmaker`/`.qcwa`/`.fakett`, `.fakeff`/`.fakebca`/`.fakedana`, `.fakegroup`/`.maker-fakestory`, `.sertifikatnasa`/`.sertifikatcinta`, `.logo-3d`/`.logo-gold`/`.neonglitch`, `.cc1`–`.cc3`/`.cinematic`, `.web2apk`.
- **Audio** — efek ffmpeg (`.bass`, `.nightcore`, `.echo`, `.reverb`, `.pitch`, `.robot`, `.tupai`, `.audiofx`), konversi `.audioconv`, visualisasi `.audioviz` (waveform, spektrum, audiogram, denoise), TTS karakter `.ttsgoku`, `.ttselon`, `.holotts`.
- **Video** — 3 file / 22 subcommand: `vidfx.js` (`.vreverse`, `.vmute`, `.vtrim`, `.vgif`, `.vcaption`, `.vsquare`, `.vfade`, `.vinfo`), `vidplus.js` (`.vsplit` 30 dtk untuk Status WA, `.vwm`), `vidplus2.js` (`.vspeed`, `.vcompress`, `.vsheet`). ffmpeg libx264/AAC; batas input ~180 dtk.
- **Fun** — `.hilo`, `.tebak`, `.sudoku`, `.roulette`, `.werewolf`, `.menfess`/`.confess`/`.samaranmenfess`, `.roast`, `.cekgay`, `.quotesbucin`, `.pantun`, `.gombalan`, `.gachasuami`, `.animequotes`; sumber teks telegra.ph (65 referensi).
- **Anime** — `.anilist`, `.anischedule`, `.topanime`, `.kusonime`, `.otakudesu-*`, `.komikindo-*`, `.waifu`, `.tracemoe`; Jikan API, waifu.pics, kusonime.com, konachan/yande.
- **Asupan** — `.asupan`, `.cecanindo`/`.cecanjepang`/`.cecankorea`, `.blackpink`, `.santuy`, `.tiktokgirl` via `api.kyzzz.xyz/api/asupan|cecan`.
- **NSFW** — 2 file: `.oppai`/`.oppaianimee` (cooldown 8 dtk) dan `.randomhentai` (premium) dari `api.vreden.my.id` + `api.waifu.pics`; filter `.ainsfw` juga ada di AI.
- **Converter** — `.tokvid`/`.imagetovideo` menggabungkan foto + audio jadi MP4 via ffmpeg.
- **Berita** — `.ffnews`, `.mlbbnews` dari `api.nexray.eu.cc/berita/*`; berita umum `.berita`, `.detik`, `.liputan6`, googlenews.
- **Info** — `.menu`/`.help`, `.botinfo`, `.runtime`, `.system`, `.ping`, `.totalfitur`, `.topcmd`, `.donasi`, `.benefitpremium`; info game/olahraga `.hok`, `.buildml`, `.jadwalbola`, `.livescore`; umum `.harilibur`, `.cuacaall`, `.nasaname`, `.matilampu`, gempa BMKG.

## 6. Utilitas & sistem pasif

- **Teks & encoding** — `.balik`, `.casing`, `.morse`, `.base64`, `.text2biner`, `.ascii`, `.fliptext`, `.fancy`, `.hash`, `.password`, `.enc`/`.dec`, `.translate`/`.t`, `.tts`; helper `lib/textfx.js`, `lib/fmt.js`.
- **Hitung & matematika** — `.calc`, `.pythagoras`, `.matriks`, `.bmi`, `.ipk`, `.zakat`, `.cicilan`, `.diskon`, `.pph21`, `.lembur`, `.umur`, `.selisih`, `.hitungmundur`; rumus di `lib/data/rumus.js`.
- **Konversi & satuan** — `.konversi`, `.terbilang`, `.takaran`, `.hijri`, `.epoch`, `.roman`; data `lib/data/{unsur,negara,indonesia}.js`.
- **QR, barcode & scan** — `.qrcode`, `.qrpro` (qr/qrwifi/qrwa), `.txt2qr`, `.readqr`, `.barcode`; encoder QR murni JS di `lib/qr.js` (juga dipakai QRIS lokal `lib/autoorder.js`).
- **OCR & olah gambar** — `.ocr`, `.img2teks`, `.ascii`, `.removebg`, `.compress`, `.resize`, `.hd`, `.blur`, `.img2pdf`/`.pdf2img`; `lib/imgops.js`, `lib/canvasfont.js`, `lib/inkart.js`.
- **Cuaca, waktu & info umum** — `.cuaca`, `.weather2`, `.gempa`, `.jam`, `.worldclock`, `.harilibur`, `.ipwho`, `.myip`, `.speedtest`, `.trackip`, `.cekresispx`; `lib/weather.js` (Open-Meteo gratis, cache 10 menit).
- **Info & statistik bot** — `.menu`, `.botinfo`, `.ping`, `.runtime`, `.dashboard`, `.totalfitur`, `.topcmd`, `.cmd`, `.faq`; `lib/cmdstats.js`, `lib/categories.js`.
- **Cek-cekan** — ±130 plugin `.cekganteng`, `.cekcantik`, `.cekiq`, `.cekhoki`, `.cekjodoh`, `.ceksisaumur`, `.cekbahagia`; persentase acak + mention, tanpa DB permanen.
- **Islam** — `.asmaulhusna`, `.ayat`, `.surah`, `.tafsir`, `.zikir`, `.sholawat`, `.niatsholat`, `.murotal`, `.kisahnabi`, `.ramadhan2027`; pasif `.autosahur` (03:00).
- **Primbon** — `.artinama`, `.ramalanjodoh`, `.tafsirmimpi`, `.nomerhoki`, `.potensipenyakit`, `.rejekihokiweton`, `.kecocokannama`, `.zodiak`.
- **Profil & akun** — `.daftar`, `.level`, `.cekenergi`, `.limit`, `.premiumshop`, `.referal`, `.setbirthday`, `.usercard`, `.cekvip`; `lib/db.js`, `lib/limit.js`, `lib/badge.js`, `lib/ultah.js`.
- **Saluran WhatsApp** — `.setch`, `.chinfo`, `.chcreate`, `.stalkch`, `.swch`, `.chfollow`, `.chmute`, `.votech`; `lib/channels.js`, `lib/channelstatus.js` (status warna/teks/gambar/video/audio via `sendNewsletterStatus`).
- **Pasif: keamanan pesan** — `antilink.js` (mode wa/all, hapus + peringatan, kick setelah 3 warn), `antispam.js` (jendela 8 dtk, 6 pesan, cooldown 60 dtk), `guard.js` (AFK balas otomatis, badword, ban, mute); state `afk.json`, `antispam.json`, `bans.json`, `warns.json`.
- **Pasif: penjaga grup** — `groupguard.js` + `groupguard.json`: anti-kudeta (batalkan promote/demote/remove oleh bukan pembuat/owner/trust), antifake (kick prefix negara di luar default `62`), buka/tutup grup otomatis jam Asia/Jakarta (tick 20 dtk).
- **Pasif: absen, aktivitas & grouptools** — `absen.js` (start/mark/end, cegah duplikat), `activity.js` (hitung pesan per anggota), `grouptools.js` (catatan ≤100/grup, auto-respon ≤50/grup, antidelete kirim ulang pesan terhapus).
- **Pasif: view-once & pesan tersimpan** — `lib/viewonce.js` menangkap media sekali-lihat, cache TTL 6 jam (maks 40 MB/file, 160 MB total), dipakai `getMessage()` agar bisa dikirim ulang; `.vv`, `.setvvcmd`.
- **Pasif: reminder & jadwal** — `lib/scheduler.js` + `reminders.json`: `1d/2h/30m/15s`, maks 30 hari & 20 pengingat/user, tick 10 dtk, retry 30 dtk; `.ingatkan`, `.cekschedule`, `.startschedule`, notif makan/sholat/tidur/buka-tutup grup.
- **Pasif: autojoin & hook** — `autojoin.js` + `autojoin-extra.js` (sekali per instalasi gabung Saluran & grup undangan, retry saat reconnect), hook `hook:true` (`passive`/`onParticipants`/`init`) untuk welcome/goodbye, anti-tagall, jawaban game tanpa prefix; `integrity.js` mengunci autojoin hanya Saluran/Grup.
- **Pasif: auto order & pembayaran** — `lib/autoorder.js` (klien AutoOrder v2 + QRIS lokal), `lib/autopay.js` (tagihan QRIS, polling 3 dtk, fulfil order/topup/premium, resume setelah restart), `lib/autopanel.js` (polling 8 dtk maks 20 mnt), `lib/aonokos.js` (jual produk, cek order 3 dtk).
- **Database/state** — `store.js`/`jstore.js` mengelola ~30 file JSON: `users.json`, `afk.json`, `antispam.json`, `groupguard.json`, `grouptools.json`, `absen.json`, `activity.json`, `reminders.json`, `jadwal.json`, `ultah.json`, `rules.json`, `warns.json`, `bans.json`, `cmdstats.json`, `channels.json`, `autopay.json`, `autopanel.json`, `aonokos.json`, `notes.json`, `todo.json`, `habit.json`, `hutang.json`, `wishlist.json`, `uang.json`, `shop.json`, `prefix.json`, `badge.json`, `uimode.json`, `uitheme.json`, `groups.json`.

## 7. Catatan penting

- **Jumlah fitur ≠ jumlah file.** 3868 file plugin sebagian besar adalah adapter satu-baris; fitur unik jauh lebih sedikit daripada jumlah file, meski total alias perintah mencapai 8031.
- **423 perintah ganda** (lihat bagian 9) berisiko benturan saat dispatch; prioritas ditentukan urutan `__ported` dan flag `override`.
- **Ketergantungan eksternal tinggi**: sebagian besar AI, downloader, search, asupan, dan maker bergantung API pihak ketiga + API key (`global.apiKeys`); plugin port dengan `needs.apikeys` akan menolak dengan pesan khusus bila key kosong.
- **Pembatas akses berlapis**: owner/admin/botAdmin, premium, regis, ban/mute, mode public/self, cooldown, limit, energi/saldo survival, dan gate API key.
- **Keamanan**: owner dinamis memakai kode klaim sekali pakai + `timingSafeEqual`; pesan sekali-lihat sengaja disimpan untuk `.vv` (bukan bypass, melainkan cache pesan yang diterima bot); integritas autojoin dikunci.

## 8. Katalog perintah lengkap per kategori


### tools — 546 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.8upload` | Fitur 8upload (dari vanXone-pack) | `plugins/tools/tools-8upload.js` |
| `.a2ui-demo` | Demo widget interaktif A2UI (card, checkbox, form, button) | `plugins/tools/a2uidemo.js` |
| `.a2uidemo` | Demo widget interaktif A2UI (card, checkbox, form, button) | `plugins/tools/a2uidemo.js` |
| `.acak` | Angka acak (.acak 1 100) atau UUID (.uuid) | `plugins/tools/acak.js` |
| `.acakan` | Roda keputusan, undi pemenang, bagi tim, dan urutan acak | `plugins/tools/acakan.js` |
| `.acakurutan` | Bagi nama jadi tim acak, atau acak urutan giliran | `plugins/tools/tim.js` |
| `.aceimg` | Fitur aceimg | `plugins/tools/aceimg.js` |
| `.ad` | Memunculkan isi pesan asli (teks/gambar/video/sticker) yang sudah dihapus, diambil dari pesan orang yang me-reply pesan tersebut | `plugins/tools/antide.js` |
| `.addchid2` | Varian broadcast ke channel dari × - vanXone </>. | `plugins/tools/upch2.js` |
| `.addsong` | Gabungkan gambar + audio menjadi video (gambar diam + lagu) | `plugins/tools/addsong.js` |
| `.afk` | Tandai dirimu sedang AFK | `plugins/tools/afk.js` |
| `.afterread` | Mengirim pesan teks yang akan hancur beberapa detik setelah dibaca | `plugins/tools/afterread.js` |
| `.age` | Hitung umur dari tanggal lahir | `plugins/tools/umur.js` |
| `.agent` | Fitur agent (dari vanXone-pack) | `plugins/tools/aiagent.js` |
| `.ai` | Tanya AI (gratis tanpa API key, atau pakai key sendiri) | `plugins/tools/ai.js` |
| `.aiagent` | Fitur agent (dari vanXone-pack) | `plugins/tools/aiagent.js` |
| `.aidetect` | Fitur aidetect | `plugins/tools/aidetect.js` |
| `.aidetector` | Mengecek persentase teks AI menggunakan Grammarly AI Detector | `plugins/tools/grammary.js` |
| `.aihyper` | Fitur aihyper (dari vanXone-pack) | `plugins/tools/ai-hyper.js` |
| `.aiimg` | Fitur aiimg (dari vanXone-pack) | `plugins/tools/ai-text2img.js` |
| `.aipaimon` | Fitur paimon (dari vanXone-pack) | `plugins/tools/aipaimon.js` |
| `.air` | Kesehatan: bmi, kebutuhan air, tdee, zona detak jantung, jam tidur ideal | `plugins/tools/kesehatan.js` |
| `.airminum` | Kebutuhan air minum, berat badan ideal, zona detak jantung | `plugins/tools/sehat.js` |
| `.aisticker` | Fitur toai (dari vanXone-pack) | `plugins/tools/toai.js` |
| `.aivid` | Fitur aivid (dari vanXone-pack) | `plugins/tools/ai-text2vid.js` |
| `.akar` | Bilangan prima, tabel perkalian, akar, pangkat, logaritma, trigonometri, derajat-radian | `plugins/tools/mathkit2.js` |
| `.alightmotion-data` | Lihat data project Alight Motion dari link share | `plugins/tools/am-data.js` |
| `.alkiosku` | Fitur alkiosku | `plugins/tools/alkiosku.js` |
| `.alultimate` | Convert document/link to image/video HD (Anti-Buffering) v2 | `plugins/tools/alultimate.js` |
| `.am-data` | Lihat data project Alight Motion dari link share | `plugins/tools/am-data.js` |
| `.ambil` | Simpan teks/catatan cepat: .simpan <kunci> <isi>, .ambil <kunci>, .daftarsimpan, .hapussimpan <kunci> | `plugins/tools/simpan.js` |
| `.ambilsw` | Ambil SW khusus yang mention grup | `plugins/tools/colongsw.js` |
| `.ambilweb` | Fetch dan simpan halaman web | `plugins/tools/fetchweb.js` |
| `.ambulk` | Fitur ambulk (dari vanXone-pack) | `plugins/tools/ambulk.js` |
| `.amprem` | Alight Motion Premium Sender & Verif | `plugins/tools/amprem.js` |
| `.amprem-send` | Alight Motion Premium Sender & Verif | `plugins/tools/amprem.js` |
| `.amprem-verif` | Alight Motion Premium Sender & Verif | `plugins/tools/amprem.js` |
| `.ampverif` | Alias: verifikasi AM (pakai .amprem) | `plugins/tools/amverif.js` |
| `.amremlink` | Alias: kirim link AM (pakai .amprem) | `plugins/tools/amsend.js` |
| `.amsend` | Alias: kirim link AM (pakai .amprem) | `plugins/tools/amsend.js` |
| `.amverif` | Alias: verifikasi AM (pakai .amprem) | `plugins/tools/amverif.js` |
| `.amverify` | Alias: verifikasi AM (pakai .amprem) | `plugins/tools/amverif.js` |
| `.angkakata` | Ubah angka menjadi tulisan kata (terbilang) | `plugins/tools/terbilang.js` |
| `.anr` | Kurangi noise dari audio | `plugins/tools/audionoicereducer.js` |
| `.antam` | Harga emas Antam dan grafik historis | `plugins/tools/emas.js` |
| `.antidana` | Fitur antidana (dari vanXone-pack) | `plugins/tools/tools-antidana.js` |
| `.antide` | Memunculkan isi pesan asli (teks/gambar/video/sticker) yang sudah dihapus, diambil dari pesan orang yang me-reply pesan tersebut | `plugins/tools/antide.js` |
| `.apkdownload` | Fitur web2apk_download | `plugins/tools/web2apk_download.js` |
| `.artimimpitool` | Fitur artimimpitool | `plugins/tools/artimimpi.js` |
| `.ask` | Tanya AI (gratis tanpa API key, atau pakai key sendiri) | `plugins/tools/ai.js` |
| `.audionoicereducer` | Kurangi noise dari audio | `plugins/tools/audionoicereducer.js` |
| `.audiotovn` | Mengubah audio/video menjadi voice note | `plugins/tools/tovn.js` |
| `.axiscek` | Fitur cekaxis | `plugins/tools/cekaxis.js` |
| `.axischeck` | Fitur cekaxis | `plugins/tools/cekaxis.js` |
| `.b64` | Encode / decode Base64 | `plugins/tools/base64.js` |
| `.bagi` | Bagi tagihan rata (opsional pajak & tip %) | `plugins/tools/patungan.js` |
| `.bagiteks` | Imported from × - vanXone </> V4.6 | `plugins/tools/sharetext.js` |
| `.bagitim` | Bagi nama jadi tim acak, atau acak urutan giliran | `plugins/tools/tim.js` |
| `.balik` | Balik urutan huruf teks | `plugins/tools/balik.js` |
| `.baliktext` | Membalik susunan teks | `plugins/tools/fliptext.js` |
| `.bandingharga` | Bandingkan harga per satuan (per 100 gram/ml/pcs) untuk cari yang paling hemat | `plugins/tools/bandingharga.js` |
| `.bandingkan-hp` | Membandingkan dua spesifikasi smartphone dari Carisinyal. | `plugins/tools/bandingkan-hp.js` |
| `.bandingkanhp` | Membandingkan dua spesifikasi smartphone dari Carisinyal. | `plugins/tools/bandingkan-hp.js` |
| `.bangun` | Luas, keliling & volume bangun datar/ruang | `plugins/tools/bangun.js` |
| `.bangunruang` | Luas, keliling & volume bangun datar/ruang | `plugins/tools/bangun.js` |
| `.barcode` | Fitur barcode <teks> | `plugins/tools/barcode.js` |
| `.base64` | Encode / decode Base64 | `plugins/tools/base64.js` |
| `.basis` | Matematika: faktor, FPB-KPK, persen, statistik, basis, kombinasi, fibonacci, kuadrat | `plugins/tools/mathkit.js` |
| `.bbm` | Hitung biaya BBM perjalanan | `plugins/tools/bensin.js` |
| `.beautify` |  | `plugins/tools/beautify.js` |
| `.beautycode` |  | `plugins/tools/beautify.js` |
| `.bensin` | Hitung biaya BBM perjalanan | `plugins/tools/bensin.js` |
| `.bep` | Titik impas usaha: biaya tetap, harga jual/unit, biaya variabel/unit | `plugins/tools/bep.js` |
| `.berapahari` | Hitung berapa hari lagi / sejak sebuah tanggal | `plugins/tools/hitungmundur.js` |
| `.beratideal` | Kebutuhan air minum, berat badan ideal, zona detak jantung | `plugins/tools/sehat.js` |
| `.biayaperjalanan` | Hitung biaya BBM perjalanan | `plugins/tools/bensin.js` |
| `.bin2teks` | Mengubah kode binary menjadi teks | `plugins/tools/debiner.js` |
| `.binary` | Teks ⇄ biner 8-bit (otomatis terdeteksi) | `plugins/tools/biner.js` |
| `.binary2text` | Decode binary menjadi teks | `plugins/tools/dbinary.js` |
| `.binarytotext` |  | `plugins/tools/biner2text.js` |
| `.biner` | Teks ⇄ biner 8-bit (otomatis terdeteksi) | `plugins/tools/biner.js` |
| `.biner2text` | Fitur biner2text <kode biner> | `plugins/tools/biner2text-x.js` |
| `.bintotext` | Mengubah kode binary menjadi teks | `plugins/tools/debiner.js` |
| `.bitly` | Shorten URL dengan Bitly | `plugins/tools/bitly.js` |
| `.blur` | Fitur blur | `plugins/tools/blur.js` |
| `.bmi` | Kesehatan: bmi, kebutuhan air, tdee, zona detak jantung, jam tidur ideal | `plugins/tools/kesehatan.js` |
| `.bmr` | Estimasi kebutuhan kalori harian (BMR & TDEE) | `plugins/tools/kalori.js` |
| `.boldtext` | Teks tebal ala × - vanXone </> 😈💗 (4 style) | `plugins/tools/tebalteks.js` |
| `.bombotp` | Perintah otpbomb | `plugins/tools/tools-otpboom.js` |
| `.botip` | Cek IP publik server bot | `plugins/tools/myip.js` |
| `.breach` | Imported from × - vanXone </> V4.6 | `plugins/tools/breach.js` |
| `.breakeven` | Titik impas usaha: biaya tetap, harga jual/unit, biaya variabel/unit | `plugins/tools/bep.js` |
| `.buatstruk` | Membuat struk belanja simpel (Nama Store, No Telp, Produk, Jumlah, Harga, Tanggal) | `plugins/tools/struk.js` |
| `.buatweb` | Fitur webbuilder | `plugins/tools/webbuilder.js` |
| `.buildweb` | Fitur webbuilder | `plugins/tools/webbuilder.js` |
| `.bulat` | Potong gambar jadi lingkaran (PNG transparan) | `plugins/tools/bulat.js` |
| `.bunga` | Keuangan: target nabung, bunga majemuk, inflasi, BEP, margin, harga jual, dana darurat | `plugins/tools/keuangan2.js` |
| `.bungamajemuk` | Simulasi tabungan/investasi bunga majemuk & target nabung | `plugins/tools/tabungan.js` |
| `.burikjadul` | Ubah foto jadi burik/pecah ala rekaman jadul (downscale-upscale + blur ringan) | `plugins/tools/tojadul.js` |
| `.bursa` | Grafik dan info IHSG terkini | `plugins/tools/ihsg.js` |
| `.bycf_keys` | Fitur bycf_keys | `plugins/tools/bycf_keys.js` |
| `.bycfkeys` | Fitur bycf_keys | `plugins/tools/bycf_keys.js` |
| `.bycfstats` | Fitur cf-stats | `plugins/tools/cf-stats.js` |
| `.bypas-sfl` | Fitur bypas-sfl | `plugins/tools/bypas-sfl.js` |
| `.bypass` | Fitur bypass <url> | `plugins/tools/bypass.js` |
| `.bypass2` | Fitur bypass2 <url> | `plugins/tools/bypass2.js` |
| `.bypasslist` | List shortlink yang bisa di-bypass | `plugins/tools/suppbypass.js` |
| `.bypasssfl` | Fitur sfl <url> | `plugins/tools/sfl.js` |
| `.bypassturnstile` | Fitur cfturnstile | `plugins/tools/cfturnstile.js` |
| `.bypasswaf` | Fitur cfwaf | `plugins/tools/cfwaf.js` |
| `.bytes` | Konversi satuan data & hitung lama unduh (ukuran + kecepatan Mbps) | `plugins/tools/ukuranfile.js` |
| `.caesar` | Ubah teks: hex, rot13, caesar cipher, URL encode/decode | `plugins/tools/encoders.js` |
| `.calc` | Fitur calc <ekspresi> | `plugins/tools/calc-x.js` |
| `.calchtml` | Kalkulator Interaktif berbasis HTML Widget | `plugins/tools/ichigocalc.js` |
| `.calcpf` |  | `plugins/tools/primeff.js` |
| `.carbon` | Membuat gambar kode dengan tampilan carbon style | `plugins/tools/carbon.js` |
| `.carboncode` | Membuat gambar kode dengan tampilan carbon style | `plugins/tools/carbon.js` |
| `.carbonify` | Membuat gambar kode dengan tampilan carbon style | `plugins/tools/carbon.js` |
| `.cardgen` | Membuat data dummy nomor kartu kredit (Visa, MasterCard, JCB, Amex) | `plugins/tools/gencard.js` |
| `.caribug` | Cari bug di kode pemrograman | `plugins/tools/caribug.js` |
| `.carifont` | Cari dan download font dari DaFont | `plugins/tools/dafont.js` |
| `.cariloker` | Fitur cariloker <keyword> | `plugins/tools/cariloker.js` |
| `.case2plugin` | Convert format switch-case ke format plugin Baileys | `plugins/tools/casetoplugin.js` |
| `.caseconvert` | Convert format switch-case ke format plugin Baileys | `plugins/tools/casetoplugin.js` |
| `.casetoplugin` | Convert format switch-case ke format plugin Baileys | `plugins/tools/casetoplugin.js` |
| `.casing` | Ubah huruf: upper/lower/title/kalimat/camel/snake/kebab/swap | `plugins/tools/casing.js` |
| `.catat` | Catatan pribadi | `plugins/tools/note.js` |
| `.catatuang` | Pencatat keuangan pribadi: pemasukan, pengeluaran, ringkasan bulanan | `plugins/tools/uang.js` |
| `.catbox` | Fitur catbox | `plugins/tools/catbox.js` |
| `.catboxmoe` | Fitur catbox | `plugins/tools/catbox.js` |
| `.ccalc` | Kalkulator Interaktif berbasis HTML Widget | `plugins/tools/ichigocalc.js` |
| `.ccgen` | Membuat data dummy nomor kartu kredit (Visa, MasterCard, JCB, Amex) | `plugins/tools/gencard.js` |
| `.ccheck` | Cek apakah bot bisa posting di channel | `plugins/tools/cscheck.js` |
| `.cdn` |  | `plugins/tools/upgh.js` |
| `.cekaxis` | Fitur cekaxis | `plugins/tools/cekaxis.js` |
| `.cekban` | Cek status banned nomor WhatsApp | `plugins/tools/checkban.js` |
| `.cekbanwa` | Fitur checkban <nomor> | `plugins/tools/checkban-x.js` |
| `.cekbio` | Fitur cekbio <nomor> | `plugins/tools/cekbio.js` |
| `.cekbiofile` | Fitur cekbiofile <reply file> | `plugins/tools/cekbiofile.js` |
| `.cekdana` | Cek Nama Pengguna Dana | `plugins/tools/ceknamadana.js` |
| `.cekfile` | Fitur cekfile | `plugins/tools/filetools.js` |
| `.cekhari` | Cek hari & pasaran Jawa dari sebuah tanggal | `plugins/tools/hari.js` |
| `.cekhost` | Imported from × - vanXone </> V4.6 | `plugins/tools/cekhost.js` |
| `.cekhosting` | Fitur cekhosting <domain> | `plugins/tools/cekhosting.js` |
| `.cekid` | Fitur cekid <link> | `plugins/tools/cekid.js` |
| `.cekjaringan` |  | `plugins/tools/waping.js` |
| `.cekkartu3` | Fitur cekkartutri | `plugins/tools/cekkartutri.js` |
| `.cekkartutri` | Fitur cekkartutri | `plugins/tools/cekkartutri.js` |
| `.ceklink` | Fitur urlscan | `plugins/tools/urlscan.js` |
| `.cekmail` | Fitur cekmail <email> | `plugins/tools/cekmail.js` |
| `.ceknamadana` | Cek Nama Pengguna Dana | `plugins/tools/ceknamadana.js` |
| `.ceknik` | Parse dan validasi NIK KTP | `plugins/tools/nikparser.js` |
| `.cekoperator` | Fitur cekoperator | `plugins/tools/cekoperator.js` |
| `.cekpass` | Nilai kekuatan kata sandi (diproses lokal, tidak disimpan) | `plugins/tools/cekpass.js` |
| `.cekphising` |  | `plugins/tools/cekphising.js` |
| `.cekpixel` | Fitur cekpixel | `plugins/tools/cekpixel.js` |
| `.cekplat` | Fitur cekplat | `plugins/tools/cekplat.js` |
| `.cekrek` | Imported from × - vanXone </> V4.6 | `plugins/tools/cekrek.js` |
| `.cekrekening` | Imported from × - vanXone </> V4.6 | `plugins/tools/cekrek.js` |
| `.cekrep` | Beri +1 reputasi ke teman (1x sehari) dan lihat peringkat reputasi | `plugins/tools/rep.js` |
| `.cekresispx` | Fitur cekresispx | `plugins/tools/cekresispx.js` |
| `.ceksmm` | Cek status pengerjaan order Suntik Sosmed (SMM) | `plugins/tools/smmstatus.js` |
| `.cektri` | Fitur cekkartutri | `plugins/tools/cekkartutri.js` |
| `.cektri2` | Fitur cektri2 | `plugins/tools/cektri.js` |
| `.cekusername` | Cek ketersediaan username WhatsApp | `plugins/tools/cekusername.js` |
| `.cekvideo` | Fitur cekvideo | `plugins/tools/cekvideo.js` |
| `.cekwa` | Fitur cekwa @tag / reply | `plugins/tools/cekwa-x.js` |
| `.cekxl` | Cek informasi paket dan kuota nomor XL/Axis secara detail | `plugins/tools/cekxl.js` |
| `.cerita` | Cari dan baca dongeng dari 1000dongeng.com | `plugins/tools/dongeng.js` |
| `.cf-session` | Fitur cf-session | `plugins/tools/cf-session.js` |
| `.cf-source` | Fitur cf-source | `plugins/tools/cf-source.js` |
| `.cf-stats` | Fitur cf-stats | `plugins/tools/cf-stats.js` |
| `.cfcookies` | Fitur cf-session | `plugins/tools/cf-session.js` |
| `.cfsession` | Fitur cf-session | `plugins/tools/cf-session.js` |
| `.cfsource` | Fitur cf-source | `plugins/tools/cf-source.js` |
| `.cfstats` | Fitur cf-stats | `plugins/tools/cf-stats.js` |
| `.cfturnstile` | Fitur cfturnstile | `plugins/tools/cfturnstile.js` |
| `.cfwaf` | Fitur cfwaf | `plugins/tools/cfwaf.js` |
| `.channelcheck` | Cek apakah bot bisa posting di channel | `plugins/tools/cscheck.js` |
| `.channelid` | Cek ID dan info lengkap channel dari link | `plugins/tools/cekidch.js` |
| `.channelinfo` | Cek ID dan info lengkap channel dari link | `plugins/tools/cekidch.js` |
| `.channelsend` | Kirim status ke channel | `plugins/tools/cs.js` |
| `.chatme` | Buat link WhatsApp wa.me dengan nomor dan pesan otomatis | `plugins/tools/whatsappme.js` |
| `.check` | Imported from × - vanXone </> V4.6 | `plugins/tools/cekhost.js` |
| `.checkai` | Mengecek persentase teks AI menggunakan Grammarly AI Detector | `plugins/tools/grammary.js` |
| `.checkban` | Fitur checkban <nomor> | `plugins/tools/checkban-x.js` |
| `.checkhost` | Imported from × - vanXone </> V4.6 | `plugins/tools/cekhost.js` |
| `.checkphishing` |  | `plugins/tools/cekphising.js` |
| `.checksum` | Hitung hash teks (md5, sha1, sha256, sha512) | `plugins/tools/hash.js` |
| `.checkusername` | Cek ketersediaan username WhatsApp | `plugins/tools/cekusername.js` |
| `.checkwa` |  | `plugins/tools/cekwa.js` |
| `.checkxl` | Cek informasi paket dan kuota nomor XL/Axis secara detail | `plugins/tools/cekxl.js` |
| `.cicilan` | Simulasi cicilan: flat & anuitas (efektif) | `plugins/tools/cicilan.js` |
| `.circle` | Potong gambar jadi lingkaran (PNG transparan) | `plugins/tools/bulat.js` |
| `.circlevideo` | Kirim video sebagai PTV (circle video) | `plugins/tools/o-ptv.js` |
| `.cjs2esm` | Convert CommonJS ke ESM (ES Modules) | `plugins/tools/cjstoesm.js` |
| `.cjsconvert` | Convert CommonJS ke ESM (ES Modules) | `plugins/tools/cjstoesm.js` |
| `.cjstoesm` | Convert CommonJS ke ESM (ES Modules) | `plugins/tools/cjstoesm.js` |
| `.claudeshare` | Salin isi link share claude.ai jadi file txt | `plugins/tools/claudeshare.js` |
| `.claudetxt` | Salin isi link share claude.ai jadi file txt | `plugins/tools/claudeshare.js` |
| `.cleanaudio` | Kurangi noise dari audio | `plugins/tools/audionoicereducer.js` |
| `.cleanjs` | Hapus komentar dari kode (Premium Only) | `plugins/tools/cleanslash.js` |
| `.cleanslash` | Hapus komentar dari kode (Premium Only) | `plugins/tools/cleanslash.js` |
| `.clone` | Fitur clone | `plugins/tools/clone.js` |
| `.clonesite` | Fitur clonesite <url> | `plugins/tools/clonesite.js` |
| `.cloudflaresolver` | Fitur cfwaf | `plugins/tools/cfwaf.js` |
| `.colongsw` | Ambil SW khusus yang mention grup | `plugins/tools/colongsw.js` |
| `.comparehp` | Membandingkan dua spesifikasi smartphone dari Carisinyal. | `plugins/tools/bandingkan-hp.js` |
| `.compound` | Simulasi tabungan/investasi bunga majemuk & target nabung | `plugins/tools/tabungan.js` |
| `.compress` | Kecilkan ukuran file gambar (reply gambar) | `plugins/tools/compress.js` |
| `.compressimg` | Fitur compressphoto | `plugins/tools/compressphoto.js` |
| `.compressphoto` | Fitur compressphoto | `plugins/tools/compressphoto.js` |
| `.compressvid` | Fitur compressvid | `plugins/tools/compressvid.js` |
| `.convert` | Konversi satuan (panjang, berat, suhu, data, dll) | `plugins/tools/convert.js` |
| `.convertcode` | Imported from × - vanXone </> V4.6 | `plugins/tools/codepromt.js` |
| `.converter` | Convert file ke format lain | `plugins/tools/converter.js` |
| `.convertfile` | Konversi file audio atau gambar ke format lain (reply ke media) | `plugins/tools/convertfile.js` |
| `.convertscript` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.copilotthink` | Fitur copilotthink (dari vanXone-pack) | `plugins/tools/ai-copilotthink.js` |
| `.countdown` | Hitung berapa hari lagi / sejak sebuah tanggal | `plugins/tools/hitungmundur.js` |
| `.createimg` | Fitur createimg (dari vanXone-pack) | `plugins/tools/ai-createimg.js` |
| `.credits` | Fitur tqto (dari vanXone-pack) | `plugins/tools/tqto.js` |
| `.crm-snipp` | Fitur crm2 (dari vanXone-pack) | `plugins/tools/crm2.js` |
| `.crm2` | Fitur crm2 (dari vanXone-pack) | `plugins/tools/crm2.js` |
| `.crypto` | Harga kripto (IDR & USD) | `plugins/tools/crypto.js` |
| `.crypto-alert` | Fitur crypto-alert | `plugins/tools/crypto-alert.js` |
| `.crypto-buy` | Fitur crypto-buy | `plugins/tools/crypto-buy.js` |
| `.crypto-portfolio` | Fitur crypto-portfolio | `plugins/tools/crypto-portfolio.js` |
| `.crypto-price` | Fitur crypto-price | `plugins/tools/crypto-price.js` |
| `.crypto-sell` | Fitur crypto-sell | `plugins/tools/crypto-sell.js` |
| `.crypto-watchadd` | Fitur crypto-watchadd | `plugins/tools/crypto-watchadd.js` |
| `.crypto-watchdel` | Fitur crypto-watchdel | `plugins/tools/crypto-watchdel.js` |
| `.crypto-watchlist` | Fitur crypto-watchlist | `plugins/tools/crypto-watchlist.js` |
| `.cs` | Kirim status ke channel | `plugins/tools/cs.js` |
| `.cscheck` | Cek apakah bot bisa posting di channel | `plugins/tools/cscheck.js` |
| `.cshare` | Salin isi link share claude.ai jadi file txt | `plugins/tools/claudeshare.js` |
| `.cstatus` | Kirim status ke channel | `plugins/tools/cs.js` |
| `.csv2json` | Fitur cekfile | `plugins/tools/filetools.js` |
| `.cuaca` | Fitur cuaca | `plugins/tools/cuaca-x.js` |
| `.cuaca2` | Perkiraan cuaca 5 hari ke depan dalam bentuk carousel | `plugins/tools/weather2.js` |
| `.currency` | Konversi mata uang | `plugins/tools/kurs.js` |
| `.cutsound` | Potong audio atau voice note sesuai durasi yang diinginkan | `plugins/tools/potongsound.js` |
| `.cutvn` | Potong audio atau voice note sesuai durasi yang diinginkan | `plugins/tools/potongsound.js` |
| `.cv` | Fitur kwitansi | `plugins/tools/docgen.js` |
| `.cvf` | Konversi file audio atau gambar ke format lain (reply ke media) | `plugins/tools/convertfile.js` |
| `.d` | Fitur hps (dari vanXone-pack) | `plugins/tools/tools-delete.js` |
| `.daffont` | Cari dan download font dari DaFont | `plugins/tools/dafont.js` |
| `.daftarsimpan` | Simpan teks/catatan cepat: .simpan <kunci> <isi>, .ambil <kunci>, .daftarsimpan, .hapussimpan <kunci> | `plugins/tools/simpan.js` |
| `.daftartugas` | Daftar tugas pribadi: tambah, selesai, hapus | `plugins/tools/todo.js` |
| `.danadarurat` | Keuangan: target nabung, bunga majemuk, inflasi, BEP, margin, harga jual, dana darurat | `plugins/tools/keuangan2.js` |
| `.dapur` | Konversi takaran dapur (sdt, sdm, cup, gelas, ml, gram, oz, lb) | `plugins/tools/takaran.js` |
| `.dashboardlive` | Fitur dashlive (dari vanXone-pack) | `plugins/tools/dashlive.js` |
| `.dashlive` | Fitur dashlive (dari vanXone-pack) | `plugins/tools/dashlive.js` |
| `.datediff` | Selisih dua tanggal (tahun, bulan, hari) | `plugins/tools/selisih.js` |
| `.dbinary` | Decode binary menjadi teks | `plugins/tools/dbinary.js` |
| `.debiner` | Mengubah kode binary menjadi teks | `plugins/tools/debiner.js` |
| `.debug` | Cari bug di kode pemrograman | `plugins/tools/caribug.js` |
| `.dec` | Deobfuscate/membongkar kode JavaScript yang teracak (javascript-obfuscator, dll) | `plugins/tools/dec.js` |
| `.decode` | Encode/decode teks: base64, hex, biner, url, rot13, caesar, balik | `plugins/tools/sandi.js` |
| `.decodebinary` | Decode binary menjadi teks | `plugins/tools/dbinary.js` |
| `.decodebiner` | Mengubah kode binary menjadi teks | `plugins/tools/debiner.js` |
| `.dekripsi` | Encode/decode teks: base64, hex, biner, url, rot13, caesar, balik | `plugins/tools/sandi.js` |
| `.delingat` | Fitur delingat <no\|all> | `plugins/tools/delingat.js` |
| `.delpp` | Menghapus foto profil bot | `plugins/tools/delpp.js` |
| `.delppbot` | Menghapus foto profil bot | `plugins/tools/delpp.js` |
| `.delprofilebot` | Menghapus foto profil bot | `plugins/tools/delpp.js` |
| `.deobf` | Deobfuscate/membongkar kode JavaScript yang teracak (javascript-obfuscator, dll) | `plugins/tools/dec.js` |
| `.deobfuscate` | Deobfuscate/membongkar kode JavaScript yang teracak (javascript-obfuscator, dll) | `plugins/tools/dec.js` |
| `.deploy` | Deploy HTML atau file ZIP ke Vercel | `plugins/tools/deploy.js` |
| `.derajat` | Bilangan prima, tabel perkalian, akar, pangkat, logaritma, trigonometri, derajat-radian | `plugins/tools/mathkit2.js` |
| `.detak` | Kesehatan: bmi, kebutuhan air, tdee, zona detak jantung, jam tidur ideal | `plugins/tools/kesehatan.js` |
| `.detectbug` | Imported from × - vanXone </> V4.6 | `plugins/tools/codepromt.js` |
| `.detectface` | Mendeteksi wajah pada gambar | `plugins/tools/facedetector.js` |
| `.deteksiwajah` | Mendeteksi wajah pada gambar | `plugins/tools/facedetector.js` |
| `.discount` | Hitung harga setelah diskon (bisa diskon bertingkat) | `plugins/tools/diskon.js` |
| `.diskon` | Hitung harga setelah diskon (bisa diskon bertingkat) | `plugins/tools/diskon.js` |
| `.dnslookup` | DNS Lookup untuk domain | `plugins/tools/lookup.js` |
| `.doc` | Convert media ke document (custom filename) | `plugins/tools/todoc.js` |
| `.dongeng` | Cari dan baca dongeng dari 1000dongeng.com | `plugins/tools/dongeng.js` |
| `.dongengku` | Cari dan baca dongeng dari 1000dongeng.com | `plugins/tools/dongeng.js` |
| `.downloadapk` | Fitur web2apk_download | `plugins/tools/web2apk_download.js` |
| `.downloadweb` | Fetch dan simpan halaman web | `plugins/tools/fetchweb.js` |
| `.driveinfo` | Fitur driveinfo <link drive> | `plugins/tools/driveinfo.js` |
| `.e2i` | Konversi emoji ke gambar HD (style Apple) | `plugins/tools/emojitoimage.js` |
| `.e2s` | Konversi emoji ke sticker animasi | `plugins/tools/emojitoanimasi.js` |
| `.ebinary` | Encode teks menjadi binary | `plugins/tools/ebinary.js` |
| `.edit` | Efek gambar: grayscale, blur, invert, sepia, pixel, dll (reply gambar) | `plugins/tools/filter.js` |
| `.edithair` | Fitur edithair (dari vanXone-pack) | `plugins/tools/ai-edithair.js` |
| `.editimage` | Fitur editimage (dari vanXone-pack) | `plugins/tools/ai-nanobana.js` |
| `.editimg` | Fitur editimg (dari vanXone-pack) | `plugins/tools/ai-editimg.js` |
| `.editmsg` | Round-trip edit — reply pesan interaktif (Button/ButtonV2/Carousel/AIRich) hasil bot lalu rekonstruksi via loadFrom() | `plugins/tools/remix.js` |
| `.efek` | Efek gambar: grayscale, blur, invert, sepia, pixel, dll (reply gambar) | `plugins/tools/filter.js` |
| `.ekspedisilist` | Imported from × - vanXone </> V4.6 | `plugins/tools/ekspedisilist.js` |
| `.emailsementara` | Email sementara (tempmail.lol): buat, cek kotak masuk, baca isi | `plugins/tools/tempmail.js` |
| `.emailx` | Email sementara #2 (lmngh): buat, cek inbox, baca isi + kode OTP | `plugins/tools/tempmail2.js` |
| `.emas` | Harga emas Antam dan grafik historis | `plugins/tools/emas.js` |
| `.emoji2img` | Konversi emoji ke gambar HD (style Apple) | `plugins/tools/emojitoimage.js` |
| `.emoji2sticker` | Konversi emoji ke sticker animasi | `plugins/tools/emojitoanimasi.js` |
| `.emojiimg` | Konversi emoji ke gambar HD (style Apple) | `plugins/tools/emojitoimage.js` |
| `.emojisticker` | Konversi emoji ke sticker animasi | `plugins/tools/emojitoanimasi.js` |
| `.emojitoanimasi` | Konversi emoji ke sticker animasi | `plugins/tools/emojitoanimasi.js` |
| `.emojitoimage` | Konversi emoji ke gambar HD (style Apple) | `plugins/tools/emojitoimage.js` |
| `.enc` | Fitur encrypt (dari vanXone-pack) | `plugins/tools/enc.js` |
| `.encfile` | Fitur encfile (reply file js) | `plugins/tools/encfile.js` |
| `.encode` | Encode/decode teks: base64, hex, biner, url, rot13, caesar, balik | `plugins/tools/sandi.js` |
| `.encodebinary` | Encode teks menjadi binary | `plugins/tools/ebinary.js` |
| `.encodelua` | Fitur obflua | `plugins/tools/obflua.js` |
| `.encrypt` | Fitur encrypt (dari vanXone-pack) | `plugins/tools/enc.js` |
| `.english` | Fitur english <teks> | `plugins/tools/english.js` |
| `.enhancevid` | Jernihkan video jadi HD / 2K / 4K tanpa merusak rasio (reply video atau link) | `plugins/tools/hdvid.js` |
| `.enkripsi` | Encode/decode teks: base64, hex, biner, url, rot13, caesar, balik | `plugins/tools/sandi.js` |
| `.enlarger` | Meningkatkan kualitas gambar (HD, Retouch, Sharpen) dengan Enlargerai | `plugins/tools/enlargerai.js` |
| `.enlargerai` | Meningkatkan kualitas gambar (HD, Retouch, Sharpen) dengan Enlargerai | `plugins/tools/enlargerai.js` |
| `.enlargeraiphotos` | Meningkatkan kualitas gambar (HD, Retouch, Sharpen) dengan Enlargerai | `plugins/tools/enlargerai.js` |
| `.epoch` | Konversi Unix timestamp <-> tanggal | `plugins/tools/epoch.js` |
| `.erase` | Fitur hps (dari vanXone-pack) | `plugins/tools/tools-delete.js` |
| `.esm2cjs` | Convert ESM (ES Modules) ke CommonJS | `plugins/tools/esmtocjs.js` |
| `.esmconvert` | Convert ESM (ES Modules) ke CommonJS | `plugins/tools/esmtocjs.js` |
| `.esmtocjs` | Convert ESM (ES Modules) ke CommonJS | `plugins/tools/esmtocjs.js` |
| `.exechtml` | Reply ke kode HTML (teks atau file .html) buat dieksekusi jadi Rich HTML card yang bisa langsung dijalankan di WhatsApp. | `plugins/tools/htmltoeksekusi.js` |
| `.explaincode` | Imported from × - vanXone </> V4.6 | `plugins/tools/codepromt.js` |
| `.extractsitekey` | Fitur sitekey | `plugins/tools/sitekey.js` |
| `.facedetect` | Mendeteksi wajah pada gambar | `plugins/tools/facedetector.js` |
| `.facedetector` | Mendeteksi wajah pada gambar | `plugins/tools/facedetector.js` |
| `.fag` | Mengubah Foto menjadi Overlay IG Reels (.fag) atau TikTok FYP (.ftt) dengan responsif penuh | `plugins/tools/fagsocial.js` |
| `.fagsocial` | Mengubah Foto menjadi Overlay IG Reels (.fag) atau TikTok FYP (.ftt) dengan responsif penuh | `plugins/tools/fagsocial.js` |
| `.fagsocial_video` | Mengubah Video menjadi Overlay IG Reels (.fagv) atau TikTok FYP (.fttv) (Ultra HD + Size Presisi) | `plugins/tools/fagsocial_video.js` |
| `.fagv` | Mengubah Video menjadi Overlay IG Reels (.fagv) atau TikTok FYP (.fttv) (Ultra HD + Size Presisi) | `plugins/tools/fagsocial_video.js` |
| `.fakeall` | Demo fakequoted lengkap (working) | `plugins/tools/fakequoted.js` |
| `.fakecam` | Menimpa UI Kamera iOS iPhone Klasik Presisi | `plugins/tools/fakecam.js` |
| `.fakecamvid` | Menimpa UI Kamera iOS iPhone di atas Video (Size Presisi + Ultra HD) | `plugins/tools/fakecamvid.js` |
| `.fakecc` | Membuat data dummy nomor kartu kredit (Visa, MasterCard, JCB, Amex) | `plugins/tools/gencard.js` |
| `.fakekamera` | Menimpa UI Kamera iOS iPhone Klasik Presisi | `plugins/tools/fakecam.js` |
| `.fakeplay` | Mengubah Video menjadi UI Pemutar Lagu Spotify (Custom Title & Artist + Dynamic Scale) | `plugins/tools/spotifyvid.js` |
| `.fakepoll` | ✨ Buat Poll WA palsu ala × - vanXone </> Idol (Maks 10 opsi) | `plugins/tools/fakepolling.js` |
| `.fakepolling` | ✨ Buat Poll WA palsu ala × - vanXone </> Idol (Maks 10 opsi) | `plugins/tools/fakepolling.js` |
| `.fakequoted` | Demo fakequoted lengkap (working) | `plugins/tools/fakequoted.js` |
| `.fakeqwa` | Membuat gambar quote WhatsApp | `plugins/tools/o-qwa.js` |
| `.fakes` | Demo fakequoted lengkap (working) | `plugins/tools/fakequoted.js` |
| `.fakesw` | Generate gambar Fake Status WhatsApp | `plugins/tools/fakesw.js` |
| `.faketag` | Fake tag grup: .faketag @A\|@B\|@C atau .faketag Nama \| pesan | `plugins/tools/faketag.js` |
| `.fakevhs` | Mengubah Foto menjadi Efek Kamera Retro VHS 90-an (Ultra Real) | `plugins/tools/fakevhs.js` |
| `.faktaunik` | Fitur faktaunik | `plugins/tools/faktaunik.js` |
| `.faktor` | Matematika: faktor, FPB-KPK, persen, statistik, basis, kombinasi, fibonacci, kuadrat | `plugins/tools/mathkit.js` |
| `.faktorial` | Matematika: bilangan prima, faktorisasi, FPB, KPK, Fibonacci, faktorial | `plugins/tools/mathkit-x.js` |
| `.fancy` | Ubah teks jadi berbagai gaya huruf | `plugins/tools/fancy.js` |
| `.fancytext` | Mengubah teks biasa menjadi berbagai gaya tulisan keren (fancy text). | `plugins/tools/styleteks.js` |
| `.fastapk` | Fitur web2apk_v2 | `plugins/tools/web2apk_v2.js` |
| `.fcontact` | Buat fake contact card dengan nama dan nomor custom. | `plugins/tools/fkontak.js` |
| `.fdroid` | Cari dan dapatkan link download aplikasi open-source dari F-Droid | `plugins/tools/fdroid.js` |
| `.fdroidapp` | Cari dan dapatkan link download aplikasi open-source dari F-Droid | `plugins/tools/fdroid.js` |
| `.fdroiddl` | Cari dan dapatkan link download aplikasi open-source dari F-Droid | `plugins/tools/fdroid.js` |
| `.fdroidsearch` | Cari dan dapatkan link download aplikasi open-source dari F-Droid | `plugins/tools/fdroid.js` |
| `.fetch` | Fitur get | `plugins/tools/fetch.js` |
| `.fetchweb` | Fetch dan simpan halaman web | `plugins/tools/fetchweb.js` |
| `.ffakun` | Buat akun guest Free Fire otomatis | `plugins/tools/ffguest.js` |
| `.ffguest` | Buat akun guest Free Fire otomatis | `plugins/tools/ffguest.js` |
| `.fibonacci` | Matematika: faktor, FPB-KPK, persen, statistik, basis, kombinasi, fibonacci, kuadrat | `plugins/tools/mathkit.js` |
| `.fileqr` | Mengupload media/file ke hosting cadangan dan membuat QR Code berisi URL file tersebut | `plugins/tools/qrcodefile.js` |
| `.filetoqr` | Mengupload media/file ke hosting cadangan dan membuat QR Code berisi URL file tersebut | `plugins/tools/qrcodefile.js` |
| `.filter` | Efek gambar: grayscale, blur, invert, sepia, pixel, dll (reply gambar) | `plugins/tools/filter.js` |
| `.finansial` | Hitung THR (sesuai masa kerja) dan laba/margin penjualan | `plugins/tools/finansial.js` |
| `.findbug` | Cari bug di kode pemrograman | `plugins/tools/caribug.js` |
| `.fitnes` | Kalkulator pace lari: pace per km/mil, laju km/jam, dan prediksi 5K/10K/HM/Marathon | `plugins/tools/fitnes.js` |
| `.fkontak` | Buat fake contact card dengan nama dan nomor custom. | `plugins/tools/fkontak.js` |
| `.fliptext` | Membalik susunan teks | `plugins/tools/fliptext.js` |
| `.fluximg` | Fitur fluximg (dari vanXone-pack) | `plugins/tools/ai-flux.js` |
| `.fokus` | Pomodoro: .pomodoro [fokus] [istirahat] • .pomodoro status • .pomodoro stop | `plugins/tools/pomodoro.js` |
| `.font` | Ubah teks jadi berbagai gaya huruf | `plugins/tools/fancy.js` |
| `.fontstyle` | Mengubah teks biasa menjadi berbagai gaya tulisan keren (fancy text). | `plugins/tools/styleteks.js` |
| `.forecast` | Perkiraan cuaca 5 hari ke depan dalam bentuk carousel | `plugins/tools/weather2.js` |
| `.formatcode` |  | `plugins/tools/beautify.js` |
| `.formula` | Kumpulan rumus matematika, fisika, dan kimia | `plugins/tools/rumus.js` |
| `.fotobulat` | Potong gambar jadi lingkaran (PNG transparan) | `plugins/tools/bulat.js` |
| `.fotolive` |  | `plugins/tools/fotolive.js` |
| `.fotoprofil` | Ambil foto profil (tag/reply, kosong = kamu) | `plugins/tools/getpp.js` |
| `.fototopdf` |  | `plugins/tools/img2pdf.js` |
| `.fpb` | Matematika: bilangan prima, faktorisasi, FPB, KPK, Fibonacci, faktorial | `plugins/tools/mathkit-x.js` |
| `.fpbkpk` | Matematika: faktor, FPB-KPK, persen, statistik, basis, kombinasi, fibonacci, kuadrat | `plugins/tools/mathkit.js` |
| `.freefireguest` | Buat akun guest Free Fire otomatis | `plugins/tools/ffguest.js` |
| `.freetiktoklike` | Fitur freetiktoklike | `plugins/tools/freetiktoklike.js` |
| `.fsw` | Generate gambar Fake Status WhatsApp | `plugins/tools/fakesw.js` |
| `.ftag` | Fake tag grup: .faketag @A\|@B\|@C atau .faketag Nama \| pesan | `plugins/tools/faketag.js` |
| `.ftt` | Mengubah Foto menjadi Overlay IG Reels (.fag) atau TikTok FYP (.ftt) dengan responsif penuh | `plugins/tools/fagsocial.js` |
| `.fttv` | Mengubah Video menjadi Overlay IG Reels (.fagv) atau TikTok FYP (.fttv) (Ultra HD + Size Presisi) | `plugins/tools/fagsocial_video.js` |
| `.fvc` | Buat fake contact card dengan nama dan nomor custom. | `plugins/tools/fkontak.js` |
| `.gabungaudio` | Fitur kumpul | `plugins/tools/pooltools.js` |
| `.gabungvideo` | Fitur kumpul | `plugins/tools/pooltools.js` |
| `.gai` | Fitur gem (dari vanXone-pack) | `plugins/tools/ai-gemini.js` |
| `.gaya` | Mengubah teks biasa menjadi berbagai gaya tulisan keren (fancy text). | `plugins/tools/styleteks.js` |
| `.gayatulisan` | Ubah teks jadi berbagai gaya huruf | `plugins/tools/fancy.js` |
| `.gem` | Fitur gem (dari vanXone-pack) | `plugins/tools/ai-gemini.js` |
| `.gempa` | Info gempa terbaru (BMKG) | `plugins/tools/gempa.js` |
| `.gencard` | Membuat data dummy nomor kartu kredit (Visa, MasterCard, JCB, Amex) | `plugins/tools/gencard.js` |
| `.genius` | Fitur genius | `plugins/tools/genius.js` |
| `.geniuslyrics` | Fitur genius | `plugins/tools/genius.js` |
| `.genpass` | Buat password acak yang kuat | `plugins/tools/password.js` |
| `.genuser` | Generate pilihan username keren berdasarkan nama, mode, & tema | `plugins/tools/usernamegen.js` |
| `.genusername` | Generate pilihan username keren berdasarkan nama, mode, & tema | `plugins/tools/usernamegen.js` |
| `.geoghast` | Bot otomatis menggepengkan gambar (compress height) | `plugins/tools/gepeng.js` |
| `.gepeng` | Bot otomatis menggepengkan gambar (compress height) | `plugins/tools/gepeng.js` |
| `.get` | Fitur get | `plugins/tools/fetch.js` |
| `.getapk` | Fitur web2apk_download | `plugins/tools/web2apk_download.js` |
| `.getchid2` | Varian broadcast ke channel dari × - vanXone </>. | `plugins/tools/upch2.js` |
| `.getidlink` | Ambil ID WhatsApp dari link channel atau grup | `plugins/tools/linkid.js` |
| `.getnpm` | Lihat detail package NPM + link download | `plugins/tools/npmsearch-get.js` |
| `.getnumber` | Fitur getnumber | `plugins/tools/getnumber.js` |
| `.getpaste` | Ambil konten dari Pastebin | `plugins/tools/getpaste.js` |
| `.getpb` | Ambil konten dari Pastebin | `plugins/tools/getpaste.js` |
| `.getpp` | Fitur getpp @user1 @user2 ... | `plugins/tools/getpp-x.js` |
| `.getppchannel` | Get foto profil channel/saluran WhatsApp | `plugins/tools/getppch.js` |
| `.getsitekey` | Fitur sitekey | `plugins/tools/sitekey.js` |
| `.getsw` | Fitur getsw | `plugins/tools/getsw-x.js` |
| `.getweb` | Fitur getweb <url> | `plugins/tools/getweb.js` |
| `.ghdelete` | Fitur ghdelete <nama-repo> ya | `plugins/tools/ghdelete.js` |
| `.ghgist` | Imported from × - vanXone </> V4.6 | `plugins/tools/gh.js` |
| `.ghsearch` | Imported from × - vanXone </> V4.6 | `plugins/tools/gh.js` |
| `.ghstalk` | Lihat profil & statistik akun GitHub | `plugins/tools/githubstalk.js` |
| `.ghuser` | Imported from × - vanXone </> V4.6 | `plugins/tools/gh.js` |
| `.gist` |  | `plugins/tools/gist.js` |
| `.githubstalk` | Lihat profil & statistik akun GitHub | `plugins/tools/githubstalk.js` |
| `.gold` | Harga emas Antam dan grafik historis | `plugins/tools/emas.js` |
| `.gpt` | Tanya AI (gratis tanpa API key, atau pakai key sendiri) | `plugins/tools/ai.js` |
| `.gptprompt` | Fitur gptprompt (dari vanXone-pack) | `plugins/tools/ai-gptprompt.js` |
| `.grammarly` | Mengecek persentase teks AI menggunakan Grammarly AI Detector | `plugins/tools/grammary.js` |
| `.grammarlyai` | Mengecek persentase teks AI menggunakan Grammarly AI Detector | `plugins/tools/grammary.js` |
| `.gsmarena2` | Pencarian spesifikasi HP GSM Arena (varian × - vanXone </>). | `plugins/tools/gsmarena2.js` |
| `.gsmspek2` | Pencarian spesifikasi HP GSM Arena (varian × - vanXone </>). | `plugins/tools/gsmarena2.js` |
| `.gsw` |  | `plugins/tools/getsw.js` |
| `.habit` | Habit tracker: bangun kebiasaan harian dengan streak dan progres 7 hari | `plugins/tools/habit-x.js` |
| `.hairstyle` | Fitur edithair (dari vanXone-pack) | `plugins/tools/ai-edithair.js` |
| `.handycam` | Mengubah Foto menjadi Efek Kamera Retro VHS 90-an (Ultra Real) | `plugins/tools/fakevhs.js` |
| `.hapusbg` | Menghapus background gambar | `plugins/tools/removebg-2.js` |
| `.hapusppbot` | Menghapus foto profil bot | `plugins/tools/delpp.js` |
| `.hapussimpan` | Simpan teks/catatan cepat: .simpan <kunci> <isi>, .ambil <kunci>, .daftarsimpan, .hapussimpan <kunci> | `plugins/tools/simpan.js` |
| `.hapuswm` | Fitur removewm | `plugins/tools/removewm.js` |
| `.hargaemas` | Harga emas Antam dan grafik historis | `plugins/tools/emas.js` |
| `.hargajual` | Kalkulator bisnis: margin & markup, harga jual, inflasi, ROI | `plugins/tools/bisnis.js` |
| `.hari` | Cek hari & pasaran Jawa dari sebuah tanggal | `plugins/tools/hari.js` |
| `.harike` | Info tanggal: hari ke-berapa dalam setahun, tahun kabisat, jumlah hari dalam bulan | `plugins/tools/tanggalplus.js` |
| `.harilibur` | Fitur harilibur | `plugins/tools/harilibur.js` |
| `.hash` | Hitung hash teks (md5, sha1, sha256, sha512) | `plugins/tools/hash.js` |
| `.hashtag` | Fitur tth (dari vanXone-pack) | `plugins/tools/tth.js` |
| `.hd` | Fitur hd [4\|v2] | `plugins/tools/hd-x.js` |
| `.hd2` | Fitur hd [4\|v2] | `plugins/tools/hd-x.js` |
| `.hd3` | Fitur hd3 | `plugins/tools/hd3.js` |
| `.hdr` | Fitur hd [4\|v2] | `plugins/tools/hd-x.js` |
| `.hdv` | Jernihkan video jadi HD / 2K / 4K tanpa merusak rasio (reply video atau link) | `plugins/tools/hdvid.js` |
| `.hdv3` | Fitur hd3 | `plugins/tools/hd3.js` |
| `.hdvid` | Jernihkan video jadi HD / 2K / 4K tanpa merusak rasio (reply video atau link) | `plugins/tools/hdvid.js` |
| `.hdvideo` | Jernihkan video jadi HD / 2K / 4K tanpa merusak rasio (reply video atau link) | `plugins/tools/hdvid.js` |
| `.hex` | Ubah teks: hex, rot13, caesar cipher, URL encode/decode | `plugins/tools/encoders.js` |
| `.hijri` | Konversi tanggal ke Hijriyah + hitung mundur hari besar Islam | `plugins/tools/hijri.js` |
| `.hijriah` | Konversi tanggal ke Hijriyah + hitung mundur hari besar Islam | `plugins/tools/hijri.js` |
| `.hijriyah` | Konversi tanggal ke Hijriyah + hitung mundur hari besar Islam | `plugins/tools/hijri.js` |
| `.hitung` | Kalkulator (+ - * / % ^ dan kurung) | `plugins/tools/calc.js` |
| `.hitungipk` | Hitung IP semester & IPK dari nilai huruf dan SKS | `plugins/tools/ipk.js` |
| `.hitungkata` | Alat teks: ubah huruf, hitung kata, palindrom, urutkan/unik/acak/nomori baris | `plugins/tools/textkit.js` |
| `.hitungmat` | Alat matematika: prima, faktor, fpb, kpk, faktorial, persen | `plugins/tools/mat.js` |
| `.hitungmundur` | Hitung berapa hari lagi / sejak sebuah tanggal | `plugins/tools/hitungmundur.js` |
| `.hitungprime` |  | `plugins/tools/primeff.js` |
| `.hitungwrmlbb` | Hitung kebutuhan win tanpa lose untuk mencapai target win rate di Mobile Legends. | `plugins/tools/hitungwrmlbb.js` |
| `.hitungzakat` | Kalkulator zakat maal, penghasilan, dan fitrah | `plugins/tools/zakat.js` |
| `.hostmed` | Nampilin daftar server host media beserta batas maksimalnya | `plugins/tools/hostmedia.js` |
| `.hostmedia` | Nampilin daftar server host media beserta batas maksimalnya | `plugins/tools/hostmedia.js` |
| `.hpl` | Perkiraan hari lahir (HPL) dari hari pertama haid terakhir + usia kehamilan | `plugins/tools/hpl-x.js` |
| `.hps` | Fitur hps (dari vanXone-pack) | `plugins/tools/tools-delete.js` |
| `.hpspek2` | Pencarian spesifikasi HP GSM Arena (varian × - vanXone </>). | `plugins/tools/gsmarena2.js` |
| `.html2pdf` | Fitur web2pdf | `plugins/tools/web2pdf.js` |
| `.htmlpiano` | Menampilkan Widget Piano HTML Interaktif di WhatsApp | `plugins/tools/piano.js` |
| `.htmlrun` | Reply ke kode HTML (teks atau file .html) buat dieksekusi jadi Rich HTML card yang bisa langsung dijalankan di WhatsApp. | `plugins/tools/htmltoeksekusi.js` |
| `.htmltoeksekusi` | Reply ke kode HTML (teks atau file .html) buat dieksekusi jadi Rich HTML card yang bisa langsung dijalankan di WhatsApp. | `plugins/tools/htmltoeksekusi.js` |
| `.hurufbesar` | Ubah huruf: upper/lower/title/kalimat/camel/snake/kebab/swap | `plugins/tools/casing.js` |
| `.hurufkecil` | Ubah huruf: upper/lower/title/kalimat/camel/snake/kebab/swap | `plugins/tools/casing.js` |
| `.hutang` | Catat hutang & piutang pribadi | `plugins/tools/hutang.js` |
| `.i2p` | Mengubah gambar menjadi prompt AI | `plugins/tools/imgtoprompt.js` |
| `.identifytext` | Mengambil/membaca teks dari gambar (OCR) | `plugins/tools/textidentify.js` |
| `.idlink` | Ambil ID WhatsApp dari link channel atau grup | `plugins/tools/linkid.js` |
| `.idx` | Grafik dan info IHSG terkini | `plugins/tools/ihsg.js` |
| `.igcek` | Lihat profil Instagram publik (pengikut, postingan, bio) | `plugins/tools/igstalk.js` |
| `.igprofil` | Lihat profil Instagram publik (pengikut, postingan, bio) | `plugins/tools/instalookup.js` |
| `.igprofile` | Lihat profil Instagram publik (pengikut, postingan, bio) | `plugins/tools/igstalk.js` |
| `.igstalk` | Lihat profil Instagram publik (pengikut, postingan, bio) | `plugins/tools/igstalk.js` |
| `.igstalker` | Fitur instagram-stalker | `plugins/tools/instagram-stalker.js` |
| `.ihsg` | Grafik dan info IHSG terkini | `plugins/tools/ihsg.js` |
| `.imagepdf` | Mengubah berbagai format gambar menjadi PDF | `plugins/tools/imgtopdf.js` |
| `.imagepoll` | Membuat polling interaktif berbasis banyak gambar menggunakan URL | `plugins/tools/imagepoll.js` |
| `.imagepollch` | Membuat polling interaktif berbasis gambar khusus untuk dikirim ke Saluran (Newsletter) | `plugins/tools/imagepollch.js` |
| `.imageprompt` | Fitur imageprompt (dari vanXone-pack) | `plugins/tools/ai-toprompt.js` |
| `.imagesolve` | Imported from × - vanXone </> V4.6 | `plugins/tools/codepromt.js` |
| `.imagetoasci` | Imported from × - vanXone </> V4.6 | `plugins/tools/ascii.js` |
| `.imagetopdf` |  | `plugins/tools/img2pdf.js` |
| `.imagetoprompt` | Mengubah gambar menjadi prompt AI | `plugins/tools/imgtoprompt.js` |
| `.imagetotext` |  | `plugins/tools/ocr.js` |
| `.img2pdf` | Fitur img2pdf [namafile] | `plugins/tools/img2pdf-x.js` |
| `.img2prompt` | Mengubah gambar menjadi prompt AI | `plugins/tools/imgtoprompt.js` |
| `.img2vid` | Fitur aivid (dari vanXone-pack) | `plugins/tools/ai-text2vid.js` |
| `.imgascii` | Imported from × - vanXone </> V4.6 | `plugins/tools/ascii.js` |
| `.imgbb` | Fitur imgbb [durasi] | `plugins/tools/imgbb.js` |
| `.imgpoll` | Membuat polling interaktif berbasis banyak gambar menggunakan URL | `plugins/tools/imagepoll.js` |
| `.imgpollch` | Membuat polling interaktif berbasis gambar khusus untuk dikirim ke Saluran (Newsletter) | `plugins/tools/imagepollch.js` |
| `.imgprompt` | Fitur imgprompt (dari vanXone-pack) | `plugins/tools/ai-imgprompt.js` |
| `.imgtopdf` | Mengubah berbagai format gambar menjadi PDF | `plugins/tools/imgtopdf.js` |
| `.imgtoprompt` | Mengubah gambar menjadi prompt AI | `plugins/tools/imgtoprompt.js` |
| `.imgtosong` | Gabungkan gambar + audio menjadi video (gambar diam + lagu) | `plugins/tools/addsong.js` |
| `.imgtoteks` | Fitur imgtoteks | `plugins/tools/imgtoteks.js` |
| `.impian` | Daftar barang impian + target harga | `plugins/tools/wishlist.js` |
| `.imt` | Hitung indeks massa tubuh (berat kg, tinggi cm) | `plugins/tools/bmi.js` |
| `.indo` | Fitur indo <teks> | `plugins/tools/indo.js` |
| `.indo2jawa` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.indo2js` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.indo2sunda` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.inflasi` | Kalkulator bisnis: margin & markup, harga jual, inflasi, ROI | `plugins/tools/bisnis.js` |
| `.infogempa` | Info gempa terbaru (BMKG) | `plugins/tools/gempa.js` |
| `.infoplat` | Fitur samsat <plat nomor> | `plugins/tools/samsat.js` |
| `.ingatkan` | Pengingat (bertahan walau bot restart) | `plugins/tools/remind.js` |
| `.injectlike` | Fitur freetiktoklike | `plugins/tools/freetiktoklike.js` |
| `.inspect` | Ambil JSON message dari pesan yang direply | `plugins/tools/q.js` |
| `.instagram-stalker` | Fitur instagram-stalker | `plugins/tools/instagram-stalker.js` |
| `.instalookup` | Lihat profil Instagram publik (pengikut, postingan, bio) | `plugins/tools/instalookup.js` |
| `.instalookupai` | Lihat profil Instagram publik (pengikut, postingan, bio) | `plugins/tools/instalookup.js` |
| `.instrumental` | Hapus vokal dari audio/video — hasilkan musik instrumental | `plugins/tools/vocalremover.js` |
| `.intervalberita` | Fitur notifberita (dari vanXone-pack) | `plugins/tools/notifberita.js` |
| `.invoice` | Fitur kwitansi | `plugins/tools/docgen.js` |
| `.ip` | Lookup informasi IP address | `plugins/tools/ipwho.js` |
| `.iphonecam` | Menimpa UI Kamera iOS iPhone Klasik Presisi | `plugins/tools/fakecam.js` |
| `.ipinfo` | Lookup informasi IP address | `plugins/tools/ipwho.js` |
| `.ipk` | Hitung IPS/IPK, target IPS, dan nilai akhir berbobot | `plugins/tools/ipk-x.js` |
| `.iplookup` | Lookup informasi IP address | `plugins/tools/ipwho.js` |
| `.ips` | Hitung IPS/IPK, target IPS, dan nilai akhir berbobot | `plugins/tools/ipk-x.js` |
| `.ipsemester` | Hitung IP semester & IPK dari nilai huruf dan SKS | `plugins/tools/ipk.js` |
| `.ipwho` | Lookup informasi IP address | `plugins/tools/ipwho.js` |
| `.isbot` | Fitur isbot | `plugins/tools/isbot.js` |
| `.izen` | Bypass shortlink / skiplink menggunakan izen | `plugins/tools/izen.js` |
| `.jadikomik` | Fitur jadikomik (dari vanXone-pack) | `plugins/tools/ai-jadikomik.js` |
| `.jadul` | Ubah foto jadi burik/pecah ala rekaman jadul (downscale-upscale + blur ringan) | `plugins/tools/tojadul.js` |
| `.jadwal` | Jadwal pribadi: tambah, lihat hari ini/besok/semua, hapus | `plugins/tools/jadwal.js` |
| `.jadwalku` | Jadwal pribadi: tambah, lihat hari ini/besok/semua, hapus | `plugins/tools/jadwal.js` |
| `.jadwaltv` | Imported from × - vanXone </> V4.6 | `plugins/tools/jadwaltv.js` |
| `.jam` | Jam di berbagai kota/zona waktu | `plugins/tools/waktu.js` |
| `.jamdunia` | Jam dunia (.jam [kota]) dan konversi jam antar kota (.konversijam 15:00 jakarta tokyo) | `plugins/tools/worldclock.js` |
| `.jamtidur` | Hitung jam tidur/bangun ideal (siklus 90 menit) | `plugins/tools/tidur.js` |
| `.jarak` | Fitur jarak <asal \| tujuan> | `plugins/tools/jarak.js` |
| `.jawa` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.jawa2indo` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.jawa2js` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.jawa2sunda` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.jeeves` | Fitur jeeves (dari vanXone-pack) | `plugins/tools/ai-jeeves.js` |
| `.jpgpdf` | Mengubah berbagai format gambar menjadi PDF | `plugins/tools/imgtopdf.js` |
| `.js2indo` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.js2jawa` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.js2sunda` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.json` | Rapikan / kecilkan JSON & cek validitas | `plugins/tools/jsonfmt.js` |
| `.json2csv` | Fitur cekfile | `plugins/tools/filetools.js` |
| `.jsonfmt` | Rapikan / kecilkan JSON & cek validitas | `plugins/tools/jsonfmt.js` |
| `.jsonmin` | Rapikan / kecilkan JSON & cek validitas | `plugins/tools/jsonfmt.js` |
| `.jumlahhari` | Info tanggal: hari ke-berapa dalam setahun, tahun kabisat, jumlah hari dalam bulan | `plugins/tools/tanggalplus.js` |
| `.kabisat` | Info tanggal: hari ke-berapa dalam setahun, tahun kabisat, jumlah hari dalam bulan | `plugins/tools/tanggalplus.js` |
| `.kalkulator` | Kalkulator (+ - * / % ^ dan kurung) | `plugins/tools/calc.js` |
| `.kalkulatormbg` | Hitung durasi dan perbandingan dana Makan Bergizi Gratis (MBG) | `plugins/tools/kalkulatormbg.js` |
| `.kalori` | Kesehatan: bmi, kebutuhan air, tdee, zona detak jantung, jam tidur ideal | `plugins/tools/kesehatan.js` |
| `.kampus` | Menu kampus | `plugins/tools/kampus.js` |
| `.kampus-belajar` | Belajar Mandiri | `plugins/tools/kampus-belajar.js` |
| `.kampus-beli` | Toko perlengkapan | `plugins/tools/kampus-beli.js` |
| `.kampus-daftar` | Daftar & pilih peran | `plugins/tools/kampus-daftar.js` |
| `.kampus-daily` | Bonus harian | `plugins/tools/kampus-daily.js` |
| `.kampus-debat` | Adu debat | `plugins/tools/kampus-debat.js` |
| `.kampus-kerja` | Kerja Sambilan | `plugins/tools/kampus-kerja.js` |
| `.kampus-kuliah` | Hadir Kuliah | `plugins/tools/kampus-kuliah.js` |
| `.kampus-organisasi` | Aktif Organisasi | `plugins/tools/kampus-organisasi.js` |
| `.kampus-peran` | Daftar/ganti peran | `plugins/tools/kampus-peran.js` |
| `.kampus-pindah` | Pindah lokasi | `plugins/tools/kampus-pindah.js` |
| `.kampus-skill` | Lihat/upgrade skill | `plugins/tools/kampus-skill.js` |
| `.kampus-status` | Kartu pemain | `plugins/tools/kampus-status.js` |
| `.kampus-top` | Ranking pemain | `plugins/tools/kampus-top.js` |
| `.kampus-ujian` | Ikut Ujian | `plugins/tools/kampus-ujian.js` |
| `.kappa` | Fitur kappauploader | `plugins/tools/kappa-uploader.js` |
| `.kappauploader` | Fitur kappauploader | `plugins/tools/kappa-uploader.js` |
| `.karat` | Kalkulator THR, upah lembur, dan kadar emas (karat) | `plugins/tools/kerja.js` |
| `.kebiasaan` | Pelacak kebiasaan & streak harian | `plugins/tools/habit.js` |
| `.kecepatan` | Ubah kecepatan video 0.5x - 3x (reply video) | `plugins/tools/speed.js` |
| `.kecepatanlari` | Hitung pace lari: jarak (km) + waktu (mm:ss atau jj:mm:ss) | `plugins/tools/pace.js` |
| `.kehamilan` | Hitung perkiraan hari lahir (Naegele) dari HPHT | `plugins/tools/hpl.js` |
| `.keinginan` | Daftar barang impian + target harga | `plugins/tools/wishlist.js` |
| `.kekuatansandi` | Nilai kekuatan kata sandi (diproses lokal, tidak disimpan) | `plugins/tools/cekpass.js` |
| `.keliling` | Hitung luas, keliling, volume bangun datar & ruang beserta rumusnya | `plugins/tools/bangun-x.js` |
| `.kenallagu` | Kenali lagu dari audio/video, cari lagu, dan lihat detail + lirik (Shazam) | `plugins/tools/shazam2.js` |
| `.kepanjangan` | Kepanjangan singkatan umum (KTP, BPJS, UMKM, dst.) | `plugins/tools/singkatan.js` |
| `.keripto` | Menampilkan harga crypto real-time dari TradingView | `plugins/tools/keripto.js` |
| `.kesehatan` | Kesehatan: bmi, kebutuhan air, tdee, zona detak jantung, jam tidur ideal | `plugins/tools/kesehatan.js` |
| `.keuangan` | Pencatat keuangan pribadi: pemasukan, pengeluaran, ringkasan bulanan | `plugins/tools/uang.js` |
| `.keuangan2` | Keuangan: target nabung, bunga majemuk, inflasi, BEP, margin, harga jual, dana darurat | `plugins/tools/keuangan2.js` |
| `.kioskudigital` | Fitur alkiosku | `plugins/tools/alkiosku.js` |
| `.kirimpesangc` | Kirim pesan ke group tertentu | `plugins/tools/kirimpesangc.js` |
| `.kkmbg` | Hitung durasi dan perbandingan dana Makan Bergizi Gratis (MBG) | `plugins/tools/kalkulatormbg.js` |
| `.kodebahasa` | Fitur kodebahasa | `plugins/tools/kodebahasa.js` |
| `.kodebhs` | Fitur kodebahasa (dari vanXone-pack) | `plugins/tools/tools-kodebahasa.js` |
| `.kodepos` | Fitur kodepos <wilayah> | `plugins/tools/kodepos.js` |
| `.kodetelp` | Info negara (ibukota, mata uang, kode telepon) & cari dari kode telepon | `plugins/tools/negara.js` |
| `.kodewilayah` | Fitur kodewilayah | `plugins/tools/kodewilayah.js` |
| `.kolase` | Fitur kumpul | `plugins/tools/pooltools.js` |
| `.kombinasi` | Matematika: faktor, FPB-KPK, persen, statistik, basis, kombinasi, fibonacci, kuadrat | `plugins/tools/mathkit.js` |
| `.kompres` | Kecilkan ukuran file gambar (reply gambar) | `plugins/tools/compress.js` |
| `.kompresfoto` | Fitur compressphoto | `plugins/tools/compressphoto.js` |
| `.kontras` | Cek rasio kontras dua warna (WCAG): lulus AA / AAA untuk teks dan komponen UI | `plugins/tools/kontras.js` |
| `.konversi` | Konversi satuan: panjang, berat, volume, luas, kecepatan, data, waktu, suhu | `plugins/tools/konversi.js` |
| `.konversijam` | Jam dunia (.jam [kota]) dan konversi jam antar kota (.konversijam 15:00 jakarta tokyo) | `plugins/tools/worldclock.js` |
| `.konversiwaktu` | Kalender bulanan, tambah hari/bulan, konversi zona waktu, nomor pekan | `plugins/tools/waktukit.js` |
| `.kpk` | Matematika: bilangan prima, faktorisasi, FPB, KPK, Fibonacci, faktorial | `plugins/tools/mathkit-x.js` |
| `.kredit` | Simulasi cicilan: flat & anuitas (efektif) | `plugins/tools/cicilan.js` |
| `.kripto` | Harga kripto (IDR & USD) | `plugins/tools/crypto.js` |
| `.kuadrat` | Matematika: faktor, FPB-KPK, persen, statistik, basis, kombinasi, fibonacci, kuadrat | `plugins/tools/mathkit.js` |
| `.kumpul` | Fitur kumpul | `plugins/tools/pooltools.js` |
| `.kurs` | Konversi mata uang | `plugins/tools/kurs.js` |
| `.kurumi` | Fitur kurumi (dari vanXone-pack) | `plugins/tools/ai-kurumi.js` |
| `.kwitansi` | Fitur kwitansi | `plugins/tools/docgen.js` |
| `.laba` | Hitung THR (sesuai masa kerja) dan laba/margin penjualan | `plugins/tools/finansial.js` |
| `.labarugi` | Hitung THR (sesuai masa kerja) dan laba/margin penjualan | `plugins/tools/finansial.js` |
| `.lari` | Hitung pace lari: jarak (km) + waktu (mm:ss atau jj:mm:ss) | `plugins/tools/pace.js` |
| `.layananmm` | Lihat daftar layanan Suntik Sosmed (SMM) yang tersedia | `plugins/tools/smmservices.js` |
| `.lembur` | Kalkulator THR, upah lembur, dan kadar emas (karat) | `plugins/tools/kerja.js` |
| `.leopard` | Fitur leoparduploader | `plugins/tools/leopard-uploader.js` |
| `.leoparduploader` | Fitur leoparduploader | `plugins/tools/leopard-uploader.js` |
| `.liketiktok` | Fitur freetiktoklike | `plugins/tools/freetiktoklike.js` |
| `.linkid` | Ambil ID WhatsApp dari link channel atau grup | `plugins/tools/linkid.js` |
| `.linktoqr` | Convert link menjadi QR Code | `plugins/tools/tocodeqr.js` |
| `.lirik` | Fitur lyrics | `plugins/tools/lirik.js` |
| `.listbirthday` | Fitur listbirthday (dari vanXone-pack) | `plugins/tools/birthdaylist.js` |
| `.listbypass` | List shortlink yang bisa di-bypass | `plugins/tools/suppbypass.js` |
| `.listingat` | Fitur listingat | `plugins/tools/listingat.js` |
| `.listrik` | Estimasi kWh dan biaya listrik per bulan dari daftar alat elektronik | `plugins/tools/listrik.js` |
| `.listtts2` | Fitur tts2 [nomor] <teks> | `plugins/tools/tts2.js` |
| `.litterbox` | Fitur litterbox | `plugins/tools/litterbox.js` |
| `.livephoto` |  | `plugins/tools/fotolive.js` |
| `.livepic` |  | `plugins/tools/fotolive.js` |
| `.loadfrom` | Round-trip edit — reply pesan interaktif (Button/ButtonV2/Carousel/AIRich) hasil bot lalu rekonstruksi via loadFrom() | `plugins/tools/remix.js` |
| `.logaritma` | Bilangan prima, tabel perkalian, akar, pangkat, logaritma, trigonometri, derajat-radian | `plugins/tools/mathkit2.js` |
| `.lonjong` | ✨ Ai akan mengubah gambarmu jadi tinggi elegan~ | `plugins/tools/lonjong.js` |
| `.lookup` | DNS Lookup untuk domain | `plugins/tools/lookup.js` |
| `.lorem` | Teks dummy Lorem Ipsum (tambah "id" untuk versi Indonesia), 1–5 paragraf | `plugins/tools/lorem.js` |
| `.luas` | Hitung luas, keliling, volume bangun datar & ruang beserta rumusnya | `plugins/tools/bangun-x.js` |
| `.luasvolume` | Luas, keliling & volume bangun datar/ruang | `plugins/tools/bangun.js` |
| `.lyrics` | Fitur lyrics | `plugins/tools/lirik.js` |
| `.mai` | Identifikasi lagu dari audio | `plugins/tools/musikapaini.js` |
| `.margin` | Kalkulator bisnis: margin & markup, harga jual, inflasi, ROI | `plugins/tools/bisnis.js` |
| `.masscreatepanel` | Fitur rusuhpanel | `plugins/tools/rusuhpanel.js` |
| `.mat` | Alat matematika: prima, faktor, fpb, kpk, faktorial, persen | `plugins/tools/mat.js` |
| `.math2` | Alat matematika: prima, faktor, fpb, kpk, faktorial, persen | `plugins/tools/mat.js` |
| `.mathkit` | Matematika: bilangan prima, faktorisasi, FPB, KPK, Fibonacci, faktorial | `plugins/tools/mathkit-x.js` |
| `.matriks` | Kalkulator matriks: determinan, invers, transpos, perkalian, dan sistem persamaan linear | `plugins/tools/matriks.js` |
| `.mcprofile` | Stalk data profil / skin player Minecraft berdasarkan username | `plugins/tools/mcstalk.js` |
| `.mcstalk` | Stalk data profil / skin player Minecraft berdasarkan username | `plugins/tools/mcstalk.js` |
| `.mcstat` | Mengecek status server Minecraft Java | `plugins/tools/mcstatus.js` |
| `.mcstatus` | Mengecek status server Minecraft Java | `plugins/tools/mcstatus.js` |
| `.mediapdf` | Mengubah berbagai format gambar menjadi PDF | `plugins/tools/imgtopdf.js` |
| `.melar` | ✨ Ai akan mengubah gambarmu jadi tinggi elegan~ | `plugins/tools/lonjong.js` |
| `.messageme` | Buat link WhatsApp wa.me dengan nomor dan pesan otomatis | `plugins/tools/whatsappme.js` |
| `.mikutalk` | Imported from × - vanXone </> V4.6 | `plugins/tools/mikutalk.js` |
| `.minecraftstalk` | Stalk data profil / skin player Minecraft berdasarkan username | `plugins/tools/mcstalk.js` |
| `.mixav` | Fitur kumpul | `plugins/tools/pooltools.js` |
| `.mock` | Ubah teks jadi gaya aLtErNaTiNg | `plugins/tools/mock.js` |
| `.mood` | Jurnal suasana hati harian (1-5), riwayat, dan statistik mingguan/bulanan | `plugins/tools/mood.js` |
| `.morse` | Teks ⇄ kode morse (otomatis terdeteksi) | `plugins/tools/morse.js` |
| `.mp3` | Fitur mp3 (dari vanXone-pack) | `plugins/tools/tools-tomp3.js` |
| `.msconvert` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.multi` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.multiconvert` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.multiscript` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.musikapaini` | Identifikasi lagu dari audio | `plugins/tools/musikapaini.js` |
| `.muslim-ai` | Fitur muslim-ai (dari vanXone-pack) | `plugins/tools/ai-muslimai.js` |
| `.myip` | Cek IP publik server bot | `plugins/tools/myip.js` |
| `.mytoken` | Fitur mytoken | `plugins/tools/mytoken.js` |
| `.nabung` | Simulasi tabungan/investasi bunga majemuk & target nabung | `plugins/tools/tabungan.js` |
| `.namaindo` | Generator lorem ipsum dan nama acak Indonesia | `plugins/tools/generator.js` |
| `.negara` | Info negara (ibukota, mata uang, kode telepon) & cari dari kode telepon | `plugins/tools/negara.js` |
| `.netflixtoken` | Netflix Token Generator | `plugins/tools/nftoken-baru.js` |
| `.nfcreate` | Membuat akun melalui NF Tools dan menampilkan tautan hasil API | `plugins/tools/nftools.js` |
| `.nft` | Perintah nftoken | `plugins/tools/nftoken.js` |
| `.nftoken` | Netflix Token Generator | `plugins/tools/nftoken-baru.js` |
| `.nftools` | Membuat akun melalui NF Tools dan menampilkan tautan hasil API | `plugins/tools/nftools.js` |
| `.nftv` | Netflix Token Generator | `plugins/tools/nftoken-baru.js` |
| `.ngetik` | Demo efek streaming/mengetik — satu pesan teks diedit bertahap pakai fitur native WhatsApp message edit (protocolMessage type 14), tanpa reply/quote dan tanpa tag AI Bot. | `plugins/tools/typewriter.js` |
| `.nik` | Parse dan validasi NIK KTP | `plugins/tools/nikparser.js` |
| `.nikparser` | Parse dan validasi NIK KTP | `plugins/tools/nikparser.js` |
| `.nilai` | Hitung IPS/IPK, target IPS, dan nilai akhir berbobot | `plugins/tools/ipk-x.js` |
| `.nilaiakhir` | Hitung IPS/IPK, target IPS, dan nilai akhir berbobot | `plugins/tools/ipk-x.js` |
| `.nobg` | Menghapus background gambar | `plugins/tools/removebg-2.js` |
| `.nocmt` | Hapus komentar dari kode (Premium Only) | `plugins/tools/cleanslash.js` |
| `.noisereducer` | Kurangi noise dari audio | `plugins/tools/audionoicereducer.js` |
| `.note` | Catatan pribadi | `plugins/tools/note.js` |
| `.notes` | Catatan pribadi | `plugins/tools/note.js` |
| `.notifberita` | Fitur notifberita (dari vanXone-pack) | `plugins/tools/notifberita.js` |
| `.novocal` | Hapus vokal dari audio/video — hasilkan musik instrumental | `plugins/tools/vocalremover.js` |
| `.nowm` | Fitur removewm | `plugins/tools/removewm.js` |
| `.npmdl` | Download package NPM dalam format tarball .tgz | `plugins/tools/npmdl.js` |
| `.npmdownload` | Download package NPM dalam format tarball .tgz | `plugins/tools/npmdl.js` |
| `.npmget` | Lihat detail package NPM + link download | `plugins/tools/npmsearch-get.js` |
| `.npmsearch-get` | Lihat detail package NPM + link download | `plugins/tools/npmsearch-get.js` |
| `.npmshield` | Imported from × - vanXone </> V4.6 | `plugins/tools/npmshield.js` |
| `.nsfwcheck` | Fitur nsfwcheck (dari vanXone-pack) | `plugins/tools/ai-nsfwcheck.js` |
| `.obflua` | Fitur obflua | `plugins/tools/obflua.js` |
| `.obfuscate` | Fitur encrypt (dari vanXone-pack) | `plugins/tools/enc.js` |
| `.obfuscatelua` | Fitur obflua | `plugins/tools/obflua.js` |
| `.ocr` | Fitur ocr | `plugins/tools/ocr-x.js` |
| `.oldvhs` | Ubah foto jadi burik/pecah ala rekaman jadul (downscale-upscale + blur ringan) | `plugins/tools/tojadul.js` |
| `.openai` | Fitur openai (dari vanXone-pack) | `plugins/tools/autogpt_chat.js` |
| `.ordermm` | Order layanan Suntik Sosmed (SMM) — followers, likes, views, dll | `plugins/tools/smmorder.js` |
| `.orderstatus` | Cek status pengerjaan order Suntik Sosmed (SMM) | `plugins/tools/smmstatus.js` |
| `.orshot` | Membuat gambar screenshot aesthetic dari link postingan X (Twitter) | `plugins/tools/tweetss.js` |
| `.otpbomb` | Perintah otpbomb | `plugins/tools/tools-otpboom.js` |
| `.oven` | Alat dapur: takaran cup/sendok ke gram, suhu oven, dan ubah porsi resep | `plugins/tools/takaran-x.js` |
| `.pace` | Hitung pace lari: jarak (km) + waktu (mm:ss atau jj:mm:ss) | `plugins/tools/pace.js` |
| `.packing` | Daftar bawaan perjalanan sesuai jenis (pantai, gunung, kota, bisnis, luar negeri, mudik) dan lama hari | `plugins/tools/packing.js` |
| `.paimon` | Fitur paimon (dari vanXone-pack) | `plugins/tools/aipaimon.js` |
| `.pairedmedia` | Mengirim gambar dan video yang ditautkan (Paired Media). | `plugins/tools/pairedmedia.js` |
| `.pajakresto` | Hitung tagihan + pajak + service lalu bagi per orang | `plugins/tools/tip.js` |
| `.palindrom` | Alat teks: ubah huruf, hitung kata, palindrom, urutkan/unik/acak/nomori baris | `plugins/tools/textkit.js` |
| `.pangkat` | Bilangan prima, tabel perkalian, akar, pangkat, logaritma, trigonometri, derajat-radian | `plugins/tools/mathkit2.js` |
| `.paplive` | Menimpa UI Kamera iOS iPhone Klasik Presisi | `plugins/tools/fakecam.js` |
| `.paplivevid` | Menimpa UI Kamera iOS iPhone di atas Video (Size Presisi + Ultra HD) | `plugins/tools/fakecamvid.js` |
| `.pass` | Buat password acak yang kuat | `plugins/tools/password.js` |
| `.passstrength` | Nilai kekuatan kata sandi (diproses lokal, tidak disimpan) | `plugins/tools/cekpass.js` |
| `.password` | Buat password acak yang kuat | `plugins/tools/password.js` |
| `.paste` | Upload teks ke Pastebin | `plugins/tools/pastebin.js` |
| `.pastebin` | Ambil konten dari Pastebin | `plugins/tools/getpaste.js` |
| `.patungan` | Bagi tagihan patungan dengan pajak, service charge, dan pembulatan | `plugins/tools/patungan-x.js` |
| `.pb` | Upload teks ke Pastebin | `plugins/tools/pastebin.js` |
| `.pdf2image` | Convert halaman PDF jadi gambar | `plugins/tools/pdf2img.js` |
| `.pdf2img` | Fitur pdf2img | `plugins/tools/pdf2img-x.js` |
| `.pdf2jpg` | Fitur pdf2jpg | `plugins/tools/pdf2jpg.js` |
| `.pdfbuat` | Fitur kumpul | `plugins/tools/pooltools.js` |
| `.pdfcompress` | Fitur pdftoimg | `plugins/tools/pdftools.js` |
| `.pdfhapus` | Fitur pdftoimg | `plugins/tools/pdftools.js` |
| `.pdfinfo` | Fitur pdftoimg | `plugins/tools/pdftools.js` |
| `.pdfnomor` | Fitur pdftoimg | `plugins/tools/pdftools.js` |
| `.pdfrotate` | Fitur pdftoimg | `plugins/tools/pdftools.js` |
| `.pdfsplit` | Fitur pdftoimg | `plugins/tools/pdftools.js` |
| `.pdfstruk` | Membuat struk belanja simpel (Nama Store, No Telp, Produk, Jumlah, Harga, Tanggal) | `plugins/tools/struk.js` |
| `.pdftext` | Fitur pdftoimg | `plugins/tools/pdftools.js` |
| `.pdftoimg` | Fitur pdftoimg | `plugins/tools/pdftools.js` |
| `.pdftojpg` | Ubah halaman PDF jadi gambar JPG | `plugins/tools/pdftojpg.js` |
| `.pdfwm` | Fitur pdftoimg | `plugins/tools/pdftools.js` |
| `.pekan` | Kalender bulanan, tambah hari/bulan, konversi zona waktu, nomor pekan | `plugins/tools/waktukit.js` |
| `.peng` | Bot otomatis menggepengkan gambar (compress height) | `plugins/tools/gepeng.js` |
| `.pengingat` | Pengingat (bertahan walau bot restart) | `plugins/tools/remind.js` |
| `.permutasi` | Matematika: faktor, FPB-KPK, persen, statistik, basis, kombinasi, fibonacci, kuadrat | `plugins/tools/mathkit.js` |
| `.persamaanlinear` | Selesaikan sistem 2 persamaan 2 variabel: a1 b1 c1 a2 b2 c2 | `plugins/tools/spldv.js` |
| `.persen` | Matematika: faktor, FPB-KPK, persen, statistik, basis, kombinasi, fibonacci, kuadrat | `plugins/tools/mathkit.js` |
| `.pesangc` | Kirim pesan ke group tertentu | `plugins/tools/kirimpesangc.js` |
| `.pesanmail` | Fitur pesanmail <id> | `plugins/tools/pesanmail.js` |
| `.pesanme` | Buat link WhatsApp wa.me dengan nomor dan pesan otomatis | `plugins/tools/whatsappme.js` |
| `.petimg` | Fitur petimg (dari vanXone-pack) | `plugins/tools/ai-petimg.js` |
| `.petvid` | Fitur petimg (dari vanXone-pack) | `plugins/tools/ai-petimg.js` |
| `.phisingataubukan` |  | `plugins/tools/cekphising.js` |
| `.photolive` | Fitur photolive | `plugins/tools/photolive.js` |
| `.photolive2` | Fitur photolive2 | `plugins/tools/photolive2.js` |
| `.photosong` | Gabungkan gambar + audio menjadi video (gambar diam + lagu) | `plugins/tools/addsong.js` |
| `.phytagoras` | Teorema Pythagoras: isi 2 sisi, kosongkan yang dicari dengan ? | `plugins/tools/pythagoras.js` |
| `.piano` | Menampilkan Widget Piano HTML Interaktif di WhatsApp | `plugins/tools/piano.js` |
| `.pianowidget` | Menampilkan Widget Piano HTML Interaktif di WhatsApp | `plugins/tools/piano.js` |
| `.pingwa` |  | `plugins/tools/waping.js` |
| `.pinjaman` | Simulasi cicilan: flat & anuitas (efektif) | `plugins/tools/cicilan.js` |
| `.piutang` | Catat hutang & piutang pribadi | `plugins/tools/hutang.js` |
| `.platnomor` | Info provinsi (ibukota & wilayah) dan kode plat nomor kendaraan | `plugins/tools/indonesia.js` |
| `.platsamsat` | Fitur samsat <plat nomor> | `plugins/tools/samsat.js` |
| `.plugin2case` | Convert format plugin Baileys ke switch-case | `plugins/tools/plugintocase.js` |
| `.pluginconvert` | Convert format plugin Baileys ke switch-case | `plugins/tools/plugintocase.js` |
| `.plugintocase` | Convert format plugin Baileys ke switch-case | `plugins/tools/plugintocase.js` |
| `.pmedia` | Mengirim gambar dan video yang ditautkan (Paired Media). | `plugins/tools/pairedmedia.js` |
| `.pngpdf` | Mengubah berbagai format gambar menjadi PDF | `plugins/tools/imgtopdf.js` |
| `.poll` | Buat polling WhatsApp (tambah -m untuk pilihan ganda) | `plugins/tools/poll.js` |
| `.pollch` | Membuat polling interaktif berbasis gambar khusus untuk dikirim ke Saluran (Newsletter) | `plugins/tools/imagepollch.js` |
| `.pollimg` | Membuat polling interaktif berbasis banyak gambar menggunakan URL | `plugins/tools/imagepoll.js` |
| `.polling` | Buat polling WhatsApp (tambah -m untuk pilihan ganda) | `plugins/tools/poll.js` |
| `.pomo` | Pomodoro: .pomodoro [fokus] [istirahat] • .pomodoro status • .pomodoro stop | `plugins/tools/pomodoro.js` |
| `.pomodoro` | Pomodoro: .pomodoro [fokus] [istirahat] • .pomodoro status • .pomodoro stop | `plugins/tools/pomodoro.js` |
| `.pone` | Fitur poneuploader | `plugins/tools/pone-uploader.js` |
| `.poneuploader` | Fitur poneuploader | `plugins/tools/pone-uploader.js` |
| `.portfolio` | Simulasi portofolio saham & crypto | `plugins/tools/portofolio.js` |
| `.porto` | Simulasi portofolio saham & crypto | `plugins/tools/portofolio.js` |
| `.portofolio` | Simulasi portofolio saham & crypto | `plugins/tools/portofolio.js` |
| `.potongsound` | Potong audio atau voice note sesuai durasi yang diinginkan | `plugins/tools/potongsound.js` |
| `.potongvn` | Potong audio atau voice note sesuai durasi yang diinginkan | `plugins/tools/potongsound.js` |
| `.pp` | Ambil foto profil (tag/reply, kosong = kamu) | `plugins/tools/getpp.js` |
| `.ppch` | Get foto profil channel/saluran WhatsApp | `plugins/tools/getppch.js` |
| `.ppchannel` | Get foto profil channel/saluran WhatsApp | `plugins/tools/getppch.js` |
| `.pph21` | Estimasi PPh 21 tahunan karyawan: PTKP, biaya jabatan, tarif progresif | `plugins/tools/pph21.js` |
| `.ppwa` | Fitur ppwa (dari vanXone-pack) | `plugins/tools/tools-getpp.js` |
| `.preset` | Generate teks preset auto copy 😈 | `plugins/tools/preset.js` |
| `.prima` | Bilangan prima, tabel perkalian, akar, pangkat, logaritma, trigonometri, derajat-radian | `plugins/tools/mathkit2.js` |
| `.primecalc` |  | `plugins/tools/primeff.js` |
| `.primeff` |  | `plugins/tools/primeff.js` |
| `.printstruk` | Membuat struk belanja simpel (Nama Store, No Telp, Produk, Jumlah, Harga, Tanggal) | `plugins/tools/struk.js` |
| `.promptcode` | Imported from × - vanXone </> V4.6 | `plugins/tools/codepromt.js` |
| `.provinsi` | Info provinsi (ibukota & wilayah) dan kode plat nomor kendaraan | `plugins/tools/indonesia.js` |
| `.proxy` | Imported from × - vanXone </> V4.6 | `plugins/tools/proxy.js` |
| `.prst` | Generate teks preset auto copy 😈 | `plugins/tools/preset.js` |
| `.ptt` | Fitur voice (dari vanXone-pack) | `plugins/tools/voice.js` |
| `.ptv` | Kirim video sebagai PTV (circle video) | `plugins/tools/o-ptv.js` |
| `.publicip` | Cek IP publik server bot | `plugins/tools/myip.js` |
| `.purestatus` | Convert document/link to image/video HD (Anti-Buffering) v2 | `plugins/tools/alultimate.js` |
| `.pushch` | Fitur pushch | `plugins/tools/pushch.js` |
| `.pushchannel` | Fitur pushch | `plugins/tools/pushch.js` |
| `.pushsaluran` | Fitur pushch | `plugins/tools/pushch.js` |
| `.pvideo` | Kirim video sebagai PTV (circle video) | `plugins/tools/o-ptv.js` |
| `.pythagoras` | Teorema Pythagoras: isi 2 sisi, kosongkan yang dicari dengan ? | `plugins/tools/pythagoras.js` |
| `.qr` | Fitur qr <teks/link> \| preset \| logo | `plugins/tools/qrpro.js` |
| `.qrcode` | Fitur qrcode | `plugins/tools/qrcode.js` |
| `.qrcodefile` | Mengupload media/file ke hosting cadangan dan membuat QR Code berisi URL file tersebut | `plugins/tools/qrcodefile.js` |
| `.qrcreate` | Generate QR code dari teks | `plugins/tools/txt2qr.js` |
| `.qrcustom` | Generate QR code custom dengan logo | `plugins/tools/qrcustom.js` |
| `.qrfile` | Mengupload media/file ke hosting cadangan dan membuat QR Code berisi URL file tersebut | `plugins/tools/qrcodefile.js` |
| `.qrlist` | Fitur qr <teks/link> \| preset \| logo | `plugins/tools/qrpro.js` |
| `.qrpro` | Fitur qr <teks/link> \| preset \| logo | `plugins/tools/qrpro.js` |
| `.qruguu` | Mengupload media/file ke hosting cadangan dan membuat QR Code berisi URL file tersebut | `plugins/tools/qrcodefile.js` |
| `.qrurl` | Convert link menjadi QR Code | `plugins/tools/tocodeqr.js` |
| `.qrwa` | Fitur qr <teks/link> \| preset \| logo | `plugins/tools/qrpro.js` |
| `.qrwifi` | Fitur qr <teks/link> \| preset \| logo | `plugins/tools/qrpro.js` |
| `.quoted` | Ambil JSON message dari pesan yang direply | `plugins/tools/q.js` |
| `.quotewa` | Membuat gambar quote WhatsApp | `plugins/tools/o-qwa.js` |
| `.qwa` | Membuat gambar quote WhatsApp | `plugins/tools/o-qwa.js` |
| `.radarmbg` | Fitur radarmbg <prov\|kabko\|kec\|kel\|sekolah\|menu> | `plugins/tools/radarmbg.js` |
| `.random` | Angka acak (.acak 1 100) atau UUID (.uuid) | `plugins/tools/acak.js` |
| `.rataan` | Statistik data: rata-rata, median, modus, simpangan baku, min/max | `plugins/tools/statistik.js` |
| `.raw` | Fitur raw | `plugins/tools/raw.js` |
| `.rbg` |  | `plugins/tools/removebg.js` |
| `.rch` | Reaction Channel WA VIP (× - vanXone </> API) - Auto Reaction Saluran | `plugins/tools/rch.js` |
| `.rch2` | Fitur rch2 (dari vanXone-pack) | `plugins/tools/rch2.js` |
| `.reactch2` | Fitur rch2 (dari vanXone-pack) | `plugins/tools/rch2.js` |
| `.reactchannel` | Fitur reactchannel (dari vanXone-pack) | `plugins/tools/rch-2.js` |
| `.reactchannel2` | Fitur rch2 (dari vanXone-pack) | `plugins/tools/rch2.js` |
| `.readmore` | Fitur readmore <teks\|teks> | `plugins/tools/readmore.js` |
| `.readqr` | Fitur readqr | `plugins/tools/readqr.js` |
| `.readtext` |  | `plugins/tools/ocr.js` |
| `.rebuild` | Round-trip edit — reply pesan interaktif (Button/ButtonV2/Carousel/AIRich) hasil bot lalu rekonstruksi via loadFrom() | `plugins/tools/remix.js` |
| `.recall` | Memunculkan isi pesan asli (teks/gambar/video/sticker) yang sudah dihapus, diambil dari pesan orang yang me-reply pesan tersebut | `plugins/tools/antide.js` |
| `.recognizemusic` | Identifikasi lagu dari audio | `plugins/tools/musikapaini.js` |
| `.recordweb` | Fitur recordweb <url> [desktop/iphone16/tab] [durasi] | `plugins/tools/recordweb.js` |
| `.regex` | Uji regex terhadap teks: /pola/flag teks | `plugins/tools/regex.js` |
| `.regextest` | Uji regex terhadap teks: /pola/flag teks | `plugins/tools/regex.js` |
| `.remind` | Pengingat (bertahan walau bot restart) | `plugins/tools/remind.js` |
| `.remini` | Fitur hdvideo | `plugins/tools/remini.js` |
| `.remini3` | Fitur hd3 | `plugins/tools/hd3.js` |
| `.reminiplay` | Jernihkan video jadi HD / 2K / 4K tanpa merusak rasio (reply video atau link) | `plugins/tools/hdvid.js` |
| `.remix` | Round-trip edit — reply pesan interaktif (Button/ButtonV2/Carousel/AIRich) hasil bot lalu rekonstruksi via loadFrom() | `plugins/tools/remix.js` |
| `.removebg` | Fitur removebg [stiker] | `plugins/tools/removebg-x.js` |
| `.removebg2` | Fitur removebg2 (dari vanXone-pack) | `plugins/tools/tools-rbg2.js` |
| `.removevocal` | Hapus vokal dari audio/video — hasilkan musik instrumental | `plugins/tools/vocalremover.js` |
| `.removewm` | Fitur removewm | `plugins/tools/removewm.js` |
| `.rename` | Fitur cekfile | `plugins/tools/filetools.js` |
| `.rep` | Beri +1 reputasi ke teman (1x sehari) dan lihat peringkat reputasi | `plugins/tools/rep.js` |
| `.repos` | Fitur repos | `plugins/tools/repos.js` |
| `.reputasi` | Beri +1 reputasi ke teman (1x sehari) dan lihat peringkat reputasi | `plugins/tools/rep.js` |
| `.resepkonversi` | Konversi takaran dapur (sdt, sdm, cup, gelas, ml, gram, oz, lb) | `plugins/tools/takaran.js` |
| `.resepskala` | Alat dapur: takaran cup/sendok ke gram, suhu oven, dan ubah porsi resep | `plugins/tools/takaran-x.js` |
| `.resize` | Ubah ukuran gambar (reply gambar) | `plugins/tools/resize.js` |
| `.resizevid` | Mengubah resolusi video tanpa mengubah rasio | `plugins/tools/resizevideo.js` |
| `.resizevideo` | Mengubah resolusi video tanpa mengubah rasio | `plugins/tools/resizevideo.js` |
| `.retrovhs` | Mengubah Foto menjadi Efek Kamera Retro VHS 90-an (Ultra Real) | `plugins/tools/fakevhs.js` |
| `.reverse` | Balik urutan huruf teks | `plugins/tools/balik.js` |
| `.ringkas` | Fitur ringkas <teks> | `plugins/tools/ringkas.js` |
| `.rmbg` | Menghapus background gambar | `plugins/tools/removebg-2.js` |
| `.rmcomment` | Hapus komentar dari kode (Premium Only) | `plugins/tools/cleanslash.js` |
| `.roi` | Kalkulator bisnis: margin & markup, harga jual, inflasi, ROI | `plugins/tools/bisnis.js` |
| `.roman` | Ubah angka ke angka Romawi dan sebaliknya | `plugins/tools/roman.js` |
| `.romawi` | Ubah angka ke angka Romawi dan sebaliknya | `plugins/tools/roman.js` |
| `.rot13` | Ubah teks: hex, rot13, caesar cipher, URL encode/decode | `plugins/tools/encoders.js` |
| `.rumus` | Kumpulan rumus matematika, fisika, dan kimia | `plugins/tools/rumus.js` |
| `.rumusbangun` | Hitung luas, keliling, volume bangun datar & ruang beserta rumusnya | `plugins/tools/bangun-x.js` |
| `.runhtml` | Reply ke kode HTML (teks atau file .html) buat dieksekusi jadi Rich HTML card yang bisa langsung dijalankan di WhatsApp. | `plugins/tools/htmltoeksekusi.js` |
| `.runindo` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.runjawa` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.runsunda` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.rusuhpanel` | Fitur rusuhpanel | `plugins/tools/rusuhpanel.js` |
| `.safelink` | Fitur urlscan | `plugins/tools/urlscan.js` |
| `.safelinku` | Fitur safelinku <url> | `plugins/tools/safelinku.js` |
| `.saham` | Grafik dan info IHSG terkini | `plugins/tools/ihsg.js` |
| `.sai` | Fitur toai (dari vanXone-pack) | `plugins/tools/toai.js` |
| `.samsat` | Fitur samsat <plat nomor> | `plugins/tools/samsat.js` |
| `.sandi` | Encode/decode teks: base64, hex, biner, url, rot13, caesar, balik | `plugins/tools/sandi.js` |
| `.satuan` | Konversi satuan (panjang, berat, suhu, data, dll) | `plugins/tools/convert.js` |
| `.saveweb2zip` | Salin website menjadi file ZIP | `plugins/tools/web2zip.js` |
| `.scanlink` | Fitur urlscan | `plugins/tools/urlscan.js` |
| `.scanrepo` | Scan repository GitHub untuk security risk | `plugins/tools/scanrepo.js` |
| `.scanrepodev` | Scan repository GitHub untuk security risk | `plugins/tools/scanrepo.js` |
| `.scantext` | Mengambil/membaca teks dari gambar (OCR) | `plugins/tools/textidentify.js` |
| `.schedule` | Jadwal pribadi: tambah, lihat hari ini/besok/semua, hapus | `plugins/tools/jadwal.js` |
| `.scrapesource` | Fitur cf-source | `plugins/tools/cf-source.js` |
| `.screenshot` |  | `plugins/tools/ssweb.js` |
| `.screenshot3` | Screenshot website dalam 3 versi (desktop, mobile, tablet) | `plugins/tools/ssweb-3hasil.js` |
| `.screenshotweb3` | Screenshot website dalam 3 versi (desktop, mobile, tablet) | `plugins/tools/ssweb-3hasil.js` |
| `.search` | Fitur search | `plugins/tools/search.js` |
| `.searchgist` | Imported from × - vanXone </> V4.6 | `plugins/tools/searchgist.js` |
| `.sekolah` | Fitur sekolah | `plugins/tools/sekolah.js` |
| `.selengkapnya` | Membuat teks baca selengkapnya (spoiler) | `plugins/tools/o-readmore.js` |
| `.seliisihtanggal` | Selisih dua tanggal (tahun, bulan, hari) | `plugins/tools/selisih.js` |
| `.selisih` | Selisih dua tanggal (tahun, bulan, hari) | `plugins/tools/selisih.js` |
| `.semuagaya` | 27 gaya tulisan unik: script, fraktur, terbalik, coret, zalgo, leet, alay, dll | `plugins/tools/gayatulis.js` |
| `.sendalbum` | Mengirim gambar dan video yang ditautkan (Paired Media). | `plugins/tools/pairedmedia.js` |
| `.sendam` | Alias: kirim link AM (pakai .amprem) | `plugins/tools/amsend.js` |
| `.sendch` | Fitur sendch (dari vanXone-pack) | `plugins/tools/upch.js` |
| `.sendgc` | Kirim pesan ke group tertentu | `plugins/tools/kirimpesangc.js` |
| `.sendngl` | Send NGL | `plugins/tools/o-sendngl.js` |
| `.serverhostmedia` | Nampilin daftar server host media beserta batas maksimalnya | `plugins/tools/hostmedia.js` |
| `.servis` | Hitung tagihan + pajak + service lalu bagi per orang | `plugins/tools/tip.js` |
| `.setberita` | Fitur notifberita (dari vanXone-pack) | `plugins/tools/notifberita.js` |
| `.setbotnama` | Mengubah nama profil bot | `plugins/tools/setname.js` |
| `.setchid2` | Varian broadcast ke channel dari × - vanXone </>. | `plugins/tools/upch2.js` |
| `.settoken` | Fitur settoken | `plugins/tools/settoken.js` |
| `.sfl` | Fitur sfl <url> | `plugins/tools/sfl.js` |
| `.sflbypass` | Fitur sfl <url> | `plugins/tools/sfl.js` |
| `.sharecl` | Salin isi link share claude.ai jadi file txt | `plugins/tools/claudeshare.js` |
| `.shareteks` | Imported from × - vanXone </> V4.6 | `plugins/tools/sharetext.js` |
| `.shazam` | Fitur shazam | `plugins/tools/shazam.js` |
| `.shazam2` | Kenali lagu dari audio/video, cari lagu, dan lihat detail + lirik (Shazam) | `plugins/tools/shazam2.js` |
| `.shazamcloud` | Kenali lagu dari audio/video, cari lagu, dan lihat detail + lirik (Shazam) | `plugins/tools/shazam2.js` |
| `.shio` | Cek zodiak & shio dari tanggal lahir | `plugins/tools/zodiak.js` |
| `.short` | Pendekkan link | `plugins/tools/shorten.js` |
| `.shorten` | Pendekkan link | `plugins/tools/shorten.js` |
| `.shortlink` | Shorten URL dengan Bitly | `plugins/tools/bitly.js` |
| `.shorturl` | Shorten URL dengan Bitly | `plugins/tools/bitly.js` |
| `.shz` | Kenali lagu dari audio/video, cari lagu, dan lihat detail + lirik (Shazam) | `plugins/tools/shazam2.js` |
| `.simpan` | Simpan teks/catatan cepat: .simpan <kunci> <isi>, .ambil <kunci>, .daftarsimpan, .hapussimpan <kunci> | `plugins/tools/simpan.js` |
| `.singkatan` | Kepanjangan singkatan umum (KTP, BPJS, UMKM, dst.) | `plugins/tools/singkatan.js` |
| `.sisimiring` | Teorema Pythagoras: isi 2 sisi, kosongkan yang dicari dengan ? | `plugins/tools/pythagoras.js` |
| `.sistempersamaan` | Selesaikan sistem 2 persamaan 2 variabel: a1 b1 c1 a2 b2 c2 | `plugins/tools/spldv.js` |
| `.sitekey` | Fitur sitekey | `plugins/tools/sitekey.js` |
| `.skalaresep` | Alat dapur: takaran cup/sendok ke gram, suhu oven, dan ubah porsi resep | `plugins/tools/takaran-x.js` |
| `.skiplink` | Bypass shortlink / skiplink menggunakan izen | `plugins/tools/izen.js` |
| `.sleepcalc` | Hitung jam tidur/bangun ideal (siklus 90 menit) | `plugins/tools/tidur.js` |
| `.slideshow` | Fitur kumpul | `plugins/tools/pooltools.js` |
| `.slowmo` | Ubah kecepatan video 0.5x - 3x (reply video) | `plugins/tools/speed.js` |
| `.smmbuy` | Order layanan Suntik Sosmed (SMM) — followers, likes, views, dll | `plugins/tools/smmorder.js` |
| `.smmcek` | Cek status pengerjaan order Suntik Sosmed (SMM) | `plugins/tools/smmstatus.js` |
| `.smmlist` | Lihat daftar layanan Suntik Sosmed (SMM) yang tersedia | `plugins/tools/smmservices.js` |
| `.smmorder` | Order layanan Suntik Sosmed (SMM) — followers, likes, views, dll | `plugins/tools/smmorder.js` |
| `.smmservices` | Lihat daftar layanan Suntik Sosmed (SMM) yang tersedia | `plugins/tools/smmservices.js` |
| `.smmstatus` | Cek status pengerjaan order Suntik Sosmed (SMM) | `plugins/tools/smmstatus.js` |
| `.smservices` | Lihat daftar layanan Suntik Sosmed (SMM) yang tersedia | `plugins/tools/smmservices.js` |
| `.sniffslop` | Fitur sniffslop | `plugins/tools/sniffslop.js` |
| `.sniffwa` | Fitur sniffwa <nomor> | `plugins/tools/sniffwa.js` |
| `.snippet` | Simpan teks/catatan cepat: .simpan <kunci> <isi>, .ambil <kunci>, .daftarsimpan, .hapussimpan <kunci> | `plugins/tools/simpan.js` |
| `.songfinder` |  | `plugins/tools/whatmusic.js` |
| `.songtovideo` | Gabungkan gambar + audio menjadi video (gambar diam + lagu) | `plugins/tools/addsong.js` |
| `.sonu3` | Fitur sonu3 (dari vanXone-pack) | `plugins/tools/ai-sonu3.js` |
| `.source` | Fitur source (dari vanXone-pack) | `plugins/tools/tools-source.js` |
| `.sourcesite` | Fitur webbuilder | `plugins/tools/webbuilder.js` |
| `.spamapibottele` | Fitur spamapibottele | `plugins/tools/spamapibottele.js` |
| `.spamngl` | Send NGL Spam | `plugins/tools/spamngl.js` |
| `.spamotp` |  | `plugins/tools/spamotp.js` |
| `.spampanel` | Fitur rusuhpanel | `plugins/tools/rusuhpanel.js` |
| `.spamtele` | Fitur spamapibottele | `plugins/tools/spamapibottele.js` |
| `.speechtotext` | Konversi voice note / audio ke teks (Speech-to-Text) | `plugins/tools/o-transkrip.js` |
| `.speed` | Ubah kecepatan video 0.5x - 3x (reply video) | `plugins/tools/speed.js` |
| `.speedtest` | Fitur speedtest | `plugins/tools/speedtest.js` |
| `.spin` | Roda keputusan, undi pemenang, bagi tim, dan urutan acak | `plugins/tools/acakan.js` |
| `.spldv` | Selesaikan sistem 2 persamaan 2 variabel: a1 b1 c1 a2 b2 c2 | `plugins/tools/spldv.js` |
| `.splitbill` | Bagi tagihan rata (opsional pajak & tip %) | `plugins/tools/patungan.js` |
| `.spoiler` | Membuat teks baca selengkapnya (spoiler) | `plugins/tools/o-readmore.js` |
| `.spongebob` | Ubah teks jadi gaya aLtErNaTiNg | `plugins/tools/mock.js` |
| `.spotifyvid` | Mengubah Video menjadi UI Pemutar Lagu Spotify (Custom Title & Artist + Dynamic Scale) | `plugins/tools/spotifyvid.js` |
| `.spotivid` | Mengubah Video menjadi UI Pemutar Lagu Spotify (Custom Title & Artist + Dynamic Scale) | `plugins/tools/spotifyvid.js` |
| `.ss3` | Screenshot website dalam 3 versi (desktop, mobile, tablet) | `plugins/tools/ssweb-3hasil.js` |
| `.sshp` |  | `plugins/tools/ssweb.js` |
| `.sspc` |  | `plugins/tools/ssweb.js` |
| `.sstab` | Mengambil screenshot website tampilan tablet | `plugins/tools/sstablet.js` |
| `.sstablet` | Mengambil screenshot website tampilan tablet | `plugins/tools/sstablet.js` |
| `.ssweb` | Fitur ssweb | `plugins/tools/ssweb-x.js` |
| `.ssweb-3hasil` | Screenshot website dalam 3 versi (desktop, mobile, tablet) | `plugins/tools/ssweb-3hasil.js` |
| `.ssweb3` | Screenshot website dalam 3 versi (desktop, mobile, tablet) | `plugins/tools/ssweb-3hasil.js` |
| `.stabilize` | Fitur stabilize [mode] | `plugins/tools/stabilize.js` |
| `.stalk` | Fitur stalk | `plugins/tools/stalk.js` |
| `.stalkgc` | Lihat info grup WhatsApp dari link undangannya | `plugins/tools/stalkgc.js` |
| `.stalkgithub` | Lihat profil & statistik akun GitHub | `plugins/tools/githubstalk.js` |
| `.stalkgroup` | Lihat info grup WhatsApp dari link undangannya | `plugins/tools/stalkgc.js` |
| `.stalkig` | Lihat profil Instagram publik (pengikut, postingan, bio) | `plugins/tools/igstalk.js` |
| `.stalkmc` | Stalk data profil / skin player Minecraft berdasarkan username | `plugins/tools/mcstalk.js` |
| `.stalktt` | Lihat profil & statistik akun TikTok | `plugins/tools/ttstalk.js` |
| `.stalktwitter` | Lihat profil akun Twitter/X | `plugins/tools/twitstalk.js` |
| `.stalkx` | Lihat profil akun Twitter/X | `plugins/tools/twitstalk.js` |
| `.stat` | Statistik data: rata-rata, median, modus, simpangan baku, min/max | `plugins/tools/statistik.js` |
| `.statdata` | Statistik data: rata-rata, median, modus, simpangan baku, min/max | `plugins/tools/statistik.js` |
| `.statistik` | Matematika: faktor, FPB-KPK, persen, statistik, basis, kombinasi, fibonacci, kuadrat | `plugins/tools/mathkit.js` |
| `.statusbotlive` | Fitur dashlive (dari vanXone-pack) | `plugins/tools/dashlive.js` |
| `.sticker2img` | Fitur sticker2img (dari vanXone-pack) | `plugins/tools/tools-toimg.js` |
| `.sticker2mp4` | Fitur webp2mp4 (dari vanXone-pack) | `plugins/tools/tools-togif.js` |
| `.stickerai` | Fitur toai (dari vanXone-pack) | `plugins/tools/toai.js` |
| `.stickertomp4` | Fitur webp2mp4 (dari vanXone-pack) | `plugins/tools/tools-togif.js` |
| `.stikertoimg` | Fitur sticker2img (dari vanXone-pack) | `plugins/tools/tools-toimg.js` |
| `.stoppomodoro` | Pomodoro: .pomodoro [fokus] [istirahat] • .pomodoro status • .pomodoro stop | `plugins/tools/pomodoro.js` |
| `.stopwatch` | Stopwatch pribadi dengan lap: start, lap, stop, cek | `plugins/tools/stopwatch.js` |
| `.streak` | Pelacak kebiasaan & streak harian | `plugins/tools/habit.js` |
| `.stream` | Demo efek streaming/mengetik — satu pesan teks diedit bertahap pakai fitur native WhatsApp message edit (protocolMessage type 14), tanpa reply/quote dan tanpa tag AI Bot. | `plugins/tools/typewriter.js` |
| `.streamtext` | Demo efek streaming/mengetik — satu pesan teks diedit bertahap pakai fitur native WhatsApp message edit (protocolMessage type 14), tanpa reply/quote dan tanpa tag AI Bot. | `plugins/tools/typewriter.js` |
| `.stretch` | ✨ Ai akan mengubah gambarmu jadi tinggi elegan~ | `plugins/tools/lonjong.js` |
| `.struk` | Membuat struk belanja simpel (Nama Store, No Telp, Produk, Jumlah, Harga, Tanggal) | `plugins/tools/struk.js` |
| `.stt` | Konversi voice note / audio ke teks (Speech-to-Text) | `plugins/tools/o-transkrip.js` |
| `.styleteks` | Mengubah teks biasa menjadi berbagai gaya tulisan keren (fancy text). | `plugins/tools/styleteks.js` |
| `.styletext` | Fitur styletext | `plugins/tools/styletext.js` |
| `.sub2unlock` | Fitur sub2unlock <url> | `plugins/tools/sub2unlock.js` |
| `.sub4unlock` | Fitur sub4unlock <url> | `plugins/tools/sub4unlock.js` |
| `.sunda` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.sunda2indo` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.sunda2jawa` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.sunda2js` | Fitur js2jawa <kode> | `plugins/tools/multiscript.js` |
| `.superhd` | Fitur hd3 | `plugins/tools/hd3.js` |
| `.suppbypass` | List shortlink yang bisa di-bypass | `plugins/tools/suppbypass.js` |
| `.supportbypass` | List shortlink yang bisa di-bypass | `plugins/tools/suppbypass.js` |
| `.suratizin` | Fitur kwitansi | `plugins/tools/docgen.js` |
| `.suratlamaran` | Fitur kwitansi | `plugins/tools/docgen.js` |
| `.svo` | Fitur svo | `plugins/tools/svo.js` |
| `.sweb` | Mengambil screenshot website tampilan tablet | `plugins/tools/sstablet.js` |
| `.swfake` | Generate gambar Fake Status WhatsApp | `plugins/tools/fakesw.js` |
| `.swhd` | Balikin document (video/gambar/sticker/audio yang dikirim sebagai file) jadi media aslinya | `plugins/tools/swhd.js` |
| `.t` | Fitur t (dari vanXone-pack) | `plugins/tools/tool-translate.js` |
| `.tabelkali` | Bilangan prima, tabel perkalian, akar, pangkat, logaritma, trigonometri, derajat-radian | `plugins/tools/mathkit2.js` |
| `.tabelperiodik` | Tabel periodik: cari unsur dari simbol, nama, atau nomor atom | `plugins/tools/unsur.js` |
| `.tabungan` | Simulasi tabungan/investasi bunga majemuk & target nabung | `plugins/tools/tabungan.js` |
| `.takaran` | Konversi takaran dapur (sdt, sdm, cup, gelas, ml, gram, oz, lb) | `plugins/tools/takaran.js` |
| `.taksiranlahir` | Hitung perkiraan hari lahir (Naegele) dari HPHT | `plugins/tools/hpl.js` |
| `.tambahhari` | Kalender bulanan, tambah hari/bulan, konversi zona waktu, nomor pekan | `plugins/tools/waktukit.js` |
| `.tanggalplus` | Info tanggal: hari ke-berapa dalam setahun, tahun kabisat, jumlah hari dalam bulan | `plugins/tools/tanggalplus.js` |
| `.tanya` | Tanya AI (gratis tanpa API key, atau pakai key sendiri) | `plugins/tools/ai.js` |
| `.targetnabung` | Keuangan: target nabung, bunga majemuk, inflasi, BEP, margin, harga jual, dana darurat | `plugins/tools/keuangan2.js` |
| `.tdee` | Kesehatan: bmi, kebutuhan air, tdee, zona detak jantung, jam tidur ideal | `plugins/tools/kesehatan.js` |
| `.tebalteks` | Teks tebal ala × - vanXone </> 😈💗 (4 style) | `plugins/tools/tebalteks.js` |
| `.teks2pdf` | Fitur pdftoimg | `plugins/tools/pdftools.js` |
| `.telebotspam` | Fitur spamapibottele | `plugins/tools/spamapibottele.js` |
| `.tempmail` | Email sementara (tempmail.lol): buat, cek kotak masuk, baca isi | `plugins/tools/tempmail.js` |
| `.tempmail2` | Email sementara #2 (lmngh): buat, cek inbox, baca isi + kode OTP | `plugins/tools/tempmail2.js` |
| `.terbilang` | Ubah angka menjadi tulisan kata (terbilang) | `plugins/tools/terbilang.js` |
| `.terjemah` | Terjemahkan teks (default ke Indonesia) | `plugins/tools/translate.js` |
| `.tes` | Fitur tes | `plugins/tools/tes.js` |
| `.tesautopostch` | Test autopost ke channel sekarang | `plugins/tools/tesautopostch.js` |
| `.testautopost` | Test autopost ke channel sekarang | `plugins/tools/tesautopostch.js` |
| `.testch` | Test autopost ke channel sekarang | `plugins/tools/tesautopostch.js` |
| `.text2binary` | Encode teks menjadi binary | `plugins/tools/ebinary.js` |
| `.text2biner` | Fitur text2biner <teks> | `plugins/tools/text2biner-x.js` |
| `.textidentify` | Mengambil/membaca teks dari gambar (OCR) | `plugins/tools/textidentify.js` |
| `.textstyle` | Fitur styletext | `plugins/tools/styletext.js` |
| `.texttobinary` |  | `plugins/tools/text2biner.js` |
| `.texttoqr` | Generate QR code dari teks | `plugins/tools/txt2qr.js` |
| `.tglhijriyah` | Konversi tanggal ke Hijriyah + hitung mundur hari besar Islam | `plugins/tools/hijri.js` |
| `.thanks` | Fitur tqto (dari vanXone-pack) | `plugins/tools/tqto.js` |
| `.thr` | Kalkulator THR, upah lembur, dan kadar emas (karat) | `plugins/tools/kerja.js` |
| `.tidur` | Kesehatan: bmi, kebutuhan air, tdee, zona detak jantung, jam tidur ideal | `plugins/tools/kesehatan.js` |
| `.tiktokstalk` | Lihat profil & statistik akun TikTok | `plugins/tools/ttstalk.js` |
| `.tim` | Bagi nama jadi tim acak, atau acak urutan giliran | `plugins/tools/tim.js` |
| `.time` | Jam di berbagai kota/zona waktu | `plugins/tools/waktu.js` |
| `.timeis` | Cek waktu Jakarta dari time.is | `plugins/tools/jam.js` |
| `.timestamp` | Konversi Unix timestamp <-> tanggal | `plugins/tools/epoch.js` |
| `.tinypng` | Fitur compressphoto | `plugins/tools/compressphoto.js` |
| `.tinyurl` | Pendekkan link | `plugins/tools/shorten.js` |
| `.tip` | Hitung tagihan + pajak + service lalu bagi per orang | `plugins/tools/tip.js` |
| `.tipresto` | Hitung tagihan restoran: service charge + pajak, dibagi per orang | `plugins/tools/tipresto.js` |
| `.titikimpas` | Titik impas usaha: biaya tetap, harga jual/unit, biaya variabel/unit | `plugins/tools/bep.js` |
| `.titlecase` | Ubah huruf: upper/lower/title/kalimat/camel/snake/kebab/swap | `plugins/tools/casing.js` |
| `.tm` | Email sementara (tempmail.lol): buat, cek kotak masuk, baca isi | `plugins/tools/tempmail.js` |
| `.tm2` | Email sementara #2 (lmngh): buat, cek inbox, baca isi + kode OTP | `plugins/tools/tempmail2.js` |
| `.tmail2` | Email sementara #2 (lmngh): buat, cek inbox, baca isi + kode OTP | `plugins/tools/tempmail2.js` |
| `.tmpfiles` | Fitur tmpfiles | `plugins/tools/tmpfiles.js` |
| `.toai` | Fitur toai (dari vanXone-pack) | `plugins/tools/toai.js` |
| `.toaisticker` | Fitur toai (dari vanXone-pack) | `plugins/tools/toai.js` |
| `.toaudio` | Ubah video/voice jadi MP3 (kirim/reply) | `plugins/tools/tomp3.js` |
| `.tocjs` | Imported from × - vanXone </> V4.6 | `plugins/tools/toesm-tocjs.js` |
| `.tocodeqr` | Convert link menjadi QR Code | `plugins/tools/tocodeqr.js` |
| `.todo` | Daftar tugas pribadi: .todo add <tugas> • done <no> • del <no> • edit <no> <teks> • clear | `plugins/tools/todo-x.js` |
| `.todoc` | Fitur cekfile | `plugins/tools/filetools.js` |
| `.toesm` | Imported from × - vanXone </> V4.6 | `plugins/tools/toesm-tocjs.js` |
| `.tofile` | Fitur tofile <namafile.ext> | `plugins/tools/tofile.js` |
| `.tohd` | Fitur tohd <reply video / dokumen foto/video> | `plugins/tools/tohd.js` |
| `.tojadul` | Ubah foto jadi burik/pecah ala rekaman jadul (downscale-upscale + blur ringan) | `plugins/tools/tojadul.js` |
| `.token` | Fitur token | `plugins/tools/token.js` |
| `.tolink` | Fitur tolink (dari vanXone-pack) | `plugins/tools/tools-tourl.js` |
| `.tomp3` | Ubah video/voice jadi MP3 (kirim/reply) | `plugins/tools/tomp3.js` |
| `.top4top` | Fitur top4top | `plugins/tools/top4top.js` |
| `.topdf` |  | `plugins/tools/img2pdf.js` |
| `.toprep` | Beri +1 reputasi ke teman (1x sehari) dan lihat peringkat reputasi | `plugins/tools/rep.js` |
| `.toprompt` | Fitur imageprompt (dari vanXone-pack) | `plugins/tools/ai-toprompt.js` |
| `.toptt` | Mengubah audio/video menjadi voice note | `plugins/tools/tovn.js` |
| `.toptv` | Fitur toptv | `plugins/tools/toptv.js` |
| `.totext` |  | `plugins/tools/ocr.js` |
| `.tourl` | Fitur tourl | `plugins/tools/tourl-x.js` |
| `.tourlmultiserver` |  | `plugins/tools/tourl.js` |
| `.tovid` | Perintah tovid | `plugins/tools/tovid.js` |
| `.tovn` | Fitur tovn | `plugins/tools/tovn-x.js` |
| `.tovoicenote` | Mengubah audio/video menjadi voice note | `plugins/tools/tovn.js` |
| `.tqto` | Fitur tqto (dari vanXone-pack) | `plugins/tools/tqto.js` |
| `.tr` | Terjemahkan teks (default ke Indonesia) | `plugins/tools/translate.js` |
| `.trackip` | Fitur trackip | `plugins/tools/trackip.js` |
| `.trackipv2` | Fitur trackipv2 | `plugins/tools/trackipv2.js` |
| `.tran` | Menerjemahkan teks ke berbagai bahasa (Google Translate) | `plugins/tools/translate-2.js` |
| `.transcribe` | Konversi voice note / audio ke teks (Speech-to-Text) | `plugins/tools/o-transkrip.js` |
| `.transkrip` | Konversi voice note / audio ke teks (Speech-to-Text) | `plugins/tools/o-transkrip.js` |
| `.transkripvideo` | Transkrip video dari URL menjadi teks (YouTube, mp4, dll) | `plugins/tools/o-videotranscribe.js` |
| `.translate` | Fitur translate <teks> | `plugins/tools/translate-x.js` |
| `.tricek` | Fitur cekkartutri | `plugins/tools/cekkartutri.js` |
| `.trigono` | Bilangan prima, tabel perkalian, akar, pangkat, logaritma, trigonometri, derajat-radian | `plugins/tools/mathkit2.js` |
| `.triinfo` | Fitur cektri2 | `plugins/tools/cektri.js` |
| `.trimsound` | Potong audio atau voice note sesuai durasi yang diinginkan | `plugins/tools/potongsound.js` |
| `.ts` | Menerjemahkan teks ke berbagai bahasa (Google Translate) | `plugins/tools/translate-2.js` |
| `.tth` | Fitur tth (dari vanXone-pack) | `plugins/tools/tth.js` |
| `.ttnotif` | Fitur ttnotif (dari vanXone-pack) | `plugins/tools/ttnotif.js` |
| `.tts` | Fitur tts | `plugins/tools/tts.js` |
| `.tts2` | Fitur tts2 [nomor] <teks> | `plugins/tools/tts2.js` |
| `.tts2list` | Fitur tts2 [nomor] <teks> | `plugins/tools/tts2.js` |
| `.ttsanime` | Text-to-speech suara karakter Umamusume, Genshin Impact & Sanobawitch (147 karakter) | `plugins/tools/ttsanime.js` |
| `.ttsanime-pick` | Text-to-speech suara karakter Umamusume, Genshin Impact & Sanobawitch (147 karakter) | `plugins/tools/ttsanime.js` |
| `.ttsiko` | Text-to-speech suara karakter Umamusume, Genshin Impact & Sanobawitch (147 karakter) | `plugins/tools/ttsanime.js` |
| `.ttslist` | Fitur tts | `plugins/tools/tts.js` |
| `.ttsprabowo` | Text-to-speech pakai suara Prabowo | `plugins/tools/ttsprabowo.js` |
| `.ttstalk` | Lihat profil & statistik akun TikTok | `plugins/tools/ttstalk.js` |
| `.tugas` | Daftar tugas pribadi: tambah, selesai, hapus | `plugins/tools/todo.js` |
| `.tulis` | Generate tulisan tangan di kertas | `plugins/tools/nulis.js` |
| `.tulisan` | Mengubah teks biasa menjadi berbagai gaya tulisan keren (fancy text). | `plugins/tools/styleteks.js` |
| `.turnstilebypass` | Fitur cfturnstile | `plugins/tools/cfturnstile.js` |
| `.tweetimage` | Membuat gambar screenshot aesthetic dari link postingan X (Twitter) | `plugins/tools/tweetss.js` |
| `.tweetimg` | Membuat gambar screenshot aesthetic dari link postingan X (Twitter) | `plugins/tools/tweetss.js` |
| `.tweetss` | Membuat gambar screenshot aesthetic dari link postingan X (Twitter) | `plugins/tools/tweetss.js` |
| `.twitstalk` | Lihat profil akun Twitter/X | `plugins/tools/twitstalk.js` |
| `.twitterstalk` | Lihat profil akun Twitter/X | `plugins/tools/twitstalk.js` |
| `.txt2img` | Fitur aiimg (dari vanXone-pack) | `plugins/tools/ai-text2img.js` |
| `.txt2qr` | Generate QR code dari teks | `plugins/tools/txt2qr.js` |
| `.txt2vid` | Fitur aivid (dari vanXone-pack) | `plugins/tools/ai-text2vid.js` |
| `.typewriter` | Demo efek streaming/mengetik — satu pesan teks diedit bertahap pakai fitur native WhatsApp message edit (protocolMessage type 14), tanpa reply/quote dan tanpa tag AI Bot. | `plugins/tools/typewriter.js` |
| `.uang` | Pencatat keuangan pribadi: pemasukan, pengeluaran, ringkasan bulanan | `plugins/tools/uang.js` |
| `.ubahukuran` | Ubah ukuran gambar (reply gambar) | `plugins/tools/resize.js` |
| `.uguu` | Fitur uguuuploader | `plugins/tools/uguu-uploder.js` |
| `.uguuuploader` | Fitur uguuuploader | `plugins/tools/uguu-uploder.js` |
| `.uidemo` | Demo widget interaktif A2UI (card, checkbox, form, button) | `plugins/tools/a2uidemo.js` |
| `.ukuranfile` | Konversi satuan data & hitung lama unduh (ukuran + kecepatan Mbps) | `plugins/tools/ukuranfile.js` |
| `.umamusume` | Text-to-speech suara karakter Umamusume, Genshin Impact & Sanobawitch (147 karakter) | `plugins/tools/ttsanime.js` |
| `.umur` | Hitung umur dari tanggal lahir | `plugins/tools/umur.js` |
| `.unblur` | Jernihkan & perbesar foto jadi HD (reply gambar). .hd = 2x, .hdr = 4x | `plugins/tools/hd.js` |
| `.unblurvideo` | Jernihkan video jadi HD / 2K / 4K tanpa merusak rasio (reply video atau link) | `plugins/tools/hdvid.js` |
| `.undi` | Roda keputusan, undi pemenang, bagi tim, dan urutan acak | `plugins/tools/acakan.js` |
| `.unggah` | Fitur unggah | `plugins/tools/unggah.js` |
| `.unhex` | Ubah teks: hex, rot13, caesar cipher, URL encode/decode | `plugins/tools/encoders.js` |
| `.unixtime` | Konversi Unix timestamp <-> tanggal | `plugins/tools/epoch.js` |
| `.unobf` | Deobfuscate/membongkar kode JavaScript yang teracak (javascript-obfuscator, dll) | `plugins/tools/dec.js` |
| `.unshorten` | Buka link pendek (bit.ly, tinyurl, dll) dan tampilkan tujuan akhirnya dengan aman | `plugins/tools/unshorten.js` |
| `.unsur` | Tabel periodik: cari unsur dari simbol, nama, atau nomor atom | `plugins/tools/unsur.js` |
| `.untung` | Hitung THR (sesuai masa kerja) dan laba/margin penjualan | `plugins/tools/finansial.js` |
| `.unzip` | Fitur cekfile | `plugins/tools/filetools.js` |
| `.up-pb` | Imported from × - vanXone </> V4.6 | `plugins/tools/uppastebin.js` |
| `.upch2` | Varian broadcast ke channel dari × - vanXone </>. | `plugins/tools/upch2.js` |
| `.upgh` |  | `plugins/tools/upgh.js` |
| `.uploadee` | Fitur uploadee | `plugins/tools/uploadee.js` |
| `.uploadgist` |  | `plugins/tools/gist.js` |
| `.uploadzass` | Fitur uploadzass | `plugins/tools/upload-zass.js` |
| `.uppastebin` | Imported from × - vanXone </> V4.6 | `plugins/tools/uppastebin.js` |
| `.upscale` | Jernihkan & perbesar foto jadi HD (reply gambar). .hd = 2x, .hdr = 4x | `plugins/tools/hd.js` |
| `.uptogist` |  | `plugins/tools/gist.js` |
| `.upvidey` | Fitur upvidey (dari vanXone-pack) | `plugins/tools/tools-upvidey.js` |
| `.url` |  | `plugins/tools/upgh.js` |
| `.url2pdf` | Fitur web2pdf | `plugins/tools/web2pdf.js` |
| `.urldecode` | Ubah teks: hex, rot13, caesar cipher, URL encode/decode | `plugins/tools/encoders.js` |
| `.urlencode` | Ubah teks: hex, rot13, caesar cipher, URL encode/decode | `plugins/tools/encoders.js` |
| `.urlscan` | Fitur urlscan | `plugins/tools/urlscan.js` |
| `.urutan` | Bagi nama jadi tim acak, atau acak urutan giliran | `plugins/tools/tim.js` |
| `.username` | Generate pilihan username keren berdasarkan nama, mode, & tema | `plugins/tools/usernamegen.js` |
| `.usernamegen` | Generate pilihan username keren berdasarkan nama, mode, & tema | `plugins/tools/usernamegen.js` |
| `.usernamewa` | Cek ketersediaan username WhatsApp | `plugins/tools/cekusername.js` |
| `.usia` | Hitung umur dari tanggal lahir | `plugins/tools/umur.js` |
| `.utang` | Catat hutang & piutang pribadi | `plugins/tools/hutang.js` |
| `.uuid` | Angka acak (.acak 1 100) atau UUID (.uuid) | `plugins/tools/acak.js` |
| `.vcam` | Menimpa UI Kamera iOS iPhone di atas Video (Size Presisi + Ultra HD) | `plugins/tools/fakecamvid.js` |
| `.vercel` | Deploy HTML atau file ZIP ke Vercel | `plugins/tools/deploy.js` |
| `.verifyam` | Alias: verifikasi AM (pakai .amprem) | `plugins/tools/amverif.js` |
| `.vgist` | Imported from × - vanXone </> V4.6 | `plugins/tools/vgist.js` |
| `.vhd` | Jernihkan video jadi HD / 2K / 4K tanpa merusak rasio (reply video atau link) | `plugins/tools/hdvid.js` |
| `.vhscam` | Mengubah Foto menjadi Efek Kamera Retro VHS 90-an (Ultra Real) | `plugins/tools/fakevhs.js` |
| `.video-transcribe` | Transkrip video dari URL menjadi teks (YouTube, mp4, dll) | `plugins/tools/o-videotranscribe.js` |
| `.videotranscribe` | Transkrip video dari URL menjadi teks (YouTube, mp4, dll) | `plugins/tools/o-videotranscribe.js` |
| `.vidhd` | Jernihkan video jadi HD / 2K / 4K tanpa merusak rasio (reply video atau link) | `plugins/tools/hdvid.js` |
| `.virtualpiano` | Menampilkan Widget Piano HTML Interaktif di WhatsApp | `plugins/tools/piano.js` |
| `.vn` | Fitur voice (dari vanXone-pack) | `plugins/tools/voice.js` |
| `.vocal` | Hapus vokal dari audio/video — hasilkan musik instrumental | `plugins/tools/vocalremover.js` |
| `.vocalremover` | Hapus vokal dari audio/video — hasilkan musik instrumental | `plugins/tools/vocalremover.js` |
| `.voice` | Fitur voice (dari vanXone-pack) | `plugins/tools/voice.js` |
| `.volume` | Hitung luas, keliling, volume bangun datar & ruang beserta rumusnya | `plugins/tools/bangun-x.js` |
| `.vote` | Buat polling WhatsApp (tambah -m untuk pilihan ganda) | `plugins/tools/poll.js` |
| `.wainspector` | Fitur wainspector <nomor> | `plugins/tools/wainspector.js` |
| `.waktu` | Jam di berbagai kota/zona waktu | `plugins/tools/waktu.js` |
| `.waktujakarta` | Cek waktu Jakarta dari time.is | `plugins/tools/jam.js` |
| `.waktuunduh` | Konversi satuan data & hitung lama unduh (ukuran + kecepatan Mbps) | `plugins/tools/ukuranfile.js` |
| `.walcraft` | Mencari dan mengunduh wallpaper HD dari Wallcraft | `plugins/tools/wallpaper.js` |
| `.wallcraft` | Mencari dan mengunduh wallpaper HD dari Wallcraft | `plugins/tools/wallpaper.js` |
| `.wallcraftsearch` | Mencari dan mengunduh wallpaper HD dari Wallcraft | `plugins/tools/wallpaper.js` |
| `.wallpaperscraft` | Mencari dan mengunduh wallpaper HD dari Wallcraft | `plugins/tools/wallpaper.js` |
| `.wame` | Buat link WhatsApp wa.me dengan nomor dan pesan otomatis | `plugins/tools/whatsappme.js` |
| `.waping` | Fitur waping | `plugins/tools/waping-x.js` |
| `.waport` |  | `plugins/tools/waping.js` |
| `.warna` | Kartu info warna: HEX/RGB/HSL, palet harmoni, dan cek kontras teks (WCAG) | `plugins/tools/warna.js` |
| `.weather2` | Perkiraan cuaca 5 hari ke depan dalam bentuk carousel | `plugins/tools/weather2.js` |
| `.web2apk` | Fitur webtoapk <url> <nama app> [\| package] | `plugins/tools/webtoapk.js` |
| `.web2apk_download` | Fitur web2apk_download | `plugins/tools/web2apk_download.js` |
| `.web2apk_v2` | Fitur web2apk_v2 | `plugins/tools/web2apk_v2.js` |
| `.web2apkv2` | Fitur web2apk_v2 | `plugins/tools/web2apk_v2.js` |
| `.web2pdf` | Fitur web2pdf | `plugins/tools/web2pdf.js` |
| `.web2zip` | Salin website menjadi file ZIP | `plugins/tools/web2zip.js` |
| `.webbuilder` | Fitur webbuilder | `plugins/tools/webbuilder.js` |
| `.webget` | Fetch dan simpan halaman web | `plugins/tools/fetchweb.js` |
| `.webp2mp4` | Fitur webp2mp4 (dari vanXone-pack) | `plugins/tools/tools-togif.js` |
| `.webphishing` |  | `plugins/tools/cekphising.js` |
| `.webppdf` | Mengubah berbagai format gambar menjadi PDF | `plugins/tools/imgtopdf.js` |
| `.webss` | Screenshot website | `plugins/tools/ssweb-2.js` |
| `.webtoapk` | Fitur webtoapk <url> <nama app> [\| package] | `plugins/tools/webtoapk.js` |
| `.webtopdf` | Fitur web2pdf | `plugins/tools/web2pdf.js` |
| `.weton` | Cek hari & pasaran Jawa dari sebuah tanggal | `plugins/tools/hari.js` |
| `.whatmusic` | Fitur whatmusic | `plugins/tools/whatmusic-x.js` |
| `.whatsappme` | Buat link WhatsApp wa.me dengan nomor dan pesan otomatis | `plugins/tools/whatsappme.js` |
| `.whois` | DNS Lookup untuk domain | `plugins/tools/lookup.js` |
| `.wiki` | Cari ringkasan di Wikipedia Indonesia | `plugins/tools/wiki.js` |
| `.wikipedia` | Cari ringkasan di Wikipedia Indonesia | `plugins/tools/wiki.js` |
| `.winrate` | Hitung kebutuhan win tanpa lose untuk mencapai target win rate di Mobile Legends. | `plugins/tools/hitungwrmlbb.js` |
| `.wishlist` | Daftar barang impian + target harga | `plugins/tools/wishlist.js` |
| `.wme` | Buat link WhatsApp wa.me dengan nomor dan pesan otomatis | `plugins/tools/whatsappme.js` |
| `.wordcount` | Alat teks: ubah huruf, hitung kata, palindrom, urutkan/unik/acak/nomori baris | `plugins/tools/textkit.js` |
| `.worldclock` | Jam dunia (.jam [kota]) dan konversi jam antar kota (.konversijam 15:00 jakarta tokyo) | `plugins/tools/worldclock.js` |
| `.write` | Generate tulisan tangan di kertas | `plugins/tools/nulis.js` |
| `.wrml` | Hitung kebutuhan win tanpa lose untuk mencapai target win rate di Mobile Legends. | `plugins/tools/hitungwrmlbb.js` |
| `.wrmlbb` | Hitung kebutuhan win tanpa lose untuk mencapai target win rate di Mobile Legends. | `plugins/tools/hitungwrmlbb.js` |
| `.xlcek` | Cek informasi paket dan kuota nomor XL/Axis secara detail | `plugins/tools/cekxl.js` |
| `.xlcheck` | Cek informasi paket dan kuota nomor XL/Axis secara detail | `plugins/tools/cekxl.js` |
| `.xstalk` | Lihat profil akun Twitter/X | `plugins/tools/twitstalk.js` |
| `.zakat` | Kalkulator zakat maal, penghasilan, dan fitrah | `plugins/tools/zakat.js` |
| `.zass` | Fitur uploadzass | `plugins/tools/upload-zass.js` |
| `.zipkan` | Fitur kumpul | `plugins/tools/pooltools.js` |
| `.zodiac` | Cek zodiak & shio dari tanggal lahir | `plugins/tools/zodiak.js` |
| `.zodiak` | Cek zodiak & shio dari tanggal lahir | `plugins/tools/zodiak.js` |
| `.zonajantung` | Kebutuhan air minum, berat badan ideal, zona detak jantung | `plugins/tools/sehat.js` |
| `.zonawaktu` | Kalender bulanan, tambah hari/bulan, konversi zona waktu, nomor pekan | `plugins/tools/waktukit.js` |

### rpg — 494 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.7eleven` | Fitur marketplace 7eleven | `plugins/rpg/marketplace.js` |
| `.acceptwar` | Terima tantangan clan war | `plugins/rpg/clanwaraccept.js` |
| `.achieve` | Achievement dan gelar RPG tambahan berbasis data. | `plugins/rpg/extra.js` |
| `.achievement` | Achievement dan gelar RPG tambahan berbasis data. | `plugins/rpg/extra.js` |
| `.addmoney` | Fitur addmoney | `plugins/rpg/addmoney-x.js` |
| `.addpasangan` | Fitur addpasangan | `plugins/rpg/addpasangan.js` |
| `.addrpg` | Fitur addrpg <field> <@user\|nomor> <jumlah> | `plugins/rpg/addrpg.js` |
| `.adv` | Berpetualang untuk mendapat Exp dan hadiah | `plugins/rpg/adventure.js` |
| `.aim` | Fitur aim | `plugins/rpg/aim.js` |
| `.airdrop` | Fitur airdrop | `plugins/rpg/airdrop.js` |
| `.aktivitasclan` | Lihat laporan aktivitas clan | `plugins/rpg/clanraport.js` |
| `.akuntiktok` | Imported from × - vanXone </> V4.6 | `plugins/rpg/akuntt.js` |
| `.akuntiktokprofile` | Imported from × - vanXone </> V4.6 | `plugins/rpg/akuntt.js` |
| `.akuntt` | Fitur akuntt | `plugins/rpg/akuntt-x.js` |
| `.akunyt` | Fitur akunyt | `plugins/rpg/akunyt.js` |
| `.alchemy` | Buat potion dan ramuan dari herba | `plugins/rpg/alchemy.js` |
| `.antar` | Nganter paket orang, awas anjing galak! | `plugins/rpg/kurir.js` |
| `.arab` | Konversi mata uang Rupiah ke Riyal Arab Saudi / sebaliknya | `plugins/rpg/riyal.js` |
| `.arena` | Bertarung di arena PvP | `plugins/rpg/arena.js` |
| `.atmall` | Fitur atmall | `plugins/rpg/atmall.js` |
| `.author` | Nulis cerpen atau artikel untuk dapet royalti | `plugins/rpg/nulis.js` |
| `.bag` | Melihat isi inventory RPG | `plugins/rpg/inventory.js` |
| `.bank` | Menu bank (cek, simpan, tarik, transfer, pinjam, bayar, bunga, rampok, polis, log) | `plugins/rpg/bank.js` |
| `.bankcek` | Fitur bankcek | `plugins/rpg/bankcek.js` |
| `.bansos` | Fitur korupsi | `plugins/rpg/bansos.js` |
| `.battle` | Bertarung di arena PvP | `plugins/rpg/arena.js` |
| `.beg` | Mengemis untuk mendapatkan uang receh | `plugins/rpg/beg.js` |
| `.belicoin` | Tukar EXP menjadi Koin | `plugins/rpg/buykoin.js` |
| `.belikoin` | Tukar EXP menjadi Koin | `plugins/rpg/buykoin.js` |
| `.belikota` | Fitur petadunia peta | `plugins/rpg/petadunia.js` |
| `.belipet` | Beli pet dari toko | `plugins/rpg/petshop.js` |
| `.belisaham` | Fitur saham | `plugins/rpg/saham.js` |
| `.bengkel` | Buka jasa tambal ban, awas ban meledak! | `plugins/rpg/nambalban.js` |
| `.beritasaham` | Fitur saham | `plugins/rpg/saham.js` |
| `.berladang` | Berladang untuk mendapat hasil panen | `plugins/rpg/berladang-x.js` |
| `.bersih` | Nyapu jalan, siapa tau nemu barang jatuh! | `plugins/rpg/nyapu.js` |
| `.bet` | Taruhan coin | `plugins/rpg/bet.js` |
| `.bigboss` | Lawan boss untuk hadiah besar | `plugins/rpg/boss.js` |
| `.blacksmith` | Tempa senjata dan armor dari material | `plugins/rpg/blacksmith.js` |
| `.bless` | Fitur bless | `plugins/rpg/bless.js` |
| `.blessnpc` | Fitur blessnpc | `plugins/rpg/blessnpc.js` |
| `.boss` | Lawan boss untuk hadiah besar | `plugins/rpg/boss.js` |
| `.bossbattle` | Imported from × - vanXone </> V4.6 | `plugins/rpg/bossbattle.js` |
| `.bossclan` | Fight boss clan untuk dapet XP dan reward | `plugins/rpg/clanboss.js` |
| `.bossfight` | Fitur bossfight | `plugins/rpg/bossfight.js` |
| `.bounty` | Ambil quest harian untuk reward bonus | `plugins/rpg/quest.js` |
| `.breed` | Breeding pets untuk mendapat pet baru | `plugins/rpg/breeding.js` |
| `.breeding` | Breeding pets untuk mendapat pet baru | `plugins/rpg/breeding-x.js` |
| `.brew` | Buat potion dan ramuan dari herba | `plugins/rpg/alchemy.js` |
| `.buah` | Fitur buah (dari vanXone-pack) | `plugins/rpg/rpg-buah.js` |
| `.buat` | Craft item dari materials | `plugins/rpg/craft.js` |
| `.buathadiah` | Buat code hadiah (owner) | `plugins/rpg/buathadiah.js` |
| `.buff` | Fitur buff | `plugins/rpg/buff.js` |
| `.build` | Fitur build | `plugins/rpg/build.js` |
| `.bulanan` | Fitur rpg-reward daily | `plugins/rpg/rpg-reward.js` |
| `.bunuh` | Imported from × - vanXone </> V4.6 | `plugins/rpg/hitman.js` |
| `.buru` | Berburu hewan untuk mendapat item | `plugins/rpg/berburu.js` |
| `.buy` | Beli item dari toko | `plugins/rpg/buy.js` |
| `.buyatm` | Fitur buyatm (dari vanXone-pack) | `plugins/rpg/rpg-buyatm.js` |
| `.buyfood` | Fitur marketplace 7eleven | `plugins/rpg/marketplace.js` |
| `.buykoin` | Tukar EXP menjadi Koin | `plugins/rpg/buykoin.js` |
| `.buypet` | Beli pet dari toko | `plugins/rpg/petshop.js` |
| `.cafe` | Fitur cafe cafemenu | `plugins/rpg/cafe.js` |
| `.cafeadd` | Fitur cafe cafemenu | `plugins/rpg/cafe.js` |
| `.cafelist` | Fitur cafe cafemenu | `plugins/rpg/cafe.js` |
| `.cafemenu` | Fitur cafe cafemenu | `plugins/rpg/cafe.js` |
| `.cafeopen` | Fitur cafe cafemenu | `plugins/rpg/cafe.js` |
| `.caferename` | Fitur cafe cafemenu | `plugins/rpg/cafe.js` |
| `.cafestock` | Fitur cafe cafemenu | `plugins/rpg/cafe.js` |
| `.cafeupgrade` | Fitur cafe cafemenu | `plugins/rpg/cafe.js` |
| `.cekkorupsi` | Cek statistik & riwayat korupsi kamu | `plugins/rpg/cekkorupsi.js` |
| `.ceklevel` | Fitur ceklevel | `plugins/rpg/ceklevel.js` |
| `.ceksn` | Fitur ceksn (dari vanXone-pack) | `plugins/rpg/xp-ceksn.js` |
| `.cekstamina` | Cek dan pulihkan stamina | `plugins/rpg/stamina.js` |
| `.challenge` | Daily challenge untuk hadiah spesial | `plugins/rpg/challenge.js` |
| `.checkin` | Checkin harian untuk dapet XP clan | `plugins/rpg/clanceckin.js` |
| `.chef` | Masak makanan untuk stamina dan HP | `plugins/rpg/cooking.js` |
| `.chest` | Buka treasure chest untuk hadiah random | `plugins/rpg/treasure.js` |
| `.chop` | Menebang pohon untuk mendapatkan kayu | `plugins/rpg/woodcut.js` |
| `.claim` | Fitur rpg-reward daily | `plugins/rpg/rpg-reward.js` |
| `.claimquest` | Klaim hadiah quest harian | `plugins/rpg/claimquest.js` |
| `.clan` | Sistem guild/clan | `plugins/rpg/guild.js` |
| `.clan-approve` | Setujui permintaan join (ketua): .clan-approve [all\|nomor] | `plugins/rpg/clan-approve.js` |
| `.clan-create` | Buat clan: .clan-create <nama> | `plugins/rpg/clan-create.js` |
| `.clan-delete` | Hapus clan milikmu (ketua) | `plugins/rpg/clan-delete.js` |
| `.clan-join` | Minta bergabung ke clan: .clan-join <nama> | `plugins/rpg/clan-join.js` |
| `.clan-leave` | Keluar dari clan | `plugins/rpg/clan-leave.js` |
| `.clan-list` | Daftar semua clan | `plugins/rpg/clan-list.js` |
| `.clan-member` | Daftar anggota clan: .clan-member <nama> | `plugins/rpg/clan-member.js` |
| `.clan-missions` | Misi harian & mingguan clan | `plugins/rpg/clan-missions.js` |
| `.clan-task` | Task clan | `plugins/rpg/clan-task.js` |
| `.clan-tournament` | Turnamen clan: create \| join \| start \| status | `plugins/rpg/clan-tournament.js` |
| `.clan-upgrade` | Upgrade level clan (ketua, bayar uang) | `plugins/rpg/clan-upgrade.js` |
| `.clan-war` | Mulai war melawan clan acak | `plugins/rpg/clan-war.js` |
| `.clanannounce` | Kirim pengumuman ke semua member clan | `plugins/rpg/clanannounce.js` |
| `.clanbalance` | Cek saldo kas clan | `plugins/rpg/clanbank.js` |
| `.clanbank` | Cek saldo kas clan | `plugins/rpg/clanbank-x.js` |
| `.clanboss` | Fight boss clan untuk dapet XP dan reward | `plugins/rpg/clanboss.js` |
| `.clanceckin` | Checkin harian untuk dapet XP clan | `plugins/rpg/clanceckin-x.js` |
| `.clancheckin` | Checkin harian untuk dapet XP clan | `plugins/rpg/clanceckin.js` |
| `.clancreate` | Buat clan baru | `plugins/rpg/clancreate-x.js` |
| `.clandemote` | Turunkan jabatan member | `plugins/rpg/clandemote.js` |
| `.clandesc` | Edit deskripsi clan | `plugins/rpg/clandesc-x.js` |
| `.clandescription` | Edit deskripsi clan | `plugins/rpg/clandesc.js` |
| `.clanevent` | Mulai raid event clan | `plugins/rpg/clanraid.js` |
| `.clanexp` | Lihat XP clan dan kontribusi member | `plugins/rpg/clanxp.js` |
| `.clanicon` | Set logo clan (reply gambar) | `plugins/rpg/logoclan.js` |
| `.claninfo` | Lihat info clan | `plugins/rpg/claninfo-x.js` |
| `.claninvite` | Invite & langsung tambahkan user ke clan | `plugins/rpg/claninvite.js` |
| `.clanjoin` | Gabung ke clan | `plugins/rpg/clanjoin-x.js` |
| `.clanjoinraid` | Join raid clan dan kill monster | `plugins/rpg/clanjoinraid-x.js` |
| `.clankick` | Kick member dari clan (leader only) | `plugins/rpg/clankick-x.js` |
| `.clanlb` | Lihat ranking clan | `plugins/rpg/clanleaderboard.js` |
| `.clanleaderboard` | Lihat ranking clan | `plugins/rpg/clanleaderboard-x.js` |
| `.clanleave` | Keluar dari clan | `plugins/rpg/clanleave-x.js` |
| `.clanlevel` | Lihat level clan | `plugins/rpg/clanlevel-x.js` |
| `.clanlogo` | Set logo clan (reply gambar) | `plugins/rpg/logoclan.js` |
| `.clanlvl` | Lihat level clan | `plugins/rpg/clanlevel.js` |
| `.clanmember` | Lihat daftar member clan | `plugins/rpg/clanmembers.js` |
| `.clanmembers` | Lihat daftar member clan | `plugins/rpg/clanmembers-x.js` |
| `.clanpromote` | Naikkan jabatan member (Co-Leader/Elder) | `plugins/rpg/clanpromote.js` |
| `.clanraid` | Mulai raid event clan | `plugins/rpg/clanraid-x.js` |
| `.clanraidboss` | Fight boss clan untuk dapet XP dan reward | `plugins/rpg/clanboss.js` |
| `.clanraidjoin` | Join raid clan dan kill monster | `plugins/rpg/clanjoinraid.js` |
| `.clanrank` | Lihat peringkat clan kamu | `plugins/rpg/clanrank-x.js` |
| `.clanraport` | Lihat laporan aktivitas clan | `plugins/rpg/clanraport-x.js` |
| `.clanrename` | Ganti nama clan | `plugins/rpg/clanrename.js` |
| `.clanreport` | Lihat laporan aktivitas clan | `plugins/rpg/clanraport.js` |
| `.clanupgrade` | Upgrade level clan menggunakan kas clan | `plugins/rpg/clanupgrade-x.js` |
| `.clanwar` | War melawan clan lain | `plugins/rpg/clanwar.js` |
| `.clanwaraccept` | Terima tantangan clan war | `plugins/rpg/clanwaraccept.js` |
| `.clanwarhistory` | Lihat riwayat clan war | `plugins/rpg/clanwarhistory-x.js` |
| `.clanwarscore` | Lihat skor clan war | `plugins/rpg/clanwarscore.js` |
| `.clanxp` | Lihat XP clan dan kontribusi member | `plugins/rpg/clanxp-x.js` |
| `.class` | Fitur class | `plugins/rpg/class.js` |
| `.cleaning` | Nyapu jalan, siapa tau nemu barang jatuh! | `plugins/rpg/nyapu.js` |
| `.climb` | Fitur menara | `plugins/rpg/menara.js` |
| `.codex` | Fitur codex | `plugins/rpg/codex.js` |
| `.codexitem` | Fitur codexitem | `plugins/rpg/codexitem.js` |
| `.coinflip` | Gambling coin flip | `plugins/rpg/coinflip.js` |
| `.collect` | Fitur collect | `plugins/rpg/collect.js` |
| `.combo` | Fitur combo | `plugins/rpg/combo.js` |
| `.cook` | Masak makanan dari resep | `plugins/rpg/cook.js` |
| `.cookbook` | Fitur cookbook | `plugins/rpg/cookbook.js` |
| `.cooking` | Masak makanan untuk stamina dan HP | `plugins/rpg/cooking-x.js` |
| `.couple-card` | Fitur couple-card | `plugins/rpg/couple-card.js` |
| `.couple-date` | Fitur couple-date | `plugins/rpg/couple-date.js` |
| `.couple-kasih` | Fitur couple-kasih | `plugins/rpg/couple-kasih.js` |
| `.couple-level` | Fitur couple-level lamar | `plugins/rpg/couple-level.js` |
| `.couple-selingkuh` | Fitur couple-selingkuh | `plugins/rpg/couple-selingkuh.js` |
| `.couple-tabungan` | Fitur couple-tabungan nabung | `plugins/rpg/couple-tabungan.js` |
| `.couple-top` | Fitur couple-top | `plugins/rpg/couple-top.js` |
| `.craft` | Craft armor (tulang + kulit) | `plugins/rpg/craft-x.js` |
| `.create` | Craft item dari materials | `plugins/rpg/craft.js` |
| `.createakun` | Fitur createakunyt createakun | `plugins/rpg/createakunyt.js` |
| `.createakunyt` | Fitur createakunyt createakun | `plugins/rpg/createakunyt.js` |
| `.createclan` | Buat clan baru | `plugins/rpg/clancreate.js` |
| `.creatett` | Fitur creatett <username> | `plugins/rpg/creatett.js` |
| `.crime` | Melakukan kejahatan membobol ATM (risiko tinggi) | `plugins/rpg/crime.js` |
| `.curi` | Melakukan kejahatan membobol ATM (risiko tinggi) | `plugins/rpg/crime.js` |
| `.curse` | Fitur curse | `plugins/rpg/curse.js` |
| `.dagang` | Dagang asongan keliling | `plugins/rpg/jualan.js` |
| `.daily` | Klaim hadiah harian | `plugins/rpg/daily.js` |
| `.dailybox` | Fitur dailybox | `plugins/rpg/dailybox.js` |
| `.dailyclan` | Checkin harian untuk dapet XP clan | `plugins/rpg/clanceckin.js` |
| `.dailyrpg` | Klaim hadiah harian | `plugins/rpg/dailyrpg.js` |
| `.darkmode` | Fitur darkmode | `plugins/rpg/darkmode.js` |
| `.death` | Fitur death | `plugins/rpg/death.js` |
| `.debuff` | Fitur debuff | `plugins/rpg/debuff.js` |
| `.defend` | Fitur defend | `plugins/rpg/defend.js` |
| `.demoteclan` | Turunkan jabatan member | `plugins/rpg/clandemote.js` |
| `.deposit` | Deposit berjangka (buat, cek, cair, batal) | `plugins/rpg/deposit.js` |
| `.deps` | Fitur deps | `plugins/rpg/deps.js` |
| `.desain` | Mengerjakan project online klien bule | `plugins/rpg/freelance.js` |
| `.dice` | Lempar dadu untuk gambling | `plugins/rpg/dice.js` |
| `.divorce` | Bercerai dari pasangan | `plugins/rpg/divorce.js` |
| `.dragonraid` | Fitur dragonraid | `plugins/rpg/dragonraid.js` |
| `.duel` | Duel PvP dengan player lain | `plugins/rpg/duel.js` |
| `.editdesc` | Edit deskripsi clan | `plugins/rpg/clandesc.js` |
| `.ekspedisi` | Kirim ekspedisi otomatis untuk item | `plugins/rpg/expedition.js` |
| `.element` | Fitur element | `plugins/rpg/element.js` |
| `.elementatk` | Fitur elementatk | `plugins/rpg/elementatk.js` |
| `.enchant` | Upgrade equipment dengan enchantment | `plugins/rpg/enchant.js` |
| `.endorse` | Fitur rpg-endorse endorse | `plugins/rpg/rpg-endorse.js` |
| `.energy` | Cek dan pulihkan stamina | `plugins/rpg/stamina.js` |
| `.equip` | Fitur equip | `plugins/rpg/equip.js` |
| `.escrow` | Fitur escrow | `plugins/rpg/escrow.js` |
| `.eventbuy` | Fitur rpg-eventshop eventshop | `plugins/rpg/rpg-eventshop.js` |
| `.eventshop` | Fitur rpg-eventshop eventshop | `plugins/rpg/rpg-eventshop.js` |
| `.exchange` | Fitur exchange | `plugins/rpg/exchange.js` |
| `.exp` | Kirim ekspedisi otomatis untuk item | `plugins/rpg/expedition.js` |
| `.expedition` | Kirim ekspedisi otomatis untuk item | `plugins/rpg/expedition-x.js` |
| `.expoint` | Imported from × - vanXone </> V4.6 | `plugins/rpg/pointxp.js` |
| `.exptocoin` | Tukar EXP menjadi Koin | `plugins/rpg/buykoin.js` |
| `.exptokoin` | Tukar EXP menjadi Koin | `plugins/rpg/buykoin.js` |
| `.extra` | Achievement dan gelar RPG tambahan berbasis data. | `plugins/rpg/extra.js` |
| `.farm` | Berladang untuk mendapat hasil panen | `plugins/rpg/berladang.js` |
| `.fight` | Bertarung di arena PvP | `plugins/rpg/arena.js` |
| `.fightnaga` | Fitur fightnaga | `plugins/rpg/fightnaga.js` |
| `.fightphonix` | Imported from × - vanXone </> V4.6 | `plugins/rpg/phonix.js` |
| `.finaltrial` | Fitur finaltrial | `plugins/rpg/finaltrial.js` |
| `.fish` | Fitur fish | `plugins/rpg/fish.js` |
| `.foodshop` | Fitur marketplace 7eleven | `plugins/rpg/marketplace.js` |
| `.forage` | Fitur forage | `plugins/rpg/forage.js` |
| `.forge` | Tempa senjata dan armor dari material | `plugins/rpg/blacksmith.js` |
| `.fortify` | Fitur fortify | `plugins/rpg/fortify.js` |
| `.freelance` | Mengerjakan project online klien bule | `plugins/rpg/freelance.js` |
| `.freelimit` | Fitur freelimit | `plugins/rpg/freelimit.js` |
| `.fruit` | Fitur buah (dari vanXone-pack) | `plugins/rpg/rpg-buah.js` |
| `.fruitbonanza` | Fruit Bonanza slot machine dengan UI HTML interaktif. | `plugins/rpg/slotui.js` |
| `.fyp` | Fitur rpg-endorse endorse | `plugins/rpg/rpg-endorse.js` |
| `.gacha` | Fitur gacha | `plugins/rpg/gacha.js` |
| `.gaji` | Imported from × - vanXone </> V4.6 | `plugins/rpg/gajian.js` |
| `.gajian` | Imported from × - vanXone </> V4.6 | `plugins/rpg/gajian.js` |
| `.gamble` | Bermain casino untuk judi | `plugins/rpg/casino.js` |
| `.garden` | Berkebun dan panen tanaman | `plugins/rpg/garden.js` |
| `.gbank` | Fitur gbank | `plugins/rpg/gbank.js` |
| `.gelar` | Achievement dan gelar RPG tambahan berbasis data. | `plugins/rpg/extra.js` |
| `.gift` | Beri hadiah ke pasangan untuk meningkatkan love | `plugins/rpg/gift.js` |
| `.gojek` | Ngojek untuk mendapat uang | `plugins/rpg/ngojek.js` |
| `.grab` | Fitur grab | `plugins/rpg/grab-x.js` |
| `.groket` | Imported from × - vanXone </> V4.6 | `plugins/rpg/roket.js` |
| `.guild` | Buat/join guild | `plugins/rpg/guild-x.js` |
| `.guildcreate` | Buat clan baru | `plugins/rpg/clancreate.js` |
| `.guildinfo` | Lihat info clan | `plugins/rpg/claninfo.js` |
| `.guildjoin` | Gabung ke clan | `plugins/rpg/clanjoin.js` |
| `.guildleave` | Keluar dari clan | `plugins/rpg/clanleave.js` |
| `.guildmembers` | Lihat daftar member clan | `plugins/rpg/clanmembers.js` |
| `.guildrank` | Lihat ranking clan | `plugins/rpg/clanleaderboard.js` |
| `.guildrename` | Ganti nama clan | `plugins/rpg/clanrename.js` |
| `.guildwar` | War melawan clan lain | `plugins/rpg/clanwar.js` |
| `.hadiah` | Beri hadiah ke pasangan untuk meningkatkan love | `plugins/rpg/gift.js` |
| `.happyhour` | Fitur gacha | `plugins/rpg/gacha.js` |
| `.harian` | Fitur rpg-reward daily | `plugins/rpg/rpg-reward.js` |
| `.hero` | Fitur hero | `plugins/rpg/hero.js` |
| `.hewanku` | Kelola pet/hewan peliharaan | `plugins/rpg/pet.js` |
| `.hidup` | Mode bertahan hidup: cek kondisi, beli & konsumsi makanan, tidur, rumah sakit. Setiap fitur bot memakai energi, saldo, dan limit. | `plugins/survival/hidup.js` |
| `.historywar` | Lihat riwayat clan war | `plugins/rpg/clanwarhistory.js` |
| `.hitman` | Fitur hitman | `plugins/rpg/hitman-x.js` |
| `.hourly` | Klaim hadiah per jam | `plugins/rpg/hourly.js` |
| `.hunt` | Berburu, dapat drop + exp | `plugins/rpg/hunt-x.js` |
| `.huntanimal` | Berburu hewan untuk mendapat item | `plugins/rpg/berburu.js` |
| `.huntboss` | Fitur huntboss | `plugins/rpg/huntboss.js` |
| `.hunting` | Berburu hewan untuk mendapatkan daging dan kulit | `plugins/rpg/hunt.js` |
| `.huntwild` | Fitur huntwild | `plugins/rpg/huntwild.js` |
| `.idolku` | Karir idol ala × - vanXone </> — stage, rank, showdown, dan lainnya | `plugins/rpg/idolku.js` |
| `.infoclan` | Lihat info clan | `plugins/rpg/claninfo.js` |
| `.inv` | Lihat inventory | `plugins/rpg/inv.js` |
| `.invasion` | Fitur invasion | `plugins/rpg/invasion.js` |
| `.invite` | Fitur invite | `plugins/rpg/invite.js` |
| `.inviteclan` | Invite & langsung tambahkan user ke clan | `plugins/rpg/claninvite.js` |
| `.istirahat` | Istirahat untuk pulihkan HP dan stamina | `plugins/rpg/meditation.js` |
| `.itemuse` | Fitur itemuse | `plugins/rpg/itemuse.js` |
| `.jadiroket` | Imported from × - vanXone </> V4.6 | `plugins/rpg/roket.js` |
| `.jambahagia` | Fitur gacha | `plugins/rpg/gacha.js` |
| `.jb` | Fitur judibola (dari vanXone-pack) | `plugins/rpg/rpg-judibola.js` |
| `.jelajah` | Fitur petadunia peta | `plugins/rpg/petadunia.js` |
| `.jobchange` | Fitur jobchange | `plugins/rpg/jobchange.js` |
| `.joinclan` | Gabung ke clan | `plugins/rpg/clanjoin.js` |
| `.jual` | Fitur jual <item> <jumlah> | `plugins/rpg/jual.js` |
| `.jualan` | Dagang asongan keliling | `plugins/rpg/jualan.js` |
| `.jualkota` | Fitur petadunia peta | `plugins/rpg/petadunia.js` |
| `.jualsaham` | Fitur saham | `plugins/rpg/saham.js` |
| `.jualsemua` | Jual semua item yang bisa dijual sekaligus | `plugins/rpg/sellall.js` |
| `.judibola` | Fitur judibola (dari vanXone-pack) | `plugins/rpg/rpg-judibola.js` |
| `.kabur` | Fitur penjara @tag | `plugins/rpg/penjara.js` |
| `.kandang` | Fitur kandang (dari vanXone-pack) | `plugins/rpg/rpg-kandang.js` |
| `.kangparkir` | Jadi tukang parkir minimarket, waspada satpol PP! | `plugins/rpg/parkir.js` |
| `.karirai` | Karir idol ala × - vanXone </> — stage, rank, showdown, dan lainnya | `plugins/rpg/idolku.js` |
| `.karung` | Fitur karung | `plugins/rpg/karung.js` |
| `.kasclan` | Cek saldo kas clan | `plugins/rpg/clanbank.js` |
| `.kasih` | Beri hadiah ke pasangan untuk meningkatkan love | `plugins/rpg/gift.js` |
| `.kawin` | Breeding pets untuk mendapat pet baru | `plugins/rpg/breeding.js` |
| `.kayu` | Menebang pohon untuk mendapatkan kayu | `plugins/rpg/woodcut.js` |
| `.kebun` | Berkebun dan panen tanaman | `plugins/rpg/garden.js` |
| `.kelompok` | Sistem guild/clan | `plugins/rpg/guild.js` |
| `.kickclan` | Kick member dari clan (leader only) | `plugins/rpg/clankick.js` |
| `.kingdom` | Fitur kingdom | `plugins/rpg/kingdom.js` |
| `.koboy` | Imported from × - vanXone </> V4.6 | `plugins/rpg/koboy.js` |
| `.koboy-beli` | Fitur koboy-beli | `plugins/rpg/koboy-beli.js` |
| `.koboy-cair` | Fitur koboy-cair | `plugins/rpg/koboy-cair.js` |
| `.koboy-cekstok` | Fitur koboy-cekstok | `plugins/rpg/koboy-cekstok.js` |
| `.koboy-daftar` | Fitur koboy-daftar | `plugins/rpg/koboy-daftar.js` |
| `.koboy-daily` | Fitur koboy-daily | `plugins/rpg/koboy-daily.js` |
| `.koboy-equip` | Fitur koboy-equip | `plugins/rpg/koboy-equip.js` |
| `.koboy-help` | Fitur koboy-help | `plugins/rpg/koboy-help.js` |
| `.koboy-helprole` | Fitur koboy-helprole | `plugins/rpg/koboy-helprole.js` |
| `.koboy-hukum` | Fitur koboy-hukum | `plugins/rpg/koboy-hukum.js` |
| `.koboy-invest` | Fitur koboy-invest | `plugins/rpg/koboy-invest.js` |
| `.koboy-jual` | Fitur koboy-jual | `plugins/rpg/koboy-jual.js` |
| `.koboy-kerja` | Fitur koboy-kerja | `plugins/rpg/koboy-kerja.js` |
| `.koboy-kerja_berani` | Fitur koboy-kerja_berani | `plugins/rpg/koboy-kerja_berani.js` |
| `.koboy-kirim` | Fitur koboy-kirim | `plugins/rpg/koboy-kirim.js` |
| `.koboy-kota` | Fitur koboy-kota | `plugins/rpg/koboy-kota.js` |
| `.koboy-lepas` | Fitur koboy-lepas | `plugins/rpg/koboy-lepas.js` |
| `.koboy-level` | Fitur koboy-level | `plugins/rpg/koboy-level.js` |
| `.koboy-leveltop` | Fitur koboy-leveltop | `plugins/rpg/koboy-leveltop.js` |
| `.koboy-minum` | Fitur koboy-minum | `plugins/rpg/koboy-minum.js` |
| `.koboy-misi` | Fitur koboy-misi | `plugins/rpg/koboy-misi.js` |
| `.koboy-peran` | Fitur koboy-peran | `plugins/rpg/koboy-peran.js` |
| `.koboy-rampok` | Fitur koboy-rampok | `plugins/rpg/koboy-rampok.js` |
| `.koboy-rank` | Fitur koboy-rank | `plugins/rpg/koboy-rank.js` |
| `.koboy-setor` | Fitur koboy-setor | `plugins/rpg/koboy-setor.js` |
| `.koboy-skill` | Fitur koboy-skill | `plugins/rpg/koboy-skill.js` |
| `.koboy-status` | Fitur koboy-status | `plugins/rpg/koboy-status.js` |
| `.koboy-tangkap` | Fitur koboy-tangkap | `plugins/rpg/koboy-tangkap.js` |
| `.koboy-tarik` | Fitur koboy-tarik | `plugins/rpg/koboy-tarik.js` |
| `.koboy-tebak` | Fitur koboy-tebak | `plugins/rpg/koboy-tebak.js` |
| `.koboy-tembak` | Fitur koboy-tembak | `plugins/rpg/koboy-tembak.js` |
| `.koboy-top` | Fitur koboy-top | `plugins/rpg/koboy-top.js` |
| `.koboy-topkoboy` | Fitur koboy-topkoboy | `plugins/rpg/koboy-topkoboy.js` |
| `.koboy-wanted` | Fitur koboy-wanted | `plugins/rpg/koboy-wanted.js` |
| `.koboykejar` | Fitur koboykejar | `plugins/rpg/koboykejar.js` |
| `.kodeinvite` | Fitur invite | `plugins/rpg/invite.js` |
| `.koding` | Mengerjakan project online klien bule | `plugins/rpg/freelance.js` |
| `.kondisi` | Mode bertahan hidup: cek kondisi, beli & konsumsi makanan, tidur, rumah sakit. Setiap fitur bot memakai energi, saldo, dan limit. | `plugins/survival/hidup.js` |
| `.konser` | Ngamen di jalanan untuk mencari koin | `plugins/rpg/ngamen.js` |
| `.konversiriyal` | Konversi mata uang Rupiah ke Riyal Arab Saudi / sebaliknya | `plugins/rpg/riyal.js` |
| `.korupsistats` | Cek statistik & riwayat korupsi kamu | `plugins/rpg/cekkorupsi.js` |
| `.kumpulsampah` | Memulung untuk mengumpulkan barang | `plugins/rpg/mulung.js` |
| `.kurir` | Nganter paket orang, awas anjing galak! | `plugins/rpg/kurir.js` |
| `.kursriyal` | Konversi mata uang Rupiah ke Riyal Arab Saudi / sebaliknya | `plugins/rpg/riyal.js` |
| `.lamar` | Fitur couple-level lamar | `plugins/rpg/couple-level.js` |
| `.laporanclan` | Lihat laporan aktivitas clan | `plugins/rpg/clanraport.js` |
| `.latihan` | Latihan untuk meningkatkan stats | `plugins/rpg/training.js` |
| `.lb` | Fitur rpg-leaderboard | `plugins/rpg/rpg-leaderboard.js` |
| `.lbkaya` | Ranking orang paling kaya ala × - vanXone </> dengan dashboard keren 💰🔥 | `plugins/rpg/leaderboardorkay.js` |
| `.lbmiskin` | Ranking orang paling miskin versi × - vanXone </> 🗿💸 | `plugins/rpg/leaderboardorkismin.js` |
| `.leaderboard` | Fitur rpg-leaderboard | `plugins/rpg/rpg-leaderboard.js` |
| `.leaderboard-orang-kaya` | Ranking orang paling kaya ala × - vanXone </> dengan dashboard keren 💰🔥 | `plugins/rpg/leaderboardorkay.js` |
| `.leaderboard-orang-miskin` | Ranking orang paling miskin versi × - vanXone </> 🗿💸 | `plugins/rpg/leaderboardorkismin.js` |
| `.leaderboardkaya` | Ranking orang paling kaya ala × - vanXone </> dengan dashboard keren 💰🔥 | `plugins/rpg/leaderboardorkay.js` |
| `.leaderboardorkay` | Ranking orang paling kaya ala vanXone AI dengan dashboard keren 💰🔥 | `plugins/rpg/leaderboardorkay-x.js` |
| `.leaderboardorkismin` | Ranking orang paling miskin versi vanXone AI 🗿💸 | `plugins/rpg/leaderboardorkismin-x.js` |
| `.learnskill` | Fitur learnskill | `plugins/rpg/learnskill.js` |
| `.leaveclan` | Keluar dari clan | `plugins/rpg/clanleave.js` |
| `.levelclan` | Lihat level clan | `plugins/rpg/clanlevel.js` |
| `.levelupclan` | Upgrade level clan menggunakan kas clan | `plugins/rpg/clanupgrade.js` |
| `.leveluprpg` | Toggle notifikasi level up RPG | `plugins/rpg/leveluprpg.js` |
| `.listfruit` | Fitur buah (dari vanXone-pack) | `plugins/rpg/rpg-buah.js` |
| `.listfruits` | Fitur buah (dari vanXone-pack) | `plugins/rpg/rpg-buah.js` |
| `.listhadiah` | Lihat daftar code hadiah (owner) | `plugins/rpg/listhadiah.js` |
| `.live` | Live streaming game dapet donasi besar tapi resiko dibanned platform! | `plugins/rpg/streamer.js` |
| `.liveig` | Fitur liveig (dari vanXone-pack) | `plugins/rpg/rpg-liveig.js` |
| `.livetiktok` | Fitur livetiktok (dari vanXone-pack) | `plugins/rpg/rpg-livetiktok.js` |
| `.livett` | Fitur livett <judul> | `plugins/rpg/livett.js` |
| `.liveyt` | Fitur liveyt (dari vanXone-pack) | `plugins/rpg/rpg-liveyt.js` |
| `.logoclan` | Set logo clan (reply gambar) | `plugins/rpg/logoclan-x.js` |
| `.loot` | Fitur loot | `plugins/rpg/loot.js` |
| `.lore` | Fitur lore | `plugins/rpg/lore.js` |
| `.lottery` | Gacha/lottery untuk hadiah random | `plugins/rpg/lottery.js` |
| `.lvluprpg` | Toggle notifikasi level up RPG | `plugins/rpg/leveluprpg.js` |
| `.mailbox` | Fitur mailbox | `plugins/rpg/mailbox.js` |
| `.makan` | Mode bertahan hidup: cek kondisi, beli & konsumsi makanan, tidur, rumah sakit. Setiap fitur bot memakai energi, saldo, dan limit. | `plugins/survival/hidup.js` |
| `.maling` | Mencopet orang di pasar (lebih berisiko dari crime) | `plugins/rpg/maling.js` |
| `.map` | Fitur map | `plugins/rpg/map.js` |
| `.market` | Jual/beli di pasar antar player | `plugins/rpg/market.js` |
| `.marketplace` | Fitur marketplace 7eleven | `plugins/rpg/marketplace.js` |
| `.marketstall` | Fitur marketplace 7eleven | `plugins/rpg/marketplace.js` |
| `.markir` | Jadi tukang parkir minimarket, waspada satpol PP! | `plugins/rpg/parkir.js` |
| `.marry` | Menikahi player lain | `plugins/rpg/marry.js` |
| `.mbeli` | Fitur rpg-market market | `plugins/rpg/rpg-market.js` |
| `.medal` | Fitur medal | `plugins/rpg/medal.js` |
| `.meditation` | Istirahat untuk pulihkan HP dan stamina | `plugins/rpg/meditation-x.js` |
| `.megrab` | Imported from × - vanXone </> V4.6 | `plugins/rpg/grab.js` |
| `.membunuh` | Fitur membunuh *@tag* | `plugins/rpg/membunuh.js` |
| `.menara` | Fitur menara | `plugins/rpg/menara.js` |
| `.menaratop` | Fitur menara | `plugins/rpg/menara.js` |
| `.mencuri` | Mencuri dari NPC untuk gold | `plugins/rpg/steal.js` |
| `.mengocok` | Fitur ngocok (dari vanXone-pack) | `plugins/rpg/rpg-ngocok.js` |
| `.merchant` | Jual beli item ke NPC merchant | `plugins/rpg/merchant.js` |
| `.mine` | Fitur mine | `plugins/rpg/mine.js` |
| `.minecraftbattle` | Imported from × - vanXone </> V4.6 | `plugins/rpg/minecraftbattle.js` |
| `.mingguan` | Fitur rpg-reward daily | `plugins/rpg/rpg-reward.js` |
| `.minta` | Mengemis untuk mendapatkan uang receh | `plugins/rpg/beg.js` |
| `.minum` | Mode bertahan hidup: cek kondisi, beli & konsumsi makanan, tidur, rumah sakit. Setiap fitur bot memakai energi, saldo, dan limit. | `plugins/survival/hidup.js` |
| `.misi` | Ambil quest harian untuk reward bonus | `plugins/rpg/quest.js` |
| `.misi-bk` | Fitur misi | `plugins/rpg/misi-bk.js` |
| `.mission` | Ambil quest harian untuk reward bonus | `plugins/rpg/quest.js` |
| `.mjual` | Fitur rpg-market market | `plugins/rpg/rpg-market.js` |
| `.mku` | Fitur rpg-market market | `plugins/rpg/rpg-market.js` |
| `.monthly` | Fitur rpg-reward daily | `plugins/rpg/rpg-reward.js` |
| `.mount` | Fitur mount | `plugins/rpg/mount.js` |
| `.mountfeed` | Fitur mountfeed | `plugins/rpg/mountfeed.js` |
| `.mtarik` | Fitur rpg-market market | `plugins/rpg/rpg-market.js` |
| `.mulai` | Fitur mulai | `plugins/rpg/mulai.js` |
| `.mutate` | Fitur mutate | `plugins/rpg/mutate.js` |
| `.my` | Fitur my (dari vanXone-pack) | `plugins/rpg/xp-profile.js` |
| `.myclan` | Lihat info clan | `plugins/rpg/claninfo.js` |
| `.mypet` | Kelola pet/hewan peliharaan | `plugins/rpg/pet.js` |
| `.nabung` | Fitur couple-tabungan nabung | `plugins/rpg/couple-tabungan.js` |
| `.naiklantai` | Fitur menara | `plugins/rpg/menara.js` |
| `.nambalban` | Buka jasa tambal ban, awas ban meledak! | `plugins/rpg/nambalban.js` |
| `.narrator` | Fitur narrator | `plugins/rpg/narrator.js` |
| `.ngamen` | Ngamen di jalanan untuk mencari koin | `plugins/rpg/ngamen.js` |
| `.ngemis` | Ngemis di jalanan dengan peluang dapat Nasi Bungkus (Tambah stamina) | `plugins/rpg/ngemis.js` |
| `.ngocok` | Fitur ngocok (dari vanXone-pack) | `plugins/rpg/rpg-ngocok.js` |
| `.ngojek` | Ngojek untuk mendapat uang | `plugins/rpg/ngojek-x.js` |
| `.ngroket` | Imported from × - vanXone </> V4.6 | `plugins/rpg/roket.js` |
| `.nikah` | Menikahi player lain | `plugins/rpg/marry.js` |
| `.ninja` | Menu ninja | `plugins/rpg/ninja.js` |
| `.ninja-beli` | Toko perlengkapan | `plugins/rpg/ninja-beli.js` |
| `.ninja-daftar` | Daftar & pilih peran | `plugins/rpg/ninja-daftar.js` |
| `.ninja-daily` | Bonus harian | `plugins/rpg/ninja-daily.js` |
| `.ninja-duel` | Duel ninja | `plugins/rpg/ninja-duel.js` |
| `.ninja-intai` | Misi Mata-Mata | `plugins/rpg/ninja-intai.js` |
| `.ninja-meditasi` | Latihan Chakra | `plugins/rpg/ninja-meditasi.js` |
| `.ninja-misi` | Ambil Misi | `plugins/rpg/ninja-misi.js` |
| `.ninja-peran` | Daftar/ganti peran | `plugins/rpg/ninja-peran.js` |
| `.ninja-pindah` | Pindah lokasi | `plugins/rpg/ninja-pindah.js` |
| `.ninja-skill` | Lihat/upgrade skill | `plugins/rpg/ninja-skill.js` |
| `.ninja-status` | Kartu pemain | `plugins/rpg/ninja-status.js` |
| `.ninja-top` | Ranking pemain | `plugins/rpg/ninja-top.js` |
| `.ninja-ujian` | Ujian Kenaikan Pangkat | `plugins/rpg/ninja-ujian.js` |
| `.npc` | Jual beli item ke NPC merchant | `plugins/rpg/merchant.js` |
| `.nulis` | Nulis cerpen atau artikel untuk dapet royalti | `plugins/rpg/nulis-x.js` |
| `.nyanyi` | Ngamen di jalanan untuk mencari koin | `plugins/rpg/ngamen.js` |
| `.nyapu` | Nyapu jalan, siapa tau nemu barang jatuh! | `plugins/rpg/nyapu.js` |
| `.nyawer` | Imported from × - vanXone </> V4.6 | `plugins/rpg/sawer.js` |
| `.obat` | Mode bertahan hidup: cek kondisi, beli & konsumsi makanan, tidur, rumah sakit. Setiap fitur bot memakai energi, saldo, dan limit. | `plugins/survival/hidup.js` |
| `.ojek` | Ngojek untuk mendapat uang | `plugins/rpg/ngojek.js` |
| `.ojol` | Ngojek untuk mendapat uang | `plugins/rpg/ngojek.js` |
| `.openbox` | Buka treasure chest untuk hadiah random | `plugins/rpg/treasure.js` |
| `.orangkaya` | Ranking orang paling kaya ala × - vanXone </> dengan dashboard keren 💰🔥 | `plugins/rpg/leaderboardorkay.js` |
| `.orangmiskin` | Ranking orang paling miskin versi × - vanXone </> 🗿💸 | `plugins/rpg/leaderboardorkismin.js` |
| `.oshi` | Karir idol ala × - vanXone </> — stage, rank, showdown, dan lainnya | `plugins/rpg/idolku.js` |
| `.pakaikode` | Fitur invite | `plugins/rpg/invite.js` |
| `.pake` | Menggunakan item consumable atau membuka crate | `plugins/rpg/use.js` |
| `.paket` | Nganter paket orang, awas anjing galak! | `plugins/rpg/kurir.js` |
| `.pandai` | Tempa senjata dan armor dari material | `plugins/rpg/blacksmith.js` |
| `.panggung` | Karir idol ala × - vanXone </> — stage, rank, showdown, dan lainnya | `plugins/rpg/idolku.js` |
| `.parkir` | Jadi tukang parkir minimarket, waspada satpol PP! | `plugins/rpg/parkir.js` |
| `.party` | Fitur party | `plugins/rpg/party.js` |
| `.pasangan2` | Fitur hubungan: tembak, terima, tolak, putus, dan cek pasangan | `plugins/rpg/jadian2.js` |
| `.pasanganku` | Fitur pasanganku | `plugins/rpg/pasanganku.js` |
| `.pasar` | Fitur rpg-market market | `plugins/rpg/rpg-market.js` |
| `.pasarkota` | Fitur petadunia peta | `plugins/rpg/petadunia.js` |
| `.passive` | Fitur passive | `plugins/rpg/passive.js` |
| `.pedagang` | Dagang asongan keliling | `plugins/rpg/jualan.js` |
| `.pelabuhan` | Fitur pelabuhan <command> | `plugins/rpg/pelabuhan.js` |
| `.peliharaan` | Kelola pet/hewan peliharaan | `plugins/rpg/pet.js` |
| `.penjara` | Fitur penjara @tag | `plugins/rpg/penjara.js` |
| `.pergi` | Fitur petadunia peta | `plugins/rpg/petadunia.js` |
| `.peringkatclan` | Lihat peringkat clan kamu | `plugins/rpg/clanrank.js` |
| `.pet` | Kelola pet/hewan peliharaan | `plugins/rpg/pet.js` |
| `.peta` | Fitur petadunia peta | `plugins/rpg/petadunia.js` |
| `.petadunia` | Fitur petadunia peta | `plugins/rpg/petadunia.js` |
| `.petbreed` | Breeding pets untuk mendapat pet baru | `plugins/rpg/breeding.js` |
| `.petshop` | Beli pet dari toko | `plugins/rpg/petshop.js` |
| `.petualangan` | Berpetualang untuk mendapat Exp dan hadiah | `plugins/rpg/adventure.js` |
| `.phonix` | Fitur phonix | `plugins/rpg/phonix-x.js` |
| `.pickpocket` | Mencuri dari NPC untuk gold | `plugins/rpg/steal.js` |
| `.pisah` | Bercerai dari pasangan | `plugins/rpg/divorce.js` |
| `.pointxp` | Fitur pointxp | `plugins/rpg/pointxp-x.js` |
| `.polisi` | Fitur polisi | `plugins/rpg/polisi.js` |
| `.poorest` | Ranking orang paling miskin versi × - vanXone </> 🗿💸 | `plugins/rpg/leaderboardorkismin.js` |
| `.portofolio` | Fitur saham | `plugins/rpg/saham.js` |
| `.potion` | Buat potion dan ramuan dari herba | `plugins/rpg/alchemy.js` |
| `.prestasi` | Achievement dan gelar RPG tambahan berbasis data. | `plugins/rpg/extra.js` |
| `.prestige` | Fitur prestige | `plugins/rpg/prestige.js` |
| `.profilerpg` | Fitur profilerpg | `plugins/rpg/profilerpg.js` |
| `.promoteclan` | Naikkan jabatan member (Co-Leader/Elder) | `plugins/rpg/clanpromote.js` |
| `.putus2` | Fitur hubungan: tembak, terima, tolak, putus, dan cek pasangan | `plugins/rpg/jadian2.js` |
| `.putuspasangan` | Fitur putuspasangan | `plugins/rpg/putuspasangan.js` |
| `.puzzle` | Fitur puzzle | `plugins/rpg/puzzle.js` |
| `.pvp` | Bertarung di arena PvP | `plugins/rpg/arena.js` |
| `.quest` | Misi harian (kumpulkan item) | `plugins/rpg/quest-x.js` |
| `.questmap` | Fitur questmap | `plugins/rpg/questmap.js` |
| `.quicksell` | Jual semua item yang bisa dijual sekaligus | `plugins/rpg/sellall.js` |
| `.raid` | Mulai raid event clan | `plugins/rpg/clanraid.js` |
| `.raidboss` | Lawan boss untuk hadiah besar | `plugins/rpg/boss.js` |
| `.raidjoin` | Join raid clan dan kill monster | `plugins/rpg/clanjoinraid.js` |
| `.raidkill` | Join raid clan dan kill monster | `plugins/rpg/clanjoinraid.js` |
| `.ramuan` | Buat potion dan ramuan dari herba | `plugins/rpg/alchemy.js` |
| `.rankclan` | Lihat peringkat clan kamu | `plugins/rpg/clanrank.js` |
| `.recover` | Pulihkan health dengan istirahat (gratis tapi lama) | `plugins/rpg/heal.js` |
| `.recycle` | Fitur recycle | `plugins/rpg/recycle.js` |
| `.redeemcode` | Tukar code hadiah jadi limit | `plugins/rpg/redeemcode.js` |
| `.redeeminvite` | Fitur invite | `plugins/rpg/invite.js` |
| `.reedem` | Fitur reedem <kode> | `plugins/rpg/reedem.js` |
| `.referral` | Fitur invite | `plugins/rpg/invite.js` |
| `.reincarnate` | Fitur reincarnate | `plugins/rpg/reincarnate.js` |
| `.removerole` | Turunkan jabatan member | `plugins/rpg/clandemote.js` |
| `.renameclan` | Ganti nama clan | `plugins/rpg/clanrename.js` |
| `.reportclan` | Lihat laporan aktivitas clan | `plugins/rpg/clanraport.js` |
| `.resetbansos` | Fitur resetbansos <nomor> | `plugins/rpg/resetbansos.js` |
| `.resetmoney` | Fitur rpgadmin addlimit <user> <jumlah> | `plugins/rpg/rpgadmin.js` |
| `.rest` | Istirahat untuk pulihkan HP dan stamina | `plugins/rpg/meditation.js` |
| `.revive` | Fitur revive | `plugins/rpg/revive.js` |
| `.riddle` | Fitur riddle | `plugins/rpg/riddle.js` |
| `.riwayatkorupsi` | Cek statistik & riwayat korupsi kamu | `plugins/rpg/cekkorupsi.js` |
| `.riwayatwar` | Lihat riwayat clan war | `plugins/rpg/clanwarhistory.js` |
| `.riyal` | Konversi mata uang Rupiah ke Riyal Arab Saudi / sebaliknya | `plugins/rpg/riyal.js` |
| `.rob` | Rampok uang player lain (berisiko) | `plugins/rpg/rob.js` |
| `.roket` | Fitur roket | `plugins/rpg/roket-x.js` |
| `.roleplay` | Fitur roleplay | `plugins/rpg/roleplay.js` |
| `.rpg` | Fitur dungeon | `plugins/rpg/rpg.js` |
| `.rpg-adventure` | Fitur rpg-adventure | `plugins/rpg/rpg-adventure-x.js` |
| `.rpg-atm` | Fitur rpg-atm | `plugins/rpg/rpg-atm.js` |
| `.rpg-bagiuang` | Fitur rpg-bagiuang | `plugins/rpg/rpg-bagiuang.js` |
| `.rpg-bank` | Fitur rpg-bank | `plugins/rpg/rpg-bank.js` |
| `.rpg-bansos` | Fitur rpg-bansos | `plugins/rpg/rpg-bansos.js` |
| `.rpg-berburu` | Fitur rpg-berburu | `plugins/rpg/rpg-berburu.js` |
| `.rpg-berdagang` | Fitur rpg-berdagang | `plugins/rpg/rpg-berdagang.js` |
| `.rpg-berkebon` | Fitur rpg-berkebon | `plugins/rpg/rpg-berkebon.js` |
| `.rpg-bet` | Fitur rpg-bet | `plugins/rpg/rpg-bet.js` |
| `.rpg-buah` | Fitur listbuah | `plugins/rpg/rpg-buah-x.js` |
| `.rpg-buy` | Fitur rpg-buy | `plugins/rpg/rpg-buy.js` |
| `.rpg-buyatm` | Fitur rpg-buyatm | `plugins/rpg/rpg-buyatm-x.js` |
| `.rpg-casino` | Fitur rpg-casino | `plugins/rpg/rpg-casino.js` |
| `.rpg-claim` | Fitur claim | `plugins/rpg/rpg-claim.js` |
| `.rpg-clan` | Fitur rpg-clan | `plugins/rpg/rpg-clan.js` |
| `.rpg-cook` | Fitur rpg-cook | `plugins/rpg/rpg-cook.js` |
| `.rpg-cooldown` | Fitur rpg-cooldown | `plugins/rpg/rpg-cooldown.js` |
| `.rpg-craft` | Fitur rpg-craft | `plugins/rpg/rpg-craft.js` |
| `.rpg-deposit` | Fitur rpg-deposit | `plugins/rpg/rpg-deposit.js` |
| `.rpg-dungeon` | Fitur rpg-dungeon | `plugins/rpg/rpg-dungeon.js` |
| `.rpg-eat` | Fitur rpg-eat | `plugins/rpg/rpg-eat.js` |
| `.rpg-endorse` | Fitur rpg-endorse endorse | `plugins/rpg/rpg-endorse.js` |
| `.rpg-eventshop` | Fitur rpg-eventshop eventshop | `plugins/rpg/rpg-eventshop.js` |
| `.rpg-guild` | Fitur rpg-guild | `plugins/rpg/rpg-guild.js` |
| `.rpg-heal` | Fitur rpg-heal | `plugins/rpg/rpg-heal.js` |
| `.rpg-hunt` | Fitur rpg-hunt | `plugins/rpg/rpg-hunt.js` |
| `.rpg-inventory` | Fitur rpg-inventory | `plugins/rpg/rpg-inventory.js` |
| `.rpg-judibola` | Fitur rpg-judibola | `plugins/rpg/rpg-judibola-x.js` |
| `.rpg-kandang` | Fitur rpg-kandang | `plugins/rpg/rpg-kandang-x.js` |
| `.rpg-kerja` | Fitur rpg-kerja | `plugins/rpg/rpg-kerja.js` |
| `.rpg-lbmingguan` | Fitur rpg-lbmingguan | `plugins/rpg/rpg-lbmingguan.js` |
| `.rpg-leaderboard` | Fitur rpg-leaderboard | `plugins/rpg/rpg-leaderboard.js` |
| `.rpg-liveig` | Fitur rpg-liveig | `plugins/rpg/rpg-liveig-x.js` |
| `.rpg-livetiktok` | Fitur rpg-livetiktok | `plugins/rpg/rpg-livetiktok-x.js` |
| `.rpg-liveyt` | Fitur rpg-liveyt | `plugins/rpg/rpg-liveyt-x.js` |
| `.rpg-mancing` | Fitur rpg-mancing | `plugins/rpg/rpg-mancing.js` |
| `.rpg-market` | Fitur rpg-market market | `plugins/rpg/rpg-market.js` |
| `.rpg-me` | Fitur rpg-me | `plugins/rpg/rpg-me.js` |
| `.rpg-mentransfer` | Fitur rpg-mentransfer | `plugins/rpg/rpg-mentransfer.js` |
| `.rpg-merampok` | Fitur rpg-merampok | `plugins/rpg/rpg-merampok.js` |
| `.rpg-mining` | Fitur rpg-mining | `plugins/rpg/rpg-mining.js` |
| `.rpg-mulung` | Fitur rpg-mulung | `plugins/rpg/rpg-mulung.js` |
| `.rpg-nebang` | Fitur rpg-nebang | `plugins/rpg/rpg-nebang.js` |
| `.rpg-ngocok` | Fitur rpg-ngocok | `plugins/rpg/rpg-ngocok-x.js` |
| `.rpg-nguli` | Fitur rpg-nguli | `plugins/rpg/rpg-nguli.js` |
| `.rpg-open` | Fitur rpg-open | `plugins/rpg/rpg-open.js` |
| `.rpg-quest` | Fitur rpg-quest | `plugins/rpg/rpg-quest.js` |
| `.rpg-rank` | Fitur rpg-rank | `plugins/rpg/rpg-rank.js` |
| `.rpg-reward` | Fitur rpg-reward daily | `plugins/rpg/rpg-reward.js` |
| `.rpg-sell` | Fitur rpg-sell | `plugins/rpg/rpg-sell.js` |
| `.rpg-setrpg` | Fitur rpg-setrpg | `plugins/rpg/rpg-setrpg-x.js` |
| `.rpg-shop` | Fitur rpg-shop | `plugins/rpg/rpg-shop.js` |
| `.rpg-upgrade` | Fitur rpg-upgrade | `plugins/rpg/rpg-upgrade.js` |
| `.rpg-warnet` | Fitur rpg-warnet | `plugins/rpg/rpg-warnet.js` |
| `.rpg-warteg` | Fitur rpg-warteg | `plugins/rpg/rpg-warteg.js` |
| `.rpgadmin` | Fitur rpgadmin addlimit <user> <jumlah> | `plugins/rpg/rpgadmin.js` |
| `.rpgfish` | Memancing untuk mendapatkan ikan (RPG) | `plugins/rpg/fishing.js` |
| `.rpglevelup` | Toggle notifikasi level up RPG | `plugins/rpg/leveluprpg.js` |
| `.rpgtop` | Fitur rpgtop | `plugins/rpg/rpgtop.js` |
| `.rs` | Mode bertahan hidup: cek kondisi, beli & konsumsi makanan, tidur, rumah sakit. Setiap fitur bot memakai energi, saldo, dan limit. | `plugins/survival/hidup.js` |
| `.rumor` | Fitur rumor | `plugins/rpg/rumor.js` |
| `.saham` | Fitur saham | `plugins/rpg/saham.js` |
| `.sar` | Konversi mata uang Rupiah ke Riyal Arab Saudi / sebaliknya | `plugins/rpg/riyal.js` |
| `.saudi` | Konversi mata uang Rupiah ke Riyal Arab Saudi / sebaliknya | `plugins/rpg/riyal.js` |
| `.savepoint` | Fitur savepoint | `plugins/rpg/savepoint.js` |
| `.sawer` | Fitur sawer | `plugins/rpg/sawer-x.js` |
| `.scavenge` | Memulung untuk mengumpulkan barang | `plugins/rpg/mulung.js` |
| `.scorewar` | Lihat skor clan war | `plugins/rpg/clanwarscore.js` |
| `.scout` | Fitur scout | `plugins/rpg/scout.js` |
| `.season` | Fitur season | `plugins/rpg/season.js` |
| `.sell` | Jual item ke sistem | `plugins/rpg/sell.js` |
| `.sellall` | Jual semua item yang bisa dijual sekaligus | `plugins/rpg/sellall-x.js` |
| `.sembuh` | Pulihkan health dengan istirahat (gratis tapi lama) | `plugins/rpg/heal.js` |
| `.setcoleader` | Naikkan jabatan member (Co-Leader/Elder) | `plugins/rpg/clanpromote.js` |
| `.setlimit` | Fitur rpgadmin addlimit <user> <jumlah> | `plugins/rpg/rpgadmin.js` |
| `.setlogo` | Set logo clan (reply gambar) | `plugins/rpg/logoclan.js` |
| `.setmoney` | Fitur rpgadmin addlimit <user> <jumlah> | `plugins/rpg/rpgadmin.js` |
| `.setrpg` | Fitur setrpg (dari vanXone-pack) | `plugins/rpg/rpg-setrpg.js` |
| `.setujutarik` | Fitur couple-tabungan nabung | `plugins/rpg/couple-tabungan.js` |
| `.shop` | Toko utama RPG | `plugins/rpg/shop-x.js` |
| `.simulator` | Fitur simulator | `plugins/rpg/simulator.js` |
| `.skill` | Fitur skill | `plugins/rpg/skill.js` |
| `.skilltree` | Fitur skilltree | `plugins/rpg/skilltree.js` |
| `.skorwar` | Lihat skor clan war | `plugins/rpg/clanwarscore.js` |
| `.slotgame` | Fruit Bonanza slot machine dengan UI HTML interaktif. | `plugins/rpg/slotui.js` |
| `.slotui` | Fruit Bonanza slot machine dengan UI HTML interaktif. | `plugins/rpg/slotui.js` |
| `.spirit` | Fitur spirit | `plugins/rpg/spirit.js` |
| `.spy` | Fitur spy | `plugins/rpg/spy.js` |
| `.stamina` | Cek dan pulihkan stamina | `plugins/rpg/stamina.js` |
| `.stash` | Fitur stash | `plugins/rpg/stash.js` |
| `.stashall` | Fitur stashall | `plugins/rpg/stashall.js` |
| `.stat` | Fitur stat | `plugins/rpg/stat.js` |
| `.statkorupsi` | Cek statistik & riwayat korupsi kamu | `plugins/rpg/cekkorupsi.js` |
| `.statuspenjara` | Fitur penjara @tag | `plugins/rpg/penjara.js` |
| `.steal` | Mencuri dari NPC untuk gold | `plugins/rpg/steal-x.js` |
| `.storage` | Fitur storage | `plugins/rpg/storage.js` |
| `.storyquest` | Fitur storyquest | `plugins/rpg/storyquest.js` |
| `.streamer` | Live streaming game dapet donasi besar tapi resiko dibanned platform! | `plugins/rpg/streamer.js` |
| `.summon` | Fitur summon | `plugins/rpg/summon.js` |
| `.tabungan` | Fitur couple-tabungan nabung | `plugins/rpg/couple-tabungan.js` |
| `.taksi` | Imported from × - vanXone </> V4.6 | `plugins/rpg/grab.js` |
| `.talent` | Fitur talent | `plugins/rpg/talent.js` |
| `.tambal` | Buka jasa tambal ban, awas ban meledak! | `plugins/rpg/nambalban.js` |
| `.tanam` | Berladang untuk mendapat hasil panen | `plugins/rpg/berladang.js` |
| `.tariktabungan` | Fitur couple-tabungan nabung | `plugins/rpg/couple-tabungan.js` |
| `.tas` | Melihat isi inventory RPG | `plugins/rpg/inventory.js` |
| `.tasku` | Mode bertahan hidup: cek kondisi, beli & konsumsi makanan, tidur, rumah sakit. Setiap fitur bot memakai energi, saldo, dan limit. | `plugins/survival/hidup.js` |
| `.taxy` | Fitur taxy | `plugins/rpg/taxy.js` |
| `.team` | Sistem guild/clan | `plugins/rpg/guild.js` |
| `.tembak2` | Fitur hubungan: tembak, terima, tolak, putus, dan cek pasangan | `plugins/rpg/jadian2.js` |
| `.tempa` | Tempa senjata dan armor dari material | `plugins/rpg/blacksmith.js` |
| `.terima2` | Fitur hubungan: tembak, terima, tolak, putus, dan cek pasangan | `plugins/rpg/jadian2.js` |
| `.terimalamar` | Fitur couple-level lamar | `plugins/rpg/couple-level.js` |
| `.terimawar` | Terima tantangan clan war | `plugins/rpg/clanwaraccept.js` |
| `.tidurlelap` | Mode bertahan hidup: cek kondisi, beli & konsumsi makanan, tidur, rumah sakit. Setiap fitur bot memakai energi, saldo, dan limit. | `plugins/survival/hidup.js` |
| `.tingkatkan` | Upgrade equipment dengan enchantment | `plugins/rpg/enchant.js` |
| `.title` | Achievement dan gelar RPG tambahan berbasis data. | `plugins/rpg/extra.js` |
| `.titles` | Achievement dan gelar RPG tambahan berbasis data. | `plugins/rpg/extra.js` |
| `.tokoku` | Jual beli item ke NPC merchant | `plugins/rpg/merchant.js` |
| `.tokopet` | Beli pet dari toko | `plugins/rpg/petshop.js` |
| `.tolak2` | Fitur hubungan: tembak, terima, tolak, putus, dan cek pasangan | `plugins/rpg/jadian2.js` |
| `.tolaklamar` | Fitur couple-level lamar | `plugins/rpg/couple-level.js` |
| `.tolaktarik` | Fitur couple-tabungan nabung | `plugins/rpg/couple-tabungan.js` |
| `.top` | Fitur top level | `plugins/rpg/top.js` |
| `.topbank` | Fitur top level | `plugins/rpg/top.js` |
| `.topclan` | Lihat ranking clan | `plugins/rpg/clanleaderboard.js` |
| `.topexp` | Fitur top level | `plugins/rpg/top.js` |
| `.topkaya` | Ranking orang paling kaya ala × - vanXone </> dengan dashboard keren 💰🔥 | `plugins/rpg/leaderboardorkay.js` |
| `.toplevel` | Fitur top level | `plugins/rpg/top.js` |
| `.toplimit` | Fitur top level | `plugins/rpg/top.js` |
| `.topmiskin` | Ranking orang paling miskin versi × - vanXone </> 🗿💸 | `plugins/rpg/leaderboardorkismin.js` |
| `.topmoney` | Fitur top level | `plugins/rpg/top.js` |
| `.toppoor` | Ranking orang paling miskin versi × - vanXone </> 🗿💸 | `plugins/rpg/leaderboardorkismin.js` |
| `.toprich` | Ranking orang paling kaya ala × - vanXone </> dengan dashboard keren 💰🔥 | `plugins/rpg/leaderboardorkay.js` |
| `.tower` | Fitur menara | `plugins/rpg/menara.js` |
| `.towertop` | Fitur menara | `plugins/rpg/menara.js` |
| `.trade` | Fitur trade | `plugins/rpg/trade.js` |
| `.train` | Latihan untuk meningkatkan stats | `plugins/rpg/training.js` |
| `.training` | Latihan untuk meningkatkan stats | `plugins/rpg/training.js` |
| `.trap` | Fitur trap | `plugins/rpg/trap.js` |
| `.trapwild` | Fitur trapwild | `plugins/rpg/trapwild.js` |
| `.travel` | Fitur travel | `plugins/rpg/travel.js` |
| `.treasure` | Buka treasure chest untuk hadiah random | `plugins/rpg/treasure.js` |
| `.turnamen` | Fitur turnamen | `plugins/rpg/turnamen.js` |
| `.tycoon` | Menu tycoon | `plugins/rpg/tycoon.js` |
| `.tycoon-akuisisi` | Akuisisi paksa | `plugins/rpg/tycoon-akuisisi.js` |
| `.tycoon-beli` | Toko perlengkapan | `plugins/rpg/tycoon-beli.js` |
| `.tycoon-daftar` | Daftar & pilih peran | `plugins/rpg/tycoon-daftar.js` |
| `.tycoon-dagang` | Dagang Harian | `plugins/rpg/tycoon-dagang.js` |
| `.tycoon-daily` | Bonus harian | `plugins/rpg/tycoon-daily.js` |
| `.tycoon-iklan` | Kampanye Iklan | `plugins/rpg/tycoon-iklan.js` |
| `.tycoon-ipo` | IPO Perusahaan | `plugins/rpg/tycoon-ipo.js` |
| `.tycoon-peran` | Daftar/ganti peran | `plugins/rpg/tycoon-peran.js` |
| `.tycoon-pindah` | Pindah lokasi | `plugins/rpg/tycoon-pindah.js` |
| `.tycoon-produksi` | Produksi Massal | `plugins/rpg/tycoon-produksi.js` |
| `.tycoon-skill` | Lihat/upgrade skill | `plugins/rpg/tycoon-skill.js` |
| `.tycoon-status` | Kartu pemain | `plugins/rpg/tycoon-status.js` |
| `.tycoon-top` | Ranking pemain | `plugins/rpg/tycoon-top.js` |
| `.undang` | Fitur invite | `plugins/rpg/invite.js` |
| `.unequip` | Fitur unequip | `plugins/rpg/unequip.js` |
| `.unregister` | Perintah unregister | `plugins/rpg/xp-unregister.js` |
| `.upgrade` | Upgrade equipment dengan enchantment | `plugins/rpg/enchant.js` |
| `.upgradeclan` | Upgrade level clan menggunakan kas clan | `plugins/rpg/clanupgrade.js` |
| `.use` | Menggunakan item consumable atau membuka crate | `plugins/rpg/use.js` |
| `.vanxone-nguli` | Klaim upah nguli +10 limit dari × - vanXone </> | `plugins/rpg/nguli.js` |
| `.verified` | Fitur rpg-endorse endorse | `plugins/rpg/rpg-endorse.js` |
| `.vital` | Mode bertahan hidup: cek kondisi, beli & konsumsi makanan, tidur, rumah sakit. Setiap fitur bot memakai energi, saldo, dan limit. | `plugins/survival/hidup.js` |
| `.vtuber` | Live streaming game dapet donasi besar tapi resiko dibanned platform! | `plugins/rpg/streamer.js` |
| `.war` | War melawan clan lain | `plugins/rpg/clanwar.js` |
| `.waraccept` | Terima tantangan clan war | `plugins/rpg/clanwaraccept.js` |
| `.ward` | Fitur ward | `plugins/rpg/ward.js` |
| `.warhistory` | Lihat riwayat clan war | `plugins/rpg/clanwarhistory.js` |
| `.warscores` | Lihat skor clan war | `plugins/rpg/clanwarscore.js` |
| `.warung` | Mode bertahan hidup: cek kondisi, beli & konsumsi makanan, tidur, rumah sakit. Setiap fitur bot memakai energi, saldo, dan limit. | `plugins/survival/hidup.js` |
| `.wattpad` | Nulis cerpen atau artikel untuk dapet royalti | `plugins/rpg/nulis.js` |
| `.weather` | Fitur weather | `plugins/rpg/weather.js` |
| `.wedding` | Menikahi player lain | `plugins/rpg/marry.js` |
| `.weekly` | Fitur rpg-reward daily | `plugins/rpg/rpg-reward.js` |
| `.whereami` | Fitur whereami | `plugins/rpg/whereami.js` |
| `.woodcut` | Menebang pohon untuk mendapatkan kayu | `plugins/rpg/woodcut.js` |
| `.work` | Bekerja untuk mendapatkan uang | `plugins/rpg/work.js` |
| `.workout` | Latihan untuk meningkatkan stats | `plugins/rpg/training.js` |
| `.worldevent` | Fitur worldevent | `plugins/rpg/worldevent.js` |
| `.xpclan` | Lihat XP clan dan kontribusi member | `plugins/rpg/clanxp.js` |
| `.zombie` | Menu zombie | `plugins/rpg/zombie.js` |
| `.zombie-beli` | Toko perlengkapan | `plugins/rpg/zombie-beli.js` |
| `.zombie-daftar` | Daftar & pilih peran | `plugins/rpg/zombie-daftar.js` |
| `.zombie-daily` | Bonus harian | `plugins/rpg/zombie-daily.js` |
| `.zombie-evakuasi` | Misi Evakuasi | `plugins/rpg/zombie-evakuasi.js` |
| `.zombie-jelajah` | Jelajah Reruntuhan | `plugins/rpg/zombie-jelajah.js` |
| `.zombie-lawan` | Lawan Gerombolan | `plugins/rpg/zombie-lawan.js` |
| `.zombie-markas` | Perkuat Markas | `plugins/rpg/zombie-markas.js` |
| `.zombie-peran` | Daftar/ganti peran | `plugins/rpg/zombie-peran.js` |
| `.zombie-pindah` | Pindah lokasi | `plugins/rpg/zombie-pindah.js` |
| `.zombie-rampas` | Rampas perbekalan | `plugins/rpg/zombie-rampas.js` |
| `.zombie-skill` | Lihat/upgrade skill | `plugins/rpg/zombie-skill.js` |
| `.zombie-status` | Kartu pemain | `plugins/rpg/zombie-status.js` |
| `.zombie-top` | Ranking pemain | `plugins/rpg/zombie-top.js` |
| `.zombieevent` | Fitur zombieevent | `plugins/rpg/zombieevent.js` |

### game — 441 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.1v1` | Tantang player lain duel 1v1 CS Elite Free Fire | `plugins/game/1v1.js` |
| `.2048` | Puzzle 2048: geser dan gabungkan angka sampai 2048 | `plugins/game/g2048.js` |
| `.abirds` | Angry Birds mini - tembak burung ke target! | `plugins/game/angry_birds.js` |
| `.acakkata` | Susun huruf acak jadi kata. Jawab dengan .anagram <jawaban> | `plugins/game/anagram.js` |
| `.achievement` | Lihat badge pencapaianmu | `plugins/game/pencapaian.js` |
| `.adu` | Fitur adu | `plugins/game/adu.js` |
| `.aduotak` | Fitur adu | `plugins/game/adu.js` |
| `.akinator` | Fitur akinator | `plugins/game/akinator.js` |
| `.allgame` | Mainkan kumpulan mini-games interaktif HTML (Dino, Tic Tac Toe, Doom) | `plugins/game/allgame.js` |
| `.anagram` | Susun huruf acak jadi kata. Jawab dengan .anagram <jawaban> | `plugins/game/anagram.js` |
| `.angrybird` | Angry Birds mini - tembak burung ke target! | `plugins/game/angry_birds.js` |
| `.angrybirds` | Angry Birds mini - tembak burung ke target! | `plugins/game/angry_birds.js` |
| `.arrowbreakout` | Game webview Arrow Breakout interaktif | `plugins/game/breakout.js` |
| `.asahotak` | Fitur asahotak | `plugins/game/asahotak.js` |
| `.atk` | Imported from × - vanXone </> V4.6 | `plugins/game/war-attack.js` |
| `.attack` | Imported from × - vanXone </> V4.6 | `plugins/game/war-attack.js` |
| `.bade` | Game mengunci batu lawan! Kunci semua batu lawan untuk menang. | `plugins/game/blockade.js` |
| `.bajaklaut` | Menu bajaklaut | `plugins/game/bajaklaut.js` |
| `.bajaklaut-beli` | Toko perlengkapan | `plugins/game/bajaklaut-beli.js` |
| `.bajaklaut-daftar` | Daftar & pilih peran | `plugins/game/bajaklaut-daftar.js` |
| `.bajaklaut-daily` | Bonus harian | `plugins/game/bajaklaut-daily.js` |
| `.bajaklaut-harta` | Berburu Harta Karun | `plugins/game/bajaklaut-harta.js` |
| `.bajaklaut-jarah` | Jarah Kapal Dagang | `plugins/game/bajaklaut-jarah.js` |
| `.bajaklaut-layar` | Berlayar Dagang | `plugins/game/bajaklaut-layar.js` |
| `.bajaklaut-peran` | Daftar/ganti peran | `plugins/game/bajaklaut-peran.js` |
| `.bajaklaut-pesta` | Pesta di Tavern | `plugins/game/bajaklaut-pesta.js` |
| `.bajaklaut-pindah` | Pindah lokasi | `plugins/game/bajaklaut-pindah.js` |
| `.bajaklaut-serang` | Serang kapal | `plugins/game/bajaklaut-serang.js` |
| `.bajaklaut-skill` | Lihat/upgrade skill | `plugins/game/bajaklaut-skill.js` |
| `.bajaklaut-status` | Kartu pemain | `plugins/game/bajaklaut-status.js` |
| `.bajaklaut-top` | Ranking pemain | `plugins/game/bajaklaut-top.js` |
| `.bal` | Cek money & saldo bank | `plugins/game/balance.js` |
| `.balance` | Cek money & saldo bank | `plugins/game/balance.js` |
| `.balap` | Game Turbo Race HTML AI Rich. | `plugins/game/balap.js` |
| `.balapan` | Taruhan balapan kuda: pilih nomor 1-5, menang x4 | `plugins/game/balapan.js` |
| `.balikbidak` | Game Othello! Kuasai papan dengan membalik bidak lawan. | `plugins/game/othello.js` |
| `.bata` | Game benar atau salah — jawab pertanyaan dengan  | `plugins/game/bns.js` |
| `.battleshipmp` | Battleship multiplayer realtime antar perangkat. | `plugins/game/battleshipmp.js` |
| `.battlestrategi` | Tebak skill terbaik dalam situasi battle MOBA! | `plugins/game/mobastrategi.js` |
| `.bb` | Fitur bb | `plugins/game/bb.js` |
| `.bbsearch` | Fitur bbsearch | `plugins/game/bbsearch.js` |
| `.belilimit` |  | `plugins/game/buylimit.js` |
| `.benaratausalah` | Game benar atau salah — jawab pertanyaan dengan  | `plugins/game/bns.js` |
| `.benarsalah` | Game benar atau salah — jawab pertanyaan dengan  | `plugins/game/bns.js` |
| `.bendera` | Tebak negara dari emoji bendera (pilihan ganda) | `plugins/game/tebakbendera.js` |
| `.bf` | Fitur stockbf | `plugins/game/bf.js` |
| `.bj` | Fitur blackjack | `plugins/game/blackjack.js` |
| `.bj-double` | Fitur bj-double | `plugins/game/bj-double.js` |
| `.bj-hand` | Fitur bj-hand | `plugins/game/bj-hand.js` |
| `.bj-help` | Fitur bj-help | `plugins/game/bj-help.js` |
| `.bj-hit` | Fitur bj-hit | `plugins/game/bj-hit.js` |
| `.bj-join` | Fitur bj-join | `plugins/game/bj-join.js` |
| `.bj-stand` | Fitur bj-stand | `plugins/game/bj-stand.js` |
| `.bj-start` | Fitur bj-start | `plugins/game/bj-start.js` |
| `.bj-stop` | Fitur bj-stop | `plugins/game/bj-stop.js` |
| `.bj-top` | Fitur bj-top | `plugins/game/bj-top.js` |
| `.blackjack` | Fitur blackjack | `plugins/game/blackjack.js` |
| `.blockade` | Game mengunci batu lawan! Kunci semua batu lawan untuk menang. | `plugins/game/blockade.js` |
| `.blockblast` | Fitur blockblast (dari vanXone-pack) | `plugins/game/game-blockgame.js` |
| `.blockgame` | Fitur blockblast (dari vanXone-pack) | `plugins/game/game-blockgame.js` |
| `.blockpuzzle` | Fitur blockblast (dari vanXone-pack) | `plugins/game/game-blockgame.js` |
| `.bomb` | Fitur bomb | `plugins/game/bomb.js` |
| `.bonanza` | Fitur bonanza (dari vanXone-pack) | `plugins/game/game-bonanza.js` |
| `.bors` | Game benar atau salah — jawab pertanyaan dengan  | `plugins/game/bns.js` |
| `.breakout` | Game webview Arrow Breakout interaktif | `plugins/game/breakout.js` |
| `.bs` | Battleship 2 pemain dalam 1 perangkat. | `plugins/game/battleship.js` |
| `.bsearch` | Fitur bbsearch | `plugins/game/bbsearch.js` |
| `.bsmp` | Battleship multiplayer realtime antar perangkat. | `plugins/game/battleshipmp.js` |
| `.buatcs` | Fitur buatcs | `plugins/game/buatcs.js` |
| `.bunga` | Klaim bunga bank harian 1% (maks Rp100.000) | `plugins/game/bunga.js` |
| `.bungabank` | Klaim bunga bank harian 1% (maks Rp100.000) | `plugins/game/bunga.js` |
| `.buycoin` | Fitur tukar | `plugins/game/tukar.js` |
| `.buylimit` |  | `plugins/game/buylimit.js` |
| `.c4` | Connect 4 lawan bot: sambungkan 4 bidak berurutan | `plugins/game/connect4.js` |
| `.cak` | Game cak lontong - jawaban receh | `plugins/game/caklontong.js` |
| `.caklontong` | Fitur caklontong | `plugins/game/caklontong-x.js` |
| `.calo` | Fitur calo (dari vanXone-pack) | `plugins/game/game-caklontong_hint.js` |
| `.car` | Youhu Highway Rush | `plugins/game/mbim-youhu.js` |
| `.catur` | Fitur catur | `plugins/game/catur.js` |
| `.catur-analisa` | Fitur catur-analisa | `plugins/game/catur-analisa.js` |
| `.catur-board` | Fitur catur-board | `plugins/game/catur-board.js` |
| `.catur-draw` | Fitur catur-draw | `plugins/game/catur-draw.js` |
| `.catur-hapus` | Fitur catur-hapus | `plugins/game/catur-hapus.js` |
| `.catur-help` | Fitur catur-help | `plugins/game/catur-help.js` |
| `.catur-history` | Fitur catur-history | `plugins/game/catur-history.js` |
| `.catur-langkah` | Fitur catur-langkah | `plugins/game/catur-langkah.js` |
| `.catur-menyerah` | Fitur catur-menyerah | `plugins/game/catur-menyerah.js` |
| `.catur-next` | Fitur catur-next | `plugins/game/catur-next.js` |
| `.catur-nilai` | Fitur catur-nilai | `plugins/game/catur-nilai.js` |
| `.catur-notif` | Fitur catur-notif | `plugins/game/catur-notif.js` |
| `.catur-rank` | Fitur catur-rank | `plugins/game/catur-rank.js` |
| `.catur-skip` | Fitur catur-skip | `plugins/game/catur-skip.js` |
| `.catur-skorreset` | Fitur catur-skorreset | `plugins/game/catur-skorreset.js` |
| `.catur-status` | Fitur catur-status | `plugins/game/catur-status.js` |
| `.catur-terima` | Fitur catur-terima | `plugins/game/catur-terima.js` |
| `.catur-timer` | Fitur catur-timer | `plugins/game/catur-timer.js` |
| `.catur-tolak` | Fitur catur-tolak | `plugins/game/catur-tolak.js` |
| `.catur-top10` | Fitur catur-top10 | `plugins/game/catur-top10.js` |
| `.caturdam` | Game catur dam / checkers × - vanXone </>! Makan semua pion lawan untuk menang. | `plugins/game/checkersvanxone.js` |
| `.cbp` | Puzzle kotak warna - geser balok kiri/kanan, samakan warna biar hancur! | `plugins/game/color_block_puzzle.js` |
| `.cc-sd` | Fitur cc-sd | `plugins/game/cc-sd.js` |
| `.cekevo` | Fitur cekevo | `plugins/game/cekevo.js` |
| `.cekevogun` | Fitur cekevo | `plugins/game/cekevo.js` |
| `.cekmb` | Fitur cekmb | `plugins/game/cekmb.js` |
| `.cekmembership` | Fitur cekmb | `plugins/game/cekmb.js` |
| `.cekprime` | Fitur cekprime | `plugins/game/cekprime.js` |
| `.ceme` | Buka meja Ceme (jadi bandar) | `plugins/game/ceme.js` |
| `.ceme-hand` | Kirim ulang kartu | `plugins/game/ceme-hand.js` |
| `.ceme-help` | Aturan ceme | `plugins/game/ceme-help.js` |
| `.ceme-hit` | Tambah kartu | `plugins/game/ceme-hit.js` |
| `.ceme-join` | Lawan bandar | `plugins/game/ceme-join.js` |
| `.ceme-open` | Buka kartu | `plugins/game/ceme-open.js` |
| `.ceme-stand` | Cukup | `plugins/game/ceme-stand.js` |
| `.ceme-start` | Bagi kartu | `plugins/game/ceme-start.js` |
| `.ceme-stop` | Batalkan meja | `plugins/game/ceme-stop.js` |
| `.cf` | Tebak kepala/ekor dengan taruhan (menang x2) | `plugins/game/cf.js` |
| `.checkers` | Game catur dam / checkers × - vanXone </>! Makan semua pion lawan untuk menang. | `plugins/game/checkersvanxone.js` |
| `.chess` | Game catur × - vanXone </> Chess - by × - vanXone </> | `plugins/game/chess.js` |
| `.chess-youhu` | Youhu Mini Chess | `plugins/game/chess-youhu.js` |
| `.coinflip` | Tebak kepala/ekor dengan taruhan (menang x2) | `plugins/game/cf.js` |
| `.colorblock` | Puzzle kotak warna - geser balok kiri/kanan, samakan warna biar hancur! | `plugins/game/color_block_puzzle.js` |
| `.colorblockpuzzle` | Puzzle kotak warna - geser balok kiri/kanan, samakan warna biar hancur! | `plugins/game/color_block_puzzle.js` |
| `.connect4` | Connect 4 lawan bot: sambungkan 4 bidak berurutan | `plugins/game/connect4.js` |
| `.counter` | Fitur counter | `plugins/game/counter.js` |
| `.counterhero` | Fitur counter | `plugins/game/counter.js` |
| `.crash` | Game crash: pilih target pengali sebelum pesawat jatuh | `plugins/game/crash.js` |
| `.createstory` | Fitur buatcs | `plugins/game/buatcs.js` |
| `.dadu` | Fitur dadu | `plugins/game/dadu.js` |
| `.dadubet` | Tebak jumlah dua dadu: tinggi (8-12), rendah (2-6), atau 7 (x4) | `plugins/game/taruhdadu.js` |
| `.dam` | Tantang pemain main Dam | `plugins/game/dam.js` |
| `.dam-board` | Lihat papan | `plugins/game/dam-board.js` |
| `.dam-draw` | Tawarkan/terima seri | `plugins/game/dam-draw.js` |
| `.dam-help` | Aturan & panduan | `plugins/game/dam-help.js` |
| `.dam-history` | Riwayat permainan | `plugins/game/dam-history.js` |
| `.dam-langkah` | Jalankan langkah | `plugins/game/dam-langkah.js` |
| `.dam-menyerah` | Menyerah | `plugins/game/dam-menyerah.js` |
| `.dam-rank` | Peringkat Elo kamu | `plugins/game/dam-rank.js` |
| `.dam-terima` | Terima tantangan | `plugins/game/dam-terima.js` |
| `.dam-timer` | Atur batas waktu per langkah | `plugins/game/dam-timer.js` |
| `.dam-tolak` | Tolak/batalkan tantangan | `plugins/game/dam-tolak.js` |
| `.dam-top10` | Top 10 pemain | `plugins/game/dam-top10.js` |
| `.dash` | Inline Speedy Dash game | `plugins/game/sonik.js` |
| `.dep` | Simpan money ke bank | `plugins/game/deposit.js` |
| `.deposit` | Simpan money ke bank | `plugins/game/deposit.js` |
| `.dg` | Jelajahi dungeon dan lawan monster secara interaktif | `plugins/game/dungeon.js` |
| `.dicebet` | Tebak jumlah dua dadu: tinggi (8-12), rendah (2-6), atau 7 (x4) | `plugins/game/taruhdadu.js` |
| `.dino` | Game × - vanXone </> Dino Run dengan endless runner, skor, combo, koin dan perisai | `plugins/game/dino.js` |
| `.dino-youhu` | Youhu Dino Runner | `plugins/game/dino-youhu.js` |
| `.dinogame` | Fitur dinogame (dari vanXone-pack) | `plugins/game/game-dino.js` |
| `.dinorun` | Game × - vanXone </> Dino Run dengan endless runner, skor, combo, koin dan perisai | `plugins/game/dino.js` |
| `.dinorunner` | Fitur dinogame (dari vanXone-pack) | `plugins/game/game-dino.js` |
| `.dompet` | Cek money & saldo bank | `plugins/game/balance.js` |
| `.drakor` | Tebak judul drama Korea dari gambar | `plugins/game/tebakdrakor.js` |
| `.emojiquiz` | Tebak arti rangkaian emoji (jawab dengan .tebakemoji <jawaban>) | `plugins/game/tebakemoji.js` |
| `.esport` | Menu esport | `plugins/game/esport.js` |
| `.esport-beli` | Toko perlengkapan | `plugins/game/esport-beli.js` |
| `.esport-bootcamp` | Bootcamp Intensif | `plugins/game/esport-bootcamp.js` |
| `.esport-daftar` | Daftar & pilih peran | `plugins/game/esport-daftar.js` |
| `.esport-daily` | Bonus harian | `plugins/game/esport-daily.js` |
| `.esport-duel` | Duel 1v1 | `plugins/game/esport-duel.js` |
| `.esport-peran` | Daftar/ganti peran | `plugins/game/esport-peran.js` |
| `.esport-pindah` | Pindah lokasi | `plugins/game/esport-pindah.js` |
| `.esport-ranked` | Push Rank | `plugins/game/esport-ranked.js` |
| `.esport-scrim` | Scrim Tim | `plugins/game/esport-scrim.js` |
| `.esport-skill` | Lihat/upgrade skill | `plugins/game/esport-skill.js` |
| `.esport-status` | Kartu pemain | `plugins/game/esport-status.js` |
| `.esport-stream` | Live Streaming | `plugins/game/esport-stream.js` |
| `.esport-top` | Ranking pemain | `plugins/game/esport-top.js` |
| `.esport-turnamen` | Ikut Turnamen | `plugins/game/esport-turnamen.js` |
| `.evogun` | Fitur cekevo | `plugins/game/cekevo.js` |
| `.evomax` | Fitur cekevo | `plugins/game/cekevo.js` |
| `.explore` | Jelajahi dungeon dan lawan monster secara interaktif | `plugins/game/dungeon.js` |
| `.f100` | Survey says! Tebak jawaban teratas survei | `plugins/game/family100.js` |
| `.family100` | Fitur family100 | `plugins/game/family100-x.js` |
| `.ff-karakter` | Fitur ff-karakter | `plugins/game/ff-karakter.js` |
| `.ff-map` | Fitur ff-map | `plugins/game/ff-map.js` |
| `.ff-pet` | Fitur ff-pet | `plugins/game/ff-pet.js` |
| `.ff-rank` | Fitur ff-rank | `plugins/game/ff-rank.js` |
| `.ff-senjata` | Fitur ff-senjata | `plugins/game/ff-senjata.js` |
| `.ffmb` | Fitur cekmb | `plugins/game/cekmb.js` |
| `.ffprime` | Fitur cekprime | `plugins/game/cekprime.js` |
| `.fish` | Mancing ikan untuk dapat uang (cooldown 5 menit) | `plugins/game/mancing.js` |
| `.fishit` | Fishit - Fishing Rod Game | `plugins/game/fisch.js` |
| `.fisht` | Fishit - Fishing Rod Game | `plugins/game/fisch.js` |
| `.flappy` | Game webview Flappy Bird interaktif | `plugins/game/flappy.js` |
| `.flappybird` | Game webview Flappy Bird interaktif | `plugins/game/flappy.js` |
| `.food` | Tebak nama makanan khas Indonesia dari gambar | `plugins/game/tebakmakanan.js` |
| `.fruitslot` | Fruit Slot 3x3 | `plugins/game/fruitslot.js` |
| `.fruitspin` | Fitur bonanza (dari vanXone-pack) | `plugins/game/game-bonanza.js` |
| `.gachapet` | Fitur petstatus (dari vanXone-pack) | `plugins/game/gachapet.js` |
| `.games` | Mainkan kumpulan mini-games interaktif HTML (Dino, Tic Tac Toe, Doom) | `plugins/game/allgame.js` |
| `.gaple` | Buat permainan gaple (domino) di grup | `plugins/game/gaple.js` |
| `.gaple-draw` | Ambil kartu dari deck jika buntu | `plugins/game/gaple-draw.js` |
| `.gaple-hand` | Kirim kartu milikmu ke chat pribadi | `plugins/game/gaple-hand.js` |
| `.gaple-info` | Panduan bermain gaple | `plugins/game/gaple-info.js` |
| `.gaple-join` | Ikut permainan gaple | `plugins/game/gaple-join.js` |
| `.gaple-pass` | Lewati giliran jika tidak bisa jalan | `plugins/game/gaple-pass.js` |
| `.gaple-play` | Mainkan kartu: .gaple-play <nomor> <left/right> | `plugins/game/gaple-play.js` |
| `.gaple-start` | Mulai permainan gaple (min. 2 pemain) | `plugins/game/gaple-start.js` |
| `.gaple-stop` | Hentikan permainan gaple | `plugins/game/gaple-stop.js` |
| `.gd` | Fitur geometrydash (dari vanXone-pack) | `plugins/game/game-geometry.js` |
| `.gdmini` | Fitur geometrydash (dari vanXone-pack) | `plugins/game/game-geometry.js` |
| `.gdquiz` | Tebak istilah, level, dan karakter dari Geometry Dash | `plugins/game/tebakgd.js` |
| `.gembok` | Game mengunci batu lawan! Kunci semua batu lawan untuk menang. | `plugins/game/blockade.js` |
| `.gens-advrank` | Fitur gens-advrank | `plugins/game/gens-advrank.js` |
| `.gens-animals` | Fitur gens-animals | `plugins/game/gens-animals.js` |
| `.gens-area` | Fitur gens-area | `plugins/game/gens-area.js` |
| `.gens-characters` | Fitur gens-characters | `plugins/game/gens-characters.js` |
| `.gens-craft` | Fitur gens-craft | `plugins/game/gens-craft.js` |
| `.gens-domain` | Fitur gens-domain | `plugins/game/gens-domain.js` |
| `.gens-emoji` | Fitur gens-emoji | `plugins/game/gens-emoji.js` |
| `.gens-enemy` | Fitur gens-enemy | `plugins/game/gens-enemy.js` |
| `.gens-food` | Fitur gens-food | `plugins/game/gens-food.js` |
| `.gens-giartifact` | Fitur gens-giartifact | `plugins/game/gens-giartifact.js` |
| `.gens-giconstellation` | Fitur gens-giconstellation | `plugins/game/gens-giconstellation.js` |
| `.gens-materials` | Fitur gens-materials | `plugins/game/gens-materials.js` |
| `.gens-namacard` | Fitur gens-namacard | `plugins/game/gens-namacard.js` |
| `.gens-nation` | Fitur gens-nation | `plugins/game/gens-nation.js` |
| `.gens-outfit` | Fitur gens-outfit | `plugins/game/gens-outfit.js` |
| `.gens-potion` | Fitur gens-potion | `plugins/game/gens-potion.js` |
| `.gens-talents` | Fitur gens-talents | `plugins/game/gens-talents.js` |
| `.gens-viewpoint` | Fitur gens-viewpoint | `plugins/game/gens-viewpoint.js` |
| `.gens-voiceovers` | Fitur gens-voiceovers | `plugins/game/gens-voiceovers.js` |
| `.gens-weapons` | Fitur gens-weapons | `plugins/game/gens-weapons.js` |
| `.gens-wildlife` | Fitur gens-wildlife | `plugins/game/gens-wildlife.js` |
| `.genshinprofile` | Imported from × - vanXone </> V4.6 | `plugins/game/genshinprofile.js` |
| `.geometrydash` | Fitur geometrydash (dari vanXone-pack) | `plugins/game/game-geometry.js` |
| `.geometrygame` | Fitur geometrydash (dari vanXone-pack) | `plugins/game/game-geometry.js` |
| `.gosok` | Kartu gosok: 3 simbol sama = menang (harga Rp2.000) | `plugins/game/scratch.js` |
| `.guardian` | Guardian night action - Protect target | `plugins/game/wwprotect.js` |
| `.guessanimal` | Tebak hewan dari ciri-ciri yang diberikan | `plugins/game/tebakhewan.js` |
| `.guessanime` | Tebak anime dari deskripsi (dapat limit) | `plugins/game/tebakanime.js` |
| `.guesscountry` | Tebak negara dari fakta menarik | `plugins/game/tebaknegara.js` |
| `.guessgame` | Tebak nama game dari gambar | `plugins/game/tebakgame.js` |
| `.guessgd` | Tebak istilah, level, dan karakter dari Geometry Dash | `plugins/game/tebakgd.js` |
| `.guessimage` | Tebak kata dari gambar | `plugins/game/tebakgambar.js` |
| `.guessjob` | Tebak profesi dari deskripsi yang diberikan | `plugins/game/tebakprofesi.js` |
| `.guesssong` | Tebak judul lagu dari potongan lirik | `plugins/game/tebaklagu.js` |
| `.hangman` | Fitur hangman | `plugins/game/hangman-x.js` |
| `.herotier` | Fitur tier | `plugins/game/tier.js` |
| `.highlow` | Tebak kartu berikutnya lebih tinggi/rendah, pengali naik tiap benar | `plugins/game/hilo.js` |
| `.highway` | Youhu Highway Rush | `plugins/game/mbim-youhu.js` |
| `.hilo` | Tebak kartu berikutnya lebih tinggi/rendah, pengali naik tiap benar | `plugins/game/hilo.js` |
| `.hint` | Fitur hint | `plugins/game/hint.js` |
| `.hm` | Tebak kata huruf demi huruf (6 nyawa) | `plugins/game/hangman.js` |
| `.horse` | Taruhan balapan kuda: pilih nomor 1-5, menang x4 | `plugins/game/balapan.js` |
| `.hourly` | Klaim bonus kecil tiap jam | `plugins/game/hourly.js` |
| `.hsr-elemen` | Fitur hsr-elemen | `plugins/game/hsr-elemen.js` |
| `.hsr-karakter` | Fitur hsr-karakter | `plugins/game/hsr-karakter.js` |
| `.hsr-path` | Fitur hsr-path | `plugins/game/hsr-path.js` |
| `.hsr-relic` | Fitur hsr-relic | `plugins/game/hsr-relic.js` |
| `.interest` | Klaim bunga bank harian 1% (maks Rp100.000) | `plugins/game/bunga.js` |
| `.jam2` | Klaim bonus kecil tiap jam | `plugins/game/hourly.js` |
| `.janken` | Main suit (batu gunting kertas) dengan player lain | `plugins/game/suitpvp.js` |
| `.jawabquiz` | Fitur quiz [kategori] | `plugins/game/quiz-x.js` |
| `.judibola` | Judi bola: tebak klub pemenang, taruhan 10 limit | `plugins/game/judibola.js` |
| `.jwbquiz` | Fitur quiz [kategori] | `plugins/game/quiz-x.js` |
| `.kabupaten` | Fitur kabupaten | `plugins/game/kabupaten.js` |
| `.karakter-freefire` | Fitur karakter-freefire | `plugins/game/karakter-freefire.js` |
| `.kartugosok` | Kartu gosok: 3 simbol sama = menang (harga Rp2.000) | `plugins/game/scratch.js` |
| `.kataacak` | Fitur kataacak | `plugins/game/kataacak.js` |
| `.kdrama` | Tebak judul drama Korea dari gambar | `plugins/game/tebakdrakor.js` |
| `.kerja` | Kerja untuk dapat money (cooldown 1 jam) | `plugins/game/work.js` |
| `.kjzo` | × - vanXone </> CHASE RUNNER | `plugins/game/kjzo.js` |
| `.kuis` | Fitur quiz [kategori] | `plugins/game/quiz-x.js` |
| `.kuisduel` | Fitur adu | `plugins/game/adu.js` |
| `.kyoko` | Kyoko Mahjong v6.2 dengan HTML AI Rich Message. | `plugins/game/mahjong-shinobu.js` |
| `.kyubi` | Jelajahi dunia shinobi dan hadapi musuh Ninja terkuat | `plugins/game/kyubigame.js` |
| `.kyubigame` | Jelajahi dunia shinobi dan hadapi musuh Ninja terkuat | `plugins/game/kyubigame.js` |
| `.lemparkoin` | Tebak kepala/ekor dengan taruhan (menang x2) | `plugins/game/cf.js` |
| `.lengkapikalimat` | Imported from × - vanXone </> V4.6 | `plugins/game/lengkapikalimat.js` |
| `.listserver` | Fitur listserver | `plugins/game/listserver.js` |
| `.lontong` | Game cak lontong - jawaban receh | `plugins/game/caklontong.js` |
| `.lotre` | Lotre bersama: beli tiket, 1 pemenang ambil seluruh jackpot | `plugins/game/lotre.js` |
| `.lottery` | Lotre bersama: beli tiket, 1 pemenang ambil seluruh jackpot | `plugins/game/lotre.js` |
| `.ludo` | Buat permainan Ludo | `plugins/game/ludo.js` |
| `.ludo-board` | Lihat papan | `plugins/game/ludo-board.js` |
| `.ludo-help` | Aturan Ludo | `plugins/game/ludo-help.js` |
| `.ludo-join` | Gabung Ludo | `plugins/game/ludo-join.js` |
| `.ludo-move` | Jalankan bidak | `plugins/game/ludo-move.js` |
| `.ludo-roll` | Kocok dadu | `plugins/game/ludo-roll.js` |
| `.ludo-start` | Mulai Ludo | `plugins/game/ludo-start.js` |
| `.ludo-stop` | Hentikan Ludo | `plugins/game/ludo-stop.js` |
| `.mafgame` | Game Mafia seru! Solo vs bot atau multiplayer di grup (min 4 orang) | `plugins/game/mafia.js` |
| `.mafia` | Buat permainan Mafia | `plugins/game/mafia-x.js` |
| `.mafia-aksi` | Aksi malam (chat pribadi) | `plugins/game/mafia-aksi.js` |
| `.mafia-help` | Aturan Mafia | `plugins/game/mafia-help.js` |
| `.mafia-join` | Gabung Mafia | `plugins/game/mafia-join.js` |
| `.mafia-role` | Ingat perananmu (chat pribadi) | `plugins/game/mafia-role.js` |
| `.mafia-skip` | Lompati fase | `plugins/game/mafia-skip.js` |
| `.mafia-start` | Mulai & bagi peran | `plugins/game/mafia-start.js` |
| `.mafia-status` | Daftar pemain | `plugins/game/mafia-status.js` |
| `.mafia-stop` | Hentikan | `plugins/game/mafia-stop.js` |
| `.mafia-vote` | Voting siang | `plugins/game/mafia-vote.js` |
| `.mafiagame` | Game Mafia seru! Solo vs bot atau multiplayer di grup (min 4 orang) | `plugins/game/mafia.js` |
| `.mafiakota` | Menu mafiakota | `plugins/game/mafiakota.js` |
| `.mafiakota-beli` | Toko perlengkapan | `plugins/game/mafiakota-beli.js` |
| `.mafiakota-daftar` | Daftar & pilih peran | `plugins/game/mafiakota-daftar.js` |
| `.mafiakota-daily` | Bonus harian | `plugins/game/mafiakota-daily.js` |
| `.mafiakota-palak` | Tagih Uang Keamanan | `plugins/game/mafiakota-palak.js` |
| `.mafiakota-peran` | Daftar/ganti peran | `plugins/game/mafiakota-peran.js` |
| `.mafiakota-pindah` | Pindah lokasi | `plugins/game/mafiakota-pindah.js` |
| `.mafiakota-rampok` | Rampok Bank | `plugins/game/mafiakota-rampok.js` |
| `.mafiakota-rebut` | Rebut wilayah | `plugins/game/mafiakota-rebut.js` |
| `.mafiakota-selundup` | Selundupkan Barang | `plugins/game/mafiakota-selundup.js` |
| `.mafiakota-skill` | Lihat/upgrade skill | `plugins/game/mafiakota-skill.js` |
| `.mafiakota-status` | Kartu pemain | `plugins/game/mafiakota-status.js` |
| `.mafiakota-suap` | Suap Polisi | `plugins/game/mafiakota-suap.js` |
| `.mafiakota-top` | Ranking pemain | `plugins/game/mafiakota-top.js` |
| `.mahjong` | Kyoko Mahjong v6.2 dengan HTML AI Rich Message. | `plugins/game/mahjong-shinobu.js` |
| `.mainsos` | Game SOS! Buat kata S-O-S di papan untuk menang. Ukuran papan bisa dipilih (3x3 hingga 10x10). | `plugins/game/sos.js` |
| `.makanan` | Tebak nama makanan khas Indonesia dari gambar | `plugins/game/tebakmakanan.js` |
| `.makecs` | Fitur buatcs | `plugins/game/buatcs.js` |
| `.maling` | Coba curi money member lain (cooldown 1 jam, berisiko) | `plugins/game/rob.js` |
| `.mancing` | Mancing ikan untuk dapat uang (cooldown 5 menit) | `plugins/game/mancing.js` |
| `.mario` | Super Mario Bros mini - lompatin musuh & kumpulin koin! | `plugins/game/supermario.js` |
| `.mastermind` | Mastermind: tebak kode rahasia 4 angka (1-6) | `plugins/game/mastermind.js` |
| `.matematika` | Kuis hitungan cepat (mudah / sedang / sulit) | `plugins/game/math.js` |
| `.math` | Kuis hitungan cepat (mudah / sedang / sulit) | `plugins/game/math.js` |
| `.maths` | Imported from × - vanXone </> V4.6 | `plugins/game/maths.js` |
| `.mazeracemp` | QuoridorMP - game strategi maze race 10x10, multiplayer realtime antar perangkat, lengkap dengan home, global chat, room chat, spectator, dan rematch. | `plugins/game/quoridormp.js` |
| `.mbim` | Youhu Highway Rush | `plugins/game/mbim-youhu.js` |
| `.mbim-youhu` | Youhu Highway Rush | `plugins/game/mbim-youhu.js` |
| `.mc-biome` | Fitur mc-biome | `plugins/game/mc-biome.js` |
| `.mc-craft` | Fitur mc-craft | `plugins/game/mc-craft.js` |
| `.mc-enchant` | Fitur mc-enchant | `plugins/game/mc-enchant.js` |
| `.mc-item` | Fitur mc-item | `plugins/game/mc-item.js` |
| `.mc-mob` | Fitur mc-mob | `plugins/game/mc-mob.js` |
| `.mct` | Minecraft - Mining & Crafting Game | `plugins/game/minecraft.js` |
| `.me` | Lihat profil & statistik | `plugins/game/profile.js` |
| `.membershipff` | Fitur cekmb | `plugins/game/cekmb.js` |
| `.memorymatch` | Game hafalan kartu - cocokin pasangan emoji! | `plugins/game/memory_match.js` |
| `.memorymatchgame` | Game hafalan kartu - cocokin pasangan emoji! | `plugins/game/memory_match.js` |
| `.mesin2` | Inline Fruit Bonanza slot game | `plugins/game/slot2.js` |
| `.mesinslot2` | Inline Fruit Bonanza slot game | `plugins/game/slot2.js` |
| `.mindread` | Bot menebak apa yang kamu pikirkan lewat pertanyaan AI | `plugins/game/tebakpikiran.js` |
| `.minecraft` | Minecraft - Mining & Crafting Game | `plugins/game/minecraft.js` |
| `.minesweeper` | Fitur minesweeper | `plugins/game/minesweeper-x.js` |
| `.mini-chess` | Youhu Mini Chess | `plugins/game/chess-youhu.js` |
| `.minigames` | Kumpulan mini game AI Rich: Dino Runner, Tic Tac Toe, dan Doom | `plugins/game/vanxonegames.js` |
| `.mj` | Kyoko Mahjong v6.2 dengan HTML AI Rich Message. | `plugins/game/mahjong-shinobu.js` |
| `.mjong` | Kyoko Mahjong v6.2 dengan HTML AI Rich Message. | `plugins/game/mahjong-shinobu.js` |
| `.mk` | Mortal Kombat mini - fight 1 vs 1! | `plugins/game/mortal_kombat.js` |
| `.ml-emblem` | Fitur ml-emblem | `plugins/game/ml-emblem.js` |
| `.ml-hero` | Fitur ml-hero | `plugins/game/ml-hero.js` |
| `.ml-item` | Fitur ml-item | `plugins/game/ml-item.js` |
| `.ml-rank` | Fitur ml-rank | `plugins/game/ml-rank.js` |
| `.ml-spell` | Fitur ml-spell | `plugins/game/ml-spell.js` |
| `.mlbb` | Informasi MLBB: Rekomendasi Counter, Sinergi Hero, Prediksi Matchup, & Tier List | `plugins/game/mlbb.js` |
| `.mlbbcek` | Fitur mlbbcek | `plugins/game/mlbbcek.js` |
| `.mlbbcounter` | Informasi MLBB: Rekomendasi Counter, Sinergi Hero, Prediksi Matchup, & Tier List | `plugins/game/mlbb.js` |
| `.mlbbstalk` | Fitur mlbbstalk | `plugins/game/stalk.js` |
| `.mlcek` | Fitur mlbbcek | `plugins/game/mlbbcek.js` |
| `.mlcounter` | Fitur counter | `plugins/game/counter.js` |
| `.mlmatchup` | Informasi MLBB: Rekomendasi Counter, Sinergi Hero, Prediksi Matchup, & Tier List | `plugins/game/mlbb.js` |
| `.mlsynergy` | Informasi MLBB: Rekomendasi Counter, Sinergi Hero, Prediksi Matchup, & Tier List | `plugins/game/mlbb.js` |
| `.mltier` | Informasi MLBB: Rekomendasi Counter, Sinergi Hero, Prediksi Matchup, & Tier List | `plugins/game/mlbb.js` |
| `.mm` | Mastermind: tebak kode rahasia 4 angka (1-6) | `plugins/game/mastermind.js` |
| `.mmatch` | Game hafalan kartu - cocokin pasangan emoji! | `plugins/game/memory_match.js` |
| `.moba` | Tebak skill terbaik dalam situasi battle MOBA! | `plugins/game/mobastrategi.js` |
| `.mobastra` | Tebak skill terbaik dalam situasi battle MOBA! | `plugins/game/mobastrategi.js` |
| `.mobastrategi` | Tebak skill terbaik dalam situasi battle MOBA! | `plugins/game/mobastrategi.js` |
| `.monopoli` | Buat permainan Monopoli | `plugins/game/monopoli.js` |
| `.monopoli-bangun` | Bangun rumah | `plugins/game/monopoli-bangun.js` |
| `.monopoli-bayar` | Bayar keluar penjara | `plugins/game/monopoli-bayar.js` |
| `.monopoli-beli` | Beli petak | `plugins/game/monopoli-beli.js` |
| `.monopoli-board` | Status pemain | `plugins/game/monopoli-board.js` |
| `.monopoli-help` | Aturan | `plugins/game/monopoli-help.js` |
| `.monopoli-join` | Gabung | `plugins/game/monopoli-join.js` |
| `.monopoli-jual` | Jual petak ke bank | `plugins/game/monopoli-jual.js` |
| `.monopoli-lewat` | Lewati pembelian | `plugins/game/monopoli-lewat.js` |
| `.monopoli-roll` | Lempar dadu | `plugins/game/monopoli-roll.js` |
| `.monopoli-start` | Mulai | `plugins/game/monopoli-start.js` |
| `.monopoli-stop` | Hentikan | `plugins/game/monopoli-stop.js` |
| `.mortal` | Mortal Kombat mini - fight 1 vs 1! | `plugins/game/mortal_kombat.js` |
| `.mortalkombat` | Mortal Kombat mini - fight 1 vs 1! | `plugins/game/mortal_kombat.js` |
| `.ms` | Minesweeper: buka kotak aman, hindari ranjau | `plugins/game/minesweeper.js` |
| `.naruto` | Jelajahi dunia shinobi dan hadapi musuh Ninja terkuat | `plugins/game/kyubigame.js` |
| `.nyerah` | Fitur nyerah | `plugins/game/nyerah.js` |
| `.othello` | Tantang pemain main Othello | `plugins/game/othello-x.js` |
| `.othello-board` | Lihat papan | `plugins/game/othello-board.js` |
| `.othello-draw` | Tawarkan/terima seri | `plugins/game/othello-draw.js` |
| `.othello-help` | Aturan & panduan | `plugins/game/othello-help.js` |
| `.othello-hint` | Petunjuk langkah legal | `plugins/game/othello-hint.js` |
| `.othello-history` | Riwayat permainan | `plugins/game/othello-history.js` |
| `.othello-langkah` | Jalankan langkah | `plugins/game/othello-langkah.js` |
| `.othello-menyerah` | Menyerah | `plugins/game/othello-menyerah.js` |
| `.othello-rank` | Peringkat Elo kamu | `plugins/game/othello-rank.js` |
| `.othello-skor` | Skor sekarang | `plugins/game/othello-skor.js` |
| `.othello-terima` | Terima tantangan | `plugins/game/othello-terima.js` |
| `.othello-timer` | Atur batas waktu per langkah | `plugins/game/othello-timer.js` |
| `.othello-tolak` | Tolak/batalkan tantangan | `plugins/game/othello-tolak.js` |
| `.othello-top10` | Top 10 pemain | `plugins/game/othello-top10.js` |
| `.pac` | Pac-Man classic - makan titik & hindari hantu! | `plugins/game/pac_man.js` |
| `.pacman` | Pac-Man classic - makan titik & hindari hantu! | `plugins/game/pac_man.js` |
| `.pacuankuda` | Taruhan balapan kuda: pilih nomor 1-5, menang x4 | `plugins/game/balapan.js` |
| `.patroli` | Fitur patroli | `plugins/game/patroli.js` |
| `.pencapaian` | Lihat badge pencapaianmu | `plugins/game/pencapaian.js` |
| `.perangsarung` | Imported from × - vanXone </> V4.6 | `plugins/game/perangsarung.js` |
| `.peribahasa` | Tebak kata yang hilang dari peribahasa | `plugins/game/tebakkalimat.js` |
| `.perjam` | Klaim bonus kecil tiap jam | `plugins/game/hourly.js` |
| `.pesawat` | Game crash: pilih target pengali sebelum pesawat jatuh | `plugins/game/crash.js` |
| `.petgacha` | Fitur petstatus (dari vanXone-pack) | `plugins/game/gachapet.js` |
| `.petstatus` | Fitur petstatus (dari vanXone-pack) | `plugins/game/gachapet.js` |
| `.pinzo` | Piano 7 Tuts | `plugins/game/pinzo.js` |
| `.pixzo` | PIXEL MAZE | `plugins/game/pixzo.js` |
| `.plane` | Youhu Space Rush | `plugins/game/plane-youhu.js` |
| `.plane-youhu` | Youhu Space Rush | `plugins/game/plane-youhu.js` |
| `.poker` | Fitur poker | `plugins/game/poker.js` |
| `.poker-allin` | Fitur poker-allin | `plugins/game/poker-allin.js` |
| `.poker-call` | Fitur poker-call | `plugins/game/poker-call.js` |
| `.poker-check` | Fitur poker-check | `plugins/game/poker-check.js` |
| `.poker-fold` | Fitur poker-fold | `plugins/game/poker-fold.js` |
| `.poker-hand` | Fitur poker-hand | `plugins/game/poker-hand.js` |
| `.poker-help` | Fitur poker-help | `plugins/game/poker-help.js` |
| `.poker-join` | Fitur poker-join | `plugins/game/poker-join.js` |
| `.poker-leave` | Fitur poker-leave | `plugins/game/poker-leave.js` |
| `.poker-raise` | Fitur poker-raise | `plugins/game/poker-raise.js` |
| `.poker-start` | Fitur poker-start | `plugins/game/poker-start.js` |
| `.poker-stop` | Fitur poker-stop | `plugins/game/poker-stop.js` |
| `.poker-table` | Fitur poker-table | `plugins/game/poker-table.js` |
| `.poker-top` | Fitur poker-top | `plugins/game/poker-top.js` |
| `.profil` | Lihat profil & statistik | `plugins/game/profile.js` |
| `.profile` | Lihat profil & statistik | `plugins/game/profile.js` |
| `.protect` | Guardian night action - Protect target | `plugins/game/wwprotect.js` |
| `.qa` | Fitur quiz [kategori] | `plugins/game/quiz-x.js` |
| `.qmp` | QuoridorMP - game strategi maze race 10x10, multiplayer realtime antar perangkat, lengkap dengan home, global chat, room chat, spectator, dan rematch. | `plugins/game/quoridormp.js` |
| `.quiz` | Fitur quiz [kategori] | `plugins/game/quiz-x.js` |
| `.quoridor` | QuoridorMP - game strategi maze race 10x10, multiplayer realtime antar perangkat, lengkap dengan home, global chat, room chat, spectator, dan rematch. | `plugins/game/quoridormp.js` |
| `.quoridormp` | QuoridorMP - game strategi maze race 10x10, multiplayer realtime antar perangkat, lengkap dengan home, global chat, room chat, spectator, dan rematch. | `plugins/game/quoridormp.js` |
| `.race` | Game Turbo Race HTML AI Rich. | `plugins/game/balap.js` |
| `.racing` | Game Turbo Race HTML AI Rich. | `plugins/game/balap.js` |
| `.rampok` | Coba curi money member lain (cooldown 1 jam, berisiko) | `plugins/game/rob.js` |
| `.ranjau` | Minesweeper: buka kotak aman, hindari ranjau | `plugins/game/minesweeper.js` |
| `.rd` | Riddle/tebak-tebakan | `plugins/game/riddle.js` |
| `.redeem` | Fitur tukar | `plugins/game/tukar.js` |
| `.reroll` | Fitur petstatus (dari vanXone-pack) | `plugins/game/gachapet.js` |
| `.riddle` | Tebak-tebakan receh, jawaban dibuka dengan tombol | `plugins/game/tebakan.js` |
| `.riddles` | Riddle/tebak-tebakan | `plugins/game/riddle.js` |
| `.rob` | Coba curi money member lain (cooldown 1 jam, berisiko) | `plugins/game/rob.js` |
| `.roda` | Roulette: tebak warna (x2, hijau x14) atau angka 0-36 (x36) | `plugins/game/roulette.js` |
| `.rolet` | Roulette: tebak warna (x2, hijau x14) atau angka 0-36 (x36) | `plugins/game/roulette.js` |
| `.roulette` | Roulette: tebak warna (x2, hijau x14) atau angka 0-36 (x36) | `plugins/game/roulette.js` |
| `.rps` | Batu-gunting-kertas lawan bot pakai tombol (taruhan opsional) | `plugins/game/rps.js` |
| `.runner` | Youhu Dino Runner | `plugins/game/dino-youhu.js` |
| `.saldo` | Cek money & saldo bank | `plugins/game/balance.js` |
| `.sambkata` | Sambung kata dari huruf terakhir kata sebelumnya | `plugins/game/sambungkata.js` |
| `.sambung4` | Connect 4 lawan bot: sambungkan 4 bidak berurutan | `plugins/game/connect4.js` |
| `.sambungkata` | Fitur sambungkata | `plugins/game/sambungkata-x.js` |
| `.samp` | Fitur listserver | `plugins/game/listserver.js` |
| `.sampinfo` | Fitur listserver | `plugins/game/listserver.js` |
| `.sampstatus` | Fitur listserver | `plugins/game/listserver.js` |
| `.scratch` | Kartu gosok: 3 simbol sama = menang (harga Rp2.000) | `plugins/game/scratch.js` |
| `.seer` | Seer night action - See target role | `plugins/game/wwsee.js` |
| `.shinobi` | Jelajahi dunia shinobi dan hadapi musuh Ninja terkuat | `plugins/game/kyubigame.js` |
| `.siapakahaku` | Fitur siapakahaku | `plugins/game/siapakahaku.js` |
| `.silang` | Game Teka Teki Silang × - vanXone </> dengan puzzle dinamis, skor, petunjuk dan statistik | `plugins/game/tts.js` |
| `.skata` | Fitur sambungkata (dari vanXone-pack) | `plugins/game/game-sambungkata.js` |
| `.sl` | Main ular tangga bersama player lain dengan visual board | `plugins/game/ulartangga.js` |
| `.slot` | Fitur slot | `plugins/game/slot.js` |
| `.slot2` | Inline Fruit Bonanza slot game | `plugins/game/slot2.js` |
| `.slots2` | Inline Fruit Bonanza slot game | `plugins/game/slot2.js` |
| `.snake` | Game ular: makan apel tanpa menabrak dinding atau badan sendiri | `plugins/game/snake.js` |
| `.snakeladder` | Main ular tangga bersama player lain dengan visual board | `plugins/game/ulartangga.js` |
| `.sonic` | Fitur sonic (dari vanXone-pack) | `plugins/game/game-sonic.js` |
| `.sonicv2` | ZONIC V2 — Sonic Speed Adventure with laser and boss battles | `plugins/game/zonicv2.js` |
| `.sonicvanxone` | ZONIC Speed Adventure - Dual Platforms Edition | `plugins/game/zonic.js` |
| `.sonik` | Inline Speedy Dash game | `plugins/game/sonik.js` |
| `.sorcerer` | Sorcerer night action - Check if target is Seer | `plugins/game/wwsorcerer.js` |
| `.sos` | Game SOS! Buat kata S-O-S di papan untuk menang. Ukuran papan bisa dipilih (3x3 hingga 10x10). | `plugins/game/sos.js` |
| `.sosgame` | Game SOS! Buat kata S-O-S di papan untuk menang. Ukuran papan bisa dipilih (3x3 hingga 10x10). | `plugins/game/sos.js` |
| `.spacerush` | Youhu Space Rush | `plugins/game/plane-youhu.js` |
| `.speeddash` | Inline Speedy Dash game | `plugins/game/sonik.js` |
| `.speedy` | Inline Speedy Dash game | `plugins/game/sonik.js` |
| `.speedydash` | Main game endless runner Speedy Dash langsung di chat, kumpulin ring dan hindari musuh | `plugins/game/speedydash.js` |
| `.speedydashgame` | Main game endless runner Speedy Dash langsung di chat, kumpulin ring dan hindari musuh | `plugins/game/speedydash.js` |
| `.speedydashv2` | ZONIC V2 — Sonic Speed Adventure with laser and boss battles | `plugins/game/zonicv2.js` |
| `.stick` | Game Stickman HTML AI Rich. | `plugins/game/stickman.js` |
| `.stickgame` | Game Stickman HTML AI Rich. | `plugins/game/stickman.js` |
| `.stickman` | Game Stickman HTML AI Rich. | `plugins/game/stickman.js` |
| `.suitbot` | Fitur suitbot | `plugins/game/suitbot.js` |
| `.suitpvp` | Main suit (batu gunting kertas) dengan player lain | `plugins/game/suitpvp.js` |
| `.suitrich` | Batu-gunting-kertas lawan bot pakai tombol (taruhan opsional) | `plugins/game/rps.js` |
| `.sultanff` | Fitur cekprime | `plugins/game/cekprime.js` |
| `.supermario` | Super Mario Bros mini - lompatin musuh & kumpulin koin! | `plugins/game/supermario.js` |
| `.survei` | Survey says! Tebak jawaban teratas survei | `plugins/game/family100.js` |
| `.survival` | Game survival lengkap dari × - vanXone </>. | `plugins/game/survival.js` |
| `.susunkata` | Fitur susunkata | `plugins/game/susunkata.js` |
| `.sv2` | Game survival lengkap dari × - vanXone </>. | `plugins/game/survival.js` |
| `.sw` | Sambung kata dari huruf terakhir kata sebelumnya | `plugins/game/sambungkata.js` |
| `.sweeper` | Fitur sweeper (dari vanXone-pack) | `plugins/game/game-minesweeper.js` |
| `.syn` | Fitur synergy | `plugins/game/synergy.js` |
| `.synergy` | Fitur synergy | `plugins/game/synergy.js` |
| `.tantang1v1` | Tantang player lain duel 1v1 CS Elite Free Fire | `plugins/game/1v1.js` |
| `.tarik` | Tarik money dari bank | `plugins/game/withdraw.js` |
| `.taruhdadu` | Tebak jumlah dua dadu: tinggi (8-12), rendah (2-6), atau 7 (x4) | `plugins/game/taruhdadu.js` |
| `.tbendera` | Fitur tbendera (dari vanXone-pack) | `plugins/game/game-tebakbendera.js` |
| `.tbpikiran` | Bot menebak apa yang kamu pikirkan lewat pertanyaan AI | `plugins/game/tebakpikiran.js` |
| `.tebakan` | Tebak-tebakan receh, jawaban dibuka dengan tombol | `plugins/game/tebakan.js` |
| `.tebakanime` | Fitur tebakanime | `plugins/game/tebakanime-x.js` |
| `.tebakanml` | Fitur tebakanml | `plugins/game/tebakanml.js` |
| `.tebakbenda` | Fitur tebakbenda | `plugins/game/tebakbenda.js` |
| `.tebakbendera` | Tebak negara dari emoji bendera (pilihan ganda) | `plugins/game/tebakbendera.js` |
| `.tebakbola` | Imported from × - vanXone </> V4.6 | `plugins/game/tebakbola.js` |
| `.tebakbuah` | Fitur tebakbuah | `plugins/game/tebakbuah.js` |
| `.tebakdrakor` | Tebak judul drama Korea dari gambar | `plugins/game/tebakdrakor.js` |
| `.tebakemoji` | Tebak arti rangkaian emoji (jawab dengan .tebakemoji <jawaban>) | `plugins/game/tebakemoji.js` |
| `.tebakepep` | Fitur tebakepep | `plugins/game/tebakepep.js` |
| `.tebakff` | Imported from × - vanXone </> V4.6 | `plugins/game/tebakff.js` |
| `.tebakfilm` | Fitur tebakfilm | `plugins/game/tebakfilm.js` |
| `.tebakgambar` | Fitur tebakgambar | `plugins/game/tebakgambar-x.js` |
| `.tebakgame` | Fitur tebakgame | `plugins/game/tebakgame-x.js` |
| `.tebakgd` | Tebak istilah, level, dan karakter dari Geometry Dash | `plugins/game/tebakgd.js` |
| `.tebakhero` | Tebak karakter Mobile Legends | `plugins/game/tebakml.js` |
| `.tebakheroml` | Fitur tebakheroml (dari vanXone-pack) | `plugins/game/game-tebakheroml.js` |
| `.tebakhewan` | Tebak hewan dari ciri-ciri yang diberikan | `plugins/game/tebakhewan.js` |
| `.tebakin` | Bot menebak apa yang kamu pikirkan lewat pertanyaan AI | `plugins/game/tebakpikiran.js` |
| `.tebakjkt` | Fitur tebakjkt (dari vanXone-pack) | `plugins/game/game-tebakjkt.js` |
| `.tebakkalimat` | Tebak kata yang hilang dari peribahasa | `plugins/game/tebakkalimat.js` |
| `.tebakkartun` | Fitur tebakkartun | `plugins/game/tebakkartun.js` |
| `.tebakkata` | Fitur tebakkata | `plugins/game/tebakkata.js` |
| `.tebakkata5` | Tebak kata 5 huruf dalam 6 percobaan (hadiah uang) | `plugins/game/wordle.js` |
| `.tebakkimia` | Fitur tebakkimia | `plugins/game/tebakkimia.js` |
| `.tebakkode` | Mastermind: tebak kode rahasia 4 angka (1-6) | `plugins/game/mastermind.js` |
| `.tebakkota` | Fitur tebakkota | `plugins/game/tebakkota.js` |
| `.tebaklagu` | Fitur tebaklagu | `plugins/game/tebaklagu-x.js` |
| `.tebakld` | Leaderboard game tebak-tebakan | `plugins/game/tebakld.js` |
| `.tebaklirik` | Fitur tebaklirik | `plugins/game/tebaklirik.js` |
| `.tebaklogo` | Fitur tebaklogo | `plugins/game/tebaklogo.js` |
| `.tebakmakanan` | Fitur tebakmakanan | `plugins/game/tebakmakanan-x.js` |
| `.tebakml` | Tebak karakter Mobile Legends | `plugins/game/tebakml.js` |
| `.tebakmobalegends` | Tebak karakter Mobile Legends | `plugins/game/tebakml.js` |
| `.tebaknegara` | Tebak negara dari fakta menarik | `plugins/game/tebaknegara.js` |
| `.tebaknime` | Tebak anime dari deskripsi (dapat limit) | `plugins/game/tebakanime.js` |
| `.tebakpikiran` | Bot menebak apa yang kamu pikirkan lewat pertanyaan AI | `plugins/game/tebakpikiran.js` |
| `.tebakprofesi` | Tebak profesi dari deskripsi yang diberikan | `plugins/game/tebakprofesi.js` |
| `.tebaksurah` | Fitur tebaksurah | `plugins/game/tebaksurah.js` |
| `.tebaktebak` | Riddle/tebak-tebakan | `plugins/game/riddle.js` |
| `.tebaktebakan` | Tebak-tebakan receh, jawaban dibuka dengan tombol | `plugins/game/tebakan.js` |
| `.tebakwarna` | Fitur tebakwarna | `plugins/game/tebakwarna.js` |
| `.teka` | Game Teka Teki Silang × - vanXone </> dengan puzzle dinamis, skor, petunjuk dan statistik | `plugins/game/tts.js` |
| `.tekateki` | Fitur tekateki | `plugins/game/tekateki.js` |
| `.teki` | Game Teka Teki Silang × - vanXone </> dengan puzzle dinamis, skor, petunjuk dan statistik | `plugins/game/tts.js` |
| `.tetri` | Inline Tetris game | `plugins/game/tetris.js` |
| `.tetris` | Inline Tetris game | `plugins/game/tetris.js` |
| `.tf` | Kirim money ke member lain | `plugins/game/transfer.js` |
| `.tgame` | Tebak nama game dari gambar | `plugins/game/tebakgame.js` |
| `.tgd` | Tebak istilah, level, dan karakter dari Geometry Dash | `plugins/game/tebakgd.js` |
| `.th` | Tebak hewan dari ciri-ciri yang diberikan | `plugins/game/tebakhewan.js` |
| `.tic` | Game Tic Tac Toe × - vanXone </> dengan mode Santai, Seimbang, Tajam dan 2 Pemain | `plugins/game/ttt.js` |
| `.tictactoe` | Fitur tictactoe | `plugins/game/tictactoe-x.js` |
| `.tictactoev2` | TicTacToe V2 — max 3 bidak per pemain, lalu pindah-pindah! | `plugins/game/tictactoev2.js` |
| `.tier` | Fitur tier | `plugins/game/tier.js` |
| `.tk` | Fitur tk (dari vanXone-pack) | `plugins/game/game-tebakkata.js` |
| `.tkl` | Tebak kata yang hilang dari peribahasa | `plugins/game/tebakkalimat.js` |
| `.tl` | Tebak judul lagu dari potongan lirik | `plugins/game/tebaklagu.js` |
| `.tn` | Tebak negara dari fakta menarik | `plugins/game/tebaknegara.js` |
| `.tp` | Tebak profesi dari deskripsi yang diberikan | `plugins/game/tebakprofesi.js` |
| `.transfer` | Kirim money ke member lain | `plugins/game/transfer.js` |
| `.ttc` | Youhu Tic-Tac-Toe Premium | `plugins/game/ttc-youhu.js` |
| `.ttc-youhu` | Youhu Tic-Tac-Toe Premium | `plugins/game/ttc-youhu.js` |
| `.tts` | Game Teka Teki Silang × - vanXone </> dengan puzzle dinamis, skor, petunjuk dan statistik | `plugins/game/tts.js` |
| `.ttt` | Game Tic Tac Toe × - vanXone </> dengan mode Santai, Seimbang, Tajam dan 2 Pemain | `plugins/game/ttt.js` |
| `.tttv2` | TicTacToe V2 — max 3 bidak per pemain, lalu pindah-pindah! | `plugins/game/tictactoev2.js` |
| `.tukar` | Fitur tukar | `plugins/game/tukar.js` |
| `.tukarkoin` | Fitur tukar | `plugins/game/tukar.js` |
| `.turborace` | Game Turbo Race HTML AI Rich. | `plugins/game/balap.js` |
| `.ular` | Game ular: makan apel tanpa menabrak dinding atau badan sendiri | `plugins/game/snake.js` |
| `.ulartangga` | Buat permainan Ular Tangga | `plugins/game/ulartangga-x.js` |
| `.ulartangga-board` | Lihat papan | `plugins/game/ulartangga-board.js` |
| `.ulartangga-help` | Aturan | `plugins/game/ulartangga-help.js` |
| `.ulartangga-join` | Gabung | `plugins/game/ulartangga-join.js` |
| `.ulartangga-roll` | Kocok dadu | `plugins/game/ulartangga-roll.js` |
| `.ulartangga-start` | Mulai | `plugins/game/ulartangga-start.js` |
| `.ulartangga-stop` | Hentikan | `plugins/game/ulartangga-stop.js` |
| `.undercover` | Buat permainan Undercover | `plugins/game/undercover.js` |
| `.undercover-help` | Aturan | `plugins/game/undercover-help.js` |
| `.undercover-hint` | Beri petunjuk | `plugins/game/undercover-hint.js` |
| `.undercover-join` | Gabung | `plugins/game/undercover-join.js` |
| `.undercover-start` | Mulai | `plugins/game/undercover-start.js` |
| `.undercover-status` | Status permainan | `plugins/game/undercover-status.js` |
| `.undercover-stop` | Hentikan | `plugins/game/undercover-stop.js` |
| `.undercover-vote` | Voting | `plugins/game/undercover-vote.js` |
| `.undercover-word` | Kata rahasiamu (chat pribadi) | `plugins/game/undercover-word.js` |
| `.undian` | Lotre bersama: beli tiket, 1 pemenang ambil seluruh jackpot | `plugins/game/lotre.js` |
| `.uno` | Buat permainan UNO di grup (sub: draw) | `plugins/game/uno.js` |
| `.uno-card` | Lihat gambar kartu: .uno-card <nomor> | `plugins/game/uno-card.js` |
| `.uno-color` | Pilih warna setelah wild: .uno-color <red\|yellow\|green\|blue> | `plugins/game/uno-color.js` |
| `.uno-hand` | Kirim kartu milikmu ke chat pribadi | `plugins/game/uno-hand.js` |
| `.uno-info` | Panduan bermain UNO | `plugins/game/uno-info.js` |
| `.uno-join` | Ikut permainan UNO | `plugins/game/uno-join.js` |
| `.uno-pass` | Lewati giliran | `plugins/game/uno-pass.js` |
| `.uno-play` | Mainkan kartu: .uno-play <nomor> | `plugins/game/uno-play.js` |
| `.uno-start` | Mulai permainan UNO (min. 2 pemain) | `plugins/game/uno-start.js` |
| `.uno-stop` | Hentikan permainan UNO | `plugins/game/uno-stop.js` |
| `.ut` | Main ular tangga bersama player lain dengan visual board | `plugins/game/ulartangga.js` |
| `.val-agent` | Fitur val-agent | `plugins/game/val-agent.js` |
| `.val-map` | Fitur val-map | `plugins/game/val-map.js` |
| `.val-peran` | Fitur val-peran | `plugins/game/val-peran.js` |
| `.val-rank` | Fitur val-rank | `plugins/game/val-rank.js` |
| `.val-senjata` | Fitur val-senjata | `plugins/game/val-senjata.js` |
| `.vanxonegame` | Kumpulan mini game AI Rich: Dino Runner, Tic Tac Toe, dan Doom | `plugins/game/vanxonegames.js` |
| `.vanxonegames` | Kumpulan mini game AI Rich: Dino Runner, Tic Tac Toe, dan Doom | `plugins/game/vanxonegames.js` |
| `.vanxonegames2` | Kumpulan mini game AI Rich: Dino Runner, Tic Tac Toe, dan Doom | `plugins/game/vanxonegames.js` |
| `.vision` | Seer night action - See target role | `plugins/game/wwsee.js` |
| `.wd` | Tarik money dari bank | `plugins/game/withdraw.js` |
| `.werewolf` | Main Werewolf Game bersama player lain | `plugins/game/werewolf.js` |
| `.who` | Fitur tbendera (dari vanXone-pack) | `plugins/game/game-tebakbendera.js` |
| `.whobola` | Imported from × - vanXone </> V4.6 | `plugins/game/tebakbola.js` |
| `.whoff` | Imported from × - vanXone </> V4.6 | `plugins/game/tebakff.js` |
| `.whoflag` | Fitur tbendera (dari vanXone-pack) | `plugins/game/game-tebakbendera.js` |
| `.whohero` | Fitur tebakheroml (dari vanXone-pack) | `plugins/game/game-tebakheroml.js` |
| `.whojkt` | Fitur tebakjkt (dari vanXone-pack) | `plugins/game/game-tebakjkt.js` |
| `.whosurah` | Fitur tebaksurah (dari vanXone-pack) | `plugins/game/game-tebaksurah.js` |
| `.whoteka` | Fitur tekateki (dari vanXone-pack) | `plugins/game/game-tekateki.js` |
| `.whowarna` | Fitur whowarna (dari vanXone-pack) | `plugins/game/game-tebakwarna.js` |
| `.withdraw` | Tarik money dari bank | `plugins/game/withdraw.js` |
| `.wk` | Werewolf night action - Kill target | `plugins/game/wwkill.js` |
| `.wolfkill` | Werewolf night action - Kill target | `plugins/game/wwkill.js` |
| `.wordchain` | Sambung kata dari huruf terakhir kata sebelumnya | `plugins/game/sambungkata.js` |
| `.wordle` | Tebak kata 5 huruf dalam 6 percobaan (hadiah uang) | `plugins/game/wordle.js` |
| `.work` | Kerja untuk dapat money (cooldown 1 jam) | `plugins/game/work.js` |
| `.wpr` | Guardian night action - Protect target | `plugins/game/wwprotect.js` |
| `.wse` | Seer night action - See target role | `plugins/game/wwsee.js` |
| `.wuwa-atribut` | Fitur wuwa-atribut | `plugins/game/wuwa-atribut.js` |
| `.wuwa-resonator` | Fitur wuwa-resonator | `plugins/game/wuwa-resonator.js` |
| `.wuwa-senjata` | Fitur wuwa-senjata | `plugins/game/wuwa-senjata.js` |
| `.wuwa-sonata` | Fitur wuwa-sonata | `plugins/game/wuwa-sonata.js` |
| `.ww` | Main Werewolf Game bersama player lain | `plugins/game/werewolf.js` |
| `.wwgc` | Main Werewolf Game bersama player lain | `plugins/game/werewolf.js` |
| `.wwkill` | Werewolf night action - Kill target | `plugins/game/wwkill.js` |
| `.wwprotect` | Guardian night action - Protect target | `plugins/game/wwprotect.js` |
| `.wws` | Sorcerer night action - Check if target is Seer | `plugins/game/wwsorcerer.js` |
| `.wwsee` | Seer night action - See target role | `plugins/game/wwsee.js` |
| `.wwsorcerer` | Sorcerer night action - Check if target is Seer | `plugins/game/wwsorcerer.js` |
| `.xov2` | TicTacToe V2 — max 3 bidak per pemain, lalu pindah-pindah! | `plugins/game/tictactoev2.js` |
| `.xozo` | Tic Tac Toe USER VS ROBOT | `plugins/game/tictactoe.js` |
| `.zerocheckers` | Game catur dam / checkers × - vanXone </>! Makan semua pion lawan untuk menang. | `plugins/game/checkersvanxone.js` |
| `.zonic` | ZONIC Speed Adventure - Dual Platforms Edition | `plugins/game/zonic.js` |
| `.zonicv2` | ZONIC V2 — Sonic Speed Adventure with laser and boss battles | `plugins/game/zonicv2.js` |
| `.zzz-agent` | Fitur zzz-agent | `plugins/game/zzz-agent.js` |
| `.zzz-atribut` | Fitur zzz-atribut | `plugins/game/zzz-atribut.js` |
| `.zzz-disc` | Fitur zzz-disc | `plugins/game/zzz-disc.js` |
| `.zzz-faksi` | Fitur zzz-faksi | `plugins/game/zzz-faksi.js` |
| `.zzz-peran` | Fitur zzz-peran | `plugins/game/zzz-peran.js` |

### owner — 383 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.$` |  | `plugins/owner/eval.js` |
| `.10gb` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.1gb` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.2eval` | Reply kode plugin (ESM/CJS), auto-convert ke bentuk eval-able lalu langsung dijalanin persis seperti .ev | `plugins/owner/toeval.js` |
| `.2gb` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.3gb` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.4gb` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.5gb` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.6gb` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.7gb` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.8gb` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.9gb` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.=>` | Jalankan kode JavaScript (Owner Only) | `plugins/owner/eval-vanxone.js` |
| `.>` |  | `plugins/owner/eval.js` |
| `.@verify` | Perintah @verify | `plugins/owner/@verify.js` |
| `.ab` | Kelola sistem auto backup | `plugins/owner/autobackup-vanxone.js` |
| `.accsewa` | Fitur accsewa | `plugins/owner/accsewa.js` |
| `.activejadibots` | Lihat jadibot yang sedang aktif dengan detail | `plugins/owner/listjadibotaktif.js` |
| `.add-gacha` | Tambah karakter ke database gacha darling | `plugins/owner/addgacha.js` |
| `.addaccess` | Grant temporary/permanent command access to users | `plugins/owner/akses.js` |
| `.addakses` | Grant temporary/permanent command access to users | `plugins/owner/akses.js` |
| `.addam` | Tambah role Alight Motion (member/reseller/premium/partner/owner) | `plugins/owner/addam.js` |
| `.addamrole` | Tambah role Alight Motion (member/reseller/premium/partner/owner) | `plugins/owner/addam.js` |
| `.addasset` | Tambah/ganti aset (URL) di config.assets lewat reply/kirim media atau link | `plugins/owner/addmedia.js` |
| `.addaudio` | Tambah file MP3/Audio ke folder assets/audio | `plugins/owner/addmp3.js` |
| `.addcode` | Menyimpan dan mengambil kode/catatan penting, bisa sama gambar (owner only) | `plugins/owner/snippet.js` |
| `.addcoin` | Tambah koin user (max 9 Triliun) | `plugins/owner/addkoin.js` |
| `.adddarling` | Tambah karakter ke database gacha darling | `plugins/owner/addgacha.js` |
| `.adddcoin` | Tambah koin user (max 9 Triliun) | `plugins/owner/addkoin.js` |
| `.addenergi` | Tambah energi user | `plugins/owner/addenergi.js` |
| `.addenergiall` | Menambahkan limit/energi ke semua member grup | `plugins/owner/addlimitall.js` |
| `.addenergianall` | Menambahkan limit/energi ke semua member grup | `plugins/owner/addlimitall.js` |
| `.addenergy` | Tambah energi user | `plugins/owner/addenergi.js` |
| `.addexp` | Tambah exp user (max 9 Miliar) | `plugins/owner/addexp.js` |
| `.addfile` | Tambah file baru di server via path (gagal kalau file sudah ada) | `plugins/owner/addfile.js` |
| `.addfiledb` | Tambah file JSON baru ke database | `plugins/owner/addfiledb.js` |
| `.addfitur` | Pasang/ganti plugin langsung dari WhatsApp (tanpa restart) | `plugins/owner/addfitur.js` |
| `.addgacha` | Tambah karakter ke database gacha darling | `plugins/owner/addgacha.js` |
| `.addgcprem` | Jadikan grup premium (semua member bisa pakai fitur premium) | `plugins/owner/addpremgc.js` |
| `.addimage` | Tambah gambar baru ke folder assets/images | `plugins/owner/addjpg.js` |
| `.addjpg` | Tambah gambar baru ke folder assets/images | `plugins/owner/addjpg.js` |
| `.addkoin` | Tambah koin user (max 9 Triliun) | `plugins/owner/addkoin.js` |
| `.addlevel` | Tambah level user (via exp) | `plugins/owner/addlevel.js` |
| `.addlimit` |  | `plugins/owner/addlimit.js` |
| `.addlimitall` | Menambahkan limit/energi ke semua member grup | `plugins/owner/addlimitall.js` |
| `.addlvl` | Tambah level user (via exp) | `plugins/owner/addlevel.js` |
| `.addmedia` | Tambah/ganti aset (URL) di config.assets lewat reply/kirim media atau link | `plugins/owner/addmedia.js` |
| `.addmp3` | Tambah file MP3/Audio ke folder assets/audio | `plugins/owner/addmp3.js` |
| `.addmp4` | Tambah video baru ke folder assets/video | `plugins/owner/addmp4.js` |
| `.addmusik` | Tambah file MP3/Audio ke folder assets/audio | `plugins/owner/addmp3.js` |
| `.addown` |  | `plugins/owner/addowner.js` |
| `.addowner` |  | `plugins/owner/addowner.js` |
| `.addp` | Fitur addp (dari vanXone-pack) | `plugins/owner/owner-premium.js` |
| `.addpartner` | Kelola daftar partner bot | `plugins/owner/addpartner.js` |
| `.addplugin` | Pasang/ganti plugin langsung dari WhatsApp (tanpa restart) | `plugins/owner/addfitur.js` |
| `.addprefix` | Manajemen prefix bot | `plugins/owner/prefix-vanxone.js` |
| `.addprem` |  | `plugins/owner/premium.js` |
| `.addpremall` | Menambahkan semua member grup ke premium | `plugins/owner/addpremall.js` |
| `.addpremgc` | Jadikan grup premium (semua member bisa pakai fitur premium) | `plugins/owner/addpremgc.js` |
| `.addpremium` |  | `plugins/owner/premium.js` |
| `.addpremiumall` | Menambahkan semua member grup ke premium | `plugins/owner/addpremall.js` |
| `.addpremiumgc` | Jadikan grup premium (semua member bisa pakai fitur premium) | `plugins/owner/addpremgc.js` |
| `.addscraper` | Menambahkan scraper baru ke src/scraper/ (Owner only) | `plugins/owner/addscraper.js` |
| `.addsewa` | Fitur addsewa | `plugins/owner/addsewa-x.js` |
| `.addvid` | Tambah video baru ke folder assets/video | `plugins/owner/addmp4.js` |
| `.addvideo` | Tambah video baru ke folder assets/video | `plugins/owner/addmp4.js` |
| `.addvip` | Tambah VIP ke user | `plugins/owner/addvip.js` |
| `.addxp` | Tambah exp user (max 9 Miliar) | `plugins/owner/addexp.js` |
| `.afkbot` | Mode AFK untuk bot - bot tidak merespon command, hanya reply pesan AFK | `plugins/owner/botafk.js` |
| `.afkmode` | Mode AFK untuk bot - bot tidak merespon command, hanya reply pesan AFK | `plugins/owner/botafk.js` |
| `.akses` | Grant temporary/permanent command access to users | `plugins/owner/akses.js` |
| `.aktifaudiomenu` | Toggle audio saat menampilkan menu | `plugins/owner/aktifaudiomenu.js` |
| `.alljadibot` | Lihat semua session jadibot yang tersimpan | `plugins/owner/listjadibot.js` |
| `.allmenustyle` | Mengatur variant tampilan allmenu | `plugins/owner/setallmenu.js` |
| `.allmenuvariant` | Mengatur variant tampilan allmenu | `plugins/owner/setallmenu.js` |
| `.ambifolde` | Ambil folder dan kirim sebagai zip | `plugins/owner/ambilfolder.js` |
| `.ambilaudio` | Ambil file MP3/Audio dari folder assets/audio | `plugins/owner/getmp3.js` |
| `.ambildb` | Ambil file JSON dari database | `plugins/owner/getfiledb.js` |
| `.ambilfile` | Ambil file dari project bot tanpa perlu .js | `plugins/owner/ambilfile.js` |
| `.ambilfitur` | Kirim file kode sebuah plugin | `plugins/owner/getfitur.js` |
| `.ambilfolder` | Ambil folder dan kirim sebagai zip | `plugins/owner/ambilfolder.js` |
| `.ambilmp3` | Ambil file MP3/Audio dari folder assets/audio | `plugins/owner/getmp3.js` |
| `.ambilpp` | Ambil & pakai foto profil target sebagai PP bot | `plugins/owner/colongpp.js` |
| `.ambilq` |  | `plugins/owner/eval.js` |
| `.amlist` | List user role Alight Motion | `plugins/owner/listam.js` |
| `.anticall` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.antipm` | Anti PM - cuma nomor tertentu yang bisa chat ke bot (BLOKIR ASLI) | `plugins/owner/antipm.js` |
| `.aofile` | AutoOrder: order universal, upload Storage, baca isi file | `plugins/owner/aoextra.js` |
| `.aoorder` | AutoOrder: order universal, upload Storage, baca isi file | `plugins/owner/aoextra.js` |
| `.aoupload` | AutoOrder: order universal, upload Storage, baca isi file | `plugins/owner/aoextra.js` |
| `.apm` | Anti PM - cuma nomor tertentu yang bisa chat ke bot (BLOKIR ASLI) | `plugins/owner/antipm.js` |
| `.apost` | Auto post gambar random ke channel/saluran (NEWSLETTER) | `plugins/owner/autopost.js` |
| `.archive` | Arsipkan/buka arsip chat | `plugins/owner/arsip.js` |
| `.arsip` | Arsipkan/buka arsip chat | `plugins/owner/arsip.js` |
| `.assetbrowser` | Asset browser & sender — lihat/kirim aset dari URL di config.assets | `plugins/owner/sendasset.js` |
| `.aturfitur` | Fitur setfitur | `plugins/owner/setfitur.js` |
| `.aturjadibot` | Atur paket harga/durasi jadibot berbayar dan akses gratis manual | `plugins/owner/jadibotplan.js` |
| `.audioallmenu` | Mengatur gaya audio untuk All Menu | `plugins/owner/setaudioallmenu.js` |
| `.audiomenu` | Toggle audio saat menampilkan menu | `plugins/owner/aktifaudiomenu.js` |
| `.audiostylemenu` | Mengatur gaya pengiriman audio untuk .menu | `plugins/owner/menuaudiostyle.js` |
| `.autoadzan` | Toggle pengingat waktu sholat otomatis dengan audio adzan dan tutup grup | `plugins/owner/autosholat.js` |
| `.autobackup` | Kelola sistem auto backup | `plugins/owner/autobackup-vanxone.js` |
| `.autobio` | Mengatur pembaruan bio WhatsApp bot secara otomatis | `plugins/owner/autobio.js` |
| `.autoclean` | Auto hapus file baileys_store.json jika ukuran > 50MB (bisa on/off) | `plugins/owner/autoclean.js` |
| `.autoclear` | Auto hapus file baileys_store.json jika ukuran > 50MB (bisa on/off) | `plugins/owner/autoclean.js` |
| `.autoeval` | Reply kode plugin (ESM/CJS), auto-convert ke bentuk eval-able lalu langsung dijalanin persis seperti .ev | `plugins/owner/toeval.js` |
| `.autohc` | Cek kesehatan bot dan atur auto report ke owner | `plugins/owner/healthcheck.js` |
| `.autojoin` | Auto join grup dari link yang terdeteksi di chat | `plugins/owner/autojoingc.js` |
| `.autojoingc` | Auto join grup dari link yang terdeteksi di chat | `plugins/owner/autojoingc.js` |
| `.autojoingroup` | Auto join grup dari link yang terdeteksi di chat | `plugins/owner/autojoingc.js` |
| `.automalam` | Auto kirim ucapan selamat pagi & malam ke Channel | `plugins/owner/autogreet.js` |
| `.automsg` | Auto kirim ucapan selamat pagi & malam ke Channel | `plugins/owner/autogreet.js` |
| `.autopagi` | Auto kirim ucapan selamat pagi & malam ke Channel | `plugins/owner/autogreet.js` |
| `.autopost` | Auto post gambar random ke channel/saluran (NEWSLETTER) | `plugins/owner/autopost.js` |
| `.autopostchannel` | Auto post gambar random ke channel/saluran (NEWSLETTER) | `plugins/owner/autopost.js` |
| `.autopromo` | Auto promosi saluran ke grup | `plugins/owner/autopromo.js` |
| `.autoreactstory` | Auto react semua status/story WA | `plugins/owner/autoreactsw.js` |
| `.autoreactsw` | Auto react semua status/story WA | `plugins/owner/autoreactsw.js` |
| `.autoread` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.autoreadstory` | Auto read semua status/story WA | `plugins/owner/autoreadsw.js` |
| `.autoreadsw` | Auto read semua status/story WA | `plugins/owner/autoreadsw.js` |
| `.autoreaksi` | Auto react semua status/story WA | `plugins/owner/autoreactsw.js` |
| `.autoscraper` | Buat scraper Axios otomatis dari website (AI + uji coba) | `plugins/owner/scraper.js` |
| `.autosholat` | Toggle pengingat waktu sholat otomatis dengan audio adzan dan tutup grup | `plugins/owner/autosholat.js` |
| `.autosiang` | Auto kirim ucapan selamat siang & sore ke Channel | `plugins/owner/autogreet2.js` |
| `.autosore` | Auto kirim ucapan selamat siang & sore ke Channel | `plugins/owner/autogreet2.js` |
| `.autostatus` | Mengatur pembaruan bio WhatsApp bot secara otomatis | `plugins/owner/autobio.js` |
| `.autotyping` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.autovidmalam` | Auto kirim video ucapan selamat pagi & malam ke Channel | `plugins/owner/autogreetvid.js` |
| `.autovidpagi` | Auto kirim video ucapan selamat pagi & malam ke Channel | `plugins/owner/autogreetvid.js` |
| `.bacasw` | Auto read semua status/story WA | `plugins/owner/autoreadsw.js` |
| `.backup` |  | `plugins/owner/backup.js` |
| `.backupdb` | Download file database | `plugins/owner/savedb.js` |
| `.backupsc` |  | `plugins/owner/backup.js` |
| `.backupscript` | Backup script bot dalam bentuk zip | `plugins/owner/backupsc.js` |
| `.backupsource` | Backup script bot dalam bentuk zip | `plugins/owner/backupsc.js` |
| `.badge` | Badge realtime: stiker badge otomatis di tiap pesan masuk, jumlah per stiker bebas (tanpa batas) | `plugins/owner/badge.js` |
| `.badgecount` | Badge realtime: stiker badge otomatis di tiap pesan masuk, jumlah per stiker bebas (tanpa batas) | `plugins/owner/badge.js` |
| `.badgerealtime` | Badge realtime: stiker badge otomatis di tiap pesan masuk, jumlah per stiker bebas (tanpa batas) | `plugins/owner/badge.js` |
| `.ban` | Ban/unban user dari bot (ban, unban, banlist) | `plugins/owner/ban.js` |
| `.bancat` | Ban/unban/list kategori plugin | `plugins/owner/bankategori.js` |
| `.bancategory` | Ban/unban/list kategori plugin | `plugins/owner/bankategori.js` |
| `.banchat` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.bangc` | Fitur ban <user\|link grup> | `plugins/owner/ban-x.js` |
| `.bankategori` | Ban/unban/list kategori plugin | `plugins/owner/bankategori.js` |
| `.banlist` | Ban/unban user dari bot (ban, unban, banlist) | `plugins/owner/ban.js` |
| `.banuser` | Perintah banuser | `plugins/owner/owner-banuser.js` |
| `.batalsewa` | Fitur batalsewa | `plugins/owner/batalsewa.js` |
| `.batchprivate` | Kirim pesan private di dalam grup (user lain lihat placeholder) | `plugins/owner/bpr.js` |
| `.batchrelay` | Kirim pesan private di dalam grup (user lain lihat placeholder) | `plugins/owner/bpr.js` |
| `.bc` | Kirim pesan ke semua grup | `plugins/owner/broadcast.js` |
| `.bcgc` | Broadcast pesan ke semua grup dengan dukungan semua jenis media | `plugins/owner/bcgc.js` |
| `.bcgroup` | Broadcast pesan ke semua grup dengan dukungan semua jenis media | `plugins/owner/bcgc.js` |
| `.bck` |  | `plugins/owner/backup.js` |
| `.bcpc` | Broadcast pesan ke semua kontak private chat | `plugins/owner/bcpc.js` |
| `.bcpcjeda` | Atur jeda broadcast private chat | `plugins/owner/bcpcjeda.js` |
| `.bcprivate` | Broadcast pesan ke semua kontak private chat | `plugins/owner/bcpc.js` |
| `.bcsched` | Jadwalkan broadcast ke semua grup/user di tanggal & jam tertentu | `plugins/owner/schedulebroadcast.js` |
| `.bersihsampah` | Bersihkan file sampah (.bak, .corrupted, .tmp, .old) di seluruh project bot, termasuk folder session/storage | `plugins/owner/cleanjunk.js` |
| `.bgwelcome` | Ganti background welcome/goodbye/statsgc | `plugins/owner/setbgwelcome.js` |
| `.bintang` | Beri/hapus bintang pada pesan | `plugins/owner/star.js` |
| `.blacklistgc` | Blacklist grup tertentu dari menggunakan bot | `plugins/owner/blacklistgc.js` |
| `.blgc` | Blacklist grup tertentu dari menggunakan bot | `plugins/owner/blacklistgc.js` |
| `.block` | Blokir/buka blokir nomor di WhatsApp | `plugins/owner/block.js` |
| `.blockall` | Block semua member di semua grup yang diikuti bot | `plugins/owner/blockallmember.js` |
| `.blockallmember` | Block semua member di semua grup yang diikuti bot | `plugins/owner/blockallmember.js` |
| `.bonusenergiall` | Menambahkan limit/energi ke semua member grup | `plugins/owner/addlimitall.js` |
| `.botafk` | Mode AFK untuk bot - bot tidak merespon command, hanya reply pesan AFK | `plugins/owner/botafk.js` |
| `.botdelay` | Mengatur delay respon bot (cooldown global) | `plugins/owner/setdelay.js` |
| `.botmode` | Mengatur mode bot (md/cpanel/store/pushkontak/all) | `plugins/owner/botmode.js` |
| `.bpr` | Kirim pesan private di dalam grup (user lain lihat placeholder) | `plugins/owner/bpr.js` |
| `.bprgc` | BPR status grup (swgc) ke satu grup: tiap member menerima status berisi foto profilnya sendiri | `plugins/owner/bprswgc.js` |
| `.bprgrup` | BPR status grup (swgc) ke satu grup: tiap member menerima status berisi foto profilnya sendiri | `plugins/owner/bprswgc.js` |
| `.bprswgc` | BPR status grup (swgc) ke satu grup: tiap member menerima status berisi foto profilnya sendiri | `plugins/owner/bprswgc.js` |
| `.broadcast` | Kirim pesan ke semua grup | `plugins/owner/broadcast.js` |
| `.broadcastgc` | Broadcast pesan ke semua grup dengan dukungan semua jenis media | `plugins/owner/bcgc.js` |
| `.broadcastpc` | Broadcast pesan ke semua kontak private chat | `plugins/owner/bcpc.js` |
| `.browseasset` | Asset browser & sender — lihat/kirim aset dari URL di config.assets | `plugins/owner/sendasset.js` |
| `.buatfile` | Tambah file baru di server via path (gagal kalau file sudah ada) | `plugins/owner/addfile.js` |
| `.buatgrup` | Buat grup baru | `plugins/owner/buatgrup.js` |
| `.buatsaluran` | Buat saluran/newsletter baru | `plugins/owner/buatsaluran.js` |
| `.buktisewa` | Fitur buktisewa | `plugins/owner/buktisewa.js` |
| `.cabutprem` | Premium sementara: premhari, cekprem, premtrial, premdaily, listpremhari | `plugins/owner/prem-extra.js` |
| `.capenergi` | Mengubah potongan energi banyak fitur sekaligus | `plugins/owner/capenergi-vanxone.js` |
| `.capfree` | Mengecap banyak fitur sekaligus menjadi gratis | `plugins/owner/capfree-vanxone.js` |
| `.capgratis` | Mengecap banyak fitur sekaligus menjadi gratis | `plugins/owner/capfree-vanxone.js` |
| `.capprem` | Mengecap banyak fitur sekaligus menjadi premium | `plugins/owner/capprem-vanxone.js` |
| `.cappremium` | Mengecap banyak fitur sekaligus menjadi premium | `plugins/owner/capprem-vanxone.js` |
| `.carinamaplugin` | Cari nama file .js plugin berdasarkan nama command atau alias | `plugins/owner/carinamaplugin.js` |
| `.cat` | Membaca isi file teks dan mengirimkannya sebagai teks, code block, atau VanXone Rich Code. | `plugins/owner/cat.js` |
| `.catfile` | Membaca isi file teks dan mengirimkannya sebagai teks, code block, atau VanXone Rich Code. | `plugins/owner/cat.js` |
| `.cekbayarsewa` | Fitur cekbayarsewa | `plugins/owner/cekbayarsewa.js` |
| `.cekbersih` | Dashboard lengkap: memory, temp cleaner, pruner, jadibot, database, dan cache | `plugins/owner/systemstats.js` |
| `.cekdatabase` | Fitur cekdb | `plugins/owner/cekdb.js` |
| `.cekdb` | Fitur cekdb | `plugins/owner/cekdb.js` |
| `.cekdep` |  | `plugins/owner/cekdep.js` |
| `.cekdevice` | Fitur isbot (dari vanXone-pack) | `plugins/owner/isbot.js` |
| `.cekdiff` | Compare perbedaan antar versi plugin dari backup — lihat baris apa yang berubah | `plugins/owner/plugindiff.js` |
| `.cekerrorlog` | Lihat log error fitur (file error.js) untuk disalin ke AI | `plugins/owner/errorlog.js` |
| `.cekerrplugin` | Filter error log per nama plugin/command, lihat stacktrace lengkap, dan analisis pola error | `plugins/owner/pluginlog.js` |
| `.cekfitur` |  | `plugins/owner/cekdep.js` |
| `.cekhealth` | Cek kesehatan bot dan atur auto report ke owner | `plugins/owner/healthcheck.js` |
| `.cekidgrup` | Fitur cekidgrup (dari vanXone-pack) | `plugins/owner/owner-cekidgc.js` |
| `.ceklog` | Lihat, filter, dan kelola console.log dari file plugin | `plugins/owner/consolelog.js` |
| `.cekplugin` | Scan semua plugin file — detect error, missing export, syntax issue (Owner Only) | `plugins/owner/pluginhealth.js` |
| `.cekprem` | Premium sementara: premhari, cekprem, premtrial, premdaily, listpremhari | `plugins/owner/prem-extra.js` |
| `.cekschedule` | Melihat status semua scheduler bot | `plugins/owner/cekschedule.js` |
| `.cekscheduler` | Melihat status semua scheduler bot | `plugins/owner/cekschedule.js` |
| `.ceksewa` | Fitur ceksewa | `plugins/owner/ceksewa.js` |
| `.cekstatus` | Mode maintenance — bot hanya respon owner, user lain dapat pesan custom | `plugins/owner/maintenance.js` |
| `.change` |  | `plugins/owner/ubah.js` |
| `.changebgwelcome` | Ganti background welcome/goodbye/statsgc | `plugins/owner/setbgwelcome.js` |
| `.channelstatus` | Fitur channelstatus (dari vanXone-pack) | `plugins/owner/swch.js` |
| `.channelwl` | Daftarkan saluran (channel) tertentu supaya bot bisa dipakai di situ walau mode onlygc aktif, plus opsi owner-only per saluran | `plugins/owner/savebotch.js` |
| `.chatmode` | Fitur chatmode pconly on/off | `plugins/owner/chatmode.js` |
| `.checkerror` | Perintah checkerror | `plugins/owner/checkerror.js` |
| `.claimowner` | Daftarkan akunmu sebagai owner dengan kode dari konsol bot (chat pribadi) | `plugins/owner/claimowner.js` |
| `.clean-session` | Fitur clearsession | `plugins/owner/clearsession.js` |
| `.cleanjunk` | Bersihkan file sampah (.bak, .corrupted, .tmp, .old) di seluruh project bot, termasuk folder session/storage | `plugins/owner/cleanjunk.js` |
| `.cleansampah` | Bersihkan file sampah (.bak, .corrupted, .tmp, .old) di seluruh project bot, termasuk folder session/storage | `plugins/owner/cleanjunk.js` |
| `.cleansession` | Fitur clearsession | `plugins/owner/clearsession.js` |
| `.cleanstore` | Auto hapus file baileys_store.json jika ukuran > 50MB (bisa on/off) | `plugins/owner/autoclean.js` |
| `.cleantrash` | Bersihkan file sampah (.bak, .corrupted, .tmp, .old) di seluruh project bot, termasuk folder session/storage | `plugins/owner/cleanjunk.js` |
| `.clearconsolelog` | Lihat, filter, dan kelola console.log dari file plugin | `plugins/owner/consolelog.js` |
| `.cleardata` | Reset semua data database ke default | `plugins/owner/hapusdata.js` |
| `.cleardb` | Reset semua data database | `plugins/owner/resetdb.js` |
| `.clearead` | Fitur clearead (dari vanXone-pack) | `plugins/owner/owner-clearead.js` |
| `.clearmarry` | Clear data spouses user tertentu (owner only) | `plugins/owner/clearspouse.js` |
| `.clearowner` | Hapus semua owner yang ditambahkan lewat .addowner | `plugins/owner/delallowner.js` |
| `.clearsampah` | Menghapus semua sampah di temp | `plugins/owner/sampah.js` |
| `.clearsesi` |  | `plugins/owner/clsesi.js` |
| `.clearsesion` |  | `plugins/owner/clsesi.js` |
| `.clearsession` | Menghapus semua session di storage/sessions/ | `plugins/owner/clearsessions.js` |
| `.clearsessions` | Menghapus semua session di storage/sessions/ | `plugins/owner/clearsessions.js` |
| `.clearspouse` | Clear data spouses user tertentu (owner only) | `plugins/owner/clearspouse.js` |
| `.clearstats` | Reset statistik penggunaan command bot | `plugins/owner/resetstats.js` |
| `.cleartemp` | Menghapus semua sampah di temp | `plugins/owner/sampah.js` |
| `.cleartempv2` | Bersihkan semua folder temp (temp/, tmp/, storage/temp/) sekaligus, aman dari file yang lagi dipakai | `plugins/owner/sampahv2.js` |
| `.cleartmp` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.clearuser` | Hapus SEMUA user dari database (LANGSUNG HAPUS) | `plugins/owner/dellalluser.js` |
| `.clog` | Lihat, filter, dan kelola console.log dari file plugin | `plugins/owner/consolelog.js` |
| `.clsesi` |  | `plugins/owner/clsesi.js` |
| `.cmdvn` | Aktifkan command via voice note | `plugins/owner/cmdvn.js` |
| `.cnp` | Cari nama file .js plugin berdasarkan nama command atau alias | `plugins/owner/carinamaplugin.js` |
| `.codelist` | Menyimpan dan mengambil kode/catatan penting, bisa sama gambar (owner only) | `plugins/owner/snippet.js` |
| `.colongpp` | Ambil & pakai foto profil target sebagai PP bot | `plugins/owner/colongpp.js` |
| `.consolelog` | Lihat, filter, dan kelola console.log dari file plugin | `plugins/owner/consolelog.js` |
| `.contextstyle` | Mengatur variant context tampilan pesan game/rpg bot | `plugins/owner/setcontext.js` |
| `.contextvariant` | Mengatur variant context tampilan pesan game/rpg bot | `plugins/owner/setcontext.js` |
| `.controlgc` | Kontrol grup jarak jauh | `plugins/owner/controlgrup.js` |
| `.controlgrup` | Kontrol grup jarak jauh | `plugins/owner/controlgrup.js` |
| `.createadmin` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.createch` | Membuat WhatsApp Channel/newsletter baru | `plugins/owner/createchannel.js` |
| `.createchannel` | Membuat WhatsApp Channel/newsletter baru | `plugins/owner/createchannel.js` |
| `.creategroup` | Buat grup baru | `plugins/owner/buatgrup.js` |
| `.createnewsletter` | Buat saluran/newsletter baru | `plugins/owner/buatsaluran.js` |
| `.createsaluran` | Buat saluran/newsletter baru | `plugins/owner/buatsaluran.js` |
| `.createscraper` | Menambahkan scraper baru ke src/scraper/ (Owner only) | `plugins/owner/addscraper.js` |
| `.crm` | Buat file CRM relay dari pesan reply | `plugins/owner/crm.js` |
| `.cslist` | Fitur channelstatus (dari vanXone-pack) | `plugins/owner/swch.js` |
| `.csq` | Fitur channelstatus (dari vanXone-pack) | `plugins/owner/swch.js` |
| `.csquestion` | Fitur channelstatus (dari vanXone-pack) | `plugins/owner/swch.js` |
| `.csreact` | Fitur channelstatus (dari vanXone-pack) | `plugins/owner/swch.js` |
| `.csrevoke` | Fitur channelstatus (dari vanXone-pack) | `plugins/owner/swch.js` |
| `.csu` | Fitur channelstatus (dari vanXone-pack) | `plugins/owner/swch.js` |
| `.csupdates` | Fitur channelstatus (dari vanXone-pack) | `plugins/owner/swch.js` |
| `.ctrlgc` | Kontrol grup jarak jauh | `plugins/owner/controlgrup.js` |
| `.curl` | Advanced HTTP request tool (Owner Only) | `plugins/owner/get.js` |
| `.custompayment` | Atur teks custom untuk .payment dengan placeholder | `plugins/owner/custompayment.js` |
| `.daftargacha` | Melihat semua karakter yang tersedia di database gacha | `plugins/owner/liatgacha.js` |
| `.daftargcprem` | Lihat daftar grup premium | `plugins/owner/listgcprem.js` |
| `.daftarplugin` | Tampilkan semua plugin dalam folder tertentu secara detail | `plugins/owner/listpluginv2.js` |
| `.daftarsewa` | Lihat daftar grup yang terdaftar sewa | `plugins/owner/listsewa.js` |
| `.daftarvip` | Lihat daftar semua VIP aktif | `plugins/owner/listvip.js` |
| `.db` | Query database langsung via command (Owner Only) | `plugins/owner/dbquery.js` |
| `.dbadd` | Tambah file JSON baru ke database | `plugins/owner/addfiledb.js` |
| `.dbdel` | Hapus file JSON dari database | `plugins/owner/delfiledb.js` |
| `.dbdump` | Inspect nilai variabel atau path database object (Owner Only) | `plugins/owner/vardump.js` |
| `.dbget` | Ambil file JSON dari database | `plugins/owner/getfiledb.js` |
| `.dbinfo` | Fitur cekdb | `plugins/owner/cekdb.js` |
| `.dbpath` | Inspect nilai variabel atau path database object (Owner Only) | `plugins/owner/vardump.js` |
| `.dbq` | Query database langsung via command (Owner Only) | `plugins/owner/dbquery.js` |
| `.dbquery` | Query database langsung via command (Owner Only) | `plugins/owner/dbquery.js` |
| `.debugenergi` | Debug energi user | `plugins/owner/debugenergi.js` |
| `.debugenergy` | Debug energi user | `plugins/owner/debugenergi.js` |
| `.dedown` | Kelola owner bot (mode-aware) | `plugins/owner/addowner-vanxone.js` |
| `.deenergi` | Debug energi user | `plugins/owner/debugenergi.js` |
| `.defaultlimitreset` | Reset default limit ke config asli | `plugins/owner/resetlimitdefault.js` |
| `.delaccess` | Grant temporary/permanent command access to users | `plugins/owner/akses.js` |
| `.deladmin` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.delakses` | Grant temporary/permanent command access to users | `plugins/owner/akses.js` |
| `.delallowner` | Hapus semua owner yang ditambahkan lewat .addowner | `plugins/owner/delallowner.js` |
| `.delalluser` | Hapus SEMUA user dari database (LANGSUNG HAPUS) | `plugins/owner/dellalluser.js` |
| `.delam` | Hapus role AM (jadi free) | `plugins/owner/delam.js` |
| `.delamrole` | Hapus role AM (jadi free) | `plugins/owner/delam.js` |
| `.delasset` | Hapus override URL aset (balik ke URL di config.js) | `plugins/owner/delmedia.js` |
| `.delay` | Mengatur delay respon bot (cooldown global) | `plugins/owner/setdelay.js` |
| `.delaybcgc` | Broadcast pesan ke semua grup dengan dukungan semua jenis media | `plugins/owner/bcgc.js` |
| `.delaybcpc` | Atur jeda broadcast private chat | `plugins/owner/bcpcjeda.js` |
| `.delbackup` | Fitur backupdb | `plugins/owner/backupdb.js` |
| `.delban` | Fitur ban <user\|link grup> | `plugins/owner/ban-x.js` |
| `.delcmd` | Perintah delcmd | `plugins/owner/cmd-del.js` |
| `.delcode` | Menyimpan dan mengambil kode/catatan penting, bisa sama gambar (owner only) | `plugins/owner/snippet.js` |
| `.delcoin` | Kurangi koin user | `plugins/owner/delkoin.js` |
| `.delenergi` | Kurangi energi user | `plugins/owner/delenergi.js` |
| `.delenergy` | Kurangi energi user | `plugins/owner/delenergi.js` |
| `.deletealluser` | Hapus SEMUA user dari database (LANGSUNG HAPUS) | `plugins/owner/dellalluser.js` |
| `.deletefake` | Hapus pesan orang lain di grup tanpa admin (ghost delete) | `plugins/owner/dmsg.js` |
| `.deletefile` | Hapus file dari server via path (backup otomatis sebelum dihapus) | `plugins/owner/delfile.js` |
| `.deletegrup` | Keluar dari grup / hapus grup | `plugins/owner/hapusgrup.js` |
| `.deletejadibot` | Stop dan hapus session jadibot user secara permanen | `plugins/owner/stopdandeletejadibot.js` |
| `.deletemedia` | Hapus override URL aset (balik ke URL di config.js) | `plugins/owner/delmedia.js` |
| `.deletenewsletter` | Hapus saluran/newsletter | `plugins/owner/hapussaluran.js` |
| `.deletesaluran` | Hapus saluran/newsletter | `plugins/owner/hapussaluran.js` |
| `.deletesesi` | Fitur delsesi | `plugins/owner/clearsesi.js` |
| `.deleteuser` | Hapus user dari database | `plugins/owner/hapususer.js` |
| `.delexp` | Kurangi exp user | `plugins/owner/delexp.js` |
| `.delfile` | Hapus file dari server via path (backup otomatis sebelum dihapus) | `plugins/owner/delfile.js` |
| `.delfiledb` | Hapus file JSON dari database | `plugins/owner/delfiledb.js` |
| `.delfitur` | Hapus plugin berdasarkan perintahnya (dicadangkan dulu) | `plugins/owner/delfitur.js` |
| `.delgcprem` | Hapus premium dari grup | `plugins/owner/delgcprem.js` |
| `.delgrup` | Keluar dari grup / hapus grup | `plugins/owner/hapusgrup.js` |
| `.delkoin` | Kurangi koin user | `plugins/owner/delkoin.js` |
| `.dellevel` | Kurangi level user (via exp) | `plugins/owner/dellevel.js` |
| `.dellimit` |  | `plugins/owner/dellimit.js` |
| `.dellvl` | Kurangi level user (via exp) | `plugins/owner/dellevel.js` |
| `.delmedia` | Hapus override URL aset (balik ke URL di config.js) | `plugins/owner/delmedia.js` |
| `.delmoney` | Kurangi koin user | `plugins/owner/delkoin.js` |
| `.delmsg` | Hapus pesan orang lain di grup tanpa admin (ghost delete) | `plugins/owner/dmsg.js` |
| `.delmsg2` | Menghapus pesan | `plugins/owner/dmsg2.js` |
| `.delother2` | Menghapus pesan | `plugins/owner/dmsg2.js` |
| `.delown` |  | `plugins/owner/delowner.js` |
| `.delowner` |  | `plugins/owner/delowner.js` |
| `.delownerall` | Hapus semua owner yang ditambahkan lewat .addowner | `plugins/owner/delallowner.js` |
| `.delp` | Fitur addp (dari vanXone-pack) | `plugins/owner/owner-premium.js` |
| `.delpanel` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.delpartner` | Kelola daftar partner bot | `plugins/owner/addpartner.js` |
| `.delplugin` | Hapus plugin berdasarkan perintahnya (dicadangkan dulu) | `plugins/owner/delfitur.js` |
| `.delprefix` |  | `plugins/owner/prefix.js` |
| `.delprem` |  | `plugins/owner/premium.js` |
| `.delpremall` | Menghapus semua member grup dari premium | `plugins/owner/delpremall.js` |
| `.delpremgc` | Hapus premium dari grup | `plugins/owner/delgcprem.js` |
| `.delpremium` |  | `plugins/owner/premium.js` |
| `.delpremiumall` | Menghapus semua member grup dari premium | `plugins/owner/delpremall.js` |
| `.delpremuser` | Fitur delpremuser (dari vanXone-pack) | `plugins/owner/owner-delprem.js` |
| `.delsesi` | Fitur delsesi | `plugins/owner/clearsesi.js` |
| `.delsession` | Menghapus semua session di storage/sessions/ | `plugins/owner/clearsessions.js` |
| `.delsessions` | Menghapus semua session di storage/sessions/ | `plugins/owner/clearsessions.js` |
| `.delsewa` | Fitur delsewa | `plugins/owner/delsewa-x.js` |
| `.delsnippet` | Menyimpan dan mengambil kode/catatan penting, bisa sama gambar (owner only) | `plugins/owner/snippet.js` |
| `.deltemp` | Menghapus semua sampah di temp | `plugins/owner/sampah.js` |
| `.deltempv2` | Bersihkan semua folder temp (temp/, tmp/, storage/temp/) sekaligus, aman dari file yang lagi dipakai | `plugins/owner/sampahv2.js` |
| `.deluser` | Hapus user dari database | `plugins/owner/hapususer.js` |
| `.deluserall` | Hapus SEMUA user dari database (LANGSUNG HAPUS) | `plugins/owner/dellalluser.js` |
| `.delvip` | Hapus VIP user | `plugins/owner/delvip.js` |
| `.delxp` | Kurangi exp user | `plugins/owner/delexp.js` |
| `.detailsewa` | Lihat detail satu grup sewa dan pilih aksi (renew/hapus) | `plugins/owner/detailsewa.js` |
| `.dfp` | Fitur dfp (dari vanXone-pack) | `plugins/owner/owner-dfp.js` |
| `.diffplugin` | Compare perbedaan antar versi plugin dari backup — lihat baris apa yang berubah | `plugins/owner/plugindiff.js` |
| `.disableplugin` | Menonaktifkan plugin tertentu | `plugins/owner/disableplugin.js` |
| `.dlstatus` | Status / pasang / update downloader yt-dlp | `plugins/owner/ytdlp.js` |
| `.dmsg` | Hapus pesan orang lain di grup tanpa admin (ghost delete) | `plugins/owner/dmsg.js` |
| `.dmsg2` | Menghapus pesan | `plugins/owner/dmsg2.js` |
| `.downloaddb` | Download file database | `plugins/owner/savedb.js` |
| `.downloadfile` | Ambil file dari project bot tanpa perlu .js | `plugins/owner/ambilfile.js` |
| `.dplugin` | Menonaktifkan plugin tertentu | `plugins/owner/disableplugin.js` |
| `.dq` | Query database langsung via command (Owner Only) | `plugins/owner/dbquery.js` |
| `.dryrun` | Simulasi eksekusi command tanpa efek samping (dry run) — buat ngetes plugin baru | `plugins/owner/testplugin.js` |
| `.dumpvar` | Inspect nilai variabel atau path database object (Owner Only) | `plugins/owner/vardump.js` |
| `.editplugin` | Fitur plugin | `plugins/owner/plugin.js` |
| `.enableplugin` | Mengaktifkan kembali plugin yang dinonaktifkan | `plugins/owner/enableplugin.js` |
| `.encjs` | Fitur encjs (dari vanXone-pack) | `plugins/owner/encjs.js` |
| `.energimode` | Mengecek, menghidupkan, atau mematikan sistem energi secara global | `plugins/owner/sistemenergi.js` |
| `.eplugin` | Mengaktifkan kembali plugin yang dinonaktifkan | `plugins/owner/enableplugin.js` |
| `.errfitur` | Lihat 10 error terakhir fitur × - vanXone </> (penyebab fitur gagal / tidak mengirim) | `plugins/owner/errfitur.js` |
| `.errlog` | Lihat 10 error terakhir fitur × - vanXone </> (penyebab fitur gagal / tidak mengirim) | `plugins/owner/errfitur.js` |
| `.error` | Lihat log error fitur (file error.js) untuk disalin ke AI | `plugins/owner/errorlog.js` |
| `.errorlog` | Lihat log error fitur (file error.js) untuk disalin ke AI | `plugins/owner/errorlog.js` |
| `.errplugin` | Filter error log per nama plugin/command, lihat stacktrace lengkap, dan analisis pola error | `plugins/owner/pluginlog.js` |
| `.ev` | Jalankan kode JavaScript (Owner Only) | `plugins/owner/eval-vanxone.js` |
| `.eval` |  | `plugins/owner/eval.js` |
| `.evaluate` | Jalankan kode JavaScript (Owner Only) | `plugins/owner/eval-vanxone.js` |
| `.exec` | Jalankan kode JS dari pesan yang di-reply (Owner Only) | `plugins/owner/exec-vanxone.js` |
| `.execute` | Jalankan kode JS dari pesan yang di-reply (Owner Only) | `plugins/owner/exec-vanxone.js` |
| `.fakemsg` | Fitur fakemsg (dari vanXone-pack) | `plugins/owner/owner-fakemsg.js` |
| `.faketype` | Fake typing otomatis di semua grup (ikut aktif saat AFK) | `plugins/owner/faketyping.js` |
| `.faketyping` | Fake typing otomatis di semua grup (ikut aktif saat AFK) | `plugins/owner/faketyping.js` |
| `.fetch` | Advanced HTTP request tool (Owner Only) | `plugins/owner/get.js` |
| `.filemap` | Tampilkan & kelola struktur folder bot | `plugins/owner/map.js` |
| `.findplugin` | Cari dan tampilkan info plugin | `plugins/owner/searchplugin.js` |
| `.fiturprem` | Premium sementara: premhari, cekprem, premtrial, premdaily, listpremhari | `plugins/owner/prem-extra.js` |
| `.fmsg` | Fitur fmsg <text> | `plugins/owner/fmsg.js` |
| `.followch` | Manajemen channel/newsletter tambahan dari Aqua | `plugins/owner/channel-tools.js` |
| `.ftyping` | Fake typing otomatis di semua grup (ikut aktif saat AFK) | `plugins/owner/faketyping.js` |
| `.gamemode` | Set role user: creative (owner), survival (user biasa), spectator (diabaikan bot) | `plugins/owner/gamemode.js` |
| `.ganti-asset` | All-in-one tools untuk ganti asset secara interaktif | `plugins/owner/ganti-asset.js` |
| `.ganti-namabot` | Ganti nama bot di config.js | `plugins/owner/ganti-namabot.js` |
| `.ganti-namadev` | Ganti nama developer di config.js | `plugins/owner/ganti-namadev.js` |
| `.ganti-namaowner` | Ganti nama owner (utama atau tambahan) | `plugins/owner/ganti-namaowner.js` |
| `.ganti-pp-kosong.jpg` | Ganti gambar pp-kosong.jpg | `plugins/owner/ganti-pp-kosong.js` |
| `.ganti-sea.jpg` | Ganti gambar sea.jpg | `plugins/owner/ganti-sea.js` |
| `.ganti-vanxone-demote.jpg` | Ganti gambar vanxone-demote.jpg | `plugins/owner/ganti-vanxone-demote-nimbus.js` |
| `.ganti-vanxone-games.jpg` | Ganti gambar vanxone-games.jpg (thumbnail games) | `plugins/owner/ganti-vanxone-games.js` |
| `.ganti-vanxone-goodbye.jpg` | Ganti gambar vanxone-goodbye.jpg (thumbnail goodbye) | `plugins/owner/ganti-vanxone-goodbye.js` |
| `.ganti-vanxone-levelup.jpg` | Ganti gambar vanxone-levelup.jpg | `plugins/owner/ganti-vanxone-levelup-nimbus.js` |
| `.ganti-vanxone-menu.jpg` | Ganti gambar × - vanXone </>.jpg (thumbnail menu) | `plugins/owner/gantivanxonemenujpg.js` |
| `.ganti-vanxone-promote.jpg` | Ganti gambar vanxone-promote.jpg | `plugins/owner/ganti-vanxone-promote-nimbus.js` |
| `.ganti-vanxone-rpg.jpg` | Ganti gambar vanxone-rpg.jpg (thumbnail rpg) | `plugins/owner/ganti-vanxone-rpg.js` |
| `.ganti-vanxone-rules.jpg` | Ganti gambar vanxone-rules.jpg (thumbnail rules) | `plugins/owner/ganti-vanxone-rules.js` |
| `.ganti-vanxone-store.jpg` | Ganti gambar vanxone-store.jpg (thumbnail store) | `plugins/owner/ganti-vanxone-store.js` |
| `.ganti-vanxone-v8.jpg` | Ganti gambar vanxone-v8.jpg (thumbnail welcome) | `plugins/owner/ganti-vanxone-v8-nimbus.js` |
| `.ganti-vanxone-welcome.jpg` | Ganti gambar vanxone-welcome.jpg (thumbnail welcome) | `plugins/owner/ganti-vanxone-welcome.js` |
| `.ganti-vanxone-winner.jpg` | Ganti gambar vanxone-winner.jpg (thumbnail game winner) | `plugins/owner/ganti-vanxone-winner-nimbus.js` |
| `.ganti-vanxone.jpg` | Ganti gambar × - vanXone </>.jpg (thumbnail menu) | `plugins/owner/ganti-vanxone-nimbus.js` |
| `.ganti-vanxone.mp3` | Ganti audio × - vanXone </>.mp3 | `plugins/owner/ganti-vanxone-mp3-nimbus.js` |
| `.ganti-vanxone.mp4` | Ganti video × - vanXone </>.mp4 | `plugins/owner/ganti-vanxone-mp4-nimbus.js` |
| `.ganti-vanxone2.jpg` | Ganti gambar vanxone2.jpg | `plugins/owner/ganti-vanxone2-nimbus.js` |
| `.ganti-vanxone3.jpg` | Ganti gambar vanxone3.jpg | `plugins/owner/ganti-vanxone3-nimbus.js` |
| `.ganti-vx-allmenu.jpg` | Ganti gambar vx-allmenu.jpg (thumbnail allmenu) | `plugins/owner/ganti-vx-allmenu.js` |
| `.ganti-vx-demote.jpg` | Ganti gambar vx-demote.jpg | `plugins/owner/ganti-vx-demote.js` |
| `.ganti-vx-levelup.jpg` | Ganti gambar vx-levelup.jpg | `plugins/owner/ganti-vx-levelup.js` |
| `.ganti-vx-otp.jpg` | Ganti gambar vx-otp.jpg | `plugins/owner/ganti-vx-otp.js` |
| `.ganti-vx-promote.jpg` | Ganti gambar vx-promote.jpg | `plugins/owner/ganti-vx-promote.js` |
| `.ganti-vx-reply-v4.mp4` | Ganti video vx-reply-v4.mp4 | `plugins/owner/ganti-vx-reply-v4-mp4.js` |
| `.ganti-vx-v10.jpg` | Ganti gambar vx-v10.jpg | `plugins/owner/ganti-vx-v10.js` |
| `.ganti-vx-v11.jpg` | Ganti gambar vx-v11.jpg | `plugins/owner/ganti-vx-v11.js` |
| `.ganti-vx-v12.jpg` | Ganti gambar vx-v12.jpg | `plugins/owner/ganti-vx-v12.js` |
| `.ganti-vx-v13.jpg` | Ganti gambar vx-v13.jpg | `plugins/owner/ganti-vx-v13.js` |
| `.ganti-vx-v14.jpg` | Ganti gambar vx-v14.jpg | `plugins/owner/ganti-vx-v14.js` |
| `.ganti-vx-v16.jpg` | Ganti gambar vx-v16.jpg | `plugins/owner/ganti-vx-v16.js` |
| `.ganti-vx-v22.jpg` | Ganti gambar vx-v22.jpg | `plugins/owner/ganti-vx-v22.js` |
| `.ganti-vx-v7.jpg` | Ganti gambar vx-v7.jpg | `plugins/owner/ganti-vx-v7.js` |
| `.ganti-vx-v8.jpg` | Ganti gambar vx-v8.jpg (thumbnail welcome) | `plugins/owner/ganti-vx-v8.js` |
| `.ganti-vx-v9.jpg` | Ganti gambar vx-v9.jpg (thumbnail welcome) | `plugins/owner/ganti-vx-v9.js` |
| `.ganti-vx-winner.jpg` | Ganti gambar vx-winner.jpg (thumbnail game winner) | `plugins/owner/ganti-vx-winner.js` |
| `.ganti-vx.jpg` | Ganti gambar vx.jpg (thumbnail menu) | `plugins/owner/ganti-vx.js` |
| `.ganti-vx.mp3` | Ganti audio vx.mp3 | `plugins/owner/ganti-vx-mp3.js` |
| `.ganti-vx.mp4` | Ganti video vx.mp4 | `plugins/owner/ganti-vx-mp4.js` |
| `.ganti-vx2.jpg` | Ganti gambar vx2.jpg | `plugins/owner/ganti-vx2.js` |
| `.ganti-vx3.jpg` | Ganti gambar vx3.jpg | `plugins/owner/ganti-vx3.js` |
| `.gantiallemenu` | Ganti gambar vx-allmenu.jpg (thumbnail allmenu) | `plugins/owner/ganti-vx-allmenu.js` |
| `.gantiapi` | Mengganti API di plugin tertentu | `plugins/owner/gantiapi.js` |
| `.gantiasset` | All-in-one tools untuk ganti asset secara interaktif | `plugins/owner/ganti-asset.js` |
| `.gantibot` | Ganti nama bot di config.js | `plugins/owner/ganti-namabot.js` |
| `.ganticode` | Ganti code plugin yang sudah ada | `plugins/owner/ganticode.js` |
| `.gantideveloper` | Ganti nama developer di config.js | `plugins/owner/ganti-namadev.js` |
| `.gantifile` | Ganti file apapun di server via path | `plugins/owner/gantifile.js` |
| `.gantigames` | Ganti gambar vanxone-games.jpg (thumbnail games) | `plugins/owner/ganti-vanxone-games.js` |
| `.gantigoodbye` | Ganti gambar vanxone-goodbye.jpg (thumbnail goodbye) | `plugins/owner/ganti-vanxone-goodbye.js` |
| `.gantiidsaluran` | Mengganti semua ID saluran di SC | `plugins/owner/gantiidsaluran.js` |
| `.gantilinksaluran` | Mengganti semua link saluran di SC | `plugins/owner/gantilinlsaluran.js` |
| `.gantinama` | Ganti nama/teks tertentu di seluruh SC termasuk nama file | `plugins/owner/rename.js` |
| `.gantiplugin` | Ganti code plugin yang sudah ada | `plugins/owner/ganticode.js` |
| `.gantippkosong` | Ganti gambar pp-kosong.jpg | `plugins/owner/ganti-pp-kosong.js` |
| `.gantiprefix` | Manajemen prefix bot | `plugins/owner/prefix-vanxone.js` |
| `.gantirpg` | Ganti gambar vanxone-rpg.jpg (thumbnail rpg) | `plugins/owner/ganti-vanxone-rpg.js` |
| `.gantirules` | Ganti gambar vanxone-rules.jpg (thumbnail rules) | `plugins/owner/ganti-vanxone-rules.js` |
| `.gantiscrape` | Ganti code scraper yang sudah ada di src/scraper | `plugins/owner/gantiscraper.js` |
| `.gantiscraper` | Ganti code scraper yang sudah ada di src/scraper | `plugins/owner/gantiscraper.js` |
| `.gantisea` | Ganti gambar sea.jpg | `plugins/owner/ganti-sea.js` |
| `.gantistore` | Ganti gambar vanxone-store.jpg (thumbnail store) | `plugins/owner/ganti-vanxone-store.js` |
| `.gantivanxone` | Ganti gambar × - vanXone </>.jpg (thumbnail menu) | `plugins/owner/ganti-vanxone-nimbus.js` |
| `.gantivanxone2` | Ganti gambar vanxone2.jpg | `plugins/owner/ganti-vanxone2-nimbus.js` |
| `.gantivanxone3` | Ganti gambar vanxone3.jpg | `plugins/owner/ganti-vanxone3-nimbus.js` |
| `.gantivanxoneaudio` | Ganti audio × - vanXone </>.mp3 | `plugins/owner/ganti-vanxone-mp3-nimbus.js` |
| `.gantivanxonedemote` | Ganti gambar vanxone-demote.jpg | `plugins/owner/ganti-vanxone-demote-nimbus.js` |
| `.gantivanxonelarge` | Preset: Ganti gambar × - vanXone </>.jpg, serta vanxone-v7 hingga vanxone-v11.jpg sekaligus | `plugins/owner/ganti-vanxone-large-nimbus.js` |
| `.gantivanxonelevelup` | Ganti gambar vanxone-levelup.jpg | `plugins/owner/ganti-vanxone-levelup-nimbus.js` |
| `.gantivanxonepromote` | Ganti gambar vanxone-promote.jpg | `plugins/owner/ganti-vanxone-promote-nimbus.js` |
| `.gantivanxonev8` | Ganti gambar vanxone-v8.jpg (thumbnail welcome) | `plugins/owner/ganti-vanxone-v8-nimbus.js` |
| `.gantivanxonevideo` | Ganti video × - vanXone </>.mp4 | `plugins/owner/ganti-vanxone-mp4-nimbus.js` |
| `.gantivanxonewinner` | Ganti gambar vanxone-winner.jpg (thumbnail game winner) | `plugins/owner/ganti-vanxone-winner-nimbus.js` |
| `.gantiversi` | Update versi bot di config.js | `plugins/owner/setversi.js` |
| `.gantivx` | Ganti gambar vx.jpg (thumbnail menu) | `plugins/owner/ganti-vx.js` |
| `.gantivx2` | Ganti gambar vx2.jpg | `plugins/owner/ganti-vx2.js` |
| `.gantivx3` | Ganti gambar vx3.jpg | `plugins/owner/ganti-vx3.js` |
| `.gantivxaudio` | Ganti audio vx.mp3 | `plugins/owner/ganti-vx-mp3.js` |
| `.gantivxdemote` | Ganti gambar vx-demote.jpg | `plugins/owner/ganti-vx-demote.js` |
| `.gantivxlarge` | Preset: Ganti gambar vx.jpg, serta vx-v7 hingga vx-v11.jpg sekaligus | `plugins/owner/ganti-vx-large.js` |
| `.gantivxlevelup` | Ganti gambar vx-levelup.jpg | `plugins/owner/ganti-vx-levelup.js` |
| `.gantivxotp` | Ganti gambar vx-otp.jpg | `plugins/owner/ganti-vx-otp.js` |
| `.gantivxpromote` | Ganti gambar vx-promote.jpg | `plugins/owner/ganti-vx-promote.js` |
| `.gantivxreplyv4` | Ganti video vx-reply-v4.mp4 | `plugins/owner/ganti-vx-reply-v4-mp4.js` |
| `.gantivxv10` | Ganti gambar vx-v10.jpg | `plugins/owner/ganti-vx-v10.js` |
| `.gantivxv11` | Ganti gambar vx-v11.jpg | `plugins/owner/ganti-vx-v11.js` |
| `.gantivxv12` | Ganti gambar vx-v12.jpg | `plugins/owner/ganti-vx-v12.js` |
| `.gantivxv13` | Ganti gambar vx-v13.jpg | `plugins/owner/ganti-vx-v13.js` |
| `.gantivxv14` | Ganti gambar vx-v14.jpg | `plugins/owner/ganti-vx-v14.js` |
| `.gantivxv16` | Ganti gambar vx-v16.jpg | `plugins/owner/ganti-vx-v16.js` |
| `.gantivxv22` | Ganti gambar vx-v22.jpg | `plugins/owner/ganti-vx-v22.js` |
| `.gantivxv7` | Ganti gambar vx-v7.jpg | `plugins/owner/ganti-vx-v7.js` |
| `.gantivxv8` | Ganti gambar vx-v8.jpg (thumbnail welcome) | `plugins/owner/ganti-vx-v8.js` |
| `.gantivxv9` | Ganti gambar vx-v9.jpg (thumbnail welcome) | `plugins/owner/ganti-vx-v9.js` |
| `.gantivxvideo` | Ganti video vx.mp4 | `plugins/owner/ganti-vx-mp4.js` |
| `.gantivxwinner` | Ganti gambar vx-winner.jpg (thumbnail game winner) | `plugins/owner/ganti-vx-winner.js` |
| `.gantiwelcome` | Ganti gambar vanxone-welcome.jpg (thumbnail welcome) | `plugins/owner/ganti-vanxone-welcome.js` |
| `.ganvanxonemenu` | Ganti gambar × - vanXone </>.jpg (thumbnail menu) | `plugins/owner/gantivanxonemenujpg.js` |
| `.gayaaudiomenu` | Mengatur gaya pengiriman audio untuk .menu | `plugins/owner/menuaudiostyle.js` |
| `.gball` | Aktifkan/nonaktifkan goodbye di semua grup | `plugins/owner/goodbyeall.js` |
| `.gc` | Ganti code plugin yang sudah ada | `plugins/owner/ganticode.js` |
| `.gconly` | Fitur chatmode pconly on/off | `plugins/owner/chatmode.js` |
| `.gcpremlist` | Lihat daftar grup premium | `plugins/owner/listgcprem.js` |
| `.getaudio` | Ambil file MP3/Audio dari folder assets/audio | `plugins/owner/getmp3.js` |
| `.getbackup` | Fitur backupdb | `plugins/owner/backupdb.js` |
| `.getdb` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.getfile` | Ambil file dari project bot tanpa perlu .js | `plugins/owner/ambilfile.js` |
| `.getfiledb` | Ambil file JSON dari database | `plugins/owner/getfiledb.js` |
| `.getfitur` | Kirim file kode sebuah plugin | `plugins/owner/getfitur.js` |
| `.getfolder` | Ambil folder dan kirim sebagai zip | `plugins/owner/ambilfolder.js` |
| `.getjpg` | Ambil gambar dari folder assets/images | `plugins/owner/getjpg.js` |
| `.getmp3` | Ambil file MP3/Audio dari folder assets/audio | `plugins/owner/getmp3.js` |
| `.getplugin` | Kirim file kode sebuah plugin | `plugins/owner/getfitur.js` |
| `.getpluginvariant` | Mengatur variant tampilan getplugin | `plugins/owner/setgetplugin.js` |
| `.gh` | Kontrol GitHub langsung dari WhatsApp (repo, file, commit, branch, issue) | `plugins/owner/github.js` |
| `.ghctl` | Kontrol GitHub langsung dari WhatsApp (repo, file, commit, branch, issue) | `plugins/owner/github.js` |
| `.gibbvip` | Tambah VIP ke user | `plugins/owner/addvip.js` |
| `.git` | Kontrol GitHub langsung dari WhatsApp (repo, file, commit, branch, issue) | `plugins/owner/github.js` |
| `.github` | Kontrol GitHub langsung dari WhatsApp (repo, file, commit, branch, issue) | `plugins/owner/github.js` |
| `.giveenergi` | Tambah energi user | `plugins/owner/addenergi.js` |
| `.giveexp` | Tambah exp user (max 9 Miliar) | `plugins/owner/addexp.js` |
| `.givekoin` | Tambah koin user (max 9 Triliun) | `plugins/owner/addkoin.js` |
| `.givelevel` | Tambah level user (via exp) | `plugins/owner/addlevel.js` |
| `.globalgoodbye` | Aktifkan/nonaktifkan goodbye di semua grup | `plugins/owner/goodbyeall.js` |
| `.globalwelcome` | Aktifkan/nonaktifkan welcome di semua grup | `plugins/owner/welcomeall.js` |
| `.gm` | Set role user: creative (owner), survival (user biasa), spectator (diabaikan bot) | `plugins/owner/gamemode.js` |
| `.goodbyeall` | Aktifkan/nonaktifkan goodbye di semua grup | `plugins/owner/goodbyeall.js` |
| `.goodbyestyle` | Mengatur variant tampilan goodbye message | `plugins/owner/setgoodbyetype.js` |
| `.goodbyetype` | Mengatur variant tampilan goodbye message | `plugins/owner/setgoodbyetype.js` |
| `.goodbyevariant` | Mengatur variant tampilan goodbye message | `plugins/owner/setgoodbyetype.js` |
| `.gp` | Fitur gp (dari vanXone-pack) | `plugins/owner/owner-gp.js` |
| `.greet` | Auto kirim ucapan selamat pagi & malam ke Channel | `plugins/owner/autogreet.js` |
| `.greetsiang` | Auto kirim ucapan selamat siang & sore ke Channel | `plugins/owner/autogreet2.js` |
| `.greetsore` | Auto kirim ucapan selamat siang & sore ke Channel | `plugins/owner/autogreet2.js` |
| `.greetstyle` | Mengatur variant tampilan autogreet (pagi/malam) ke Channel | `plugins/owner/setgreettype.js` |
| `.greettype` | Mengatur variant tampilan autogreet (pagi/malam) ke Channel | `plugins/owner/setgreettype.js` |
| `.greetvariant` | Mengatur variant tampilan autogreet (pagi/malam) ke Channel | `plugins/owner/setgreettype.js` |
| `.greetvid` | Auto kirim video ucapan selamat pagi & malam ke Channel | `plugins/owner/autogreetvid.js` |
| `.grepplugin` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.grouplist` | Daftar grup tempat bot berada | `plugins/owner/grouplist.js` |
| `.grouponly` | Toggle mode bot hanya di grup | `plugins/owner/onlygc.js` |
| `.groupstory` | Posting Status Grup ke grup PILIHAN (owner) | `plugins/owner/swgc.js` |
| `.hapusallowner` | Hapus semua owner yang ditambahkan lewat .addowner | `plugins/owner/delallowner.js` |
| `.hapusdata` | Reset semua data database ke default | `plugins/owner/hapusdata.js` |
| `.hapusdb` | Hapus file JSON dari database | `plugins/owner/delfiledb.js` |
| `.hapusenergi` | Kurangi energi user | `plugins/owner/delenergi.js` |
| `.hapusfile` | Hapus file dari server via path (backup otomatis sebelum dihapus) | `plugins/owner/delfile.js` |
| `.hapusfitur` | Hapus plugin berdasarkan perintahnya (dicadangkan dulu) | `plugins/owner/delfitur.js` |
| `.hapusgcprem` | Hapus premium dari grup | `plugins/owner/delgcprem.js` |
| `.hapusgrup` | Keluar dari grup / hapus grup | `plugins/owner/hapusgrup.js` |
| `.hapusjadibot` | Stop dan hapus session jadibot user secara permanen | `plugins/owner/stopdandeletejadibot.js` |
| `.hapusmedia` | Hapus override URL aset (balik ke URL di config.js) | `plugins/owner/delmedia.js` |
| `.hapusp` | Fitur addp (dari vanXone-pack) | `plugins/owner/owner-premium.js` |
| `.hapusprem` | Fitur addp (dari vanXone-pack) | `plugins/owner/owner-premium.js` |
| `.hapussaluran` | Hapus saluran/newsletter | `plugins/owner/hapussaluran.js` |
| `.hapussemua` | Hapus SEMUA user dari database (LANGSUNG HAPUS) | `plugins/owner/dellalluser.js` |
| `.hapussewa` | Hapus grup dari whitelist sewa | `plugins/owner/delsewa.js` |
| `.hapusstore` | Auto hapus file baileys_store.json jika ukuran > 50MB (bisa on/off) | `plugins/owner/autoclean.js` |
| `.hapususer` | Hapus user dari database | `plugins/owner/hapususer.js` |
| `.hapusvip` | Hapus VIP user | `plugins/owner/delvip.js` |
| `.hc` | Cek kesehatan bot dan atur auto report ke owner | `plugins/owner/healthcheck.js` |
| `.hcstatus` | Cek kesehatan bot dan atur auto report ke owner | `plugins/owner/healthcheck.js` |
| `.health` | Cek kesehatan bot dan atur auto report ke owner | `plugins/owner/healthcheck.js` |
| `.healthbot` | Dashboard lengkap: memory, temp cleaner, pruner, jadibot, database, dan cache | `plugins/owner/systemstats.js` |
| `.healthcheck` | Cek kesehatan bot dan atur auto report ke owner | `plugins/owner/healthcheck.js` |
| `.http` | Advanced HTTP request tool (Owner Only) | `plugins/owner/get.js` |
| `.iklan` | Auto promosi saluran ke grup | `plugins/owner/autopromo.js` |
| `.infoplugin` | Cari dan tampilkan info plugin | `plugins/owner/searchplugin.js` |
| `.infopluginstyle` | Mengatur variant tampilan notif info plugin (add/del). Gunakan #test untuk preview ke test channel. | `plugins/owner/setinfoplugin.js` |
| `.infopluginvariant` | Mengatur variant tampilan notif info plugin (add/del). Gunakan #test untuk preview ke test channel. | `plugins/owner/setinfoplugin.js` |
| `.infosewa` | Lihat detail satu grup sewa dan pilih aksi (renew/hapus) | `plugins/owner/detailsewa.js` |
| `.integrity` | Tes integritas WM dan identitas fitur secara lokal. | `plugins/owner/integritytest.js` |
| `.integritytest` | Tes integritas WM dan identitas fitur secara lokal. | `plugins/owner/integritytest.js` |
| `.ipleak` | Tampilkan informasi IP via × - vanXone </> | `plugins/owner/ipleak.js` |
| `.isbot` | Fitur isbot (dari vanXone-pack) | `plugins/owner/isbot.js` |
| `.itest` | Tes integritas WM dan identitas fitur secara lokal. | `plugins/owner/integritytest.js` |
| `.jadibotaktif` | Lihat jadibot yang sedang aktif dengan detail | `plugins/owner/listjadibotaktif.js` |
| `.jadibotlist` | Lihat semua session jadibot yang tersimpan | `plugins/owner/listjadibot.js` |
| `.jadibotplan` | Atur paket harga/durasi jadibot berbayar dan akses gratis manual | `plugins/owner/jadibotplan.js` |
| `.jadiowner` | Daftarkan akunmu sebagai owner dengan kode dari konsol bot (chat pribadi) | `plugins/owner/claimowner.js` |
| `.jadwalbc` | Jadwalkan broadcast ke semua grup/user di tanggal & jam tertentu | `plugins/owner/schedulebroadcast.js` |
| `.jedabcgc` | Broadcast pesan ke semua grup dengan dukungan semua jenis media | `plugins/owner/bcgc.js` |
| `.jedabcpc` | Atur jeda broadcast private chat | `plugins/owner/bcpcjeda.js` |
| `.join` | Masukkan bot ke grup lewat link undangan | `plugins/owner/join.js` |
| `.joingc` | Fitur joingc (dari vanXone-pack) | `plugins/owner/owner-joingc.js` |
| `.joinreact` | Reaksi otomatis saat member masuk / keluar grup | `plugins/owner/groupreact.js` |
| `.jpmslide` | JPM carousel/slide ke semua grup yang diikuti bot | `plugins/owner/jpmslide.js` |
| `.kill` | Stop bot process | `plugins/owner/stop.js` |
| `.killalljadibots` | Hentikan semua jadibot yang aktif | `plugins/owner/stopalljadibot.js` |
| `.kirimpc` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.kudeta` | Sistem pengambilalihan grup (Kudeta) | `plugins/owner/sitagrup.js` |
| `.kurangenergi` | Kurangi energi user | `plugins/owner/delenergi.js` |
| `.kurangexp` | Kurangi exp user | `plugins/owner/delexp.js` |
| `.kurangkoin` | Kurangi koin user | `plugins/owner/delkoin.js` |
| `.kuranglevel` | Kurangi level user (via exp) | `plugins/owner/dellevel.js` |
| `.kurangprem` | Premium sementara: premhari, cekprem, premtrial, premdaily, listpremhari | `plugins/owner/prem-extra.js` |
| `.label` | Fitur setlabel (dari vanXone-pack) | `plugins/owner/owner-setlabel.js` |
| `.leaveall` | Aktifkan/nonaktifkan goodbye di semua grup | `plugins/owner/goodbyeall.js` |
| `.leavegc` | Fitur broadcast bc <teks> | `plugins/owner/broadcast-x.js` |
| `.leavegroupbot` | Memilih grup tertentu untuk bot tinggalkan dari satu menu | `plugins/owner/remoteleave.js` |
| `.leavereact` | Reaksi otomatis saat member masuk / keluar grup | `plugins/owner/groupreact.js` |
| `.lg` | Melihat semua karakter yang tersedia di database gacha | `plugins/owner/liatgacha.js` |
| `.lgc` |  | `plugins/owner/listgc.js` |
| `.liatgacha` | Melihat semua karakter yang tersedia di database gacha | `plugins/owner/liatgacha.js` |
| `.lihat-gacha` | Melihat semua karakter yang tersedia di database gacha | `plugins/owner/liatgacha.js` |
| `.lihatjpg` | Ambil gambar dari folder assets/images | `plugins/owner/getjpg.js` |
| `.limitdefault` | Set default limit untuk user baru | `plugins/owner/setlimitdefault.js` |
| `.limitmode` | Mengecek, menghidupkan, atau mematikan sistem energi secara global | `plugins/owner/sistemenergi.js` |
| `.listaccess` | Grant temporary/permanent command access to users | `plugins/owner/akses.js` |
| `.listakses` | Grant temporary/permanent command access to users | `plugins/owner/akses.js` |
| `.listam` | List user role Alight Motion | `plugins/owner/listam.js` |
| `.listbackup` | Fitur backupdb | `plugins/owner/backupdb.js` |
| `.listban` | Melihat daftar banned user | `plugins/owner/listban.js` |
| `.listbanchat` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.listbanned` | Melihat daftar banned user | `plugins/owner/listban.js` |
| `.listblacklistgc` | Blacklist grup tertentu dari menggunakan bot | `plugins/owner/blacklistgc.js` |
| `.listblgc` | Blacklist grup tertentu dari menggunakan bot | `plugins/owner/blacklistgc.js` |
| `.listcmd` | Perintah listcmd | `plugins/owner/cmd-list.js` |
| `.listcode` | Menyimpan dan mengambil kode/catatan penting, bisa sama gambar (owner only) | `plugins/owner/snippet.js` |
| `.listgacha` | Melihat semua karakter yang tersedia di database gacha | `plugins/owner/liatgacha.js` |
| `.listgc` |  | `plugins/owner/listgc.js` |
| `.listgcnomor` | Pilih grup tujuan jpm/swgc/bcgc (owner) | `plugins/broadcast/pilihgc.js` |
| `.listgcprem` | Lihat daftar grup premium | `plugins/owner/listgcprem.js` |
| `.listgrup` | Fitur list (dari vanXone-pack) | `plugins/owner/owner-listgc.js` |
| `.listjadibot` | Lihat semua session jadibot yang tersimpan | `plugins/owner/listjadibot.js` |
| `.listjadibotaktif` | Lihat jadibot yang sedang aktif dengan detail | `plugins/owner/listjadibotaktif.js` |
| `.listmute` |  | `plugins/owner/mute.js` |
| `.listown` |  | `plugins/owner/listowner.js` |
| `.listowner` |  | `plugins/owner/listowner.js` |
| `.listpanel` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.listpartner` | Kelola daftar partner bot | `plugins/owner/addpartner.js` |
| `.listpl` | Tampilkan semua plugin dalam folder tertentu secara detail | `plugins/owner/listpluginv2.js` |
| `.listplugin` | Tampilkan semua plugin dalam folder tertentu secara detail | `plugins/owner/listpluginv2.js` |
| `.listprefix` | Manajemen prefix bot | `plugins/owner/prefix-vanxone.js` |
| `.listprem` |  | `plugins/owner/premium.js` |
| `.listpremgc` | Lihat daftar grup premium | `plugins/owner/listgcprem.js` |
| `.listpremhari` | Premium sementara: premhari, cekprem, premtrial, premdaily, listpremhari | `plugins/owner/prem-extra.js` |
| `.listpremium` |  | `plugins/owner/premium.js` |
| `.listroleam` | List user role Alight Motion | `plugins/owner/listam.js` |
| `.listsaran` | Fitur listsaran [status] | `plugins/owner/setsaran.js` |
| `.listsewa` | Fitur listsewa | `plugins/owner/listsewa-x.js` |
| `.listvip` | Lihat daftar semua VIP aktif | `plugins/owner/listvip.js` |
| `.listwhitelistgc` | Mode whitelist — bot hanya aktif di grup yang didaftarkan | `plugins/owner/whitelistgc.js` |
| `.listwlgc` | Mode whitelist — bot hanya aktif di grup yang didaftarkan | `plugins/owner/whitelistgc.js` |
| `.lockgroup` | Bot hanya aktif di grup ini saja | `plugins/owner/onlythisgrup.js` |
| `.lockgrup` | Bot hanya aktif di grup ini saja | `plugins/owner/onlythisgrup.js` |
| `.logconsole` | Lihat, filter, dan kelola console.log dari file plugin | `plugins/owner/consolelog.js` |
| `.logerr` | Filter error log per nama plugin/command, lihat stacktrace lengkap, dan analisis pola error | `plugins/owner/pluginlog.js` |
| `.logerror` | Lihat log error fitur (file error.js) untuk disalin ke AI | `plugins/owner/errorlog.js` |
| `.maintenance` | Mode maintenance — bot hanya respon owner, user lain dapat pesan custom | `plugins/owner/maintenance.js` |
| `.malingpp` | Ambil & pakai foto profil target sebagai PP bot | `plugins/owner/colongpp.js` |
| `.map` | Tampilkan & kelola struktur folder bot | `plugins/owner/map.js` |
| `.matiin` | Mode maintenance — bot hanya respon owner, user lain dapat pesan custom | `plugins/owner/maintenance.js` |
| `.mediapoll` | Kirim Polling Media berdasarkan struktur evals | `plugins/owner/mediapoll.js` |
| `.menuaudiostyle` | Mengatur gaya pengiriman audio untuk .menu | `plugins/owner/menuaudiostyle.js` |
| `.menucatstyle` | Mengatur variant tampilan menucat | `plugins/owner/setmenucat.js` |
| `.menucatvariant` | Mengatur variant tampilan menucat | `plugins/owner/setmenucat.js` |
| `.menuhsnstyle` | Mengatur variant tampilan menuhsn | `plugins/owner/setmenuhsn.js` |
| `.menuhsnvariant` | Mengatur variant tampilan menuhsn | `plugins/owner/setmenuhsn.js` |
| `.mode` |  | `plugins/owner/mode.js` |
| `.modeowner` | Atur mode hanya owner yang bisa pakai bot (owner utama + owner tambahan + creator) | `plugins/owner/onlyowner.js` |
| `.muatulang` | Muat ulang semua plugin dari disk (setelah mengedit file manual) | `plugins/owner/reloadfitur.js` |
| `.mute` |  | `plugins/owner/mute.js` |
| `.mutech` | Mengatur notifikasi channel WhatsApp yang diikuti bot | `plugins/owner/notifch.js` |
| `.myleak` | Tampilkan informasi IP via × - vanXone </> | `plugins/owner/ipleak.js` |
| `.namafile` | Cari nama file .js plugin berdasarkan nama command atau alias | `plugins/owner/carinamaplugin.js` |
| `.newfile` | Tambah file baru di server via path (gagal kalau file sudah ada) | `plugins/owner/addfile.js` |
| `.newgroup` | Buat grup baru | `plugins/owner/buatgrup.js` |
| `.newscraper` | Menambahkan scraper baru ke src/scraper/ (Owner only) | `plugins/owner/addscraper.js` |
| `.nopm` | Anti PM - cuma nomor tertentu yang bisa chat ke bot (BLOKIR ASLI) | `plugins/owner/antipm.js` |
| `.noprfx` |  | `plugins/owner/noprfx.js` |
| `.notifch` | Mengatur notifikasi channel WhatsApp yang diikuti bot | `plugins/owner/notifch.js` |
| `.notifenergi` | Mengaktifkan atau mematikan notifikasi potong limit secara global. | `plugins/owner/notiflimit.js` |
| `.notiflimit` | Mengaktifkan atau mematikan notifikasi potong limit secara global. | `plugins/owner/notiflimit.js` |
| `.nyalain` | Mode maintenance — bot hanya respon owner, user lain dapat pesan custom | `plugins/owner/maintenance.js` |
| `.oadd` | Imported from × - vanXone </> V4.6 | `plugins/owner/add.js` |
| `.offenergi` | Enable/disable sistem energi | `plugins/owner/energitoggle.js` |
| `.offgc` |  | `plugins/owner/offgc.js` |
| `.offplugin` | Menonaktifkan plugin tertentu | `plugins/owner/disableplugin.js` |
| `.onenergi` | Enable/disable sistem energi | `plugins/owner/energitoggle.js` |
| `.ongc` |  | `plugins/owner/ongc.js` |
| `.onlyadmin` | Hanya admin grup yang bisa akses command bot | `plugins/owner/onlyadmin.js` |
| `.onlygc` | Toggle mode bot hanya di grup | `plugins/owner/onlygc.js` |
| `.onlygroup` | Toggle mode bot hanya di grup | `plugins/owner/onlygc.js` |
| `.onlyowner` | Atur mode hanya owner yang bisa pakai bot (owner utama + owner tambahan + creator) | `plugins/owner/onlyowner.js` |
| `.onlyownerbot` | Atur mode hanya owner yang bisa pakai bot (owner utama + owner tambahan + creator) | `plugins/owner/onlyowner.js` |
| `.onlypc` | Toggle mode bot hanya di private chat | `plugins/owner/onlypc.js` |
| `.onlyprivate` | Toggle mode bot hanya di private chat | `plugins/owner/onlypc.js` |
| `.onlythisgroup` | Bot hanya aktif di grup ini saja | `plugins/owner/onlythisgrup.js` |
| `.onlythisgrup` | Bot hanya aktif di grup ini saja | `plugins/owner/onlythisgrup.js` |
| `.onplugin` | Mengaktifkan kembali plugin yang dinonaktifkan | `plugins/owner/enableplugin.js` |
| `.openvoown` | Membuka pesan 1x lihat dan mengirim ke PM owner | `plugins/owner/openvoown.js` |
| `.otakatik` | Tandain/lepas plugin sebagai  | `plugins/owner/otakatik.js` |
| `.otpcancel` | Layanan OTP × - vanXone </> dengan API dan key yang dipindahkan ke config × - vanXone </> | `plugins/owner/otp.js` |
| `.otpcancelsms` | Layanan OTP × - vanXone </> dengan API dan key yang dipindahkan ke config × - vanXone </> | `plugins/owner/otp.js` |
| `.otpgetorder` | Layanan OTP × - vanXone </> dengan API dan key yang dipindahkan ke config × - vanXone </> | `plugins/owner/otp.js` |
| `.otplayanan` | Layanan OTP × - vanXone </> dengan API dan key yang dipindahkan ke config × - vanXone </> | `plugins/owner/otp.js` |
| `.otpmenu` | Layanan OTP × - vanXone </> dengan API dan key yang dipindahkan ke config × - vanXone </> | `plugins/owner/otp.js` |
| `.otporder` | Layanan OTP × - vanXone </> dengan API dan key yang dipindahkan ke config × - vanXone </> | `plugins/owner/otp.js` |
| `.otpprofile` | Layanan OTP × - vanXone </> dengan API dan key yang dipindahkan ke config × - vanXone </> | `plugins/owner/otp.js` |
| `.otpsms` | Layanan OTP × - vanXone </> dengan API dan key yang dipindahkan ke config × - vanXone </> | `plugins/owner/otp.js` |
| `.ownerlist` | Kelola owner bot (mode-aware) | `plugins/owner/addowner-vanxone.js` |
| `.ownername` | Ganti nama owner yang tampil di bot | `plugins/owner/renameowner-extra.js` |
| `.owneronly` | Atur mode hanya owner yang bisa pakai bot (owner utama + owner tambahan + creator) | `plugins/owner/onlyowner.js` |
| `.ownerstyle` | Mengatur variant tampilan owner message | `plugins/owner/setownertype.js` |
| `.ownertype` | Mengatur variant tampilan owner message | `plugins/owner/setownertype.js` |
| `.ownervariant` | Mengatur variant tampilan owner message | `plugins/owner/setownertype.js` |
| `.pagemalam` | Auto kirim ucapan selamat pagi & malam ke Channel | `plugins/owner/autogreet.js` |
| `.pannel` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.pasangfitur` | Pasang/ganti plugin langsung dari WhatsApp (tanpa restart) | `plugins/owner/addfitur.js` |
| `.pauseschedule` | Menghentikan scheduler tertentu atau semua | `plugins/owner/stopschedule.js` |
| `.pconly` | Fitur chatmode pconly on/off | `plugins/owner/chatmode.js` |
| `.pdiff` | Compare perbedaan antar versi plugin dari backup — lihat baris apa yang berubah | `plugins/owner/plugindiff.js` |
| `.pesanansewa` | Fitur pesanansewa | `plugins/owner/pesanansewa.js` |
| `.ph` | Scan semua plugin file — detect error, missing export, syntax issue (Owner Only) | `plugins/owner/pluginhealth.js` |
| `.phscan` | Scan semua plugin file — detect error, missing export, syntax issue (Owner Only) | `plugins/owner/pluginhealth.js` |
| `.pilihgc` | Pilih grup tujuan jpm/swgc/bcgc (owner) | `plugins/broadcast/pilihgc.js` |
| `.plog` | Filter error log per nama plugin/command, lihat stacktrace lengkap, dan analisis pola error | `plugins/owner/pluginlog.js` |
| `.plugin` | Fitur plugin | `plugins/owner/plugin.js` |
| `.plugin-template` | Generate plugin template (Owner Only) | `plugins/owner/templateplugin.js` |
| `.plugincompare` | Compare perbedaan antar versi plugin dari backup — lihat baris apa yang berubah | `plugins/owner/plugindiff.js` |
| `.plugindiff` | Compare perbedaan antar versi plugin dari backup — lihat baris apa yang berubah | `plugins/owner/plugindiff.js` |
| `.plugindisable` | Menonaktifkan plugin tertentu | `plugins/owner/disableplugin.js` |
| `.pluginenable` | Mengaktifkan kembali plugin yang dinonaktifkan | `plugins/owner/enableplugin.js` |
| `.pluginerr` | Filter error log per nama plugin/command, lihat stacktrace lengkap, dan analisis pola error | `plugins/owner/pluginlog.js` |
| `.pluginhealth` | Scan semua plugin file — detect error, missing export, syntax issue (Owner Only) | `plugins/owner/pluginhealth.js` |
| `.pluginlist2` | Tampilkan semua plugin dalam folder tertentu secara detail | `plugins/owner/listpluginv2.js` |
| `.pluginlog` | Filter error log per nama plugin/command, lihat stacktrace lengkap, dan analisis pola error | `plugins/owner/pluginlog.js` |
| `.pluginscan` | Scan semua plugin file — detect error, missing export, syntax issue (Owner Only) | `plugins/owner/pluginhealth.js` |
| `.polinggambar` | Kirim Polling Media berdasarkan struktur evals | `plugins/owner/mediapoll.js` |
| `.pollimage` | Kirim Polling Media berdasarkan struktur evals | `plugins/owner/mediapoll.js` |
| `.prefix` |  | `plugins/owner/prefix.js` |
| `.premdaily` | Premium sementara: premhari, cekprem, premtrial, premdaily, listpremhari | `plugins/owner/prem-extra.js` |
| `.premgc` | Jadikan grup premium (semua member bisa pakai fitur premium) | `plugins/owner/addpremgc.js` |
| `.premhari` | Premium sementara: premhari, cekprem, premtrial, premdaily, listpremhari | `plugins/owner/prem-extra.js` |
| `.premium` | Fitur premium | `plugins/owner/premium-x.js` |
| `.premiumsticker` | Mengubah sticker biasa menjadi sticker premium | `plugins/owner/sprem.js` |
| `.premlist` | Kelola premium users | `plugins/owner/addprem-vanxone.js` |
| `.premtrial` | Premium sementara: premhari, cekprem, premtrial, premdaily, listpremhari | `plugins/owner/prem-extra.js` |
| `.private-mode` | Mengaktifkan mode self (hanya owner & bot yang bisa akses) | `plugins/owner/d-self.js` |
| `.privateonly` | Toggle mode bot hanya di private chat | `plugins/owner/onlypc.js` |
| `.promosi` | Fitur promosi | `plugins/owner/promosi.js` |
| `.ptvch` | Kirim video sebagai PTV ke channel | `plugins/owner/ptvch.js` |
| `.ptvchanel` | Kirim video sebagai PTV ke channel | `plugins/owner/ptvch.js` |
| `.ptvstory` | Kirim video sebagai PTV ke channel | `plugins/owner/ptvch.js` |
| `.public` |  | `plugins/owner/mode.js` |
| `.public2` | Mengaktifkan mode public (semua user bisa akses) | `plugins/owner/d-public.js` |
| `.publicadmin` | Hanya admin grup yang bisa akses command bot | `plugins/owner/onlyadmin.js` |
| `.publicmode` | Mengaktifkan mode public (semua user bisa akses) | `plugins/owner/d-public.js` |
| `.q` |  | `plugins/owner/eval.js` |
| `.qris` | Menampilkan info payment | `plugins/owner/payment.js` |
| `.ratelimit` | Monitor user yang spam command secara global, dengan auto-warning & auto-mute sementara | `plugins/owner/ratelimitlog.js` |
| `.ratelimitlog` | Monitor user yang spam command secara global, dengan auto-warning & auto-mute sementara | `plugins/owner/ratelimitlog.js` |
| `.rcx` | Sticker reaction numpuk N kali ke pesan yang di-reply | `plugins/owner/rcx.js` |
| `.reactevent` | Atur auto react buat event grup (member masuk/keluar/ganti deskripsi) | `plugins/owner/reactevent.js` |
| `.reactsw` | Auto react semua status/story WA | `plugins/owner/autoreactsw.js` |
| `.readfile` | Membaca isi file teks dan mengirimkannya sebagai teks, code block, atau VanXone Rich Code. | `plugins/owner/cat.js` |
| `.readstory` | Auto read semua status/story WA | `plugins/owner/autoreadsw.js` |
| `.reboot` | Restart bot process (real restart) | `plugins/owner/restart-vanxone.js` |
| `.regis` |  | `plugins/owner/regis.js` |
| `.regmode` | Kelola sistem wajib daftar dan statistik pendaftaran | `plugins/owner/sistemdaftar.js` |
| `.reload` | Muat ulang semua plugin dari disk (setelah mengedit file manual) | `plugins/owner/reloadfitur.js` |
| `.reloadfitur` | Muat ulang semua plugin dari disk (setelah mengedit file manual) | `plugins/owner/reloadfitur.js` |
| `.remoteleave` | Memilih grup tertentu untuk bot tinggalkan dari satu menu | `plugins/owner/remoteleave.js` |
| `.removeam` | Hapus role AM (jadi free) | `plugins/owner/delam.js` |
| `.removeenergi` | Kurangi energi user | `plugins/owner/delenergi.js` |
| `.removeexp` | Kurangi exp user | `plugins/owner/delexp.js` |
| `.removefile` | Hapus file dari server via path (backup otomatis sebelum dihapus) | `plugins/owner/delfile.js` |
| `.removegcprem` | Hapus premium dari grup | `plugins/owner/delgcprem.js` |
| `.removejadibot` | Stop dan hapus session jadibot user secara permanen | `plugins/owner/stopdandeletejadibot.js` |
| `.removekoin` | Kurangi koin user | `plugins/owner/delkoin.js` |
| `.removelevel` | Kurangi level user (via exp) | `plugins/owner/dellevel.js` |
| `.removepremall` | Menghapus semua member grup dari premium | `plugins/owner/delpremall.js` |
| `.removesewa` | Hapus grup dari whitelist sewa | `plugins/owner/delsewa.js` |
| `.removevip` | Hapus VIP user | `plugins/owner/delvip.js` |
| `.renamapl` | Ganti nama file plugin | `plugins/owner/renamepg.js` |
| `.renameowner` | Ganti nama owner yang tampil di bot | `plugins/owner/renameowner-extra.js` |
| `.renamepg` | Ganti nama file plugin | `plugins/owner/renamepg.js` |
| `.renamepl` | Ganti nama file plugin | `plugins/owner/renamepg.js` |
| `.renameplugin` | Ganti nama file plugin | `plugins/owner/renamepg.js` |
| `.renamesc` | Ganti nama/teks tertentu di seluruh SC termasuk nama file | `plugins/owner/rename.js` |
| `.renewsewa` | Perpanjang durasi sewa grup | `plugins/owner/renewsewa.js` |
| `.replacefile` | Ganti file apapun di server via path | `plugins/owner/gantifile.js` |
| `.replaceplugin` | Ganti code plugin yang sudah ada | `plugins/owner/ganticode.js` |
| `.replacescraper` | Ganti code scraper yang sudah ada di src/scraper | `plugins/owner/gantiscraper.js` |
| `.replystyle` | Mengatur variant tampilan reply | `plugins/owner/setreply.js` |
| `.replyvariant` | Mengatur variant tampilan reply | `plugins/owner/setreply.js` |
| `.request` | Advanced HTTP request tool (Owner Only) | `plugins/owner/get.js` |
| `.reset` | Restart bot process (real restart) | `plugins/owner/restart-vanxone.js` |
| `.resetautoai` | Fitur resetautoai (dari vanXone-pack) | `plugins/owner/resetautoai.js` |
| `.resetbotrules` | Reset rules bot ke default | `plugins/owner/resetrules.js` |
| `.resetdata` | Reset semua data database ke default | `plugins/owner/hapusdata.js` |
| `.resetdb` | Reset semua data database | `plugins/owner/resetdb.js` |
| `.resetexp` | Set koin/exp user ke nilai tertentu langsung | `plugins/owner/setkoin.js` |
| `.resetkoin` | Set koin/exp user ke nilai tertentu langsung | `plugins/owner/setkoin.js` |
| `.resetlevel` | Reset level user ke 1 | `plugins/owner/resetlevel.js` |
| `.resetlimit` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.resetlimitdefault` | Reset default limit ke config asli | `plugins/owner/resetlimitdefault.js` |
| `.resetlvl` | Reset level user ke 1 | `plugins/owner/resetlevel.js` |
| `.resetmarry` | Clear data spouses user tertentu (owner only) | `plugins/owner/clearspouse.js` |
| `.resetowner` | Hapus semua owner yang ditambahkan lewat .addowner | `plugins/owner/delallowner.js` |
| `.resetprefix` | Manajemen prefix bot | `plugins/owner/prefix-vanxone.js` |
| `.resetrules` | Reset rules bot ke default | `plugins/owner/resetrules.js` |
| `.resetspouse` | Clear data spouses user tertentu (owner only) | `plugins/owner/clearspouse.js` |
| `.resetstat` | Reset statistik penggunaan command bot | `plugins/owner/resetstats.js` |
| `.resetstats` | Reset statistik penggunaan command bot | `plugins/owner/resetstats.js` |
| `.resetuser` | Hapus SEMUA user dari database (LANGSUNG HAPUS) | `plugins/owner/dellalluser.js` |
| `.restart` |  | `plugins/owner/restart.js` |
| `.restartbot` | Restart bot process (real restart) | `plugins/owner/restart-vanxone.js` |
| `.restoredb` | Fitur backupdb | `plugins/owner/backupdb.js` |
| `.restorefile` | Fitur restorefile | `plugins/owner/updatefile.js` |
| `.resumeschedule` | Memulai ulang scheduler tertentu atau semua | `plugins/owner/startschedule.js` |
| `.revent` | Atur auto react buat event grup (member masuk/keluar/ganti deskripsi) | `plugins/owner/reactevent.js` |
| `.rll` | Monitor user yang spam command secara global, dengan auto-warning & auto-mute sementara | `plugins/owner/ratelimitlog.js` |
| `.rst` |  | `plugins/owner/restart.js` |
| `.rstc` | Fitur rstc [nama] [jumlah] | `plugins/owner/rstc.js` |
| `.rstlevel` | Reset level user ke 1 | `plugins/owner/resetlevel.js` |
| `.rstlvl` | Reset level user ke 1 | `plugins/owner/resetlevel.js` |
| `.run` | Jalankan kode JS dari pesan yang di-reply (Owner Only) | `plugins/owner/exec-vanxone.js` |
| `.runcrm` | Fitur runcrm (dari vanXone-pack) | `plugins/owner/runcrm.js` |
| `.rvoown` | Membuka pesan 1x lihat dan mengirim ke PM owner | `plugins/owner/openvoown.js` |
| `.sampah` | Menghapus semua sampah di temp | `plugins/owner/sampah.js` |
| `.sampah2` | Bersihkan semua folder temp (temp/, tmp/, storage/temp/) sekaligus, aman dari file yang lagi dipakai | `plugins/owner/sampahv2.js` |
| `.sampahv2` | Bersihkan semua folder temp (temp/, tmp/, storage/temp/) sekaligus, aman dari file yang lagi dipakai | `plugins/owner/sampahv2.js` |
| `.savebotch` | Daftarkan saluran (channel) tertentu supaya bot bisa dipakai di situ walau mode onlygc aktif, plus opsi owner-only per saluran | `plugins/owner/savebotch.js` |
| `.savecode` | Menyimpan dan mengambil kode/catatan penting, bisa sama gambar (owner only) | `plugins/owner/snippet.js` |
| `.savedb` | Download file database | `plugins/owner/savedb.js` |
| `.savekontak` | Menyimpan kontak dari grup menjadi file VCF | `plugins/owner/ov-savekontak.js` |
| `.savescrape` | Fitur savescrape (dari vanXone-pack) | `plugins/owner/owner-savescrape.js` |
| `.sbc` | Daftarkan saluran (channel) tertentu supaya bot bisa dipakai di situ walau mode onlygc aktif, plus opsi owner-only per saluran | `plugins/owner/savebotch.js` |
| `.scanplugin` | Scan semua plugin file — detect error, missing export, syntax issue (Owner Only) | `plugins/owner/pluginhealth.js` |
| `.scbc` | Jadwalkan broadcast ke semua grup/user di tanggal & jam tertentu | `plugins/owner/schedulebroadcast.js` |
| `.schedstart` | Memulai ulang scheduler tertentu atau semua | `plugins/owner/startschedule.js` |
| `.schedstatus` | Melihat status semua scheduler bot | `plugins/owner/cekschedule.js` |
| `.schedstop` | Menghentikan scheduler tertentu atau semua | `plugins/owner/stopschedule.js` |
| `.schedulebroadcast` | Jadwalkan broadcast ke semua grup/user di tanggal & jam tertentu | `plugins/owner/schedulebroadcast.js` |
| `.schedulerstatus` | Melihat status semua scheduler bot | `plugins/owner/cekschedule.js` |
| `.scraper` | Buat scraper Axios otomatis dari website (AI + uji coba) | `plugins/owner/scraper.js` |
| `.searchplugin` | Cari dan tampilkan info plugin | `plugins/owner/searchplugin.js` |
| `.self` |  | `plugins/owner/mode.js` |
| `.self2` | Mengaktifkan mode self (hanya owner & bot yang bisa akses) | `plugins/owner/d-self.js` |
| `.selfadmin` | Hanya admin grup yang bisa akses command bot | `plugins/owner/onlyadmin.js` |
| `.selfmode` | Mengaktifkan mode self (hanya owner & bot yang bisa akses) | `plugins/owner/d-self.js` |
| `.send` | Fitur send <nomor>\|<pesan> | `plugins/owner/send.js` |
| `.sendasset` | Asset browser & sender — lihat/kirim aset dari URL di config.assets | `plugins/owner/sendasset.js` |
| `.sendassets` | Asset browser & sender — lihat/kirim aset dari URL di config.assets | `plugins/owner/sendasset.js` |
| `.sendpreset` | Upload preset ke channel | `plugins/owner/uppreset.js` |
| `.sendvn` | Fitur send <nomor>\|<pesan> | `plugins/owner/send.js` |
| `.set` | Aktif/nonaktifkan AutoAI Bell berbasis Termai/XTerm | `plugins/owner/setbell.js` |
| `.setallmenu` | Mengatur variant tampilan allmenu | `plugins/owner/setallmenu.js` |
| `.setam` | Tambah role Alight Motion (member/reseller/premium/partner/owner) | `plugins/owner/addam.js` |
| `.setapi` | Mengganti API di plugin tertentu | `plugins/owner/gantiapi.js` |
| `.setasset` | All-in-one tools untuk ganti asset secara interaktif | `plugins/owner/ganti-asset.js` |
| `.setaudio` | Imported from × - vanXone </> V4.6 | `plugins/owner/setaudio.js` |
| `.setaudioallmenu` | Mengatur gaya audio untuk All Menu | `plugins/owner/setaudioallmenu.js` |
| `.setaudioam` | Mengatur gaya audio untuk All Menu | `plugins/owner/setaudioallmenu.js` |
| `.setaudiomenu` | Toggle audio saat menampilkan menu | `plugins/owner/aktifaudiomenu.js` |
| `.setbackup` | Fitur backupdb | `plugins/owner/backupdb.js` |
| `.setbell` | Aktif/nonaktifkan AutoAI Bell berbasis Termai/XTerm | `plugins/owner/setbell.js` |
| `.setbgwelcome` | Ganti background welcome/goodbye/statsgc | `plugins/owner/setbgwelcome.js` |
| `.setbio` | Ganti bio/info WhatsApp bot | `plugins/owner/setbio.js` |
| `.setbutton` | Fitur setbutton [on\|off] | `plugins/owner/setbutton.js` |
| `.setcmd` | Perintah setcmd | `plugins/owner/cmd-set.js` |
| `.setcoin` | Set koin/exp user ke nilai tertentu langsung | `plugins/owner/setkoin.js` |
| `.setconfig` | Fitur setconfig | `plugins/owner/setconfig.js` |
| `.setcontext` | Mengatur variant context tampilan pesan game/rpg bot | `plugins/owner/setcontext.js` |
| `.setcookies` | Pasang cookies.txt (kirim/reply file) agar YouTube/Instagram tidak minta login | `plugins/owner/ytcookies.js` |
| `.setdefaultlimit` | Set default limit untuk user baru | `plugins/owner/setlimitdefault.js` |
| `.setdelay` | Mengatur delay respon bot (cooldown global) | `plugins/owner/setdelay.js` |
| `.setdelaybot` | Mengatur delay respon bot (cooldown global) | `plugins/owner/setdelay.js` |
| `.setdocmenu` | Fitur setmedia | `plugins/owner/setmedia.js` |
| `.setenergi` | Mengubah potongan energi banyak fitur sekaligus | `plugins/owner/capenergi-vanxone.js` |
| `.setexp` | Set koin/exp user ke nilai tertentu langsung | `plugins/owner/setkoin.js` |
| `.setfitur` | Fitur setfitur | `plugins/owner/setfitur.js` |
| `.setfree` | Mengecap banyak fitur sekaligus menjadi gratis | `plugins/owner/capfree-vanxone.js` |
| `.setgayaaudio` | Mengatur gaya pengiriman audio untuk .menu | `plugins/owner/menuaudiostyle.js` |
| `.setgcbackup` | Set ID grup tujuan .backup (config.idgc) langsung dari WhatsApp | `plugins/owner/setidgcbackup.js` |
| `.setgcinfojadibot` | Set ID grup info/notif jadibot (config.jadibotNotif.groupId) langsung dari WhatsApp | `plugins/owner/setidgcjadibot.js` |
| `.setgcjadibot` | Set ID grup info/notif jadibot (config.jadibotNotif.groupId) langsung dari WhatsApp | `plugins/owner/setidgcjadibot.js` |
| `.setgctarget` | Pilih grup tujuan jpm/swgc/bcgc (owner) | `plugins/broadcast/pilihgc.js` |
| `.setgetplugin` | Mengatur variant tampilan getplugin | `plugins/owner/setgetplugin.js` |
| `.setgoodbyetype` | Mengatur variant tampilan goodbye message | `plugins/owner/setgoodbyetype.js` |
| `.setgp` | Mengatur variant tampilan getplugin | `plugins/owner/setgetplugin.js` |
| `.setgreet` | Mengatur variant tampilan autogreet (pagi/malam) ke Channel | `plugins/owner/setgreettype.js` |
| `.setgreettype` | Mengatur variant tampilan autogreet (pagi/malam) ke Channel | `plugins/owner/setgreettype.js` |
| `.setidgc` | Set ID grup tujuan .backup (config.idgc) langsung dari WhatsApp | `plugins/owner/setidgcbackup.js` |
| `.setidgcbackup` | Set ID grup tujuan .backup (config.idgc) langsung dari WhatsApp | `plugins/owner/setidgcbackup.js` |
| `.setidgcinfo` | Set ID grup info/notif jadibot (config.jadibotNotif.groupId) langsung dari WhatsApp | `plugins/owner/setidgcjadibot.js` |
| `.setidgcinfobot` | Set ID grup info/notif jadibot (config.jadibotNotif.groupId) langsung dari WhatsApp | `plugins/owner/setidgcjadibot.js` |
| `.setidgcjadibot` | Set ID grup info/notif jadibot (config.jadibotNotif.groupId) langsung dari WhatsApp | `plugins/owner/setidgcjadibot.js` |
| `.setidsaluran` | Mengganti semua ID saluran di SC | `plugins/owner/gantiidsaluran.js` |
| `.setinfoplugin` | Mengatur variant tampilan notif info plugin (add/del). Gunakan #test untuk preview ke test channel. | `plugins/owner/setinfoplugin.js` |
| `.setjadibotplan` | Atur paket harga/durasi jadibot berbayar dan akses gratis manual | `plugins/owner/jadibotplan.js` |
| `.setjedabcgc` | Broadcast pesan ke semua grup dengan dukungan semua jenis media | `plugins/owner/bcgc.js` |
| `.setjedabcpc` | Atur jeda broadcast private chat | `plugins/owner/bcpcjeda.js` |
| `.setjpg` | Tambah gambar baru ke folder assets/images | `plugins/owner/addjpg.js` |
| `.setkoin` | Set koin/exp user ke nilai tertentu langsung | `plugins/owner/setkoin.js` |
| `.setlabel` | Fitur setlabel (dari vanXone-pack) | `plugins/owner/owner-setlabel.js` |
| `.setlimitdefault` | Set default limit untuk user baru | `plugins/owner/setlimitdefault.js` |
| `.setlinksaluran` | Mengganti semua link saluran di SC | `plugins/owner/gantilinlsaluran.js` |
| `.setmaintenance` | Mode maintenance — bot hanya respon owner, user lain dapat pesan custom | `plugins/owner/maintenance.js` |
| `.setmedia` | Fitur setmedia | `plugins/owner/setmedia.js` |
| `.setmenu` | Ganti tipe tampilan menu | `plugins/owner/setmenu.js` |
| `.setmenucat` | Mengatur variant tampilan menucat | `plugins/owner/setmenucat.js` |
| `.setmenuhsn` | Mengatur variant tampilan menuhsn | `plugins/owner/setmenuhsn.js` |
| `.setmode` | Mengatur mode bot (md/cpanel/store/pushkontak/all) | `plugins/owner/botmode.js` |
| `.setmp3` | Tambah file MP3/Audio ke folder assets/audio | `plugins/owner/addmp3.js` |
| `.setmp4` | Tambah video baru ke folder assets/video | `plugins/owner/addmp4.js` |
| `.setnamabot` | Ganti nama bot di config.js | `plugins/owner/ganti-namabot.js` |
| `.setnamadev` | Ganti nama developer di config.js | `plugins/owner/ganti-namadev.js` |
| `.setnamaowner` | Ganti nama owner (utama atau tambahan) | `plugins/owner/ganti-namaowner.js` |
| `.setnamebot` | Ganti nama bot di config.js | `plugins/owner/ganti-namabot.js` |
| `.setnamech` | Manajemen channel/newsletter tambahan dari Aqua | `plugins/owner/channel-tools.js` |
| `.setnamedev` | Ganti nama developer di config.js | `plugins/owner/ganti-namadev.js` |
| `.setnameowner` | Ganti nama owner (utama atau tambahan) | `plugins/owner/ganti-namaowner.js` |
| `.setowner` | Kelola owner bot (mode-aware) | `plugins/owner/addowner-vanxone.js` |
| `.setownername` | Ganti nama owner (utama atau tambahan) | `plugins/owner/ganti-namaowner.js` |
| `.setownertype` | Mengatur variant tampilan owner message | `plugins/owner/setownertype.js` |
| `.setpayment` | Atur teks custom untuk .payment dengan placeholder | `plugins/owner/custompayment.js` |
| `.setpaytext` | Atur teks custom untuk .payment dengan placeholder | `plugins/owner/custompayment.js` |
| `.setpp` | Ganti foto profil bot (kirim/reply gambar) | `plugins/owner/setppbot.js` |
| `.setppbot` | Ganti foto profil bot (kirim/reply gambar) | `plugins/owner/setppbot.js` |
| `.setppch` | Fitur setppch | `plugins/owner/setppch.js` |
| `.setppkosong` | Ganti gambar pp-kosong.jpg | `plugins/owner/ganti-pp-kosong.js` |
| `.setprefix` |  | `plugins/owner/prefix.js` |
| `.setprem` | Kelola premium users | `plugins/owner/addprem-vanxone.js` |
| `.setpremall` | Menambahkan semua member grup ke premium | `plugins/owner/addpremall.js` |
| `.setreply` | Mengatur variant tampilan reply | `plugins/owner/setreply.js` |
| `.setrole` | Set role user: creative (owner), survival (user biasa), spectator (diabaikan bot) | `plugins/owner/gamemode.js` |
| `.setsaran` | Fitur listsaran [status] | `plugins/owner/setsaran.js` |
| `.setsea` | Ganti gambar sea.jpg | `plugins/owner/ganti-sea.js` |
| `.setsimilarity` | Mengaktifkan/menonaktifkan fitur similarity (saran typo) | `plugins/owner/similarity.js` |
| `.setstatus` | Ganti bio/info WhatsApp bot | `plugins/owner/setbio.js` |
| `.setsurvival` | Nyalakan/matikan mode bertahan hidup (biaya energi, saldo, limit per fitur) | `plugins/owner/setsurvival.js` |
| `.setthumb` | Fitur setmedia | `plugins/owner/setmedia.js` |
| `.setthumbmenu` | Fitur setmedia | `plugins/owner/setmedia.js` |
| `.setthumbnail` | Fitur setthumbnail (dari vanXone-pack) | `plugins/owner/setThumbnail.js` |
| `.setthumbstore` | Fitur setmedia | `plugins/owner/setmedia.js` |
| `.setthumbutama` | Fitur setmedia | `plugins/owner/setmedia.js` |
| `.settiktokdl2` | Mengatur variant tampilan hasil download tiktok2 | `plugins/owner/settiktokdl2.js` |
| `.settq` | Mengatur tampilan tqto | `plugins/owner/settqto.js` |
| `.settqto` | Mengatur tampilan tqto | `plugins/owner/settqto.js` |
| `.settt2` | Mengatur variant tampilan hasil download tiktok2 | `plugins/owner/settiktokdl2.js` |
| `.setvanxone` | Ganti gambar × - vanXone </>.jpg (thumbnail menu) | `plugins/owner/ganti-vanxone-nimbus.js` |
| `.setvanxone2` | Ganti gambar vanxone2.jpg | `plugins/owner/ganti-vanxone2-nimbus.js` |
| `.setvanxone3` | Ganti gambar vanxone3.jpg | `plugins/owner/ganti-vanxone3-nimbus.js` |
| `.setvanxoneaudio` | Ganti audio × - vanXone </>.mp3 | `plugins/owner/ganti-vanxone-mp3-nimbus.js` |
| `.setvanxonedemote` | Ganti gambar vanxone-demote.jpg | `plugins/owner/ganti-vanxone-demote-nimbus.js` |
| `.setvanxonegames` | Ganti gambar vanxone-games.jpg (thumbnail games) | `plugins/owner/ganti-vanxone-games.js` |
| `.setvanxonegoodbye` | Ganti gambar vanxone-goodbye.jpg (thumbnail goodbye) | `plugins/owner/ganti-vanxone-goodbye.js` |
| `.setvanxonelarge` | Preset: Ganti gambar × - vanXone </>.jpg, serta vanxone-v7 hingga vanxone-v11.jpg sekaligus | `plugins/owner/ganti-vanxone-large-nimbus.js` |
| `.setvanxonelevelup` | Ganti gambar vanxone-levelup.jpg | `plugins/owner/ganti-vanxone-levelup-nimbus.js` |
| `.setvanxonemenu` | Ganti gambar × - vanXone </>.jpg (thumbnail menu) | `plugins/owner/gantivanxonemenujpg.js` |
| `.setvanxonepromote` | Ganti gambar vanxone-promote.jpg | `plugins/owner/ganti-vanxone-promote-nimbus.js` |
| `.setvanxonerpg` | Ganti gambar vanxone-rpg.jpg (thumbnail rpg) | `plugins/owner/ganti-vanxone-rpg.js` |
| `.setvanxonerules` | Ganti gambar vanxone-rules.jpg (thumbnail rules) | `plugins/owner/ganti-vanxone-rules.js` |
| `.setvanxonestore` | Ganti gambar vanxone-store.jpg (thumbnail store) | `plugins/owner/ganti-vanxone-store.js` |
| `.setvanxonev8` | Ganti gambar vanxone-v8.jpg (thumbnail welcome) | `plugins/owner/ganti-vanxone-v8-nimbus.js` |
| `.setvanxonevideo` | Ganti video × - vanXone </>.mp4 | `plugins/owner/ganti-vanxone-mp4-nimbus.js` |
| `.setvanxonewelcome` | Ganti gambar vanxone-welcome.jpg (thumbnail welcome) | `plugins/owner/ganti-vanxone-welcome.js` |
| `.setvanxonewinner` | Ganti gambar vanxone-winner.jpg (thumbnail game winner) | `plugins/owner/ganti-vanxone-winner-nimbus.js` |
| `.setversi` | Update versi bot di config.js | `plugins/owner/setversi.js` |
| `.setversion` | Update versi bot di config.js | `plugins/owner/setversi.js` |
| `.setvideomenu` | Fitur setmedia | `plugins/owner/setmedia.js` |
| `.setvip` | Tambah VIP ke user | `plugins/owner/addvip.js` |
| `.setvv` | Ganti nama perintah penyimpan view-once | `plugins/owner/setvvcmd.js` |
| `.setvvcmd` | Ganti nama perintah penyimpan view-once | `plugins/owner/setvvcmd.js` |
| `.setvx` | Ganti gambar vx.jpg (thumbnail menu) | `plugins/owner/ganti-vx.js` |
| `.setvx2` | Ganti gambar vx2.jpg | `plugins/owner/ganti-vx2.js` |
| `.setvx3` | Ganti gambar vx3.jpg | `plugins/owner/ganti-vx3.js` |
| `.setvxallmenu` | Ganti gambar vx-allmenu.jpg (thumbnail allmenu) | `plugins/owner/ganti-vx-allmenu.js` |
| `.setvxaudio` | Ganti audio vx.mp3 | `plugins/owner/ganti-vx-mp3.js` |
| `.setvxdemote` | Ganti gambar vx-demote.jpg | `plugins/owner/ganti-vx-demote.js` |
| `.setvxlarge` | Preset: Ganti gambar vx.jpg, serta vx-v7 hingga vx-v11.jpg sekaligus | `plugins/owner/ganti-vx-large.js` |
| `.setvxlevelup` | Ganti gambar vx-levelup.jpg | `plugins/owner/ganti-vx-levelup.js` |
| `.setvxotp` | Ganti gambar vx-otp.jpg | `plugins/owner/ganti-vx-otp.js` |
| `.setvxpromote` | Ganti gambar vx-promote.jpg | `plugins/owner/ganti-vx-promote.js` |
| `.setvxreplyv4` | Ganti video vx-reply-v4.mp4 | `plugins/owner/ganti-vx-reply-v4-mp4.js` |
| `.setvxv10` | Ganti gambar vx-v10.jpg | `plugins/owner/ganti-vx-v10.js` |
| `.setvxv11` | Ganti gambar vx-v11.jpg | `plugins/owner/ganti-vx-v11.js` |
| `.setvxv12` | Ganti gambar vx-v12.jpg | `plugins/owner/ganti-vx-v12.js` |
| `.setvxv13` | Ganti gambar vx-v13.jpg | `plugins/owner/ganti-vx-v13.js` |
| `.setvxv14` | Ganti gambar vx-v14.jpg | `plugins/owner/ganti-vx-v14.js` |
| `.setvxv16` | Ganti gambar vx-v16.jpg | `plugins/owner/ganti-vx-v16.js` |
| `.setvxv22` | Ganti gambar vx-v22.jpg | `plugins/owner/ganti-vx-v22.js` |
| `.setvxv7` | Ganti gambar vx-v7.jpg | `plugins/owner/ganti-vx-v7.js` |
| `.setvxv8` | Ganti gambar vx-v8.jpg (thumbnail welcome) | `plugins/owner/ganti-vx-v8.js` |
| `.setvxv9` | Ganti gambar vx-v9.jpg (thumbnail welcome) | `plugins/owner/ganti-vx-v9.js` |
| `.setvxvideo` | Ganti video vx.mp4 | `plugins/owner/ganti-vx-mp4.js` |
| `.setvxwinner` | Ganti gambar vx-winner.jpg (thumbnail game winner) | `plugins/owner/ganti-vx-winner.js` |
| `.setwelcometype` | Mengatur variant tampilan welcome message | `plugins/owner/setwelcometype.js` |
| `.setxp` | Set koin/exp user ke nilai tertentu langsung | `plugins/owner/setkoin.js` |
| `.sewa` | Fitur sewa | `plugins/owner/sewa-x.js` |
| `.sewaadd` | Tambah grup ke whitelist sewa + auto join | `plugins/owner/addsewa.js` |
| `.sewabot` | Toggle dan kelola sistem sewa bot | `plugins/owner/sewabot.js` |
| `.sewadel` | Hapus grup dari whitelist sewa | `plugins/owner/delsewa.js` |
| `.sewadetail` | Lihat detail satu grup sewa dan pilih aksi (renew/hapus) | `plugins/owner/detailsewa.js` |
| `.sewalist` | Lihat daftar grup yang terdaftar sewa | `plugins/owner/listsewa.js` |
| `.sewamode` | Fitur sewamode | `plugins/owner/sewamode.js` |
| `.sfp` | Fitur sfp (dari vanXone-pack) | `plugins/owner/owner-sfp.js` |
| `.sgp` | Mengatur variant tampilan getplugin | `plugins/owner/setgetplugin.js` |
| `.sharetoch` | Share ke channel tanpa watermark | `plugins/owner/sharetoch.js` |
| `.sharetosaluran` | Share ke channel tanpa watermark | `plugins/owner/sharetoch.js` |
| `.sharplight` | Aktif/nonaktifkan mode ringan sharp (permanen) | `plugins/owner/sharpmode.js` |
| `.sharpmode` | Aktif/nonaktifkan mode ringan sharp (permanen) | `plugins/owner/sharpmode.js` |
| `.sharpringan` | Aktif/nonaktifkan mode ringan sharp (permanen) | `plugins/owner/sharpmode.js` |
| `.showcode` | Menyimpan dan mengambil kode/catatan penting, bisa sama gambar (owner only) | `plugins/owner/snippet.js` |
| `.showjpg` | Ambil gambar dari folder assets/images | `plugins/owner/getjpg.js` |
| `.shufflereply` | Sistem Shuffle Reply Thumb (SRT) untuk reply random image interaktif | `plugins/owner/srt.js` |
| `.shufflereplythumb` | Sistem Shuffle Reply Thumb (SRT) untuk reply random image interaktif | `plugins/owner/srt.js` |
| `.shutdown` | Stop bot process | `plugins/owner/stop.js` |
| `.sim` | Mengaktifkan/menonaktifkan fitur similarity (saran typo) | `plugins/owner/similarity.js` |
| `.similarity` | Mengaktifkan/menonaktifkan fitur similarity (saran typo) | `plugins/owner/similarity.js` |
| `.simulasi` | Fitur simulate (dari vanXone-pack) | `plugins/owner/owner-simulate.js` |
| `.simulate` | Fitur simulate (dari vanXone-pack) | `plugins/owner/owner-simulate.js` |
| `.simulateplugin` | Simulasi eksekusi command tanpa efek samping (dry run) — buat ngetes plugin baru | `plugins/owner/testplugin.js` |
| `.sipv` | Mengatur variant tampilan notif info plugin (add/del). Gunakan #test untuk preview ke test channel. | `plugins/owner/setinfoplugin.js` |
| `.sistemdaftar` | Kelola sistem wajib daftar dan statistik pendaftaran | `plugins/owner/sistemdaftar.js` |
| `.sistemenergi` | Mengecek, menghidupkan, atau mematikan sistem energi secara global | `plugins/owner/sistemenergi.js` |
| `.sistemlimit` | Mengecek, menghidupkan, atau mematikan sistem energi secara global | `plugins/owner/sistemenergi.js` |
| `.sitagrup` | Sistem pengambilalihan grup (Kudeta) | `plugins/owner/sitagrup.js` |
| `.slken` | Sticker reaction numpuk N kali ke pesan yang di-reply | `plugins/owner/rcx.js` |
| `.snippet` | Menyimpan dan mengambil kode/catatan penting, bisa sama gambar (owner only) | `plugins/owner/snippet.js` |
| `.sp` | Manajemen plugin (tambah, hapus, ambil) + kirim kode plugin privat di grup via BPR | `plugins/owner/sp2.js` |
| `.sp2` | Manajemen plugin (tambah, hapus, ambil) + kirim kode plugin privat di grup via BPR | `plugins/owner/sp2.js` |
| `.spamlog` | Monitor user yang spam command secara global, dengan auto-warning & auto-mute sementara | `plugins/owner/ratelimitlog.js` |
| `.speedtest` | Test kecepatan upload egress server (tanpa lewat WA) | `plugins/owner/speedtest.js` |
| `.splugin` | Cari dan tampilkan info plugin | `plugins/owner/searchplugin.js` |
| `.spr` | Fitur spr <pesan> | `plugins/owner/spr.js` |
| `.spt` | Test kecepatan upload egress server (tanpa lewat WA) | `plugins/owner/speedtest.js` |
| `.srt` | Sistem Shuffle Reply Thumb (SRT) untuk reply random image interaktif | `plugins/owner/srt.js` |
| `.star` | Beri/hapus bintang pada pesan | `plugins/owner/star.js` |
| `.startschedule` | Memulai ulang scheduler tertentu atau semua | `plugins/owner/startschedule.js` |
| `.startscheduler` | Memulai ulang scheduler tertentu atau semua | `plugins/owner/startschedule.js` |
| `.statsclog` | Lihat, filter, dan kelola console.log dari file plugin | `plugins/owner/consolelog.js` |
| `.statusdb` | Fitur cekdb | `plugins/owner/cekdb.js` |
| `.statusgrup` | Posting Status Grup ke grup PILIHAN (owner) | `plugins/owner/swgc.js` |
| `.statusgrupv2` | Posting Status Grup ke grup PILIHAN (owner) | `plugins/owner/swgc.js` |
| `.statusowner` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.stealpp` | Ambil & pakai foto profil target sebagai PP bot | `plugins/owner/colongpp.js` |
| `.stickerpremium` | Mengubah sticker biasa menjadi sticker premium | `plugins/owner/sprem.js` |
| `.stop` | Stop bot process | `plugins/owner/stop.js` |
| `.stopalljadibot` | Hentikan semua jadibot yang aktif | `plugins/owner/stopalljadibot.js` |
| `.stopbcgc` | Broadcast pesan ke semua grup dengan dukungan semua jenis media | `plugins/owner/bcgc.js` |
| `.stopbcpc` | Hentikan broadcast private yang sedang berjalan | `plugins/owner/stopbcpc.js` |
| `.stopbroadcastgc` | Broadcast pesan ke semua grup dengan dukungan semua jenis media | `plugins/owner/bcgc.js` |
| `.stopbroadcastpc` | Hentikan broadcast private yang sedang berjalan | `plugins/owner/stopbcpc.js` |
| `.stopdandeletejadibot` | Stop dan hapus session jadibot user secara permanen | `plugins/owner/stopdandeletejadibot.js` |
| `.stophc` | Cek kesehatan bot dan atur auto report ke owner | `plugins/owner/healthcheck.js` |
| `.stopschedule` | Menghentikan scheduler tertentu atau semua | `plugins/owner/stopschedule.js` |
| `.stopscheduler` | Menghentikan scheduler tertentu atau semua | `plugins/owner/stopschedule.js` |
| `.stopsemuajadibot` | Hentikan semua jadibot yang aktif | `plugins/owner/stopalljadibot.js` |
| `.struktur` | Tampilkan & kelola struktur folder bot | `plugins/owner/map.js` |
| `.survival-mode` | Nyalakan/matikan mode bertahan hidup (biaya energi, saldo, limit per fitur) | `plugins/owner/setsurvival.js` |
| `.sv` | Menyimpan kontak dari grup menjadi file VCF | `plugins/owner/ov-savekontak.js` |
| `.svkontak` | Menyimpan kontak dari grup menjadi file VCF | `plugins/owner/ov-savekontak.js` |
| `.swgc` | Posting Status Grup ke grup PILIHAN (owner) | `plugins/owner/swgc.js` |
| `.swgcv2` | Posting Status Grup ke grup PILIHAN (owner) | `plugins/owner/swgc.js` |
| `.swgroup` | Posting Status Grup ke grup PILIHAN (owner) | `plugins/owner/swgc.js` |
| `.sysstats` | Dashboard lengkap: memory, temp cleaner, pruner, jadibot, database, dan cache | `plugins/owner/systemstats.js` |
| `.systemstats` | Dashboard lengkap: memory, temp cleaner, pruner, jadibot, database, dan cache | `plugins/owner/systemstats.js` |
| `.tambahdb` | Tambah file JSON baru ke database | `plugins/owner/addfiledb.js` |
| `.tambahenergi` | Tambah energi user | `plugins/owner/addenergi.js` |
| `.tambahexp` | Tambah exp user (max 9 Miliar) | `plugins/owner/addexp.js` |
| `.tambahgacha` | Tambah karakter ke database gacha darling | `plugins/owner/addgacha.js` |
| `.tambahjpg` | Tambah gambar baru ke folder assets/images | `plugins/owner/addjpg.js` |
| `.tambahkoin` | Tambah koin user (max 9 Triliun) | `plugins/owner/addkoin.js` |
| `.tambahl` | Fitur tambahl (dari vanXone-pack) | `plugins/owner/owner-addlimit.js` |
| `.tambahlevel` | Tambah level user (via exp) | `plugins/owner/addlevel.js` |
| `.tambahlimit` | Fitur tambahl (dari vanXone-pack) | `plugins/owner/owner-addlimit.js` |
| `.tambahmedia` | Tambah/ganti aset (URL) di config.assets lewat reply/kirim media atau link | `plugins/owner/addmedia.js` |
| `.tambahmp3` | Tambah file MP3/Audio ke folder assets/audio | `plugins/owner/addmp3.js` |
| `.tambahmp4` | Tambah video baru ke folder assets/video | `plugins/owner/addmp4.js` |
| `.tambahp` | Fitur addp (dari vanXone-pack) | `plugins/owner/owner-premium.js` |
| `.tambahprem` | Premium sementara: premhari, cekprem, premtrial, premdaily, listpremhari | `plugins/owner/prem-extra.js` |
| `.tambahscraper` | Menambahkan scraper baru ke src/scraper/ (Owner only) | `plugins/owner/addscraper.js` |
| `.tambahsewa` | Tambah grup ke whitelist sewa + auto join | `plugins/owner/addsewa.js` |
| `.targetgc` | Pilih grup tujuan jpm/swgc/bcgc (owner) | `plugins/broadcast/pilihgc.js` |
| `.templateplugin` | Generate plugin template (Owner Only) | `plugins/owner/templateplugin.js` |
| `.tesdownload` | Uji tiap mesin download untuk satu link YouTube / TikTok / Instagram (diagnosis) | `plugins/owner/ytdebug.js` |
| `.test` | Test Poll Menu Interaktif | `plugins/owner/test.js` |
| `.testall` | 🧪 Test semua fitur MessageBuilder.js | `plugins/owner/testall.js` |
| `.testbuilder` | 🧪 Test semua fitur MessageBuilder.js | `plugins/owner/testall.js` |
| `.testplugin` | Simulasi eksekusi command tanpa efek samping (dry run) — buat ngetes plugin baru | `plugins/owner/testplugin.js` |
| `.testspeed` | Test kecepatan upload egress server (tanpa lewat WA) | `plugins/owner/speedtest.js` |
| `.tev` | Reply kode plugin (ESM/CJS), auto-convert ke bentuk eval-able lalu langsung dijalanin persis seperti .ev | `plugins/owner/toeval.js` |
| `.tglenergy` | ⚡ Atur apakah user butuh energi atau gratisan! | `plugins/owner/toggleenergi.js` |
| `.tinker` | Tandain/lepas plugin sebagai  | `plugins/owner/otakatik.js` |
| `.toeval` | Reply kode plugin (ESM/CJS), auto-convert ke bentuk eval-able lalu langsung dijalanin persis seperti .ev | `plugins/owner/toeval.js` |
| `.toggle-energi` | ⚡ Atur apakah user butuh energi atau gratisan! | `plugins/owner/toggleenergi.js` |
| `.toggleaudiomenu` | Toggle audio saat menampilkan menu | `plugins/owner/aktifaudiomenu.js` |
| `.togglereg` | Kelola sistem wajib daftar dan statistik pendaftaran | `plugins/owner/sistemdaftar.js` |
| `.tolaksewa` | Fitur tolaksewa | `plugins/owner/tolaksewa.js` |
| `.toswgc` | Posting Status Grup ke grup PILIHAN (owner) | `plugins/owner/swgc.js` |
| `.tovnsaluran` | Upload audio ke saluran (channel) WhatsApp | `plugins/owner/upaudioch.js` |
| `.tplplugin` | Generate plugin template (Owner Only) | `plugins/owner/templateplugin.js` |
| `.tqtoset` | Mengatur tampilan tqto | `plugins/owner/settqto.js` |
| `.treemap` | Tampilkan & kelola struktur folder bot | `plugins/owner/map.js` |
| `.tt2variant` | Mengatur variant tampilan hasil download tiktok2 | `plugins/owner/settiktokdl2.js` |
| `.ubah` |  | `plugins/owner/ubah.js` |
| `.uch` | Upload gambar, audio, video, atau teks ke saluran | `plugins/owner/upch.js` |
| `.unam` | Hapus role AM (jadi free) | `plugins/owner/delam.js` |
| `.unban` | Ban/unban user dari bot (ban, unban, banlist) | `plugins/owner/ban.js` |
| `.unbanchat` | Kontrol owner: banchat, resetlimit, anticall, autoread, autotyping, grepplugin, kirimpc, getdb, cleartmp | `plugins/owner/owner-extra.js` |
| `.unbanuser` | Perintah unbanuser | `plugins/owner/owner-unbanuser.js` |
| `.unblacklistgc` | Blacklist grup tertentu dari menggunakan bot | `plugins/owner/blacklistgc.js` |
| `.unblgc` | Blacklist grup tertentu dari menggunakan bot | `plugins/owner/blacklistgc.js` |
| `.unblock` | Blokir/buka blokir nomor di WhatsApp | `plugins/owner/block.js` |
| `.unblockall` | Block semua member di semua grup yang diikuti bot | `plugins/owner/blockallmember.js` |
| `.unblockallmember` | Block semua member di semua grup yang diikuti bot | `plugins/owner/blockallmember.js` |
| `.unfollowch` | Manajemen channel/newsletter tambahan dari Aqua | `plugins/owner/channel-tools.js` |
| `.unli` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.unlimit` | ⚡ Atur apakah user butuh energi atau gratisan! | `plugins/owner/toggleenergi.js` |
| `.unlimited` | Fitur pannel (dari vanXone-pack) | `plugins/owner/cpanel.js` |
| `.unlockcmd` | Perintah unlockcmd | `plugins/owner/cmd-lock.js` |
| `.unmute` |  | `plugins/owner/mute.js` |
| `.unwhitelistgc` | Mode whitelist — bot hanya aktif di grup yang didaftarkan | `plugins/owner/whitelistgc.js` |
| `.unwlgc` | Mode whitelist — bot hanya aktif di grup yang didaftarkan | `plugins/owner/whitelistgc.js` |
| `.upaudioch` | Upload audio ke saluran (channel) WhatsApp | `plugins/owner/upaudioch.js` |
| `.upaudiosaluran` | Upload audio ke saluran (channel) WhatsApp | `plugins/owner/upaudioch.js` |
| `.updatebot` | Update script otomatis dari GitHub dengan backup data penting | `plugins/owner/updatescript.js` |
| `.updatefile` | Ganti file apapun di server via path | `plugins/owner/gantifile.js` |
| `.updateplugin` | Ganti code plugin yang sudah ada | `plugins/owner/ganticode.js` |
| `.updatesc` | Update script otomatis dari GitHub dengan backup data penting | `plugins/owner/updatescript.js` |
| `.updatescraper` | Ganti code scraper yang sudah ada di src/scraper | `plugins/owner/gantiscraper.js` |
| `.updatescript` | Update script otomatis dari GitHub dengan backup data penting | `plugins/owner/updatescript.js` |
| `.updateversion` | Update versi bot di config.js | `plugins/owner/setversi.js` |
| `.uploadaudioch` | Upload audio ke saluran (channel) WhatsApp | `plugins/owner/upaudioch.js` |
| `.uploadch` | Upload gambar, audio, video, atau teks ke saluran | `plugins/owner/upch.js` |
| `.uploadmedia` | Tambah/ganti aset (URL) di config.assets lewat reply/kirim media atau link | `plugins/owner/addmedia.js` |
| `.uploadpreset` | Upload preset ke channel | `plugins/owner/uppreset.js` |
| `.uploadsaluran` | Upload gambar, audio, video, atau teks ke saluran | `plugins/owner/upch.js` |
| `.uppreset` | Upload preset ke channel | `plugins/owner/uppreset.js` |
| `.vanxone-large` | Preset: Ganti gambar × - vanXone </>.jpg, serta vanxone-v7 hingga vanxone-v11.jpg sekaligus | `plugins/owner/ganti-vanxone-large-nimbus.js` |
| `.vanxone-otp` | Layanan OTP × - vanXone </> dengan API dan key yang dipindahkan ke config × - vanXone </> | `plugins/owner/otp.js` |
| `.vardump` | Inspect nilai variabel atau path database object (Owner Only) | `plugins/owner/vardump.js` |
| `.vd` | Inspect nilai variabel atau path database object (Owner Only) | `plugins/owner/vardump.js` |
| `.viplist` | Lihat daftar semua VIP aktif | `plugins/owner/listvip.js` |
| `.vncmd` | Aktifkan command via voice note | `plugins/owner/cmdvn.js` |
| `.voicecommand` | Aktifkan command via voice note | `plugins/owner/cmdvn.js` |
| `.voown` | Membuka pesan 1x lihat dan mengirim ke PM owner | `plugins/owner/openvoown.js` |
| `.vvcommand` | Ganti nama perintah penyimpan view-once | `plugins/owner/setvvcmd.js` |
| `.vx-large` | Preset: Ganti gambar vx.jpg, serta vx-v7 hingga vx-v11.jpg sekaligus | `plugins/owner/ganti-vx-large.js` |
| `.wajibdaftar` | Kelola sistem wajib daftar dan statistik pendaftaran | `plugins/owner/sistemdaftar.js` |
| `.wcall` | Aktifkan/nonaktifkan welcome di semua grup | `plugins/owner/welcomeall.js` |
| `.welcomeall` | Aktifkan/nonaktifkan welcome di semua grup | `plugins/owner/welcomeall.js` |
| `.welcomestyle` | Mengatur variant tampilan welcome message | `plugins/owner/setwelcometype.js` |
| `.welcometype` | Mengatur variant tampilan welcome message | `plugins/owner/setwelcometype.js` |
| `.welcomevariant` | Mengatur variant tampilan welcome message | `plugins/owner/setwelcometype.js` |
| `.whitelistgc` | Mode whitelist — bot hanya aktif di grup yang didaftarkan | `plugins/owner/whitelistgc.js` |
| `.whitelistmode` | Mode whitelist — bot hanya aktif di grup yang didaftarkan | `plugins/owner/whitelistgc.js` |
| `.wip` | Tandain/lepas plugin sebagai  | `plugins/owner/otakatik.js` |
| `.wipedata` | Reset semua data database ke default | `plugins/owner/hapusdata.js` |
| `.wipedb` | Reset semua data database | `plugins/owner/resetdb.js` |
| `.wlchannel` | Daftarkan saluran (channel) tertentu supaya bot bisa dipakai di situ walau mode onlygc aktif, plus opsi owner-only per saluran | `plugins/owner/savebotch.js` |
| `.wlgc` | Mode whitelist — bot hanya aktif di grup yang didaftarkan | `plugins/owner/whitelistgc.js` |
| `.ytcookies` | Pasang cookies.txt (kirim/reply file) agar YouTube/Instagram tidak minta login | `plugins/owner/ytcookies.js` |
| `.ytdebug` | Uji tiap mesin download untuk satu link YouTube / TikTok / Instagram (diagnosis) | `plugins/owner/ytdebug.js` |
| `.ytdlp` | Status / pasang / update downloader yt-dlp | `plugins/owner/ytdlp.js` |

### ai — 216 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.3d` | Ubah foto menjadi gaya 3D render | `plugins/ai/o-to3d.js` |
| `.3dfy` | Ubah foto menjadi gaya 3D render | `plugins/ai/o-to3d.js` |
| `.a2ui` | Bikin kartu interaktif (a2ui widget) otomatis pakai Gemini AI dari deskripsi singkat | `plugins/ai/aicard.js` |
| `.actionfigure3` | Ubah foto menjadi action figure/figurine koleksi | `plugins/ai/o-tofigurine.js` |
| `.addai` | Fitur addai | `plugins/ai/add-ai.js` |
| `.addhijab` | Tambahkan hijab ke gambar | `plugins/ai/o-tohijab.js` |
| `.ai-leaderboard` | Lihat leaderboard AI model terbaik dari LMArena | `plugins/ai/ai-leaderboard.js` |
| `.ai-rewriter` | Tulis ulang teks dengan tone tertentu | `plugins/ai/ai-rewriter.js` |
| `.ai2` | Fitur chatai | `plugins/ai/chatai.js` |
| `.aianimegen` | Generate AI anime art dari prompt | `plugins/ai/anime-gen.js` |
| `.aiarta` | Membuat gambar AI menggunakan Arta AI Generator | `plugins/ai/artaai.js` |
| `.aiboard` | Lihat leaderboard AI model terbaik dari LMArena | `plugins/ai/ai-leaderboard.js` |
| `.aicard` | Bikin kartu interaktif (a2ui widget) otomatis pakai Gemini AI dari deskripsi singkat | `plugins/ai/aicard.js` |
| `.aichat` | Fitur autoai on/off | `plugins/ai/termai-autoai.js` |
| `.aicheck` | Fitur turnitin | `plugins/ai/turnitin.js` |
| `.aicover` | Fitur aicover <model> [pitch] | `plugins/ai/aicover.js` |
| `.aiedit` | Fitur aiedit <prompt> | `plugins/ai/aiedit.js` |
| `.aifilter` | AI image filter dan perubahan ekspresi wajah, diadaptasi dari CANTARELLA | `plugins/ai/aifilter.js` |
| `.aihtml` | Fitur aijavascript <prompt> | `plugins/ai/aijavascript.js` |
| `.aihumanize` | Ubah teks AI-generated jadi lebih natural (Humanized) | `plugins/ai/humanizer.js` |
| `.aiimage18` | Generate AI image (NSFW - 18+) | `plugins/ai/ainsfw.js` |
| `.aijavascript` | Fitur aijavascript <prompt> | `plugins/ai/aijavascript.js` |
| `.aijs` | Fitur aijavascript <prompt> | `plugins/ai/aijavascript.js` |
| `.ailb` | Lihat leaderboard AI model terbaik dari LMArena | `plugins/ai/ai-leaderboard.js` |
| `.aileaderboard` | Lihat leaderboard AI model terbaik dari LMArena | `plugins/ai/ai-leaderboard.js` |
| `.ailogo` | Membuat logo menggunakan AI dari teks (prompt) | `plugins/ai/o-sologo.js` |
| `.aimusic` | Fitur sunomusic | `plugins/ai/sunomusic.js` |
| `.ainsfw` | Generate AI image (NSFW - 18+) | `plugins/ai/ainsfw.js` |
| `.aiportfolio` | Bikin kartu interaktif (a2ui widget) otomatis pakai Gemini AI dari deskripsi singkat | `plugins/ai/aicard.js` |
| `.aipro` | AI Chat + Vision (Claude-Pro) | `plugins/ai/claudepro.js` |
| `.aireal` | Fitur airealtime <pertanyaan> | `plugins/ai/airealtime.js` |
| `.airealt` | Fitur airealtime <pertanyaan> | `plugins/ai/airealtime.js` |
| `.airealtime` | Fitur airealtime <pertanyaan> | `plugins/ai/airealtime.js` |
| `.airewriter` | Tulis ulang teks dengan tone tertentu | `plugins/ai/ai-rewriter.js` |
| `.aisora` | Fitur soravideo | `plugins/ai/soravideo.js` |
| `.aitts` | Fitur aitts | `plugins/ai/text2speech.js` |
| `.aivideo` | Generate AI video dari prompt atau gambar | `plugins/ai/aivideo.js` |
| `.aivn` | Ngobrol sama × - vanXone </>, jawabannya dalam bentuk voice note berbahasa Jepang. Wajib pilih gaya bicara -1 (idol ceria) atau -2 (sisi asli Ai, tenang & dingin). Tambah  | `plugins/ai/vanxoneaivn.js` |
| `.aivoice` | Fitur voiceclone | `plugins/ai/voiceclone.js` |
| `.aiw3` | Fitur aiw3 | `plugins/ai/aiw3.js` |
| `.albino` | Ubah gambar ke style Albino | `plugins/ai/toalbino.js` |
| `.albinostyle` | Ubah gambar ke style Albino | `plugins/ai/toalbino.js` |
| `.anime` | Ubah foto menjadi gaya anime/Ghibli Studio | `plugins/ai/o-toanime.js` |
| `.anime-gen` | Generate AI anime art dari prompt | `plugins/ai/anime-gen.js` |
| `.animediff` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.animefy` | Ubah foto menjadi gaya anime/Ghibli Studio | `plugins/ai/o-toanime.js` |
| `.animegen` | Generate AI anime art dari prompt | `plugins/ai/anime-gen.js` |
| `.arta` | Membuat gambar AI menggunakan Arta AI Generator | `plugins/ai/artaai.js` |
| `.artagen` | Membuat gambar AI menggunakan Arta AI Generator | `plugins/ai/artaai.js` |
| `.artai` | Membuat gambar AI menggunakan Arta AI Generator | `plugins/ai/artaai.js` |
| `.autoai` | Fitur autoai on/off | `plugins/ai/termai-autoai.js` |
| `.avatar` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.backgroundpantai` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.bananaedit` | Edit gambar dengan AI menggunakan prompt | `plugins/ai/o-vanxonebanana.js` |
| `.bananaedit2` | Buat gambar dengan AI menggunakan prompt | `plugins/ai/o-vanxonebanana2.js` |
| `.bandai3` | Ubah foto menjadi action figure/figurine koleksi | `plugins/ai/o-tofigurine.js` |
| `.bard` | Fitur gemini <pesan> | `plugins/ai/gemini.js` |
| `.bardai` | Fitur gpt3 <pertanyaan> | `plugins/ai/termai-chat.js` |
| `.bbox` | Blackbox AI dari × - vanXone </>, dipasang sebagai plugin native × - vanXone </> | `plugins/ai/blackbox.js` |
| `.beautyplus` | Fitur beautyplus | `plugins/ai/beautyplus.js` |
| `.bhagavadgita` | Chat dengan Gita GPT (Bhagavad Gita AI) | `plugins/ai/gita.js` |
| `.bikinlagu` | Membuat musik atau lagu menggunakan AI dari teks (prompt) | `plugins/ai/musicmaker.js` |
| `.bikinlogo` | Membuat logo menggunakan AI dari teks (prompt) | `plugins/ai/o-sologo.js` |
| `.bimg2img` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.bingcreate` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.bingedit` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.bingimg` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.biruin` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.birukan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.black` | Ubah gambar ke skin tone lebih gelap | `plugins/ai/o-toblack.js` |
| `.blackbox` | Blackbox AI dari × - vanXone </>, dipasang sebagai plugin native × - vanXone </> | `plugins/ai/blackbox.js` |
| `.blackboxai` | Fitur blackbox <pertanyaan> | `plugins/ai/blackbox-x.js` |
| `.bocchi` | Imported from × - vanXone </> V4.6 | `plugins/ai/bocchi.js` |
| `.bocchiai` | Imported from × - vanXone </> V4.6 | `plugins/ai/bocchi.js` |
| `.bota` | Fitur bota <pesan> | `plugins/ai/bota.js` |
| `.buatlagu` | Fitur sunomusic | `plugins/ai/sunomusic.js` |
| `.cai` | Cari karakter AI dan jadikan sebagai Auto AI di chat ini | `plugins/ai/characterai.js` |
| `.cardai` | Bikin kartu interaktif (a2ui widget) otomatis pakai Gemini AI dari deskripsi singkat | `plugins/ai/aicard.js` |
| `.cartoon` | Ubah foto menjadi gaya kartun | `plugins/ai/o-tocartoon.js` |
| `.cartoonify` | Ubah foto menjadi gaya kartun | `plugins/ai/o-tocartoon.js` |
| `.cekai` | Fitur turnitin | `plugins/ai/turnitin.js` |
| `.cekaiteki` | Fitur contentdetect | `plugins/ai/contentdetect.js` |
| `.cgot` | Chat AI via ChatGot (multi model) | `plugins/ai/chatgot.js` |
| `.character-ai` | Cari karakter AI dan jadikan sebagai Auto AI di chat ini | `plugins/ai/characterai.js` |
| `.charai` | Cari karakter AI dan jadikan sebagai Auto AI di chat ini | `plugins/ai/characterai.js` |
| `.chatai` | Fitur chatai | `plugins/ai/chatai.js` |
| `.chatcompletion` | Fitur chatcompletion | `plugins/ai/chatcompletion.js` |
| `.chatgot` | Chat AI via ChatGot (multi model) | `plugins/ai/chatgot.js` |
| `.chatgpt` | Fitur chatgpt <pesan> | `plugins/ai/chatgpt.js` |
| `.chatmistral` | AI Chat using Mistral AI | `plugins/ai/mistralai.js` |
| `.chatsmith` | AI Chat menggunakan Chat Smith (GPT-4o Mini) | `plugins/ai/smith.js` |
| `.chatsmithai` | AI Chat menggunakan Chat Smith (GPT-4o Mini) | `plugins/ai/smith.js` |
| `.chatunlimited` | Fitur unlimitedai | `plugins/ai/unlimitedai.js` |
| `.chatvision-v2` | Fitur chatvision-v2 | `plugins/ai/chatvision-v2.js` |
| `.chatvisionv2` | Fitur chatvision-v2 | `plugins/ai/chatvision-v2.js` |
| `.chatx` | Fitur chatx | `plugins/ai/chatx.js` |
| `.chibi` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.chibistyle` | Ubah gambar ke style Chibi | `plugins/ai/o-tochibi.js` |
| `.chiku` | Chat dengan Claude Haiku 4.5 via OverChat | `plugins/ai/claudehaiku.js` |
| `.claude` | Fitur claudeai <pertanyaan> | `plugins/ai/claude.js` |
| `.claude-45` | Model AI tambahan yang dipindahkan dari Aqua | `plugins/ai/ai-models.js` |
| `.claudeai` | Fitur claudeai <pertanyaan> | `plugins/ai/claude.js` |
| `.claudehaiku` | Chat dengan Claude Haiku 4.5 via OverChat | `plugins/ai/claudehaiku.js` |
| `.claudepro` | AI Chat + Vision (Claude-Pro) | `plugins/ai/claudepro.js` |
| `.clay` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.clayfilter` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.clayfilters` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.cldpro` | AI Chat + Vision (Claude-Pro) | `plugins/ai/claudepro.js` |
| `.clearsesichat` | Fitur autoai on/off | `plugins/ai/termai-autoai.js` |
| `.clonevoice` | Fitur voiceclone | `plugins/ai/voiceclone.js` |
| `.colorize` | Warnai foto hitam-putih jadi berwarna pakai AI | `plugins/ai/colorize.js` |
| `.compressimage` | Fitur iloveimg | `plugins/ai/iloveimg.js` |
| `.contentdetect` | Fitur contentdetect | `plugins/ai/contentdetect.js` |
| `.copilot` | Imported from × - vanXone </> V4.6 | `plugins/ai/copilot.js` |
| `.cover` | Fitur aicover <model> [pitch] | `plugins/ai/aicover.js` |
| `.covermiku` | Fitur aicover <model> [pitch] | `plugins/ai/aicover.js` |
| `.covermodels` | Fitur aicover <model> [pitch] | `plugins/ai/aicover.js` |
| `.coverpatrick` | Fitur aicover <model> [pitch] | `plugins/ai/aicover.js` |
| `.covervillager` | Fitur aicover <model> [pitch] | `plugins/ai/aicover.js` |
| `.cyberpunk` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.cyborg` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.dalle3` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.deep-ai` | Fitur deepai <teks> | `plugins/ai/deepai.js` |
| `.deepai` | Fitur deepai <teks> | `plugins/ai/deepai.js` |
| `.deepseek` | Chat dengan DeepSeek V4 (thinking/reasoning) | `plugins/ai/deepseek.js` |
| `.deepseek-pro` | Model AI tambahan yang dipindahkan dari Aqua | `plugins/ai/ai-models.js` |
| `.deepseek-r1` | Fitur gpt3 <pertanyaan> | `plugins/ai/termai-chat.js` |
| `.deepthink` | Chat dengan DeepSeek V4 (thinking/reasoning) | `plugins/ai/deepseek.js` |
| `.delai` | Fitur addai | `plugins/ai/add-ai.js` |
| `.detectai` | Fitur contentdetect | `plugins/ai/contentdetect.js` |
| `.dipantai` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.dipasteai` | Chat dengan AI dari dipastebin.web.id (mendukung session per-user) | `plugins/ai/dpsteai.js` |
| `.dola` | Fitur dola <pertanyaan> | `plugins/ai/dola.js` |
| `.dolaai` | Fitur dola <pertanyaan> | `plugins/ai/dola.js` |
| `.dolphin` | Chat dengan Dolphin AI (24B Model) | `plugins/ai/dolphin.js` |
| `.dolphinai` | Chat dengan Dolphin AI (24B Model) | `plugins/ai/dolphin.js` |
| `.dphn` | Chat dengan Dolphin AI (24B Model) | `plugins/ai/dolphin.js` |
| `.dpste` | Chat dengan AI dari dipastebin.web.id (mendukung session per-user) | `plugins/ai/dpsteai.js` |
| `.dpsteai` | Chat dengan AI dari dipastebin.web.id (mendukung session per-user) | `plugins/ai/dpsteai.js` |
| `.ds` | Chat dengan DeepSeek V4 (thinking/reasoning) | `plugins/ai/deepseek.js` |
| `.dsv4` | Chat dengan DeepSeek V4 (thinking/reasoning) | `plugins/ai/deepseek.js` |
| `.edit` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.editimagegpt` | Fitur editimagegpt | `plugins/ai/editimagegpt.js` |
| `.editimagev2` | Fitur editimagev2 | `plugins/ai/editimagev2.js` |
| `.editimagev3` | Fitur editimagev3 | `plugins/ai/editimagev3.js` |
| `.editimagev4` | Fitur editimagev4 | `plugins/ai/editimagev4.js` |
| `.editimagev5` | Fitur editimagev5 | `plugins/ai/editimagev5.js` |
| `.elainaai` | Imported from × - vanXone </> V4.6 | `plugins/ai/elaina.js` |
| `.eleven` | Fitur elevenlabs <teks> | `plugins/ai/termai-elevenlabs.js` |
| `.elevenlabs` | Fitur elevenlabs <teks> | `plugins/ai/termai-elevenlabs.js` |
| `.emaskan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.emotebatu` | Ubah gambar ke emote batu 🗿 | `plugins/ai/o-toemotebatu.js` |
| `.enlarge` | Fitur toanime | `plugins/ai/termai-filters.js` |
| `.enlarger` | Fitur toanime | `plugins/ai/termai-filters.js` |
| `.epsilon` | Fitur epsilon <topik> | `plugins/ai/epsilon.js` |
| `.epsilonai` | Fitur epsilon <topik> | `plugins/ai/epsilon.js` |
| `.faceswap` | Tukar wajah dari 2 gambar | `plugins/ai/faceswap.js` |
| `.feelbetter` | Chat dengan FeelBetterBot — AI yang siap mendengarkan tanpa menghakimi | `plugins/ai/feelbetter.js` |
| `.feelbetterbot` | Chat dengan FeelBetterBot — AI yang siap mendengarkan tanpa menghakimi | `plugins/ai/feelbetter.js` |
| `.felo` | Fitur felo <pertanyaan> | `plugins/ai/felo.js` |
| `.feloai` | Fitur felo <pertanyaan> | `plugins/ai/felo.js` |
| `.figure` | Ubah gambar ke style Figure/Action | `plugins/ai/o-tofigure.js` |
| `.figurestyle` | Ubah gambar ke style Figure/Action | `plugins/ai/o-tofigure.js` |
| `.figurine3` | Ubah foto menjadi action figure/figurine koleksi | `plugins/ai/o-tofigurine.js` |
| `.filter` | Fitur toanime | `plugins/ai/termai-filters.js` |
| `.filter-reaction` | AI image filter dan perubahan ekspresi wajah, diadaptasi dari CANTARELLA | `plugins/ai/aifilter.js` |
| `.filterai` | AI image filter dan perubahan ekspresi wajah, diadaptasi dari CANTARELLA | `plugins/ai/aifilter.js` |
| `.filterbeauty` | Fitur beautyplus | `plugins/ai/beautyplus.js` |
| `.filterreaction` | AI image filter dan perubahan ekspresi wajah, diadaptasi dari CANTARELLA | `plugins/ai/aifilter.js` |
| `.filters` | Fitur toanime | `plugins/ai/termai-filters.js` |
| `.finding` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.fixcode` | Fitur fixcode | `plugins/ai/fixcode.js` |
| `.flux` | Buat gambar dari teks pakai Flux Klein 4B | `plugins/ai/o-txt2img2.js` |
| `.freevideo` | Generate AI video dari prompt atau gambar | `plugins/ai/aivideo.js` |
| `.fs` | Tukar wajah dari 2 gambar | `plugins/ai/faceswap.js` |
| `.furina` | Imported from × - vanXone </> V4.6 | `plugins/ai/furina.js` |
| `.gelapin` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.gelapkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.gemini` | Fitur gemini <pesan> | `plugins/ai/gemini.js` |
| `.genai-anime` | Generate AI anime art dari prompt | `plugins/ai/anime-gen.js` |
| `.genprompt` | Fitur promptgen <deskripsi> | `plugins/ai/promptgen.js` |
| `.genvideo` | Generate AI video dari prompt atau gambar | `plugins/ai/aivideo.js` |
| `.ghibli` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.ghiblistyle` | Ubah gambar ke style Ghibli | `plugins/ai/o-toghibli.js` |
| `.gita` | Chat dengan Gita GPT (Bhagavad Gita AI) | `plugins/ai/gita.js` |
| `.gitagpt` | Chat dengan Gita GPT (Bhagavad Gita AI) | `plugins/ai/gita.js` |
| `.glm` | Chat dengan GLM 4.6V | `plugins/ai/glm4.js` |
| `.glm-ai` | Fitur glm-ai | `plugins/ai/glm-ai.js` |
| `.glm4` | Chat dengan GLM 4.6V | `plugins/ai/glm4.js` |
| `.glm46v` | Chat dengan GLM 4.6V | `plugins/ai/glm4.js` |
| `.glm47` | Model AI tambahan yang dipindahkan dari Aqua | `plugins/ai/ai-models.js` |
| `.glmai` | Fitur glm-ai | `plugins/ai/glm-ai.js` |
| `.goldkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.googleans` | Fitur googleans | `plugins/ai/googleans.js` |
| `.gotai` | Chat AI via ChatGot (multi model) | `plugins/ai/chatgot.js` |
| `.gpt` | Fitur gpt3 <pertanyaan> | `plugins/ai/termai-chat.js` |
| `.gpt-oss2b` | Model AI tambahan yang dipindahkan dari Aqua | `plugins/ai/ai-models.js` |
| `.gpt3` | Fitur gpt3 <pertanyaan> | `plugins/ai/termai-chat.js` |
| `.gpt4` | Chat dengan GPT-4o | `plugins/ai/gpt4o.js` |
| `.gpt41` | Chat dengan GPT-4.1 Nano via OverChat | `plugins/ai/gpt5.js` |
| `.gpt4o` | Chat dengan GPT-4o | `plugins/ai/gpt4o.js` |
| `.gpt5` | Chat dengan GPT-4.1 Nano via OverChat | `plugins/ai/gpt5.js` |
| `.gpt5nano` | Chat dengan GPT-4.1 Nano via OverChat | `plugins/ai/gpt5.js` |
| `.gptedit` | Fitur editimagegpt | `plugins/ai/editimagegpt.js` |
| `.gpts` | Chat dengan AI menggunakan persona custom (Style Ai × - vanXone </> ✨) | `plugins/ai/gptprompt.js` |
| `.grok` | Fitur grok | `plugins/ai/grokai.js` |
| `.grokai` | Fitur grok | `plugins/ai/grokai.js` |
| `.haiku` | Chat dengan Claude Haiku 4.5 via OverChat | `plugins/ai/claudehaiku.js` |
| `.hapuswatermark` | Fitur unwatermark | `plugins/ai/unwatermark.js` |
| `.healing` | Chat dengan FeelBetterBot — AI yang siap mendengarkan tanpa menghakimi | `plugins/ai/feelbetter.js` |
| `.hijab` | Tambahkan hijab ke gambar | `plugins/ai/o-tohijab.js` |
| `.hijabpin` | Fitur hijabpin (reply gambar) | `plugins/ai/hijabpin.js` |
| `.hijabstyle` | Tambahkan hijab ke gambar | `plugins/ai/o-tohijab.js` |
| `.hijauin` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.hijaukan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.hitam` | Ubah gambar ke skin tone lebih gelap | `plugins/ai/o-toblack.js` |
| `.hitamkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.hulk` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.hulkkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.humanize` | Ubah teks AI-generated jadi lebih natural (Humanized) | `plugins/ai/humanizer.js` |
| `.humanizer` | Ubah teks AI-generated jadi lebih natural (Humanized) | `plugins/ai/humanizer.js` |
| `.hutao` | Imported from × - vanXone </> V4.6 | `plugins/ai/hutao.js` |
| `.hutaoai` | Imported from × - vanXone </> V4.6 | `plugins/ai/hutao.js` |
| `.i2v` | Fitur img2video | `plugins/ai/img2video.js` |
| `.i2v-v2` | Fitur img2video-v2 | `plugins/ai/img2video-v2.js` |
| `.i2vv2` | Fitur img2video-v2 | `plugins/ai/img2video-v2.js` |
| `.iloveimg` | Fitur iloveimg | `plugins/ai/iloveimg.js` |
| `.image2video` | Fitur img2video | `plugins/ai/img2video.js` |
| `.imageedit` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.img2bing` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.img2video` | Fitur img2video | `plugins/ai/img2video.js` |
| `.img2video-v2` | Fitur img2video-v2 | `plugins/ai/img2video-v2.js` |
| `.img2videov2` | Fitur img2video-v2 | `plugins/ai/img2video-v2.js` |
| `.imganim` | Fitur img2video | `plugins/ai/img2video.js` |
| `.imggen2` | Buat gambar dari teks pakai Flux Klein 4B | `plugins/ai/o-txt2img2.js` |
| `.imglarger` | Fitur toanime | `plugins/ai/termai-filters.js` |
| `.irengin` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.irengkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.ironman` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.islamai` | AI untuk bertanya tentang Islam dan Al-Quran | `plugins/ai/muslimai.js` |
| `.island` | Ubah foto menjadi suasana pulau tropis | `plugins/ai/o-toisland.js` |
| `.jadi-zombie` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.jadianime` | Fitur toanime | `plugins/ai/termai-filters.js` |
| `.jadibiru` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.jadifigur` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.jadihulk` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.jadinyata` | Fitur toanime | `plugins/ai/termai-filters.js` |
| `.jadipantai` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.japanese` | Ubah gambar ke style Japanese | `plugins/ai/o-tojapanese.js` |
| `.japanesestyle` | Ubah gambar ke style Japanese | `plugins/ai/o-tojapanese.js` |
| `.jokowi` | Chat dengan Pak Jokowi — Pria Solo | `plugins/ai/jokowi-ai.js` |
| `.jokowi-ai` | Chat dengan Pak Jokowi — Pria Solo | `plugins/ai/jokowi-ai.js` |
| `.jokowiai` | Chat dengan Pak Jokowi — Pria Solo | `plugins/ai/jokowi-ai.js` |
| `.kimi` | Imported from × - vanXone </> V4.6 | `plugins/ai/kimi.js` |
| `.kimi-v` | Analisis gambar memakai Kimi Vision | `plugins/ai/kimi-vision.js` |
| `.kimi-vision` | Analisis gambar memakai Kimi Vision | `plugins/ai/kimi-vision.js` |
| `.kimivision` | Analisis gambar memakai Kimi Vision | `plugins/ai/kimi-vision.js` |
| `.kita` | Imported from × - vanXone </> V4.6 | `plugins/ai/kita.js` |
| `.kitaikuyo` | Imported from × - vanXone </> V4.6 | `plugins/ai/kita.js` |
| `.kobo` | Chat dengan Kobo Kanaeru — VTuber Hololive ID | `plugins/ai/kobo-ai.js` |
| `.kobo-ai` | Chat dengan Kobo Kanaeru — VTuber Hololive ID | `plugins/ai/kobo-ai.js` |
| `.koboai` | Chat dengan Kobo Kanaeru — VTuber Hololive ID | `plugins/ai/kobo-ai.js` |
| `.kuningin` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.kuningkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.listcover` | Fitur aicover <model> [pitch] | `plugins/ai/aicover.js` |
| `.lmarena` | Lihat leaderboard AI model terbaik dari LMArena | `plugins/ai/ai-leaderboard.js` |
| `.luffy` | Chat dengan Monkey D. Luffy — Calon Raja Bajak Laut dari Topi Jerami! 🏴‍☠️ | `plugins/ai/luffy_ai.js` |
| `.luffyai` | Chat dengan Monkey D. Luffy — Calon Raja Bajak Laut dari Topi Jerami! 🏴‍☠️ | `plugins/ai/luffy_ai.js` |
| `.mahiru` | Imported from × - vanXone </> V4.6 | `plugins/ai/mahiru.js` |
| `.makima` | Imported from × - vanXone </> V4.6 | `plugins/ai/makima.js` |
| `.manga` | Ubah foto menjadi gaya manga Jepang | `plugins/ai/o-tomanga.js` |
| `.mangafy` | Ubah foto menjadi gaya manga Jepang | `plugins/ai/o-tomanga.js` |
| `.mangastyle` | Ubah foto menjadi gaya manga Jepang | `plugins/ai/o-tomanga.js` |
| `.manus` | Fitur manus | `plugins/ai/manus.js` |
| `.manusai` | Fitur manus | `plugins/ai/manus.js` |
| `.manusiaemas` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.manusiasilver` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.mateai` | Fitur mateai | `plugins/ai/mateai.js` |
| `.mathgpt` | AI untuk menyelesaikan soal matematika | `plugins/ai/matematika.js` |
| `.mathsolver` | AI untuk menyelesaikan soal matematika | `plugins/ai/matematika.js` |
| `.mecca` | Ubah background gambar ke Mekah | `plugins/ai/o-tomekah.js` |
| `.megu` | Imported from × - vanXone </> V4.6 | `plugins/ai/megumin.js` |
| `.meguminai` | Imported from × - vanXone </> V4.6 | `plugins/ai/megumin.js` |
| `.mekah` | Ubah background gambar ke Mekah | `plugins/ai/o-tomekah.js` |
| `.merahin` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.merahkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.meta-ai` | Model AI tambahan yang dipindahkan dari Aqua | `plugins/ai/ai-models.js` |
| `.mikasa` | Imported from × - vanXone </> V4.6 | `plugins/ai/mikasa.js` |
| `.mikuai` | Imported from × - vanXone </> V4.6 | `plugins/ai/miku.js` |
| `.mistral` | AI Chat using Mistral AI | `plugins/ai/mistralai.js` |
| `.mistralai` | AI Chat using Mistral AI | `plugins/ai/mistralai.js` |
| `.moai` | Ubah gambar ke emote batu 🗿 | `plugins/ai/o-toemotebatu.js` |
| `.monkeydluffy` | Chat dengan Monkey D. Luffy — Calon Raja Bajak Laut dari Topi Jerami! 🏴‍☠️ | `plugins/ai/luffy_ai.js` |
| `.mugiwara` | Chat dengan Monkey D. Luffy — Calon Raja Bajak Laut dari Topi Jerami! 🏴‍☠️ | `plugins/ai/luffy_ai.js` |
| `.musicmaker` | Membuat musik atau lagu menggunakan AI dari teks (prompt) | `plugins/ai/musicmaker.js` |
| `.muslimai` | AI untuk bertanya tentang Islam dan Al-Quran | `plugins/ai/muslimai.js` |
| `.nano` | Fitur nano <prompt> | `plugins/ai/nano.js` |
| `.nanobanana` | Fitur nano <prompt> | `plugins/ai/nano.js` |
| `.nanobanana2` | Fitur nanobanana2 | `plugins/ai/nanobanana2.js` |
| `.navikan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.nexagpt` | Fitur gpt4 <pertanyaan> | `plugins/ai/gpt4.js` |
| `.nijika` | Imported from × - vanXone </> V4.6 | `plugins/ai/nijika.js` |
| `.nijikaai` | Imported from × - vanXone </> V4.6 | `plugins/ai/nijika.js` |
| `.notrack` | Fitur notrack | `plugins/ai/notrack.js` |
| `.nova-ai` | Fitur nova-ai | `plugins/ai/nova-ai.js` |
| `.novaai` | Fitur nova-ai | `plugins/ai/nova-ai.js` |
| `.nsfwai` | Generate AI image (NSFW - 18+) | `plugins/ai/ainsfw.js` |
| `.oguri` | Imported from × - vanXone </> V4.6 | `plugins/ai/oguricap.js` |
| `.oguricap` | Imported from × - vanXone </> V4.6 | `plugins/ai/oguricap.js` |
| `.oil` | Ubah foto menjadi gaya lukisan minyak (oil painting) | `plugins/ai/o-tooilpainting.js` |
| `.oilpainting` | Ubah foto menjadi gaya lukisan minyak (oil painting) | `plugins/ai/o-tooilpainting.js` |
| `.orenin` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.orenkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.pakjokowi` | Chat dengan Pak Jokowi — Pria Solo | `plugins/ai/jokowi-ai.js` |
| `.pakprabowo` | Chat dengan Pak Prabowo — Pria Sawit | `plugins/ai/o-prabowo-ai.js` |
| `.pantai` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.parafrase` | AI Quillbot untuk menulis ulang atau menyempurnakan kalimat | `plugins/ai/o-quillbot.js` |
| `.perbaikikode` | Fitur fixcode | `plugins/ai/fixcode.js` |
| `.pertajamgambar` | Fitur sharpify | `plugins/ai/sharpify.js` |
| `.pixa-removebg` | Fitur pixa-removebg | `plugins/ai/pixa-removebg.js` |
| `.pixaremovebg` | Fitur pixa-removebg | `plugins/ai/pixa-removebg.js` |
| `.powerbrain` | Fitur powerbrain <pertanyaan> | `plugins/ai/powerbrain.js` |
| `.powerbrainai` | Fitur powerbrain <pertanyaan> | `plugins/ai/powerbrain.js` |
| `.prabowo` | Chat dengan Pak Prabowo — Pria Sawit | `plugins/ai/o-prabowo-ai.js` |
| `.prabowo-ai` | Chat dengan Pak Prabowo — Pria Sawit | `plugins/ai/o-prabowo-ai.js` |
| `.prabowoi` | Chat dengan Pak Prabowo — Pria Sawit | `plugins/ai/o-prabowo-ai.js` |
| `.prompt` | Fitur promptgen <deskripsi> | `plugins/ai/promptgen.js` |
| `.promptai` | Fitur promptgen <deskripsi> | `plugins/ai/promptgen.js` |
| `.promptgen` | Fitur promptgen <deskripsi> | `plugins/ai/promptgen.js` |
| `.publicai` | Fitur publicai <pertanyaan> | `plugins/ai/publicai.js` |
| `.putihin` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.putihkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.quilbot` | AI Quillbot untuk menulis ulang atau menyempurnakan kalimat | `plugins/ai/o-quillbot.js` |
| `.quillbot` | AI Quillbot untuk menulis ulang atau menyempurnakan kalimat | `plugins/ai/o-quillbot.js` |
| `.quranai` | AI untuk bertanya tentang Islam dan Al-Quran | `plugins/ai/muslimai.js` |
| `.qw3` | Chat dengan Qwen3 80B via OverChat | `plugins/ai/o-qwen3.js` |
| `.qwen` | Chat dengan Qwen3 80B via OverChat | `plugins/ai/o-qwen3.js` |
| `.qwen3` | Chat dengan Qwen3 80B via OverChat | `plugins/ai/o-qwen3.js` |
| `.qwerty` | Fitur qwerty | `plugins/ai/qwerty-vanxone.js` |
| `.rangkum` | Rangkum artikel dari URL, teks panjang, atau reply pesan | `plugins/ai/summarize.js` |
| `.reactionfilter` | AI image filter dan perubahan ekspresi wajah, diadaptasi dari CANTARELLA | `plugins/ai/aifilter.js` |
| `.recolor` | Fitur recolor | `plugins/ai/recolor.js` |
| `.renegade` | Fitur wanglin <pertanyaan> | `plugins/ai/wanglin.js` |
| `.resetaichat` | Fitur autoai on/off | `plugins/ai/termai-autoai.js` |
| `.rewriteai` | Tulis ulang teks dengan tone tertentu | `plugins/ai/ai-rewriter.js` |
| `.roboguru` | Imported from × - vanXone </> V4.6 | `plugins/ai/roboguru.js` |
| `.robotkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.sakana` | Fitur sakana <pertanyaan> | `plugins/ai/sakana.js` |
| `.sakanaai` | Fitur sakana <pertanyaan> | `plugins/ai/sakana.js` |
| `.sharpify` | Fitur sharpify | `plugins/ai/sharpify.js` |
| `.shizuku` | Fitur shizuku <pesan> | `plugins/ai/shizuku.js` |
| `.silverin` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.silverkan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.simi` | Ngobrol santai bareng SimiSimi | `plugins/ai/o-simi.js` |
| `.simisimi` | Ngobrol santai bareng SimiSimi | `plugins/ai/o-simi.js` |
| `.smith` | AI Chat menggunakan Chat Smith (GPT-4o Mini) | `plugins/ai/smith.js` |
| `.smithai` | AI Chat menggunakan Chat Smith (GPT-4o Mini) | `plugins/ai/smith.js` |
| `.sologo` | Membuat logo menggunakan AI dari teks (prompt) | `plugins/ai/o-sologo.js` |
| `.songai` | Fitur songai <prompt> | `plugins/ai/termai-audio.js` |
| `.songgenerator` | Fitur songai <prompt> | `plugins/ai/termai-audio.js` |
| `.sora` | Ubah gambar menjadi video (Sora 2) | `plugins/ai/sora2.js` |
| `.sora2` | Ubah gambar menjadi video (Sora 2) | `plugins/ai/sora2.js` |
| `.sora2-video` | Fitur sora2-video | `plugins/ai/sora2-video.js` |
| `.sora2video` | Fitur sora2-video | `plugins/ai/sora2-video.js` |
| `.soravideo` | Fitur soravideo | `plugins/ai/soravideo.js` |
| `.sum` | Rangkum artikel dari URL, teks panjang, atau reply pesan | `plugins/ai/summarize.js` |
| `.summarize` | Rangkum artikel dari URL, teks panjang, atau reply pesan | `plugins/ai/summarize.js` |
| `.suno` | Membuat musik atau lagu menggunakan AI dari teks (prompt) | `plugins/ai/musicmaker.js` |
| `.sunomusic` | Fitur sunomusic | `plugins/ai/sunomusic.js` |
| `.swapface` | Tukar wajah dari 2 gambar | `plugins/ai/faceswap.js` |
| `.t2vv2` | Fitur txt2video-v2 | `plugins/ai/txt2video-v2.js` |
| `.termaicover` | Fitur songai <prompt> | `plugins/ai/termai-audio.js` |
| `.text2img` | Buat gambar dari teks | `plugins/ai/o-text2img.js` |
| `.text2img4` | Buat gambar dari teks pakai Flux Klein 4B | `plugins/ai/o-txt2img2.js` |
| `.text2music-create` | Fitur text2musiccreate | `plugins/ai/text2music-create.js` |
| `.text2music-get` | Fitur text2musicget | `plugins/ai/text2music-get.js` |
| `.text2musiccreate` | Fitur text2musiccreate | `plugins/ai/text2music-create.js` |
| `.text2musicget` | Fitur text2musicget | `plugins/ai/text2music-get.js` |
| `.text2speech` | Fitur aitts | `plugins/ai/text2speech.js` |
| `.text2video` | Fitur txt2video | `plugins/ai/txt2video.js` |
| `.text2video2` | Fitur soravideo | `plugins/ai/soravideo.js` |
| `.tldr` | Rangkum artikel dari URL, teks panjang, atau reply pesan | `plugins/ai/summarize.js` |
| `.to3d` | Ubah foto menjadi gaya 3D render | `plugins/ai/o-to3d.js` |
| `.to3dmodel` | Ubah foto menjadi gaya 3D render | `plugins/ai/o-to3d.js` |
| `.toalbino` | Ubah gambar ke style Albino | `plugins/ai/toalbino.js` |
| `.toangel` | Fitur toangel (reply foto) | `plugins/ai/toangel.js` |
| `.toanime` | Fitur toanime | `plugins/ai/termai-filters.js` |
| `.toaquaman` | Fitur toaquaman (reply foto) | `plugins/ai/toaquaman.js` |
| `.tobabi` | Fitur tobabi (reply gambar) | `plugins/ai/tobabi.js` |
| `.tobatman` | Fitur tobatman (reply foto) | `plugins/ai/tobatman.js` |
| `.tobear` | Fitur tobear (reply foto) | `plugins/ai/tobear.js` |
| `.toblack` | Ubah gambar ke skin tone lebih gelap | `plugins/ai/o-toblack.js` |
| `.toblackpanther` | Fitur toblackpanther (reply foto) | `plugins/ai/toblackpanther.js` |
| `.tobotak` | Fitur tobotak (reply gambar) | `plugins/ai/tobotak.js` |
| `.tocaptainamerica` | Fitur tocaptainamerica (reply foto) | `plugins/ai/tocaptainamerica.js` |
| `.tocartoon` | Ubah foto menjadi gaya kartun | `plugins/ai/o-tocartoon.js` |
| `.tocentaur` | Fitur tocentaur (reply foto) | `plugins/ai/tocentaur.js` |
| `.tocermin` | Ubah foto menjadi efek cermin (mirror reflection) | `plugins/ai/o-tocermin.js` |
| `.tochibi` | Ubah gambar ke style Chibi | `plugins/ai/o-tochibi.js` |
| `.toclay` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.tocyan` | Fitur tocyan (reply foto) | `plugins/ai/tocyan.js` |
| `.todeadpool` | Fitur todeadpool (reply foto) | `plugins/ai/todeadpool.js` |
| `.todevil` | Fitur todevil (reply foto) | `plugins/ai/todevil.js` |
| `.todino` | Fitur todino (reply gambar) | `plugins/ai/todino.js` |
| `.todracula` | Fitur todracula (reply foto) | `plugins/ai/todracula.js` |
| `.todragon` | Fitur todragon (reply foto) | `plugins/ai/todragon.js` |
| `.todwarf` | Fitur todwarf (reply foto) | `plugins/ai/todwarf.js` |
| `.toeagle` | Fitur toeagle (reply foto) | `plugins/ai/toeagle.js` |
| `.toelf` | Fitur toelf (reply foto) | `plugins/ai/toelf.js` |
| `.toemotebatu` | Ubah gambar ke emote batu 🗿 | `plugins/ai/o-toemotebatu.js` |
| `.tofairy` | Fitur tofairy (reply foto) | `plugins/ai/tofairy.js` |
| `.tofigur` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.tofigure` | Ubah gambar ke style Figure/Action | `plugins/ai/o-tofigure.js` |
| `.tofigure3` | Ubah foto menjadi action figure/figurine koleksi | `plugins/ai/o-tofigurine.js` |
| `.toflash` | Fitur toflash (reply foto) | `plugins/ai/toflash.js` |
| `.tofox` | Fitur tofox (reply foto) | `plugins/ai/tofox.js` |
| `.tofrankenstein` | Fitur tofrankenstein (reply foto) | `plugins/ai/tofrankenstein.js` |
| `.toghibli` | Ubah gambar ke style Ghibli | `plugins/ai/o-toghibli.js` |
| `.toghost` | Fitur toghost (reply foto) | `plugins/ai/toghost.js` |
| `.togiant` | Fitur togiant (reply foto) | `plugins/ai/togiant.js` |
| `.togriffin` | Fitur togriffin (reply foto) | `plugins/ai/togriffin.js` |
| `.tohijab` | Tambahkan hijab ke gambar | `plugins/ai/o-tohijab.js` |
| `.tohitam` | Ubah gambar ke skin tone lebih gelap | `plugins/ai/o-toblack.js` |
| `.toisland` | Ubah foto menjadi suasana pulau tropis | `plugins/ai/o-toisland.js` |
| `.tojapanese` | Ubah gambar ke style Japanese | `plugins/ai/o-tojapanese.js` |
| `.tojawa` | Fitur tojawa (reply gambar) | `plugins/ai/tojawa.js` |
| `.tokartun` | Fitur tokartun (reply gambar) | `plugins/ai/tokartun.js` |
| `.tokoala` | Fitur tokoala (reply foto) | `plugins/ai/tokoala.js` |
| `.tolion` | Fitur tolion (reply foto) | `plugins/ai/tolion.js` |
| `.tomanga` | Ubah foto menjadi gaya manga Jepang | `plugins/ai/o-tomanga.js` |
| `.tomanhwa` | Fitur tomanhwa (reply gambar) | `plugins/ai/tomanhwa.js` |
| `.tomecca` | Ubah background gambar ke Mekah | `plugins/ai/o-tomekah.js` |
| `.tomedusa` | Fitur tomedusa (reply foto) | `plugins/ai/tomedusa.js` |
| `.tomekah` | Ubah background gambar ke Mekah | `plugins/ai/o-tomekah.js` |
| `.tominotaur` | Fitur tominotaur (reply foto) | `plugins/ai/tominotaur.js` |
| `.tomirror` | Ubah foto menjadi efek cermin (mirror reflection) | `plugins/ai/o-tocermin.js` |
| `.tomoai` | Ubah gambar ke emote batu 🗿 | `plugins/ai/o-toemotebatu.js` |
| `.tomonyet` | Fitur tomonyet (reply gambar) | `plugins/ai/tomonyet.js` |
| `.tonaruto` | Fitur tonaruto (reply foto) | `plugins/ai/tonaruto.js` |
| `.tooil` | Ubah foto menjadi gaya lukisan minyak (oil painting) | `plugins/ai/o-tooilpainting.js` |
| `.tooilpainting` | Ubah foto menjadi gaya lukisan minyak (oil painting) | `plugins/ai/o-tooilpainting.js` |
| `.tooncartoon` | Ubah foto menjadi gaya kartun | `plugins/ai/o-tocartoon.js` |
| `.topacar` | Fitur topacar (reply gambar) | `plugins/ai/topacar.js` |
| `.topanda` | Fitur topanda (reply foto) | `plugins/ai/topanda.js` |
| `.topeacock` | Fitur topeacock (reply foto) | `plugins/ai/topeacock.js` |
| `.tophoenix` | Fitur tophoenix (reply foto) | `plugins/ai/tophoenix.js` |
| `.toqin` | Fitur toqin | `plugins/ai/toqin.js` |
| `.toreal` | Fitur toanime | `plugins/ai/termai-filters.js` |
| `.torocket` | Fitur torocket (reply foto) | `plugins/ai/torocket.js` |
| `.tosatan` | Fitur tosatan (reply gambar) | `plugins/ai/tosatan.js` |
| `.toskeleton` | Fitur toskeleton (reply foto) | `plugins/ai/toskeleton.js` |
| `.tospiderman` | Fitur tospiderman (reply foto) | `plugins/ai/tospiderman.js` |
| `.tostarlord` | Fitur tostarlord (reply foto) | `plugins/ai/tostarlord.js` |
| `.tosunda` | Fitur tosunda (reply gambar) | `plugins/ai/tosunda.js` |
| `.tosuperman` | Fitur tosuperman (reply foto) | `plugins/ai/tosuperman.js` |
| `.totiger` | Fitur totiger (reply foto) | `plugins/ai/totiger.js` |
| `.totroll` | Fitur totroll (reply foto) | `plugins/ai/totroll.js` |
| `.tounicorn` | Fitur tounicorn (reply foto) | `plugins/ai/tounicorn.js` |
| `.tovampire` | Fitur tovampire (reply foto) | `plugins/ai/tovampire.js` |
| `.towerewolf` | Fitur towerewolf (reply foto) | `plugins/ai/towerewolf.js` |
| `.towinged` | Fitur towinged (reply foto) | `plugins/ai/towinged.js` |
| `.towizard` | Fitur towizard (reply foto) | `plugins/ai/towizard.js` |
| `.towolverine` | Fitur towolverine (reply foto) | `plugins/ai/towolverine.js` |
| `.tozombie` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.tropical` | Ubah foto menjadi suasana pulau tropis | `plugins/ai/o-toisland.js` |
| `.ttsel` | Fitur elevenlabs <teks> | `plugins/ai/termai-elevenlabs.js` |
| `.turnitin` | Fitur turnitin | `plugins/ai/turnitin.js` |
| `.txt2img2` | Buat gambar dari teks pakai Flux Klein 4B | `plugins/ai/o-txt2img2.js` |
| `.txt2imgv2` | Fitur txt2imgv2 | `plugins/ai/txt2imgv2.js` |
| `.txt2video` | Fitur txt2video | `plugins/ai/txt2video.js` |
| `.txt2video-v2` | Fitur txt2video-v2 | `plugins/ai/txt2video-v2.js` |
| `.txt2videov2` | Fitur txt2video-v2 | `plugins/ai/txt2video-v2.js` |
| `.unguin` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.ungukan` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.unlimitedai` | Fitur unlimitedai | `plugins/ai/unlimitedai.js` |
| `.unwatermark` | Fitur unwatermark | `plugins/ai/unwatermark.js` |
| `.vanxone` | Fitur vanxone | `plugins/ai/gemini-vanxone.js` |
| `.vanxone-ai` | Chat dengan × - vanXone </> — Asisten bot cerdas | `plugins/ai/vanxone-ai-nimbus.js` |
| `.vanxone-blackbox` | Blackbox AI dari × - vanXone </>, dipasang sebagai plugin native × - vanXone </> | `plugins/ai/blackbox.js` |
| `.vanxone-pulse` | Fitur × - vanXone </> <pesan> | `plugins/ai/vanxone-pulse.js` |
| `.vanxone-vortex` | Perintah × - vanXone </> | `plugins/ai/ai-vanxone-vortex.js` |
| `.vanxoneai` | Chat dengan × - vanXone </> — Asisten bot cerdas | `plugins/ai/vanxone-ai-nimbus.js` |
| `.vanxoneaivn` | Ngobrol sama × - vanXone </>, jawabannya dalam bentuk voice note berbahasa Jepang. Wajib pilih gaya bicara -1 (idol ceria) atau -2 (sisi asli Ai, tenang & dingin). Tambah  | `plugins/ai/vanxoneaivn.js` |
| `.vanxoneba` | Imported from × - vanXone </> V4.6 | `plugins/ai/vanxone.js` |
| `.vanxonebanana` | Edit gambar dengan AI menggunakan prompt | `plugins/ai/o-vanxonebanana.js` |
| `.vanxonebanana2` | Buat gambar dengan AI menggunakan prompt | `plugins/ai/o-vanxonebanana2.js` |
| `.vanxonevn` | Ngobrol sama × - vanXone </>, jawabannya dalam bentuk voice note berbahasa Jepang. Wajib pilih gaya bicara -1 (idol ceria) atau -2 (sisi asli Ai, tenang & dingin). Tambah  | `plugins/ai/vanxoneaivn.js` |
| `.venice` | Fitur venice <pesan> | `plugins/ai/venice.js` |
| `.veniceai` | Fitur venice <pesan> | `plugins/ai/venice.js` |
| `.visionv2` | Fitur chatvision-v2 | `plugins/ai/chatvision-v2.js` |
| `.voiceai` | Fitur voiceclone | `plugins/ai/voiceclone.js` |
| `.voiceclone` | Fitur voiceclone | `plugins/ai/voiceclone.js` |
| `.voicecover` | Fitur songai <prompt> | `plugins/ai/termai-audio.js` |
| `.vxai` | AI serba bisa: chat, vision, lagu, lirik, foto, download video, file manager (owner) | `plugins/ai/vxai.js` |
| `.vxbanana` | Edit gambar dengan AI menggunakan prompt (nano-banana) | `plugins/ai/vxbanana.js` |
| `.vxchat` | AI serba bisa: chat, vision, lagu, lirik, foto, download video, file manager (owner) | `plugins/ai/vxai.js` |
| `.waguri` | Chat dengan Waguri-san — Gadis pemalu yang lupa kacamata | `plugins/ai/o-waguri-ai.js` |
| `.waguri-ai` | Chat dengan Waguri-san — Gadis pemalu yang lupa kacamata | `plugins/ai/o-waguri-ai.js` |
| `.waguriai` | Chat dengan Waguri-san — Gadis pemalu yang lupa kacamata | `plugins/ai/o-waguri-ai.js` |
| `.wanglin` | Fitur wanglin <pertanyaan> | `plugins/ai/wanglin.js` |
| `.warnai` | Warnai foto hitam-putih jadi berwarna pakai AI | `plugins/ai/colorize.js` |
| `.webpilot` | Model AI tambahan yang dipindahkan dari Aqua | `plugins/ai/ai-models.js` |
| `.wink` | Fitur wink | `plugins/ai/wink.js` |
| `.winkai` | Fitur wink | `plugins/ai/wink.js` |
| `.worm` | Chat dengan WormGPT (uncensored AI) | `plugins/ai/o-wormgpt.js` |
| `.wormgpt` | Chat dengan WormGPT (uncensored AI) | `plugins/ai/o-wormgpt.js` |
| `.zai` | Fitur zai | `plugins/ai/zai.js` |
| `.zaiai` | Fitur zai | `plugins/ai/zai.js` |
| `.zero` | Fitur zero <pesan> | `plugins/ai/zero.js` |
| `.zerogpt` | Ubah teks AI-generated jadi lebih natural (Humanized) | `plugins/ai/humanizer.js` |
| `.zombiefy` | Fitur bingimg <prompt> | `plugins/ai/termai-image.js` |
| `.× - vanxone </>` | Chat dengan × - vanXone </> — Asisten bot cerdas | `plugins/ai/vanxone-ai-nimbus.js` |

### fun — 201 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.8ball` | Fitur tanyabot | `plugins/fun/tanyabot.js` |
| `.acak` | Fitur acak | `plugins/fun/acak.js` |
| `.accept` | Menerima tembakan dari seseorang | `plugins/fun/terima.js` |
| `.affirmation` | Fitur affirmation | `plugins/fun/affirmation.js` |
| `.afirmasi` | Fitur affirmation | `plugins/fun/affirmation.js` |
| `.ajaib` | Imported from × - vanXone </> V4.6 | `plugins/fun/kerangajaib.js` |
| `.akan` | Tanya bot akankah sesuatu terjadi | `plugins/fun/akankah.js` |
| `.akankah` | Tanya bot akankah sesuatu terjadi | `plugins/fun/akankah.js` |
| `.alasan` | Generator alasan kreatif (telat, gak bisa datang, dll) | `plugins/fun/alasan.js` |
| `.angka` | Fitur roast | `plugins/fun/roast-x.js` |
| `.angkehoki` | Fitur luckynumber | `plugins/fun/luckynumber.js` |
| `.animeinfo` | Fitur animeinfo (dari vanXone-pack) | `plugins/fun/anime-info.js` |
| `.animenotif` | Fitur animenotif (dari vanXone-pack) | `plugins/fun/animenotif.js` |
| `.animequotes` | Fitur animequotes (dari vanXone-pack) | `plugins/fun/animequotes.js` |
| `.animerandom` | Fitur animerandom (dari vanXone-pack) | `plugins/fun/anime-random.js` |
| `.animestori` | Fitur storianime (dari vanXone-pack) | `plugins/fun/anime-storywa.js` |
| `.animestory` | Fitur storianime (dari vanXone-pack) | `plugins/fun/anime-storywa.js` |
| `.anjing` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.anjingacak` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.anonim` | Kirim pesan anonim ke seseorang | `plugins/fun/confess.js` |
| `.apakah` | Fitur apakah <pertanyaan> | `plugins/fun/apakah-x.js` |
| `.artinama2` | Mencari arti sebuah nama (implementasi × - vanXone </>). | `plugins/fun/artinama2.js` |
| `.aura` | Fitur aura | `plugins/fun/aura.js` |
| `.auracheck` | Fitur aura | `plugins/fun/aura.js` |
| `.autovanxone` | Auto respon jika ada yang menyebut × - vanXone </> | `plugins/fun/respon.js` |
| `.bacakomik` | Fitur bacakomik (dari vanXone-pack) | `plugins/fun/anime-bacakomik.js` |
| `.bacot` | Fitur quotesbacot | `plugins/fun/quotesbacot.js` |
| `.bagaimana` | Tanya bot bagaimana sesuatu | `plugins/fun/bagaimana.js` |
| `.bagaimanakah` | Fitur bagaimanakah <pertanyaan> | `plugins/fun/bagaimanakah.js` |
| `.bahlil` | Fitur bahlil (dari vanXone-pack) | `plugins/fun/bahlil.js` |
| `.baimg` | Fitur baimg (dari vanXone-pack) | `plugins/fun/anime-bluearchive.js` |
| `.balas` | Fitur balas pesan | `plugins/fun/balas.js` |
| `.balasmenfess` | Fitur balas pesan | `plugins/fun/balas.js` |
| `.banmenfess` | Fitur banmenfess nomor alasan | `plugins/fun/banmenfess.js` |
| `.barandom` | Random gambar Blue Archive | `plugins/fun/barandom.js` |
| `.bday` | Fitur bday (dari vanXone-pack) | `plugins/fun/xp-birthday.js` |
| `.benarkah` | Imported from × - vanXone </> V4.6 | `plugins/fun/benarkah.js` |
| `.berapa` | Tanya bot berapa sesuatu | `plugins/fun/berapa.js` |
| `.berapakah` | Fitur tanyabot | `plugins/fun/tanyabot.js` |
| `.bigtext` | Ubah teks jadi huruf emoji besar | `plugins/fun/emojify.js` |
| `.bijak` | Fitur quotesbijak | `plugins/fun/quotesbijak.js` |
| `.bisa` | Tanya bot bisakah sesuatu | `plugins/fun/bisakah.js` |
| `.bisakah` | Fitur bisakah <pertanyaan> | `plugins/fun/bisakah-x.js` |
| `.blokmenfess` | Fitur blokmenfess [ID] | `plugins/fun/blokmenfess.js` |
| `.bluearchive` | Random gambar Blue Archive | `plugins/fun/barandom.js` |
| `.bm` | Fitur balas pesan | `plugins/fun/balas.js` |
| `.boker` | Cek status ngising receh kamu hari ini | `plugins/fun/ngising.js` |
| `.bolasihir` | Fitur tanyabot | `plugins/fun/tanyabot.js` |
| `.breakup` | Memutuskan hubungan dengan pasangan | `plugins/fun/putus.js` |
| `.bucin` | Fitur quotesbucin | `plugins/fun/quotesbucin.js` |
| `.bucincheck` | Fitur bucincheck (dari vanXone-pack) | `plugins/fun/fun-cekbucin.js` |
| `.burik` | Membuat foto menjadi burik/rusak | `plugins/fun/burik.js` |
| `.c4` | Fitur c4 | `plugins/fun/c4.js` |
| `.cap` | Fitur cap (dari vanXone-pack) | `plugins/fun/fun-cap.js` |
| `.cat` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.cekalim` | Fitur cekalim (dari vanXone-pack) | `plugins/fun/fun-cekalim.js` |
| `.cekbodoh` | Fitur cekbodoh | `plugins/fun/cekbodoh.js` |
| `.cekdosa` | Fitur cekdosa | `plugins/fun/cekdosa.js` |
| `.cekgay` | Fitur cekgay | `plugins/fun/cekgay.js` |
| `.cekharam` | Fitur cekharam (dari vanXone-pack) | `plugins/fun/fun-cekharam.js` |
| `.cekkhodam` | Cek khodam kamu (hiburan) | `plugins/fun/khodam.js` |
| `.cekkodam` | Fitur kodam (dari vanXone-pack) | `plugins/fun/fun-cekkhodam.js` |
| `.cekkontol` | Cek ukuran random (bercanda doang) | `plugins/fun/cekkontol.js` |
| `.ceklesbi` | Fitur ceklesbi | `plugins/fun/ceklesbi.js` |
| `.cekmemek` | Imported from × - vanXone </> V4.6 | `plugins/fun/cekmemek.js` |
| `.cekmenfess` | Fitur cekmenfess ID | `plugins/fun/cekmenfess.js` |
| `.cekmmk` | Imported from × - vanXone </> V4.6 | `plugins/fun/cekmemek.js` |
| `.cekmuscle` | Cek seberapa berotot kamu (random) | `plugins/fun/cekotot.js` |
| `.cekmusuh` | Fitur cekmusuh | `plugins/fun/cekmusuh.js` |
| `.cekotot` | Cek seberapa berotot kamu (random) | `plugins/fun/cekotot.js` |
| `.cekpacar` | Cek status hubungan seseorang | `plugins/fun/cekpacar.js` |
| `.cekpaha` | Fitur cekpaha | `plugins/fun/cekpaha.js` |
| `.cekpentil` | Fitur cekpentil (dari vanXone-pack) | `plugins/fun/fun-cektt.js` |
| `.cekperf` | Cek performa secara random (bercanda) | `plugins/fun/cekperfoma.js` |
| `.cekperforma` | Cek performa secara random (bercanda) | `plugins/fun/cekperfoma.js` |
| `.cekprofil` | Cek-cekan hiburan: ganteng, pintar, bucin, sultan, dll (50 jenis) | `plugins/fun/cekan.js` |
| `.ceksange` | Fitur ceksange | `plugins/fun/ceksange.js` |
| `.ceksetan` | Fitur ceksetan | `plugins/fun/ceksetan.js` |
| `.ceksifat` | Cek sifat seseorang (hiburan, tetap sama untuk orang yang sama) | `plugins/fun/sifat.js` |
| `.cekstalker` | Fitur cekstalker | `plugins/fun/cekstalker.js` |
| `.cekstres` | Fitur cekstres (dari vanXone-pack) | `plugins/fun/fun-cekstres.js` |
| `.cektoket` | Fitur cektt | `plugins/fun/cektt.js` |
| `.cektolol` | Fitur cekbodoh | `plugins/fun/cekbodoh.js` |
| `.cektt` | Fitur cektt | `plugins/fun/cektt.js` |
| `.cekwatak` | Fitur cekwatak | `plugins/fun/cekwatak.js` |
| `.cepatketik` | Fitur cepatketik | `plugins/fun/cepatketik.js` |
| `.cerai` | Memutuskan hubungan dengan pasangan | `plugins/fun/putus.js` |
| `.challenge` | Tantangan kecil harian (berganti tiap hari) | `plugins/fun/tantanganharian.js` |
| `.coba` | Coba tanyakan sesuatu ke bot | `plugins/fun/coba.js` |
| `.cocok` | Cek kecocokan dua orang (hiburan) | `plugins/fun/jodoh.js` |
| `.coin` | Lempar koin | `plugins/fun/koin.js` |
| `.compliment` | Fitur compliment | `plugins/fun/compliment.js` |
| `.confess` | Fitur menfess nomor\|pesan | `plugins/fun/menfess.js` |
| `.confession` | Kirim pesan anonim ke seseorang | `plugins/fun/confess.js` |
| `.conspiracy` | Fitur konspirasi | `plugins/fun/konspirasi.js` |
| `.cosba` | Random gambar cosplay Blue Archive | `plugins/fun/cosba.js` |
| `.cosplayba` | Random gambar cosplay Blue Archive | `plugins/fun/cosba.js` |
| `.cp` | Random gambar pp couple | `plugins/fun/couple.js` |
| `.dadjoke` | Fitur dadjoke | `plugins/fun/dadjoke.js` |
| `.dadu` | Lempar dadu (default 6 sisi) | `plugins/fun/dadu.js` |
| `.daftarcek` | Cek-cekan hiburan: ganteng, pintar, bucin, sultan, dll (50 jenis) | `plugins/fun/cekan.js` |
| `.dare` | Tantangan dare | `plugins/fun/dare.js` |
| `.delcap` | Fitur cap (dari vanXone-pack) | `plugins/fun/fun-cap.js` |
| `.delpasangan` | Fitur putuspasangan (dari vanXone-pack) | `plugins/fun/putuspasangan.js` |
| `.dimana` | Tanya bot dimana sesuatu | `plugins/fun/dimana.js` |
| `.dog` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.dosacheck` | Fitur cekdosa | `plugins/fun/cekdosa.js` |
| `.dream` | Jelajahi dunia mimpimu berdasarkan nama | `plugins/fun/mimpi.js` |
| `.dreamworld` | Jelajahi dunia mimpimu berdasarkan nama | `plugins/fun/mimpi.js` |
| `.ejek` | Roasting lucu (hiburan, tanpa menyakiti) | `plugins/fun/roast.js` |
| `.emojify` | Ubah teks jadi huruf emoji besar | `plugins/fun/emojify.js` |
| `.excuse` | Generator alasan kreatif (telat, gak bisa datang, dll) | `plugins/fun/alasan.js` |
| `.fakepilih` | Fitur fakepilih (dari vanXone-pack) | `plugins/fun/fun-pilih.js` |
| `.fakewaprofile` | Buat fake WhatsApp profile card | `plugins/fun/wa-canvas.js` |
| `.fakta` | Fakta unik acak | `plugins/fun/fakta.js` |
| `.faktaunik` | Fakta unik acak | `plugins/fun/fakta.js` |
| `.flip` | Lempar koin | `plugins/fun/koin.js` |
| `.fml` | Random FML story | `plugins/fun/fuckmylife.js` |
| `.fortune` | Kue keberuntungan: pesan, angka hoki, warna hoki | `plugins/fun/fortune.js` |
| `.fortunecookie` | Kue keberuntungan: pesan, angka hoki, warna hoki | `plugins/fun/fortune.js` |
| `.fuckmylife` | Random FML story | `plugins/fun/fuckmylife.js` |
| `.funfacthidup` | Fakta statistik kehidupan berdasarkan tanggal lahir | `plugins/fun/lifefact.js` |
| `.gachabini` | Gacha bini waifu random 300+ karakter | `plugins/fun/gachabini.js` |
| `.gachafemboy` | Gacha femboy anime random | `plugins/fun/gachfemboy.js` |
| `.gachaistri` | Gacha waifu impianmu, jaga perasaannya, dan jadikan dia pasanganmu! | `plugins/fun/gachawaifu.js` |
| `.gachanasip` | Random nasip / hoki / keberuntungan buat user | `plugins/fun/gachanasip.js` |
| `.gachasuami` | Gacha husbu impianmu, rebut hatinya, dan jadikan dia pasanganmu! | `plugins/fun/gachahusbu.js` |
| `.gachatomboy` | Gacha char anime tomboy random 100+ karakter | `plugins/fun/gachatomboy.js` |
| `.gaktau` | Menolak tembakan dari seseorang | `plugins/fun/tolak.js` |
| `.galau` | Fitur quotesgalau | `plugins/fun/quotesgalau.js` |
| `.gambarlucu` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.gay` | Menunjuk member paling gay di grup | `plugins/fun/gay.js` |
| `.gaycheck` | Fitur cekgay | `plugins/fun/cekgay.js` |
| `.gebetan` | Cek status hubungan seseorang | `plugins/fun/cekpacar.js` |
| `.gema` | Ubah teks jadi gaya uwu, alay, spasi, gema, ngegas, lirih | `plugins/fun/textstyle.js` |
| `.gimana` | Tanya bot bagaimana sesuatu | `plugins/fun/bagaimana.js` |
| `.gojofact` | Fitur tema Gojo sederhana yang tidak tersedia di × - vanXone </>. | `plugins/fun/gojo-extra.js` |
| `.gojohype` | Fitur tema Gojo sederhana yang tidak tersedia di × - vanXone </>. | `plugins/fun/gojo-extra.js` |
| `.gojopower` | Fitur tema Gojo sederhana yang tidak tersedia di × - vanXone </>. | `plugins/fun/gojo-extra.js` |
| `.gojoquote` | Fitur tema Gojo sederhana yang tidak tersedia di × - vanXone </>. | `plugins/fun/gojo-extra.js` |
| `.gojotech` | Fitur tema Gojo sederhana yang tidak tersedia di × - vanXone </>. | `plugins/fun/gojo-extra.js` |
| `.gombal` | Fitur quotesgombal | `plugins/fun/quotesgombal.js` |
| `.gombalan` | Fitur gombalan | `plugins/fun/gombalan.js` |
| `.gombalan2` | Kata-kata rayuan receh | `plugins/fun/rizz.js` |
| `.guesshilo` | Fitur guesshilo | `plugins/fun/guesshilo.js` |
| `.halah` | Ubah teks ke gaya Halah/Hilih | `plugins/fun/halah.js` |
| `.hapusmenfess` | Fitur tarikmenfess ID | `plugins/fun/tarikmenfess.js` |
| `.harus` | Tanya bot haruskah sesuatu | `plugins/fun/haruskah.js` |
| `.haruskah` | Tanya bot haruskah sesuatu | `plugins/fun/haruskah.js` |
| `.heker` | Fitur quoteshacker | `plugins/fun/quotesheker.js` |
| `.hero` | Cari informasi superhero | `plugins/fun/superhero.js` |
| `.higherlower` | Fitur hilo | `plugins/fun/hilo.js` |
| `.hilih` | Ubah teks ke gaya Halah/Hilih | `plugins/fun/halah.js` |
| `.hilo` | Fitur hilo | `plugins/fun/hilo.js` |
| `.hiloambil` | Fitur hilo | `plugins/fun/hilo.js` |
| `.hilostop` | Fitur hilo | `plugins/fun/hilo.js` |
| `.hitungbenda` | Fitur hitungbenda | `plugins/fun/hitungbenda.js` |
| `.horoskop` | Ramalan harian per zodiak (hiburan) | `plugins/fun/ramalan.js` |
| `.how` | Tanya bot bagaimana sesuatu | `plugins/fun/bagaimana.js` |
| `.howgay` | Menunjuk member paling gay di grup | `plugins/fun/gay.js` |
| `.howmany` | Tanya bot berapa sesuatu | `plugins/fun/berapa.js` |
| `.howmuch` | Tanya bot berapa sesuatu | `plugins/fun/berapa.js` |
| `.hurufemoji` | Ubah teks jadi huruf emoji besar | `plugins/fun/emojify.js` |
| `.icebreaker` | Fitur icebreaker | `plugins/fun/icebreaker.js` |
| `.inboxmenfess` | Fitur menfessku | `plugins/fun/menfessku.js` |
| `.islamquotes` | Fitur quotesislami | `plugins/fun/quotesislam.js` |
| `.jawabscramble` | Fitur wordscramble | `plugins/fun/wordscramble.js` |
| `.jawabtrivia` | Fitur trivia | `plugins/fun/trivia.js` |
| `.jelek` | Membuat foto menjadi burik/rusak | `plugins/fun/burik.js` |
| `.jodoh` | Fitur seru | `plugins/fun/seru.js` |
| `.jokes` | Jokes receh acak | `plugins/fun/jokes.js` |
| `.jomok` | Imported from × - vanXone </> V4.6 | `plugins/fun/cekjomok.js` |
| `.jujur` | Pertanyaan truth | `plugins/fun/truth.js` |
| `.kapal` | Fitur kapal | `plugins/fun/kapal.js` |
| `.kapan` | Tanya bot kapan sesuatu | `plugins/fun/kapan.js` |
| `.kapankah` | Fitur kapankah <pertanyaan> | `plugins/fun/kapankah.js` |
| `.kartutarot` | Tarik kartu tarot: 1 kartu atau 3 kartu (masa lalu-kini-depan) | `plugins/fun/tarot.js` |
| `.katabaru` | Kata indah hari ini + kutipan harian | `plugins/fun/kataharian.js` |
| `.katabijak` | Fitur katabijak | `plugins/fun/katabijak.js` |
| `.katacinta` | Random kata-kata senja/romantis | `plugins/fun/senja.js` |
| `.kataharian` | Kata indah hari ini + kutipan harian | `plugins/fun/kataharian.js` |
| `.kematian` | Imported from × - vanXone </> V4.6 | `plugins/fun/kematian.js` |
| `.kenapa` | Tanya bot mengapa sesuatu | `plugins/fun/mengapa.js` |
| `.kepribadian` | Cek sifat seseorang (hiburan, tetap sama untuk orang yang sama) | `plugins/fun/sifat.js` |
| `.kerangajaib` | Fitur kerangajaib <pertanyaan> | `plugins/fun/kerangajaib-x.js` |
| `.khodam` | Cek khodam kamu (hiburan) | `plugins/fun/khodam.js` |
| `.kodam` | Fitur kodam (dari vanXone-pack) | `plugins/fun/fun-cekkhodam.js` |
| `.koin` | Lempar koin | `plugins/fun/koin.js` |
| `.komik` | Fitur bacakomik (dari vanXone-pack) | `plugins/fun/anime-bacakomik.js` |
| `.komikpopuler` | Fitur bacakomik (dari vanXone-pack) | `plugins/fun/anime-bacakomik.js` |
| `.komiksearch` | Fitur bacakomik (dari vanXone-pack) | `plugins/fun/anime-bacakomik.js` |
| `.konspirasi` | Fitur konspirasi | `plugins/fun/konspirasi.js` |
| `.kontolcheck` | Cek ukuran random (bercanda doang) | `plugins/fun/cekkontol.js` |
| `.kucing` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.kucingacak` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.kulitkerang` | Imported from × - vanXone </> V4.6 | `plugins/fun/kerangajaib.js` |
| `.lahelu` | Random gambar lahelu | `plugins/fun/lahelu.js` |
| `.laper` | Bingung makan apa? Biar bot yang pilih | `plugins/fun/pilihmakan.js` |
| `.lapormenfess` | Fitur lapormenfess [ID] alasan | `plugins/fun/lapormenfess.js` |
| `.lawak` | Jokes receh acak | `plugins/fun/jokes.js` |
| `.lesbicheck` | Fitur ceklesbi | `plugins/fun/ceklesbi.js` |
| `.lifefact` | Fakta statistik kehidupan berdasarkan tanggal lahir | `plugins/fun/lifefact.js` |
| `.lirih` | Ubah teks jadi gaya uwu, alay, spasi, gema, ngegas, lirih | `plugins/fun/textstyle.js` |
| `.listbanmenfess` | Fitur banmenfess nomor alasan | `plugins/fun/banmenfess.js` |
| `.livefunfact` | Fakta statistik kehidupan berdasarkan tanggal lahir | `plugins/fun/lifefact.js` |
| `.luckynumber` | Fitur luckynumber | `plugins/fun/luckynumber.js` |
| `.lupakan` | Imported from × - vanXone </> V4.6 | `plugins/fun/lupakan.js` |
| `.magic` | Pertunjukan sulap - kick member secara dramatis | `plugins/fun/sulap.js` |
| `.magic8ball` | Fitur magic8ball | `plugins/fun/magic8ball.js` |
| `.magictrick` | Pertunjukan sulap - kick member secara dramatis | `plugins/fun/sulap.js` |
| `.makanapa` | Bingung makan apa? Biar bot yang pilih | `plugins/fun/pilihmakan.js` |
| `.mana` | Tanya bot dimana sesuatu | `plugins/fun/dimana.js` |
| `.mastermind` | Fitur mastermind | `plugins/fun/mastermind.js` |
| `.meme` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.memeacak` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.memeindonesia` | Random meme Indonesia | `plugins/fun/meme.js` |
| `.menfess` | Fitur menfess nomor\|pesan | `plugins/fun/menfess.js` |
| `.menfess_auto` | Fitur menfess_auto | `plugins/fun/menfess_auto.js` |
| `.menfessku` | Fitur menfessku | `plugins/fun/menfessku.js` |
| `.mengapa` | Tanya bot mengapa sesuatu | `plugins/fun/mengapa.js` |
| `.mimpi` | Jelajahi dunia mimpimu berdasarkan nama | `plugins/fun/mimpi.js` |
| `.mimpi2` | Fitur mimpi2 (dari vanXone-pack) | `plugins/fun/tafsirmimpi.js` |
| `.mocking` | Ubah teks jadi gaya uwu, alay, spasi, gema, ngegas, lirih | `plugins/fun/textstyle.js` |
| `.motivasi` | Kata-kata motivasi acak | `plugins/fun/motivasi.js` |
| `.moveon` | Imported from × - vanXone </> V4.6 | `plugins/fun/moveon.js` |
| `.musuh` | Fitur cekmusuh | `plugins/fun/cekmusuh.js` |
| `.mutiara` | Random gambar renungan/motivasi | `plugins/fun/renungan.js` |
| `.namafantasi` | Generator nama panggilan game & nama fantasi | `plugins/fun/namagen.js` |
| `.namaff` | Generator nama panggilan game & nama fantasi | `plugins/fun/namagen.js` |
| `.namagen` | Generator nama panggilan game & nama fantasi | `plugins/fun/namagen.js` |
| `.nasib` | Kue keberuntungan: pesan, angka hoki, warna hoki | `plugins/fun/fortune.js` |
| `.nembak` | Menembak seseorang untuk pacaran | `plugins/fun/tembak.js` |
| `.nevereverhave` | Would You Rather & Never Have I Ever | `plugins/fun/wyr.js` |
| `.ngeden` | Cek status ngising receh kamu hari ini | `plugins/fun/ngising.js` |
| `.ngegas` | Ubah teks jadi gaya uwu, alay, spasi, gema, ngegas, lirih | `plugins/fun/textstyle.js` |
| `.ngeles` | Generator alasan kreatif (telat, gak bisa datang, dll) | `plugins/fun/alasan.js` |
| `.ngising` | Cek status ngising receh kamu hari ini | `plugins/fun/ngising.js` |
| `.nhie` | Would You Rather & Never Have I Ever | `plugins/fun/wyr.js` |
| `.nickgen` | Generator nama panggilan game & nama fantasi | `plugins/fun/namagen.js` |
| `.nim` | Fitur nim | `plugins/fun/nim.js` |
| `.nimestori` | Fitur storianime (dari vanXone-pack) | `plugins/fun/anime-storywa.js` |
| `.nimestory` | Fitur storianime (dari vanXone-pack) | `plugins/fun/anime-storywa.js` |
| `.no` | Menolak tembakan dari seseorang | `plugins/fun/tolak.js` |
| `.ongoing` | Fitur ongoing (dari vanXone-pack) | `plugins/fun/anime-ongoing.js` |
| `.otakudesu` | Fitur otakudesu (dari vanXone-pack) | `plugins/fun/anime-otakudesu.js` |
| `.ototcheck` | Cek seberapa berotot kamu (random) | `plugins/fun/cekotot.js` |
| `.outboxmenfess` | Fitur menfessku | `plugins/fun/menfessku.js` |
| `.pacar` | Cek status hubungan seseorang | `plugins/fun/cekpacar.js` |
| `.pacaranrate` | Fitur pacarcheck | `plugins/fun/pacarcheck.js` |
| `.pacarcheck` | Fitur pacarcheck | `plugins/fun/pacarcheck.js` |
| `.pahlawan` | Cari informasi superhero | `plugins/fun/superhero.js` |
| `.pantun` | Fitur pantun | `plugins/fun/pantun.js` |
| `.pantun2` | Imported from × - vanXone </> V4.6 | `plugins/fun/pantun2.js` |
| `.performa` | Cek performa secara random (bercanda) | `plugins/fun/cekperfoma.js` |
| `.petunjuk` | Fitur tebak | `plugins/fun/tebak.js` |
| `.pick` | Bot memilihkan salah satu opsi | `plugins/fun/pilih.js` |
| `.pickup` | Kata-kata rayuan receh | `plugins/fun/rizz.js` |
| `.pilih` | Fitur acak | `plugins/fun/acak.js` |
| `.pilihan` | Fitur roast | `plugins/fun/roast-x.js` |
| `.pilihmakan` | Bingung makan apa? Biar bot yang pilih | `plugins/fun/pilihmakan.js` |
| `.pilihmana` | Fitur thisorthat | `plugins/fun/thisorthat.js` |
| `.pilihsatu` | Would You Rather & Never Have I Ever | `plugins/fun/wyr.js` |
| `.poke` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.pokedex` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.pokemon` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.ppcouple` | Random gambar pp couple | `plugins/fun/couple.js` |
| `.ppcp` | Random gambar pp couple | `plugins/fun/couple.js` |
| `.propose` | Menembak seseorang untuk pacaran | `plugins/fun/tembak.js` |
| `.puisi` | Random puisi Indonesia | `plugins/fun/puisi.js` |
| `.puisiku` | Random puisi Indonesia | `plugins/fun/puisi.js` |
| `.puji` | Fitur compliment | `plugins/fun/compliment.js` |
| `.pup` | Cek status ngising receh kamu hari ini | `plugins/fun/ngising.js` |
| `.putuspasangan` | Fitur putuspasangan (dari vanXone-pack) | `plugins/fun/putuspasangan.js` |
| `.q-islam` | Imported from × - vanXone </> V4.6 | `plugins/fun/islam.js` |
| `.qimg` | Random quotes image | `plugins/fun/quotesimage.js` |
| `.quotebucin` | Fitur quotebucin | `plugins/fun/quotebucin.js` |
| `.quotehariini` | Kata indah hari ini + kutipan harian | `plugins/fun/kataharian.js` |
| `.quoteimg` | Random quotes image | `plugins/fun/quotesimage.js` |
| `.quotes` | Kata-kata motivasi acak | `plugins/fun/motivasi.js` |
| `.quotes-image` | Random quotes image | `plugins/fun/quotesimage.js` |
| `.quotesbacot` | Fitur quotesbacot | `plugins/fun/quotesbacot.js` |
| `.quotesbijak` | Fitur quotesbijak | `plugins/fun/quotesbijak.js` |
| `.quotesbucin` | Fitur quotesbucin | `plugins/fun/quotesbucin.js` |
| `.quotesgalau` | Fitur quotesgalau | `plugins/fun/quotesgalau.js` |
| `.quotesgombal` | Fitur quotesgombal | `plugins/fun/quotesgombal.js` |
| `.quoteshacker` | Fitur quoteshacker | `plugins/fun/quotesheker.js` |
| `.quotesimage` | Random quotes image | `plugins/fun/quotesimage.js` |
| `.quotesislam` | Fitur quotesislami | `plugins/fun/quotesislam.js` |
| `.quotesislami` | Fitur quotesislami | `plugins/fun/quotesislam.js` |
| `.quotesmotivasi` | Fitur quotesmotivasi | `plugins/fun/quotesmotivasi.js` |
| `.ramal` | Imported from × - vanXone </> V4.6 | `plugins/fun/ramalan-2.js` |
| `.ramalan` | Ramalan harian per zodiak (hiburan) | `plugins/fun/ramalan.js` |
| `.randomemoji` | Fitur randomemoji | `plugins/fun/randomemoji.js` |
| `.randommeme` | Fitur gambarlucu meme | `plugins/fun/gambarlucu.js` |
| `.randomname` | Imported from × - vanXone </> V4.6 | `plugins/fun/randomname.js` |
| `.rate` | Fitur rate <hal> | `plugins/fun/rate-x.js` |
| `.ratemyday` | Fitur ratemyday | `plugins/fun/ratemyday.js` |
| `.receh` | Jokes receh acak | `plugins/fun/jokes.js` |
| `.reject` | Menolak tembakan dari seseorang | `plugins/fun/tolak.js` |
| `.renungan` | Random gambar renungan/motivasi | `plugins/fun/renungan.js` |
| `.reportmenfess` | Fitur lapormenfess [ID] alasan | `plugins/fun/lapormenfess.js` |
| `.reveal` | Fitur ungkapmenfess ID ya | `plugins/fun/ungkapmenfess.js` |
| `.rivalcheck` | Fitur cekmusuh | `plugins/fun/cekmusuh.js` |
| `.rizz` | Kata-kata rayuan receh | `plugins/fun/rizz.js` |
| `.roast` | Roasting lucu (hiburan, tanpa menyakiti) | `plugins/fun/roast.js` |
| `.roll` | Lempar dadu (default 6 sisi) | `plugins/fun/dadu.js` |
| `.romanticquotes` | Random kata-kata senja/romantis | `plugins/fun/senja.js` |
| `.roulette` | Fitur roulette | `plugins/fun/roulette.js` |
| `.rr` | Fitur roulette | `plugins/fun/roulette.js` |
| `.rusak` | Membuat foto menjadi burik/rusak | `plugins/fun/burik.js` |
| `.sad` | Fitur sad (dari vanXone-pack) | `plugins/fun/sound-sad.js` |
| `.sadboy` | Fitur sadboy | `plugins/fun/quotessadboy.js` |
| `.sajak` | Random puisi Indonesia | `plugins/fun/puisi.js` |
| `.samaranmenfess` | Fitur samaranmenfess nama | `plugins/fun/samaranmenfess.js` |
| `.sangecheck` | Fitur ceksange | `plugins/fun/ceksange.js` |
| `.scramble` | Fitur wordscramble | `plugins/fun/wordscramble.js` |
| `.seberapagila` | Imported from × - vanXone </> V4.6 | `plugins/fun/seberapagila.js` |
| `.secretadmirer` | Fitur secretadmirer | `plugins/fun/secretadmirer.js` |
| `.semangat` | Kata-kata motivasi acak | `plugins/fun/motivasi.js` |
| `.senja` | Random kata-kata senja/romantis | `plugins/fun/senja.js` |
| `.sertif2` | Generate sertifikat tolol dengan nama kustom | `plugins/fun/sertifikat2.js` |
| `.sertifikat2` | Generate sertifikat tolol dengan nama kustom | `plugins/fun/sertifikat2.js` |
| `.sertifikattolol2` | Generate sertifikat tolol dengan nama kustom | `plugins/fun/sertifikat2.js` |
| `.sertolol2` | Generate sertifikat tolol dengan nama kustom | `plugins/fun/sertifikat2.js` |
| `.seru` | Fitur seru | `plugins/fun/seru.js` |
| `.setancheck` | Fitur ceksetan | `plugins/fun/ceksetan.js` |
| `.setiacheck` | Fitur setiacheck (dari vanXone-pack) | `plugins/fun/fun-ceksetia.js` |
| `.setsamaran` | Fitur samaranmenfess nama | `plugins/fun/samaranmenfess.js` |
| `.ship` | Fitur seru | `plugins/fun/seru.js` |
| `.should` | Tanya bot haruskah sesuatu | `plugins/fun/haruskah.js` |
| `.sialcheck` | Fitur sialcheck (dari vanXone-pack) | `plugins/fun/fun-ceksial.js` |
| `.siapakah` | Fitur siapakah <pertanyaan> | `plugins/fun/siapakah.js` |
| `.sifat` | Cek sifat seseorang (hiburan, tetap sama untuk orang yang sama) | `plugins/fun/sifat.js` |
| `.simi2` | Simi chat variant dari × - vanXone </>. | `plugins/fun/simi2.js` |
| `.simisimi2` | Simi chat variant dari × - vanXone </>. | `plugins/fun/simi2.js` |
| `.skortebak` | Fitur tebak | `plugins/fun/tebak.js` |
| `.soulmatch` | Cek kecocokan jiwa dengan seseorang | `plugins/fun/soulmatch.js` |
| `.stalkerrate` | Fitur cekstalker | `plugins/fun/cekstalker.js` |
| `.stand` | Fitur blackjack | `plugins/fun/blackjack.js` |
| `.statmenfess` | Fitur banmenfess nomor alasan | `plugins/fun/banmenfess.js` |
| `.storianime` | Fitur storianime (dari vanXone-pack) | `plugins/fun/anime-storywa.js` |
| `.storinime` | Fitur storianime (dari vanXone-pack) | `plugins/fun/anime-storywa.js` |
| `.storyanime` | Fitur storianime (dari vanXone-pack) | `plugins/fun/anime-storywa.js` |
| `.storynime` | Fitur storianime (dari vanXone-pack) | `plugins/fun/anime-storywa.js` |
| `.sudoku` | Fitur sudoku | `plugins/fun/sudoku.js` |
| `.suit` | Fitur suit <batu/gunting/kertas> | `plugins/fun/suit.js` |
| `.sulap` | Pertunjukan sulap - kick member secara dramatis | `plugins/fun/sulap.js` |
| `.superhero` | Cari informasi superhero | `plugins/fun/superhero.js` |
| `.suratcinta` | Imported from × - vanXone </> V4.6 | `plugins/fun/suratcinta.js` |
| `.tantangan` | Tantangan dare | `plugins/fun/dare.js` |
| `.tantangan1` | Tantangan kecil harian (berganti tiap hari) | `plugins/fun/tantanganharian.js` |
| `.tantanganharian` | Tantangan kecil harian (berganti tiap hari) | `plugins/fun/tantanganharian.js` |
| `.tanya` | Fitur acak | `plugins/fun/acak.js` |
| `.tanyabot` | Fitur tanyabot | `plugins/fun/tanyabot.js` |
| `.tanyagrup` | Fitur tanyagrup | `plugins/fun/tanyagrup.js` |
| `.tarik` | Fitur blackjack | `plugins/fun/blackjack.js` |
| `.tarikmenfess` | Fitur tarikmenfess ID | `plugins/fun/tarikmenfess.js` |
| `.tarot` | Tarik kartu tarot: 1 kartu atau 3 kartu (masa lalu-kini-depan) | `plugins/fun/tarot.js` |
| `.td` | Truth or Dare dengan tombol (Truth / Dare / Acak) | `plugins/fun/tod.js` |
| `.tebak` | Fitur tebak | `plugins/fun/tebak.js` |
| `.tebakangka` | Fitur roast | `plugins/fun/roast-x.js` |
| `.tebakhilo` | Fitur guesshilo | `plugins/fun/guesshilo.js` |
| `.tebakhitung` | Fitur tebak | `plugins/fun/tebak.js` |
| `.tebakibukota` | Fitur tebak | `plugins/fun/tebak.js` |
| `.tebaknyerah` | Fitur tebak | `plugins/fun/tebak.js` |
| `.tebakperibahasa` | Fitur tebak | `plugins/fun/tebak.js` |
| `.tebakumur` | Imported from × - vanXone </> V4.6 | `plugins/fun/tebakumur.js` |
| `.teka` | Fitur icebreaker | `plugins/fun/icebreaker.js` |
| `.tekamenyerah` | Fitur icebreaker | `plugins/fun/icebreaker.js` |
| `.tembak` | Fitur roulette | `plugins/fun/roulette.js` |
| `.thisorthat` | Fitur thisorthat | `plugins/fun/thisorthat.js` |
| `.tod` | Truth or Dare dengan tombol (Truth / Dare / Acak) | `plugins/fun/tod.js` |
| `.todgame` | Bermain Truth or Dare bersama teman-teman grup secara instan! | `plugins/fun/tod-2.js` |
| `.tolakmenfess` | Fitur tolakmenfess | `plugins/fun/tolakmenfess.js` |
| `.tololcek` | Fitur cekbodoh | `plugins/fun/cekbodoh.js` |
| `.topik` | Fitur icebreaker | `plugins/fun/icebreaker.js` |
| `.trivia` | Fitur trivia | `plugins/fun/trivia.js` |
| `.truth` | Pertanyaan truth | `plugins/fun/truth.js` |
| `.truthordare` | Truth or Dare dengan tombol (Truth / Dare / Acak) | `plugins/fun/tod.js` |
| `.try` | Coba tanyakan sesuatu ke bot | `plugins/fun/coba.js` |
| `.umuranjing` | Konversi umur kucing/anjing ke umur manusia | `plugins/fun/umurhewan.js` |
| `.umurhewan` | Konversi umur kucing/anjing ke umur manusia | `plugins/fun/umurhewan.js` |
| `.umurku` | Fitur umurku <tanggal-lahir> | `plugins/fun/umurku.js` |
| `.umurkucing` | Konversi umur kucing/anjing ke umur manusia | `plugins/fun/umurhewan.js` |
| `.unbanmenfess` | Fitur banmenfess nomor alasan | `plugins/fun/banmenfess.js` |
| `.ungkapmenfess` | Fitur ungkapmenfess ID ya | `plugins/fun/ungkapmenfess.js` |
| `.uwu` | Ubah teks jadi gaya uwu, alay, spasi, gema, ngegas, lirih | `plugins/fun/textstyle.js` |
| `.wa-canvas` | Buat fake WhatsApp profile card | `plugins/fun/wa-canvas.js` |
| `.watak` | Fitur cekwatak | `plugins/fun/cekwatak.js` |
| `.watakcheck` | Fitur watakcheck (dari vanXone-pack) | `plugins/fun/fun-cekwatak.js` |
| `.werewolf` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.werewolfhelp` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.when` | Tanya bot kapan sesuatu | `plugins/fun/kapan.js` |
| `.where` | Tanya bot dimana sesuatu | `plugins/fun/dimana.js` |
| `.why` | Tanya bot mengapa sesuatu | `plugins/fun/mengapa.js` |
| `.will` | Tanya bot akankah sesuatu terjadi | `plugins/fun/akankah.js` |
| `.wordofday` | Fitur wordofday | `plugins/fun/wordofday.js` |
| `.wordscramble` | Fitur wordscramble | `plugins/fun/wordscramble.js` |
| `.wouldyourather` | Would You Rather & Never Have I Ever | `plugins/fun/wyr.js` |
| `.ww` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwcek` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwcreate` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwheal` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwhelp` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwjaga` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwjoin` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwkill` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwlanjut` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwleave` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwplayers` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwracun` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwrole` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwroles` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwshoot` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwskip` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwstart` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwstop` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wwvote` | Fitur werewolf | `plugins/fun/werewolf.js` |
| `.wyr` | Would You Rather & Never Have I Ever | `plugins/fun/wyr.js` |
| `.yes` | Menerima tembakan dari seseorang | `plugins/fun/terima.js` |

### group — 187 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.aai` | Toggle auto AI response untuk grup dengan pilihan text atau voice | `plugins/group/autoai.js` |
| `.absen` | Absensi grup: admin buka sesi, member tekan Hadir | `plugins/group/absen.js` |
| `.acakmember` | Pilih member acak: "siapa yang paling ..." atau tag N member acak | `plugins/group/siapa.js` |
| `.acc` | Kelola permintaan masuk grup (accept/reject) | `plugins/group/acc.js` |
| `.accall` | Kelola permintaan masuk grup (accept/reject) | `plugins/group/acc.js` |
| `.accjoin` | Fitur accreq <all\|jumlah\|nomor> | `plugins/group/accreq.js` |
| `.accreq` | Fitur accreq <all\|jumlah\|nomor> | `plugins/group/accreq.js` |
| `.add` | Tambah member lewat nomor | `plugins/group/add.js` |
| `.addalink` | Menambah link ke daftar antilink | `plugins/group/addantilink.js` |
| `.addantilink` | Menambah link ke daftar antilink | `plugins/group/addantilink.js` |
| `.addblocklink` | Menambah link ke daftar antilink | `plugins/group/addantilink.js` |
| `.addcmdsticker` | Jadikan sticker sebagai shortcut command | `plugins/group/addcmdsticker.js` |
| `.addkata` | Tambah kata toxic ke daftar | `plugins/group/addtoxic.js` |
| `.addlist` | Fitur addlist (dari vanXone-pack) | `plugins/group/group-addlist.js` |
| `.addlistgc` | Fitur listgc | `plugins/group/listgc.js` |
| `.addmember` | Fitur addmember | `plugins/group/member.js` |
| `.addmode` | Pesan sementara, kunci info grup, dan izin menambah member | `plugins/group/gcsetting.js` |
| `.addstickercmd` | Jadikan sticker sebagai shortcut command | `plugins/group/addcmdsticker.js` |
| `.addtoxic` | Tambah kata toxic ke daftar | `plugins/group/addtoxic.js` |
| `.adminlist` | Fitur adminlist | `plugins/group/adminlist.js` |
| `.adminlock` | Batasi akses bot hanya untuk admin (per grup) | `plugins/group/groupadmin.js` |
| `.adminonlygc` | Atur onlyadmin per grup (terpisah dari onlyadmin global) | `plugins/group/onlyadmingc.js` |
| `.admins` | Daftar & tag admin grup | `plugins/group/listadmin.js` |
| `.aktif` | Member paling aktif di grup (sejak bot mulai mencatat) | `plugins/group/topchat.js` |
| `.aktivitasgrup` | Rekap aktivitas grup 24 jam: user paling aktif, command terpopuler, total pesan | `plugins/group/groupsummary.js` |
| `.alall` | Anti semua jenis link (deteksi domain extension) | `plugins/group/antilinkall.js` |
| `.algc` | Anti link WhatsApp (grup, saluran, wa.me) | `plugins/group/antilinkgc.js` |
| `.alkick` | Hapus link, beri peringatan, lalu kick saat batas tercapai | `plugins/group/antilinkkick.js` |
| `.am` | Mengatur antimedia di grup (blokir gambar/video/audio/dokumen) | `plugins/group/antimedia.js` |
| `.ammenu` | Fitur ammenu (dari vanXone-pack) | `plugins/group/Group-menuam.js` |
| `.ammode` | Fitur ammode (dari vanXone-pack) | `plugins/group/Group-ammode.js` |
| `.announce` | Admin: kirim pengumuman rapi dan tag semua member secara tersembunyi | `plugins/group/pengumuman.js` |
| `.antiaddcustom` | Bikin AntiCustom lewat sesi tanya jawab per langkah | `plugins/group/anticustom.js` |
| `.antiadmin` | Pengaturan perlindungan admin, AntiKick, info grup, dan sambutan anggota | `plugins/group/groupautomation.js` |
| `.antialllink` | Anti semua jenis link (deteksi domain extension) | `plugins/group/antilinkall.js` |
| `.antiasing` | Keluarkan otomatis member baru dengan kode negara tidak diizinkan | `plugins/group/antifake.js` |
| `.antibadword` | Hapus pesan berisi kata terlarang | `plugins/group/antibadword.js` |
| `.antibot` | Fitur guard | `plugins/group/guard.js` |
| `.anticoup` | Anti kudeta: balikkan admin yang dicopot/dikeluarkan & hukum pelakunya | `plugins/group/antikudeta.js` |
| `.anticulik` | Bot otomatis keluar grup jika ditambah tanpa izin | `plugins/group/anticulik.js` |
| `.anticulikgc` | Bot otomatis keluar grup jika ditambah tanpa izin | `plugins/group/anticulik.js` |
| `.anticustom` | Bikin AntiCustom lewat sesi tanya jawab per langkah | `plugins/group/anticustom.js` |
| `.antidelete` | Fitur guard | `plugins/group/guard.js` |
| `.antidemote` | Pengaturan perlindungan admin, AntiKick, info grup, dan sambutan anggota | `plugins/group/groupautomation.js` |
| `.antidoc` | Mengatur antidocument di grup | `plugins/group/antidocument.js` |
| `.antidocument` | Mengatur antidocument di grup | `plugins/group/antidocument.js` |
| `.antidokumen` | Fitur security | `plugins/group/security.js` |
| `.antiedit` | Fitur guard | `plugins/group/guard.js` |
| `.antifake` | Keluarkan otomatis member baru dengan kode negara tidak diizinkan | `plugins/group/antifake.js` |
| `.antiflood` | Anti-spam: tindak member yang kirim pesan beruntun (on/off) | `plugins/group/antispam.js` |
| `.antiforward` | Fitur guard | `plugins/group/guard.js` |
| `.antifoto` | Fitur security | `plugins/group/security.js` |
| `.antihapus` | Mengaktifkan/menonaktifkan anti hapus pesan di grup | `plugins/group/antiremove.js` |
| `.antiileng` | Bot otomatis keluar grup jika ditambah tanpa izin | `plugins/group/anticulik.js` |
| `.antijudi` | Deteksi konten judol di grup | `plugins/group/antijudol.js` |
| `.antijudol` | Deteksi konten judol di grup | `plugins/group/antijudol.js` |
| `.antikdt` | Fitur security | `plugins/group/security.js` |
| `.antikick` | Pengaturan perlindungan admin, AntiKick, info grup, dan sambutan anggota | `plugins/group/groupautomation.js` |
| `.antikidnap` | Bot otomatis keluar grup jika ditambah tanpa izin | `plugins/group/anticulik.js` |
| `.antikudeta` | Anti kudeta: balikkan admin yang dicopot/dikeluarkan & hukum pelakunya | `plugins/group/antikudeta.js` |
| `.antilink` | Hapus link yang dikirim member | `plugins/group/antilink.js` |
| `.antilinkall` | Anti semua jenis link (deteksi domain extension) | `plugins/group/antilinkall.js` |
| `.antilinkch` | Imported from × - vanXone </> V4.6 | `plugins/group/antiklinkch.js` |
| `.antilinkgc` | Anti link WhatsApp (grup, saluran, wa.me) | `plugins/group/antilinkgc.js` |
| `.antilinkgrup` | Anti link WhatsApp (grup, saluran, wa.me) | `plugins/group/antilinkgc.js` |
| `.antilinkkick` | Hapus link, beri peringatan, lalu kick saat batas tercapai | `plugins/group/antilinkkick.js` |
| `.antilinklist` | Melihat daftar link yang diblokir | `plugins/group/listantilink.js` |
| `.antilinkwa` | Fitur security | `plugins/group/security.js` |
| `.antilinkwarn` | Hapus link, beri peringatan, lalu kick saat batas tercapai | `plugins/group/antilinkkick.js` |
| `.antimedia` | Mengatur antimedia di grup (blokir gambar/video/audio/dokumen) | `plugins/group/antimedia.js` |
| `.antinomor` | Keluarkan otomatis member baru dengan kode negara tidak diizinkan | `plugins/group/antifake.js` |
| `.antinsfw` | Fitur security | `plugins/group/security.js` |
| `.antiphishing` | Deteksi konten phising di grup | `plugins/group/antiphising.js` |
| `.antiphising` | Deteksi konten phising di grup | `plugins/group/antiphising.js` |
| `.antipromo` | Fitur guard | `plugins/group/guard.js` |
| `.antipromote` | Fitur guard | `plugins/group/guard.js` |
| `.antiraid` | Fitur guard | `plugins/group/guard.js` |
| `.antiremove` | Mengaktifkan/menonaktifkan anti hapus pesan di grup | `plugins/group/antiremove.js` |
| `.antiscamlink` | Deteksi konten phising di grup | `plugins/group/antiphising.js` |
| `.antislot` | Deteksi konten judol di grup | `plugins/group/antijudol.js` |
| `.antispam` | Anti-spam: tindak member yang kirim pesan beruntun (on/off) | `plugins/group/antispam.js` |
| `.antistatustag` | Mengaktifkan/menonaktifkan anti tag status di grup | `plugins/group/antitagsw.js` |
| `.antisticker` | Mengatur antisticker di grup | `plugins/group/antisticker.js` |
| `.antisw` | Fitur security | `plugins/group/security.js` |
| `.antiswgb` | Fitur security | `plugins/group/security.js` |
| `.antiswgc` | Deteksi tipe SW group mention atau status mention yang masuk ke grup | `plugins/group/antiswgc.js` |
| `.antiswgroup` | Deteksi tipe SW group mention atau status mention yang masuk ke grup | `plugins/group/antiswgc.js` |
| `.antiswmentiongc` | Deteksi tipe SW group mention atau status mention yang masuk ke grup | `plugins/group/antiswgc.js` |
| `.antiswtaggc` | Deteksi tipe SW group mention atau status mention yang masuk ke grup | `plugins/group/antiswgc.js` |
| `.antitag` | Mengaktifkan/menonaktifkan anti tag status di grup | `plugins/group/antitagsw.js` |
| `.antitagstatus` | Fitur security | `plugins/group/security.js` |
| `.antitagsw` | Fitur guard | `plugins/group/guard.js` |
| `.antitakeover` | Anti kudeta: balikkan admin yang dicopot/dikeluarkan & hukum pelakunya | `plugins/group/antikudeta.js` |
| `.antitoxic` | Hapus pesan berisi kata terlarang | `plugins/group/antibadword.js` |
| `.antitoxik` | Anti kata toxic di grup (on/off) | `plugins/group/antitoxic-extra.js` |
| `.antitxtv` | Hapus otomatis pesan yang mengandung karakter aneh/virtex di grup | `plugins/group/antivirtex.js` |
| `.antiunadmin` | Pengaturan perlindungan admin, AntiKick, info grup, dan sambutan anggota | `plugins/group/groupautomation.js` |
| `.antivideo` | Fitur security | `plugins/group/security.js` |
| `.antiviewonce` | Fitur guard | `plugins/group/guard.js` |
| `.antivirtex` | Fitur guard | `plugins/group/guard.js` |
| `.antivirtexgc` | Hapus otomatis pesan yang mengandung karakter aneh/virtex di grup | `plugins/group/antivirtex.js` |
| `.antivoice` | Fitur security | `plugins/group/security.js` |
| `.antivtxt` | Hapus otomatis pesan yang mengandung karakter aneh/virtex di grup | `plugins/group/antivirtex.js` |
| `.ar` | Mengaktifkan/menonaktifkan anti hapus pesan di grup | `plugins/group/antiremove.js` |
| `.arisan` | Undi pemenang acak dari member grup | `plugins/group/undi.js` |
| `.as` | Mengatur antisticker di grup | `plugins/group/antisticker.js` |
| `.aturan` | Lihat aturan grup | `plugins/group/rules.js` |
| `.aturangrup` | Menampilkan rules dan aturan grup secara lengkap | `plugins/group/rulesgrup.js` |
| `.autoai` | Toggle auto AI response untuk grup dengan pilihan text atau voice | `plugins/group/autoai.js` |
| `.autoanya` | Fitur autoanya (dari vanXone-pack) | `plugins/group/group-autogpt.js` |
| `.autoclose` | Jadwal buka-tutup grup otomatis tiap hari (WIB) | `plugins/group/autogc.js` |
| `.autoforward` | Auto forward pesan yang masuk ke grup ke grup ini | `plugins/group/autoforward.js` |
| `.autofw` | Auto forward pesan yang masuk ke grup ke grup ini | `plugins/group/autoforward.js` |
| `.autofwd` | Auto forward pesan yang masuk ke grup ke grup ini | `plugins/group/autoforward.js` |
| `.autogc` | Jadwal buka-tutup grup otomatis tiap hari (WIB) | `plugins/group/autogc.js` |
| `.autoinfogc` | Pengaturan perlindungan admin, AntiKick, info grup, dan sambutan anggota | `plugins/group/groupautomation.js` |
| `.autolist` | Aktif/nonaktifkan trigger list grup (ketik  | `plugins/group/listwar.js` |
| `.automedi` | Toggle auto media - otomatis jadikan sticker jadi gambar/video | `plugins/group/automedia.js` |
| `.automedia` | Toggle auto media - otomatis jadikan sticker jadi gambar/video | `plugins/group/automedia.js` |
| `.autoopenclose` | Jadwal buka/tutup grup otomatis | `plugins/group/jadwalgroup.js` |
| `.autoreply` | Mengatur autoreply/smart triggers per grup | `plugins/group/autoreply.js` |
| `.autosambut` | Mengatur fitur sambutan otomatis saat owner muncul setelah lama idle | `plugins/group/autosambut.js` |
| `.autosticker` | Toggle auto sticker - otomatis jadikan gambar/video jadi sticker | `plugins/group/autosticker.js` |
| `.autostiker` | Toggle auto sticker - otomatis jadikan gambar/video jadi sticker | `plugins/group/autosticker.js` |
| `.birthday` | Daftar ulang tahun member grup yang akan datang | `plugins/group/ultah.js` |
| `.bisukan` | Bisukan seluruh grup (hanya admin yang bisa kirim pesan) | `plugins/group/mute.js` |
| `.bisukanmember` | Bisukan member tertentu (pesan akan dihapus bot) | `plugins/group/mutemember.js` |
| `.blmember` | Fitur gsetting | `plugins/group/guardtools.js` |
| `.blockbot` | Blokir command bot untuk member, hanya admin/owner yang bisa pakai | `plugins/group/mutegc.js` |
| `.botmodegc` | Atur mode bot untuk grup ini | `plugins/group/botmodegc.js` |
| `.botmute` | Bot hanya merespons admin di grup ini | `plugins/group/botmute.js` |
| `.buka` | Buka grup (semua member boleh chat) | `plugins/group/open.js` |
| `.bukaabsen` | Mulai sesi absen di grup (admin only) | `plugins/group/mulaiabsen.js` |
| `.bukajam` | Fitur bukajam (dari vanXone-pack) | `plugins/group/group-jadwalbukatutup.js` |
| `.bye` | Mengatur goodbye message untuk grup | `plugins/group/goodbye.js` |
| `.captcha` | Fitur captcha | `plugins/group/captcha.js` |
| `.cekabsen` | Lihat daftar peserta yang sudah absen | `plugins/group/cekabsen.js` |
| `.cekantilink` | Melihat daftar link yang diblokir | `plugins/group/listantilink.js` |
| `.cekasalmember` | Imported from × - vanXone </> V4.6 | `plugins/group/cekasalmember.js` |
| `.cekgoodbye` | Preview/test tampilan goodbye message di grup ini | `plugins/group/tesgoodbye.js` |
| `.cekidgc` |  | `plugins/group/cekidgc.js` |
| `.ceklimitgroup` | Melihat daftar limit (energi) member di grup ini. | `plugins/group/ceklimitgrup.js` |
| `.ceklimitgrup` | Melihat daftar limit (energi) member di grup ini. | `plugins/group/ceklimitgrup.js` |
| `.cekmember` | Statistik komposisi grup (owner/admin/member, nomor negara) | `plugins/group/cekmember.js` |
| `.cekonline` | Cek member yang online di grup | `plugins/group/cekonline.js` |
| `.cekonlyadmin` | Cek status mode onlyadmin di grup | `plugins/group/cekononlyadmin.js` |
| `.ceksider` | Fitur ceksider (dari vanXone-pack) | `plugins/group/group-sider.js` |
| `.cekwarn` | Lihat peringatan member (kosong = kamu) | `plugins/group/cekwarn.js` |
| `.cekwelcome` | Preview/test tampilan welcome message di grup ini | `plugins/group/teswelcome.js` |
| `.checkonline` | Cek member yang online di grup | `plugins/group/cekonline.js` |
| `.checksewa` | Cek sisa waktu sewa bot di grup ini | `plugins/group/checksewa.js` |
| `.ciduk` | Ciduk user yang hapus pesan! Bot kirim stiker kalau ada pesan dihapus di grup. | `plugins/group/cidukdelmsg.js` |
| `.cidukdelmsg` | Ciduk user yang hapus pesan! Bot kirim stiker kalau ada pesan dihapus di grup. | `plugins/group/cidukdelmsg.js` |
| `.cleargoodbye` | Reset goodbye message ke default | `plugins/group/resetgoodbye.js` |
| `.cleargrup` | Kick semua member (non-admin) | `plugins/group/kick-all-member.js` |
| `.clearwelcome` | Reset welcome message ke default | `plugins/group/resetwelcome.js` |
| `.close` | Tutup grup (hanya admin boleh chat) | `plugins/group/close.js` |
| `.closeabsen` | Hapus/tutup sesi absen (admin only) | `plugins/group/hapusabsen.js` |
| `.closegc` | Fitur opengc (dari vanXone-pack) | `plugins/group/group-manage.js` |
| `.cn` | Fitur cn (dari vanXone-pack) | `plugins/group/cngroup.js` |
| `.couple` | Pasangkan dua member acak (hiburan) | `plugins/group/pasangan.js` |
| `.customanti` | Bikin AntiCustom lewat sesi tanya jawab per langkah | `plugins/group/anticustom.js` |
| `.customgoodbye` | Set custom goodbye message | `plugins/group/setgoodbye.js` |
| `.customwelcome` | Set custom welcome message | `plugins/group/setwelcome.js` |
| `.daftarabsen` | Lihat daftar peserta yang sudah absen | `plugins/group/cekabsen.js` |
| `.daftarmember` | Menampilkan daftar anggota grup | `plugins/group/listmember.js` |
| `.dateng` | 🌸 × - vanXone </> Style - Ajak semua anggota mampir ke VT baru! (Admin Only, tag admin pengirim) | `plugins/group/mampir.js` |
| `.del` | Hapus pesan member (reply pesannya) | `plugins/group/del.js` |
| `.delalink` | Menghapus link dari daftar antilink | `plugins/group/delantilink.js` |
| `.delantilink` | Menghapus link dari daftar antilink | `plugins/group/delantilink.js` |
| `.delblocklink` | Menghapus link dari daftar antilink | `plugins/group/delantilink.js` |
| `.delcmdsticker` | Hapus sticker command | `plugins/group/delstickercmd.js` |
| `.delete` | Hapus pesan member (reply pesannya) | `plugins/group/del.js` |
| `.deleteabsen` | Hapus/tutup sesi absen (admin only) | `plugins/group/hapusabsen.js` |
| `.deleteintro` | Reset intro grup ke default (admin only) | `plugins/group/resetintro.js` |
| `.deletewarn` | Fitur delwarn | `plugins/group/delwarn.js` |
| `.delgoodbye` | Reset goodbye message ke default | `plugins/group/resetgoodbye.js` |
| `.dellist` | Fitur addlist (dari vanXone-pack) | `plugins/group/group-addlist.js` |
| `.dellistgc` | Fitur listgc | `plugins/group/listgc.js` |
| `.delppgc` | Menghapus foto profil grup | `plugins/group/delppgc.js` |
| `.delppgroup` | Menghapus foto profil grup | `plugins/group/delppgc.js` |
| `.delprofilegc` | Menghapus foto profil grup | `plugins/group/delppgc.js` |
| `.delstickercmd` | Hapus sticker command | `plugins/group/delstickercmd.js` |
| `.delswgc` | Fitur delswgc (dari vanXone-pack) | `plugins/group/group-delsw.js` |
| `.deltoxic` | Hapus kata toxic dari daftar | `plugins/group/deltoxic.js` |
| `.delwarn` | Fitur delwarn | `plugins/group/delwarn.js` |
| `.delwelcome` | Reset welcome message ke default | `plugins/group/resetwelcome.js` |
| `.demote` | Copot admin | `plugins/group/demote.js` |
| `.diam` | Daftar member yang belum pernah chat (silent reader) | `plugins/group/sider.js` |
| `.disable` | Fitur guard | `plugins/group/guard.js` |
| `.enable` | Fitur guard | `plugins/group/guard.js` |
| `.ephemeral` | Fitur setting | `plugins/group/setting.js` |
| `.fullpp` | Set Foto Profil Group/Bot tanpa crop (Full Size) | `plugins/group/fullpp.js` |
| `.gabatal` | Fitur giveaway | `plugins/group/giveaway-x.js` |
| `.gacha` | Undi pemenang acak dari member grup | `plugins/group/undi.js` |
| `.gadmin` | Batasi akses bot hanya untuk admin (per grup) | `plugins/group/groupadmin.js` |
| `.gaend` | Fitur giveaway | `plugins/group/giveaway-x.js` |
| `.game` | Mengaktifkan atau menonaktifkan fitur game di grup | `plugins/group/game.js` |
| `.gapeserta` | Fitur giveaway | `plugins/group/giveaway-x.js` |
| `.getppgc` | Mengambil foto profile group | `plugins/group/getppgc.js` |
| `.giveaway` | Admin: undi pemenang acak dari member grup (tanpa admin & bot) | `plugins/group/giveaway.js` |
| `.goodbye` | Mengatur goodbye message untuk grup | `plugins/group/goodbye.js` |
| `.group` | Fitur group | `plugins/group/group.js` |
| `.groupadmin` | Batasi akses bot hanya untuk admin (per grup) | `plugins/group/groupadmin.js` |
| `.groupid` | Cek ID dan info lengkap grup | `plugins/group/cekidgc-2.js` |
| `.groupinfo` | Cek ID dan info lengkap grup | `plugins/group/cekidgc-2.js` |
| `.grouplink` | Fitur grouplink | `plugins/group/link.js` |
| `.grouprules` | Menampilkan rules dan aturan grup secara lengkap | `plugins/group/rulesgrup.js` |
| `.groupsec` | Preset keamanan grup ketat untuk berbagai proteksi × - vanXone </> | `plugins/group/groupsecurity.js` |
| `.groupsecurity` | Preset keamanan grup ketat untuk berbagai proteksi × - vanXone </> | `plugins/group/groupsecurity.js` |
| `.groupstats` | Menampilkan statistik dasar grup saat ini | `plugins/group/groupstats.js` |
| `.groupsummary` | Rekap aktivitas grup 24 jam: user paling aktif, command terpopuler, total pesan | `plugins/group/groupsummary.js` |
| `.grules` | Menampilkan rules dan aturan grup secara lengkap | `plugins/group/rulesgrup.js` |
| `.grupsec` | Preset keamanan grup ketat untuk berbagai proteksi × - vanXone </> | `plugins/group/groupsecurity.js` |
| `.grupsecurity` | Preset keamanan grup ketat untuk berbagai proteksi × - vanXone </> | `plugins/group/groupsecurity.js` |
| `.grupstory` | Post Story Group (border hijau) khusus untuk Admin di grup ini | `plugins/group/upswgc.js` |
| `.gsetbackup` | Fitur gsetting | `plugins/group/guardtools.js` |
| `.gsetrestore` | Fitur gsetting | `plugins/group/guardtools.js` |
| `.gsetting` | Fitur gsetting | `plugins/group/guardtools.js` |
| `.gsummary` | Rekap aktivitas grup 24 jam: user paling aktif, command terpopuler, total pesan | `plugins/group/groupsummary.js` |
| `.guard` | Fitur guard | `plugins/group/guard.js` |
| `.guardtest` | Fitur guard | `plugins/group/guard.js` |
| `.h` | Tag semua member tanpa menampilkan daftar | `plugins/group/hidetag.js` |
| `.hadir` | Absensi grup: admin buka sesi, member tekan Hadir | `plugins/group/absen.js` |
| `.hapus` | Hapus pesan member (reply pesannya) | `plugins/group/del.js` |
| `.hapusabsen` | Hapus/tutup sesi absen (admin only) | `plugins/group/hapusabsen.js` |
| `.hapusbukajam` | Fitur bukajam (dari vanXone-pack) | `plugins/group/group-jadwalbukatutup.js` |
| `.hapusjadwal` | Fitur bukajam (dari vanXone-pack) | `plugins/group/group-jadwalbukatutup.js` |
| `.hapusppgc` | Menghapus foto profil grup | `plugins/group/delppgc.js` |
| `.hapustoxic` | Hapus kata toxic dari daftar | `plugins/group/deltoxic.js` |
| `.hapustutupjam` | Fitur bukajam (dari vanXone-pack) | `plugins/group/group-jadwalbukatutup.js` |
| `.hidetag` | Tag semua member tanpa menampilkan daftar | `plugins/group/hidetag.js` |
| `.hidetagpremium` | Hidetag dengan support reply pesan (teks/media) | `plugins/group/htpremium.js` |
| `.htprem` | Hidetag dengan support reply pesan (teks/media) | `plugins/group/htpremium.js` |
| `.htpremium` | Hidetag dengan support reply pesan (teks/media) | `plugins/group/htpremium.js` |
| `.hukuman` | Fitur gsetting | `plugins/group/guardtools.js` |
| `.idgc` |  | `plugins/group/cekidgc.js` |
| `.idgrup` | Cek ID dan info lengkap grup | `plugins/group/cekidgc-2.js` |
| `.ikut` | Fitur giveaway | `plugins/group/giveaway-x.js` |
| `.inactive` | Fitur inactive | `plugins/group/groupinfo.js` |
| `.info2` | Admin: kirim pengumuman rapi dan tag semua member secara tersembunyi | `plugins/group/pengumuman.js` |
| `.infogc` |  | `plugins/group/cekidgc.js` |
| `.infogrup` | Info grup | `plugins/group/infogc.js` |
| `.intro` | Fitur intro | `plugins/group/intro-x.js` |
| `.introdel` | Reset intro grup ke default (admin only) | `plugins/group/resetintro.js` |
| `.introset` | Set pesan intro grup (admin only) | `plugins/group/setintro.js` |
| `.jadwalgc` | Jadwal buka-tutup grup otomatis tiap hari (WIB) | `plugins/group/autogc.js` |
| `.jadwalgroup` | Jadwal buka/tutup grup otomatis | `plugins/group/jadwalgroup.js` |
| `.jadwalmakan` | Atur pengingat waktu makan otomatis | `plugins/group/notifmakan.js` |
| `.jadwaltidur` | Atur pengingat waktu tidur otomatis | `plugins/group/notiftidur.js` |
| `.jdwlgrup` | Jadwal buka/tutup grup otomatis | `plugins/group/jadwalgroup.js` |
| `.jodohgrup` | Pasangkan dua member acak (hiburan) | `plugins/group/pasangan.js` |
| `.joinreq` | Lihat, setujui, atau tolak permintaan bergabung grup | `plugins/group/joinreq.js` |
| `.joinrequest` | Kelola permintaan masuk grup (accept/reject) | `plugins/group/acc.js` |
| `.katatoxic` | Lihat daftar kata toxic | `plugins/group/listtoxic.js` |
| `.kick` | Keluarkan member | `plugins/group/kick.js` |
| `.kickall` | Kick semua member (non-admin) | `plugins/group/kick-all-member.js` |
| `.kickinaktif` | Fitur listinaktif [hari] | `plugins/group/kickinaktif.js` |
| `.kicksemua` | Kick semua member (non-admin) | `plugins/group/kick-all-member.js` |
| `.kicksider` | Fitur ceksider (dari vanXone-pack) | `plugins/group/group-sider.js` |
| `.kik2` | Perintah votekick | `plugins/group/votekick.js` |
| `.kocok` | Admin: undi pemenang acak dari member grup (tanpa admin & bot) | `plugins/group/giveaway.js` |
| `.komposisi` | Statistik komposisi grup (owner/admin/member, nomor negara) | `plugins/group/cekmember.js` |
| `.kunciinfo` | Pesan sementara, kunci info grup, dan izin menambah member | `plugins/group/gcsetting.js` |
| `.labeltag` | Mengatur notifikasi perubahan label/tag member | `plugins/group/notifgantitag.js` |
| `.levelgrup` | Fitur xpchat | `plugins/group/xpchat.js` |
| `.lihathadir` | Lihat daftar peserta yang sudah absen | `plugins/group/cekabsen.js` |
| `.lihatkata` | Lihat daftar kata toxic | `plugins/group/listtoxic.js` |
| `.limitgroup` | Melihat daftar limit (energi) member di grup ini. | `plugins/group/ceklimitgrup.js` |
| `.limitgrup` | Melihat daftar limit (energi) member di grup ini. | `plugins/group/ceklimitgrup.js` |
| `.linkgc` | Ambil link undangan grup | `plugins/group/linkgc.js` |
| `.linkgrup` | Ambil link undangan grup | `plugins/group/linkgc.js` |
| `.linkkick` | Hapus link, beri peringatan, lalu kick saat batas tercapai | `plugins/group/antilinkkick.js` |
| `.list` | Fitur addlist (dari vanXone-pack) | `plugins/group/group-addlist.js` |
| `.listabsen` | Lihat daftar peserta yang sudah absen | `plugins/group/cekabsen.js` |
| `.listadmin` | Daftar & tag admin grup | `plugins/group/listadmin.js` |
| `.listanggota` | Menampilkan daftar anggota grup | `plugins/group/listmember.js` |
| `.listantilink` | Melihat daftar link yang diblokir | `plugins/group/listantilink.js` |
| `.listinaktif` | Fitur listinaktif [hari] | `plugins/group/kickinaktif.js` |
| `.listmember` | Menampilkan daftar anggota grup | `plugins/group/listmember.js` |
| `.listmutemember` | Membuka mute member tertentu | `plugins/group/unmutemember.js` |
| `.listonline` | Fitur inactive | `plugins/group/groupinfo.js` |
| `.listreq` | Fitur accreq <all\|jumlah\|nomor> | `plugins/group/accreq.js` |
| `.listtoxic` | Lihat daftar kata toxic | `plugins/group/listtoxic.js` |
| `.listwar` | Aktif/nonaktifkan trigger list grup (ketik  | `plugins/group/listwar.js` |
| `.listwarn` | Lihat peringatan member (kosong = kamu) | `plugins/group/cekwarn.js` |
| `.lock` | Fitur lock | `plugins/group/lock.js` |
| `.lockbot` | Blokir command bot untuk member, hanya admin/owner yang bisa pakai | `plugins/group/mutegc.js` |
| `.magma` | Fitur magma (dari vanXone-pack) | `plugins/group/notifmagma.js` |
| `.makanreminder` | Atur pengingat waktu makan otomatis | `plugins/group/notifmakan.js` |
| `.mampir` | 🌸 × - vanXone </> Style - Ajak semua anggota mampir ke VT baru! (Admin Only, tag admin pengirim) | `plugins/group/mampir.js` |
| `.member` | Tag semua member biasa (bukan admin) kecuali bot & pengirim | `plugins/group/tagmember.js` |
| `.memberlist` | Menampilkan daftar anggota grup | `plugins/group/listmember.js` |
| `.members` | Tag semua member biasa (bukan admin) kecuali bot & pengirim | `plugins/group/tagmember.js` |
| `.mentionall` | Tag semua member dengan reply pesan | `plugins/group/totag.js` |
| `.menuam` | Fitur ammenu (dari vanXone-pack) | `plugins/group/Group-menuam.js` |
| `.modeam` | Fitur ammode (dari vanXone-pack) | `plugins/group/Group-ammode.js` |
| `.modegc` | Atur mode bot untuk grup ini | `plugins/group/botmodegc.js` |
| `.mulaiabsen` | Mulai sesi absen di grup (admin only) | `plugins/group/mulaiabsen.js` |
| `.mutebot` | Bot hanya merespons admin di grup ini | `plugins/group/botmute.js` |
| `.mutegc` | Blokir command bot untuk member, hanya admin/owner yang bisa pakai | `plugins/group/mutegc.js` |
| `.mutegrup` | Blokir command bot untuk member, hanya admin/owner yang bisa pakai | `plugins/group/mutegc.js` |
| `.mutemember` | Bisukan member tertentu (pesan akan dihapus bot) | `plugins/group/mutemember.js` |
| `.mutmember` | Bisukan member tertentu (pesan akan dihapus bot) | `plugins/group/mutemember.js` |
| `.newlink` | Reset link invite grup | `plugins/group/resetlinkgc.js` |
| `.nodoc` | Mengatur antidocument di grup | `plugins/group/antidocument.js` |
| `.nodocument` | Mengatur antidocument di grup | `plugins/group/antidocument.js` |
| `.nojudi` | Deteksi konten judol di grup | `plugins/group/antijudol.js` |
| `.nomedia` | Mengatur antimedia di grup (blokir gambar/video/audio/dokumen) | `plugins/group/antimedia.js` |
| `.nophising` | Deteksi konten phising di grup | `plugins/group/antiphising.js` |
| `.nosticker` | Mengatur antisticker di grup | `plugins/group/antisticker.js` |
| `.notifclose` | Toggle notifikasi saat grup ditutup | `plugins/group/notifclosegroup.js` |
| `.notifclosegroup` | Toggle notifikasi saat grup ditutup | `plugins/group/notifclosegroup.js` |
| `.notifdemote` | Toggle notifikasi saat ada yang dicopot dari admin | `plugins/group/notifdemote.js` |
| `.notifgantitag` | Mengatur notifikasi perubahan label/tag member | `plugins/group/notifgantitag.js` |
| `.notiflabel` | Mengatur notifikasi perubahan label/tag member | `plugins/group/notifgantitag.js` |
| `.notiflevel` | Fitur guard | `plugins/group/guard.js` |
| `.notifmakan` | Atur pengingat waktu makan otomatis | `plugins/group/notifmakan.js` |
| `.notifopen` | Toggle notifikasi saat grup dibuka | `plugins/group/notifopengroup.js` |
| `.notifopengroup` | Toggle notifikasi saat grup dibuka | `plugins/group/notifopengroup.js` |
| `.notifpromote` | Toggle notifikasi saat ada yang dijadikan admin | `plugins/group/notifpromote.js` |
| `.notifsholat` | Toggle notifikasi sholat untuk grup ini | `plugins/group/notifsholat.js` |
| `.notifsolat` | Toggle notifikasi sholat untuk grup ini | `plugins/group/notifsholat.js` |
| `.notiftag` | Mengatur notifikasi perubahan label/tag member | `plugins/group/notifgantitag.js` |
| `.notiftidur` | Atur pengingat waktu tidur otomatis | `plugins/group/notiftidur.js` |
| `.oagc` | Atur onlyadmin per grup (terpisah dari onlyadmin global) | `plugins/group/onlyadmingc.js` |
| `.online` | Cek member yang online di grup | `plugins/group/cekonline.js` |
| `.onlyadmingc` | Atur onlyadmin per grup (terpisah dari onlyadmin global) | `plugins/group/onlyadmingc.js` |
| `.onlyadminstatus` | Cek status mode onlyadmin di grup | `plugins/group/cekononlyadmin.js` |
| `.onlygroupadmin` | Batasi akses bot hanya untuk admin (per grup) | `plugins/group/groupadmin.js` |
| `.open` | Buka grup (semua member boleh chat) | `plugins/group/open.js` |
| `.openabsen` | Mulai sesi absen di grup (admin only) | `plugins/group/mulaiabsen.js` |
| `.opengc` | Fitur opengc (dari vanXone-pack) | `plugins/group/group-manage.js` |
| `.panggilsider` | Memanggil member tidak aktif dengan gaya idol ekspresif ✨ | `plugins/group/tagsider.js` |
| `.pasangan` | Pasangkan dua member acak (hiburan) | `plugins/group/pasangan.js` |
| `.pemenang` | Admin: undi pemenang acak dari member grup (tanpa admin & bot) | `plugins/group/giveaway.js` |
| `.pengumuman` | Admin: kirim pengumuman rapi dan tag semua member secara tersembunyi | `plugins/group/pengumuman.js` |
| `.peringatan` | Beri peringatan ke member (kick otomatis di batas warn) | `plugins/group/warn.js` |
| `.perkenalan` | Tampilkan pesan intro grup | `plugins/group/intro.js` |
| `.permintaanmasuk` | Lihat, setujui, atau tolak permintaan bergabung grup | `plugins/group/joinreq.js` |
| `.pesansementara` | Pesan sementara, kunci info grup, dan izin menambah member | `plugins/group/gcsetting.js` |
| `.pinchat` | Pin pesan penting di grup | `plugins/group/pinchat.js` |
| `.pinmsg` | Pin pesan penting di grup | `plugins/group/pinchat.js` |
| `.pollhasil` | Fitur poll | `plugins/group/poll.js` |
| `.pollstop` | Fitur poll | `plugins/group/poll.js` |
| `.ppfull` | Set Foto Profil Group/Bot tanpa crop (Full Size) | `plugins/group/fullpp.js` |
| `.ppgc` | Mengambil foto profile group | `plugins/group/getppgc.js` |
| `.presensi` | Absensi grup: admin buka sesi, member tekan Hadir | `plugins/group/absen.js` |
| `.promote` | Jadikan admin | `plugins/group/promote.js` |
| `.publicgc` | Aktifkan mode public hanya di grup ini | `plugins/group/publicthisgc.js` |
| `.publicgroup` | Aktifkan mode public hanya di grup ini | `plugins/group/publicthisgc.js` |
| `.publicthisgc` | Aktifkan mode public hanya di grup ini | `plugins/group/publicthisgc.js` |
| `.publicthisgroup` | Aktifkan mode public hanya di grup ini | `plugins/group/publicthisgc.js` |
| `.randomtag` | Pilih member acak: "siapa yang paling ..." atau tag N member acak | `plugins/group/siapa.js` |
| `.rankgrup` | Fitur xpchat | `plugins/group/xpchat.js` |
| `.rekapgrup` | Rekap aktivitas grup 24 jam: user paling aktif, command terpopuler, total pesan | `plugins/group/groupsummary.js` |
| `.remantilink` | Menghapus link dari daftar antilink | `plugins/group/delantilink.js` |
| `.removeall` | Kick semua member sekaligus (Instan) | `plugins/group/kickall.js` |
| `.removesticker` | Hapus sticker command | `plugins/group/delstickercmd.js` |
| `.removetoxic` | Hapus kata toxic dari daftar | `plugins/group/deltoxic.js` |
| `.remtoxic` | Hapus kata toxic dari daftar | `plugins/group/deltoxic.js` |
| `.reqjoin` | Lihat, setujui, atau tolak permintaan bergabung grup | `plugins/group/joinreq.js` |
| `.reqnotif` | Fitur accreq <all\|jumlah\|nomor> | `plugins/group/accreq.js` |
| `.resetabsen` | Hapus/tutup sesi absen (admin only) | `plugins/group/hapusabsen.js` |
| `.resetactive` |  | `plugins/group/resettopaktif.js` |
| `.resetgoodbye` | Reset goodbye message ke default | `plugins/group/resetgoodbye.js` |
| `.resetgrouprules` | Reset rules grup ke default (admin only) | `plugins/group/resetrulesgrup.js` |
| `.resetintro` | Reset intro grup ke default (admin only) | `plugins/group/resetintro.js` |
| `.resetleaderboard` |  | `plugins/group/resettopaktif.js` |
| `.resetlink` | Reset link undangan grup | `plugins/group/revoke.js` |
| `.resetlinkgc` | Reset link invite grup | `plugins/group/resetlinkgc.js` |
| `.resetrulesgrup` | Reset rules grup ke default (admin only) | `plugins/group/resetrulesgrup.js` |
| `.resetsider` | Fitur ceksider (dari vanXone-pack) | `plugins/group/group-sider.js` |
| `.resettopaktif` |  | `plugins/group/resettopaktif.js` |
| `.resetwarn` | Kurangi 1 warn (resetwarn = hapus semua) | `plugins/group/unwarn.js` |
| `.resetwelcome` | Reset welcome message ke default | `plugins/group/resetwelcome.js` |
| `.revoke` | Reset link undangan grup | `plugins/group/revoke.js` |
| `.revokelink` | Reset link invite grup | `plugins/group/resetlinkgc.js` |
| `.risetsider` |  | `plugins/group/risetsider.js` |
| `.rpg` | Mengaktifkan atau menonaktifkan fitur RPG di grup | `plugins/group/rpg.js` |
| `.rules` | Lihat aturan grup | `plugins/group/rules.js` |
| `.rulesgrup` | Menampilkan rules dan aturan grup secara lengkap | `plugins/group/rulesgrup.js` |
| `.sambutowner` | Mengatur fitur sambutan otomatis saat owner muncul setelah lama idle | `plugins/group/autosambut.js` |
| `.sayhi` | 🌸 × - vanXone </> Style - Ajak semua anggota mampir ke VT baru! (Admin Only, tag admin pengirim) | `plugins/group/mampir.js` |
| `.schedulegroup` | Jadwal buka/tutup grup otomatis | `plugins/group/jadwalgroup.js` |
| `.security` | Fitur security | `plugins/group/security.js` |
| `.securitygrup` | Preset keamanan grup ketat untuk berbagai proteksi × - vanXone </> | `plugins/group/groupsecurity.js` |
| `.selamatdatang` | Tampilkan pesan intro grup | `plugins/group/intro.js` |
| `.selfgc` | Aktifkan mode self hanya di grup ini | `plugins/group/selfthisgc.js` |
| `.selfgroup` | Aktifkan mode self hanya di grup ini | `plugins/group/selfthisgc.js` |
| `.selfthisgc` | Aktifkan mode self hanya di grup ini | `plugins/group/selfthisgc.js` |
| `.selfthisgroup` | Aktifkan mode self hanya di grup ini | `plugins/group/selfthisgc.js` |
| `.setalkick` | Mengubah batas peringatan AntiLinkKick | `plugins/group/setantilinkkick.js` |
| `.setantilinkkick` | Mengubah batas peringatan AntiLinkKick | `plugins/group/setantilinkkick.js` |
| `.setantlinkkick` | Mengubah batas peringatan AntiLinkKick | `plugins/group/setantilinkkick.js` |
| `.setaturan` | Atur aturan grup (hapus dengan .setrules hapus) | `plugins/group/setrules.js` |
| `.setaturangrup` | Set rules/aturan grup custom (admin only) | `plugins/group/setrulesgrup.js` |
| `.setdesc` | Ganti deskripsi grup | `plugins/group/setdesc.js` |
| `.setdescgc` | Mengubah deskripsi grup | `plugins/group/setdeskgc.js` |
| `.setdesk` | Mengubah deskripsi grup | `plugins/group/setdeskgc.js` |
| `.setdeskgc` | Mengubah deskripsi grup | `plugins/group/setdeskgc.js` |
| `.setdeskripsi` | Ganti deskripsi grup | `plugins/group/setdesc.js` |
| `.setfotogc` | Ganti foto grup (kirim/reply gambar) | `plugins/group/setppgc.js` |
| `.setgc` | Fitur settings | `plugins/group/settings.js` |
| `.setgoodbye` | Set custom goodbye message | `plugins/group/setgoodbye.js` |
| `.setgrouprules` | Set rules/aturan grup custom (admin only) | `plugins/group/setrulesgrup.js` |
| `.setintro` | Fitur intro | `plugins/group/intro-x.js` |
| `.setlinkkick` | Mengubah batas peringatan AntiLinkKick | `plugins/group/setantilinkkick.js` |
| `.setmodegc` | Atur mode bot untuk grup ini | `plugins/group/botmodegc.js` |
| `.setname` | Ganti nama grup | `plugins/group/setname.js` |
| `.setnamegc` | Ganti nama grup | `plugins/group/setname.js` |
| `.setperkenalan` | Set pesan intro grup (admin only) | `plugins/group/setintro.js` |
| `.setppfull` | Set Foto Profil Group/Bot tanpa crop (Full Size) | `plugins/group/fullpp.js` |
| `.setppgc` | Ganti foto grup (kirim/reply gambar) | `plugins/group/setppgc.js` |
| `.setrules` | Atur aturan grup (hapus dengan .setrules hapus) | `plugins/group/setrules.js` |
| `.setrulesgrup` | Set rules/aturan grup custom (admin only) | `plugins/group/setrulesgrup.js` |
| `.setslowmode` | Slowmode grup — batasi kecepatan pesan member | `plugins/group/slowmode.js` |
| `.setsticker` | Jadikan sticker sebagai shortcut command | `plugins/group/addcmdsticker.js` |
| `.setting` | Fitur setting | `plugins/group/setting.js` |
| `.settings` | Fitur settings | `plugins/group/settings.js` |
| `.settingsgc` | Fitur settings | `plugins/group/settings.js` |
| `.settop` | Mengatur variant tampilan top 5 | `plugins/group/settop.js` |
| `.setultah` | Simpan tanggal ulang tahunmu (hapus: .setultah hapus) | `plugins/group/setultah.js` |
| `.setwarn` | Fitur setwarn | `plugins/group/warn-x.js` |
| `.setwelcome` | Fitur welcome | `plugins/group/welcome-x.js` |
| `.siapa` | Pilih member acak: "siapa yang paling ..." atau tag N member acak | `plugins/group/siapa.js` |
| `.siapayang` | Pilih member acak: "siapa yang paling ..." atau tag N member acak | `plugins/group/siapa.js` |
| `.siapayangonline` | Cek member yang online di grup | `plugins/group/cekonline.js` |
| `.sider` | Daftar member yang belum pernah chat (silent reader) | `plugins/group/sider.js` |
| `.silent` | Fitur silent (dari vanXone-pack) | `plugins/group/bungkam.js` |
| `.silentmember` | Bisukan member tertentu (pesan akan dihapus bot) | `plugins/group/mutemember.js` |
| `.silentreader` | Daftar member yang belum pernah chat (silent reader) | `plugins/group/sider.js` |
| `.sisasewa` | Cek sisa waktu sewa bot di grup ini | `plugins/group/checksewa.js` |
| `.sleepreminder` | Atur pengingat waktu tidur otomatis | `plugins/group/notiftidur.js` |
| `.slow` | Slowmode grup — batasi kecepatan pesan member | `plugins/group/slowmode.js` |
| `.slowmode` | Slowmode grup — batasi kecepatan pesan member | `plugins/group/slowmode.js` |
| `.smarttrigger` | Mengatur autoreply/smart triggers per grup | `plugins/group/autoreply.js` |
| `.smarttriggers` | Mengatur autoreply/smart triggers per grup | `plugins/group/autoreply.js` |
| `.spam-close` | Otomatis menutup grup saat member mengirim 5 pesan beruntun | `plugins/group/spamclose.js` |
| `.spamclose` | Otomatis menutup grup saat member mengirim 5 pesan beruntun | `plugins/group/spamclose.js` |
| `.spammention` | Spam tag ke user tertentu (gunakan \| untuk jumlah khusus) | `plugins/group/spamtag.js` |
| `.spamtag` | Spam tag ke user tertentu (gunakan \| untuk jumlah khusus) | `plugins/group/spamtag.js` |
| `.startabsen` | Mulai sesi absen di grup (admin only) | `plugins/group/mulaiabsen.js` |
| `.statgrup` | Statistik komposisi grup (owner/admin/member, nomor negara) | `plugins/group/cekmember.js` |
| `.statsgroup` | Menampilkan statistik dasar grup saat ini | `plugins/group/groupstats.js` |
| `.statsgrup` | Menampilkan statistik dasar grup saat ini | `plugins/group/groupstats.js` |
| `.statusadminonly` | Cek status mode onlyadmin di grup | `plugins/group/cekononlyadmin.js` |
| `.stickeradd` | Jadikan sticker sebagai shortcut command | `plugins/group/addcmdsticker.js` |
| `.storygc` | Upload story untuk grup (border hijau) | `plugins/group/upsw.js` |
| `.swapadmin` | Menghapus semua admin saat ini dan menjadikan owner bot sebagai admin tunggal | `plugins/group/swapadmin.js` |
| `.swgc` |  | `plugins/group/swgc.js` |
| `.swgcadmin` | Post Story Group (border hijau) khusus untuk Admin di grup ini | `plugins/group/upswgc.js` |
| `.tag` | Fitur tag | `plugins/group/tagall-hidetag.js` |
| `.tagadmin` | Daftar & tag admin grup | `plugins/group/listadmin.js` |
| `.tagall` | Tag semua member | `plugins/group/tagall.js` |
| `.tagall2` | Tag semua member dengan reply pesan | `plugins/group/totag.js` |
| `.tagmember` | Tag semua member biasa (bukan admin) kecuali bot & pengirim | `plugins/group/tagmember.js` |
| `.tagnonaktif` | Memanggil member tidak aktif dengan gaya idol ekspresif ✨ | `plugins/group/tagsider.js` |
| `.tagsider` | Memanggil member tidak aktif dengan gaya idol ekspresif ✨ | `plugins/group/tagsider.js` |
| `.tam` | Lihat top member paling aktif di grup | `plugins/group/tam.js` |
| `.tambahtoxic` | Tambah kata toxic ke daftar | `plugins/group/addtoxic.js` |
| `.tesgb` | Preview/test tampilan goodbye message di grup ini | `plugins/group/tesgoodbye.js` |
| `.tesgoodbye` | Preview/test tampilan goodbye message di grup ini | `plugins/group/tesgoodbye.js` |
| `.testgoodbye` | Preview/test tampilan goodbye message di grup ini | `plugins/group/tesgoodbye.js` |
| `.testwelcome` | Preview/test tampilan welcome message di grup ini | `plugins/group/teswelcome.js` |
| `.teswc` | Preview/test tampilan welcome message di grup ini | `plugins/group/teswelcome.js` |
| `.teswelcome` | Preview/test tampilan welcome message di grup ini | `plugins/group/teswelcome.js` |
| `.tidurreminder` | Atur pengingat waktu tidur otomatis | `plugins/group/notiftidur.js` |
| `.togglegame` | Mengaktifkan atau menonaktifkan fitur game di grup | `plugins/group/game.js` |
| `.togglerpg` | Mengaktifkan atau menonaktifkan fitur RPG di grup | `plugins/group/rpg.js` |
| `.tolakjoin` | Fitur accreq <all\|jumlah\|nomor> | `plugins/group/accreq.js` |
| `.tolakreq` | Fitur accreq <all\|jumlah\|nomor> | `plugins/group/accreq.js` |
| `.topabsen` | Fitur absen | `plugins/group/absen-x.js` |
| `.topactive` | Lihat top member paling aktif di grup | `plugins/group/tam.js` |
| `.topaktif` | Member paling aktif di grup (sejak bot mulai mencatat) | `plugins/group/topchat.js` |
| `.topchat` | Member paling aktif di grup (sejak bot mulai mencatat) | `plugins/group/topchat.js` |
| `.topmember` | Lihat top member paling aktif di grup | `plugins/group/tam.js` |
| `.topstyle` | Mengatur variant tampilan top 5 | `plugins/group/settop.js` |
| `.topvariant` | Mengatur variant tampilan top 5 | `plugins/group/settop.js` |
| `.toxic` | Anti kata toxic di grup (on/off) | `plugins/group/antitoxic-extra.js` |
| `.toxiclist` | Lihat daftar kata toxic | `plugins/group/listtoxic.js` |
| `.triggerlist` | Aktif/nonaktifkan trigger list grup (ketik  | `plugins/group/listwar.js` |
| `.trusted` | Fitur gsetting | `plugins/group/guardtools.js` |
| `.tukaradmin` | Menghapus semua admin saat ini dan menjadikan owner bot sebagai admin tunggal | `plugins/group/swapadmin.js` |
| `.tutup` | Tutup grup (hanya admin boleh chat) | `plugins/group/close.js` |
| `.tutupabsen` | Hapus/tutup sesi absen (admin only) | `plugins/group/hapusabsen.js` |
| `.tutupjam` | Fitur bukajam (dari vanXone-pack) | `plugins/group/group-jadwalbukatutup.js` |
| `.ulangtahun` | Daftar ulang tahun member grup yang akan datang | `plugins/group/ultah.js` |
| `.ultah` | Daftar ulang tahun member grup yang akan datang | `plugins/group/ultah.js` |
| `.ultahku` | Simpan tanggal ulang tahunmu (hapus: .setultah hapus) | `plugins/group/setultah.js` |
| `.unbisukan` | Membuka mute grup | `plugins/group/unmute.js` |
| `.unbisukanmember` | Membuka mute member tertentu | `plugins/group/unmutemember.js` |
| `.unblockbot` | Buka blokir command bot untuk member di grup | `plugins/group/unmutegc.js` |
| `.undi` | Undi pemenang acak dari member grup | `plugins/group/undi.js` |
| `.unlockbot` | Buka blokir command bot untuk member di grup | `plugins/group/unmutegc.js` |
| `.unmutebot` | Buka blokir command bot untuk member di grup | `plugins/group/unmutegc.js` |
| `.unmutegc` | Buka blokir command bot untuk member di grup | `plugins/group/unmutegc.js` |
| `.unmutegrup` | Buka blokir command bot untuk member di grup | `plugins/group/unmutegc.js` |
| `.unmutemember` | Membuka mute member tertentu | `plugins/group/unmutemember.js` |
| `.unmutmember` | Membuka mute member tertentu | `plugins/group/unmutemember.js` |
| `.unsilentmember` | Membuka mute member tertentu | `plugins/group/unmutemember.js` |
| `.unsticker` | Hapus sticker command | `plugins/group/delstickercmd.js` |
| `.unwarn` | Kurangi 1 warn (resetwarn = hapus semua) | `plugins/group/unwarn.js` |
| `.up` | Fitur up (dari vanXone-pack) | `plugins/group/group-upswgc.js` |
| `.upstory` | Upload story untuk grup (border hijau) | `plugins/group/upsw.js` |
| `.upsw` | Upload story untuk grup (border hijau) | `plugins/group/upsw.js` |
| `.vkick` | Perintah votekick | `plugins/group/votekick.js` |
| `.vkik` | Perintah votekick | `plugins/group/votekick.js` |
| `.votekick` | Perintah votekick | `plugins/group/votekick.js` |
| `.warn` | Beri peringatan ke member (kick otomatis di batas warn) | `plugins/group/warn.js` |
| `.wc` | Mengatur welcome message untuk grup | `plugins/group/welcome-2.js` |
| `.welcome` | Fitur welcome | `plugins/group/welcome-x.js` |
| `.whosonline` | Cek member yang online di grup | `plugins/group/cekonline.js` |
| `.xpchat` | Fitur xpchat | `plugins/group/xpchat.js` |

### search — 154 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.advance-comparation` | Bandingkan dua perangkat (smartphone, tablet, laptop, dll) | `plugins/search/comparation.js` |
| `.alkitabharian` | Fitur ayatharian | `plugins/search/ayatharian.js` |
| `.alma` | Fitur alma | `plugins/search/alma.js` |
| `.alquran` | Fitur quran | `plugins/search/quran.js` |
| `.amfind` | Cari preset Alight Motion di komentar TikTok | `plugins/search/amfind.js` |
| `.an1` | Cari dan download APK MOD dari Android1 | `plugins/search/android1.js` |
| `.an1dl` | Download APK dari Android1 | `plugins/search/android1-get.js` |
| `.an1get` | Download APK dari Android1 | `plugins/search/android1-get.js` |
| `.android1` | Cari dan download APK MOD dari Android1 | `plugins/search/android1.js` |
| `.android1-get` | Download APK dari Android1 | `plugins/search/android1-get.js` |
| `.anime-checker` | Identifikasi judul anime dari gambar/screenshot | `plugins/search/animeapaini.js` |
| `.animeapaini` | Identifikasi judul anime dari gambar/screenshot | `plugins/search/animeapaini.js` |
| `.animechecker` | Identifikasi judul anime dari gambar/screenshot | `plugins/search/animeapaini.js` |
| `.animelink` | Handler untuk link download anime | `plugins/search/animelink.js` |
| `.animesearch` | Identifikasi judul anime dari gambar/screenshot | `plugins/search/animeapaini.js` |
| `.antam` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.apk` | Cari APK di ApkCombo | `plugins/search/apkcombo.js` |
| `.apkcombo` | Cari APK di ApkCombo | `plugins/search/apkcombo.js` |
| `.apkmod` | Cari dan download APK MOD Premium | `plugins/search/apkmod.js` |
| `.apkmod-get` | Download APK MOD dari hasil pencarian | `plugins/search/apkmod-get.js` |
| `.apkmodget` | Download APK MOD dari hasil pencarian | `plugins/search/apkmod-get.js` |
| `.apkp` | Cari APK di ApkPure | `plugins/search/apkpure.js` |
| `.apkpremium` | Cari dan download APK MOD Premium | `plugins/search/apkmod.js` |
| `.apkpure` | Cari APK di ApkPure | `plugins/search/apkpure.js` |
| `.apksearch` | Cari APK di ApkCombo | `plugins/search/apkcombo.js` |
| `.apkz` | Cari APK MOD di ApkZoic | `plugins/search/apkzoic.js` |
| `.apkzoic` | Cari APK MOD di ApkZoic | `plugins/search/apkzoic.js` |
| `.applemap` | Cari lokasi dan detail tempat menggunakan Apple Maps | `plugins/search/applemaps.js` |
| `.applemaps` | Cari lokasi dan detail tempat menggunakan Apple Maps | `plugins/search/applemaps.js` |
| `.artikel` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.asmaul` | Fitur quran | `plugins/search/quran.js` |
| `.asmaulhusna` | Fitur quran | `plugins/search/quran.js` |
| `.ayat` | Fitur quran | `plugins/search/quran.js` |
| `.ayatacak` | Fitur quran | `plugins/search/quran.js` |
| `.ayatharian` | Fitur ayatharian | `plugins/search/ayatharian.js` |
| `.bacamanga` | Membaca manga dari Shinigami | `plugins/search/mangaread.js` |
| `.bacaweb` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.bandingkan-device` | Bandingkan dua perangkat (smartphone, tablet, laptop, dll) | `plugins/search/comparation.js` |
| `.berita` | Fitur berita | `plugins/search/berita.js` |
| `.beritasumber` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.bilal` | Fitur bilal | `plugins/search/bilal.js` |
| `.bingimage` | Cari artwork di Pixiv | `plugins/search/bingimage.js` |
| `.bingimg` | Cari artwork di Pixiv | `plugins/search/bingimage.js` |
| `.bintang` | Fitur mistik | `plugins/search/mistik.js` |
| `.bmkg` | Fitur bmkg | `plugins/search/bmkg.js` |
| `.brain` | Cari jawaban di Brainly | `plugins/search/brainly.js` |
| `.brainly` | Cari jawaban di Brainly | `plugins/search/brainly.js` |
| `.briefing` | Fitur alma | `plugins/search/alma.js` |
| `.calendar` | Fitur chrona | `plugins/search/chrona.js` |
| `.call` | Putar musik dari YouTube lewat telpon | `plugins/search/playcall.js` |
| `.caramasak` | Cari resep makanan yang lengkap dan enak | `plugins/search/resep.js` |
| `.carianime` | Cari informasi lengkap anime | `plugins/search/carianime.js` |
| `.carifilm` | Cari dan tampilkan informasi film lengkap dari Movieku beserta link download dalam berbagai kualitas | `plugins/search/movieku.js` |
| `.carigambar` | Cari artwork di Pixiv | `plugins/search/bingimage.js` |
| `.carigd` | Cari level Geometry Dash berdasarkan nama | `plugins/search/searchgd.js` |
| `.carilagu` | Mencari detail sebuah lagu dari lirik atau potongan kata | `plugins/search/searchthatsong.js` |
| `.carilokasi` | Cari lokasi dan detail tempat menggunakan Apple Maps | `plugins/search/applemaps.js` |
| `.carimahasiswa` | Cari data Mahasiswa, Dosen, PT, dan Prodi dari PDDIKTI | `plugins/search/pddikti.js` |
| `.carimovie` | Cari dan tampilkan informasi film lengkap dari Movieku beserta link download dalam berbagai kualitas | `plugins/search/movieku.js` |
| `.carimusik` | Cari lagu dari berbagai sumber | `plugins/search/carimusik-extra.js` |
| `.caripixiv` | Cari artwork di Pixiv | `plugins/search/pixiv.js` |
| `.cariprompt` | Cari prompt AI di PromptHero.com | `plugins/search/promptsearch.js` |
| `.carittv2` | Cari video TikTok lalu kirim 5 video hasilnya sebagai album | `plugins/search/tiktoksearch2.js` |
| `.cekgempa` | Fitur cekgempa | `plugins/search/cekgempa.js` |
| `.chord` | Cari chord/kunci gitar lagu | `plugins/search/chords.js` |
| `.chords` | Cari chord/kunci gitar lagu | `plugins/search/chords.js` |
| `.chrona` | Fitur chrona | `plugins/search/chrona.js` |
| `.clip` | Imported from × - vanXone </> V4.6 | `plugins/search/clip.js` |
| `.codashop` | Cari game & cek harga top up di Codashop | `plugins/search/codashop.js` |
| `.compare` | Bandingkan dua perangkat (smartphone, tablet, laptop, dll) | `plugins/search/comparation.js` |
| `.cookpad` | Fitur cookpad <resep> | `plugins/search/cookpad.js` |
| `.cuacabmkg` | Fitur bmkg | `plugins/search/bmkg.js` |
| `.daerah` | Fitur infokota | `plugins/search/infokota.js` |
| `.dafont` | Cari font di DaFont | `plugins/search/nerdfont.js` |
| `.dafont-ambil` | Cari font di DaFont | `plugins/search/nerdfont-ambil.js` |
| `.datamurid` | Fitur murid | `plugins/search/murid.js` |
| `.date` | Fitur chrona | `plugins/search/chrona.js` |
| `.detik` | Fitur detik cari <kata> | `plugins/search/detik.js` |
| `.dikti` | Cari data Mahasiswa, Dosen, PT, dan Prodi dari PDDIKTI | `plugins/search/pddikti.js` |
| `.dlmusik` | Download lagu dari hasil carimusik | `plugins/search/getmusik.js` |
| `.donghua` | Fitur donghua (dari vanXone-pack) | `plugins/search/internet-donghua.js` |
| `.donghuadetail` | Fitur donghua (dari vanXone-pack) | `plugins/search/internet-donghua.js` |
| `.downloadmusik` | Download lagu dari hasil carimusik | `plugins/search/getmusik.js` |
| `.dracinema` | Fitur dracinema | `plugins/search/dracinema.js` |
| `.drama` | Cari drama di DramaBox | `plugins/search/dramabox.js` |
| `.dramabox` | Cari drama di DramaBox | `plugins/search/dramabox.js` |
| `.dramamelolo` | Cari daftar drama pendek berdasarkan kategori dari Melolo | `plugins/search/melolo.js` |
| `.dramasearch` | Cari drama di DramaBox | `plugins/search/dramabox.js` |
| `.emas` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.film` | Cari film dan nonton online | `plugins/search/film.js` |
| `.filmdetail` | Ambil detail film | `plugins/search/filmget.js` |
| `.filmget` | Ambil detail film | `plugins/search/filmget.js` |
| `.filminfo` | Ambil detail film | `plugins/search/filmget.js` |
| `.findgrup` | Cari grup WhatsApp berdasarkan keyword | `plugins/search/carigrup.js` |
| `.fontambil` | Cari font di DaFont | `plugins/search/nerdfont-ambil.js` |
| `.gdcoins` | 💖 Leaderboard Geometry Dash style × - vanXone </> (ID Version) | `plugins/search/gdleaderboard.js` |
| `.gdcreators` | 💖 Leaderboard Geometry Dash style × - vanXone </> (ID Version) | `plugins/search/gdleaderboard.js` |
| `.gddemons` | 💖 Leaderboard Geometry Dash style × - vanXone </> (ID Version) | `plugins/search/gdleaderboard.js` |
| `.gddiamonds` | 💖 Leaderboard Geometry Dash style × - vanXone </> (ID Version) | `plugins/search/gdleaderboard.js` |
| `.gdlb` | 💖 Leaderboard Geometry Dash style × - vanXone </> (ID Version) | `plugins/search/gdleaderboard.js` |
| `.gdleaderboard` | 💖 Leaderboard Geometry Dash style × - vanXone </> (ID Version) | `plugins/search/gdleaderboard.js` |
| `.gdmoons` | 💖 Leaderboard Geometry Dash style × - vanXone </> (ID Version) | `plugins/search/gdleaderboard.js` |
| `.gdsearch` | Cari level Geometry Dash berdasarkan nama | `plugins/search/searchgd.js` |
| `.gdstars` | 💖 Leaderboard Geometry Dash style × - vanXone </> (ID Version) | `plugins/search/gdleaderboard.js` |
| `.gdtop` | 💖 Leaderboard Geometry Dash style × - vanXone </> (ID Version) | `plugins/search/gdleaderboard.js` |
| `.gempa` | Fitur gempa | `plugins/search/gempa.js` |
| `.getapkmod` | Download APK MOD dari hasil pencarian | `plugins/search/apkmod-get.js` |
| `.getfilm` | Ambil detail film | `plugins/search/filmget.js` |
| `.getmusik` | Download lagu dari hasil carimusik | `plugins/search/getmusik.js` |
| `.gimage` | Mencari dan mendownload gambar dari Google | `plugins/search/gimage.js` |
| `.google` | Cari berita di Google News | `plugins/search/google.js` |
| `.googlenews` | Cari berita di Google News | `plugins/search/google.js` |
| `.growtopia` | Fitur growtopia | `plugins/search/growtopia.js` |
| `.grupwa` | Cari grup WhatsApp berdasarkan keyword | `plugins/search/carigrup.js` |
| `.gsearch` | Cari berita di Google News | `plugins/search/google.js` |
| `.gsm` | Cari spesifikasi HP di GSMArena | `plugins/search/gsmarena.js` |
| `.gsmarena` | Cari spesifikasi HP di GSMArena | `plugins/search/gsmarena.js` |
| `.gtrends` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.hargaemas` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.hariini` | Fitur alma | `plugins/search/alma.js` |
| `.harini` | Fitur alma | `plugins/search/alma.js` |
| `.hitunghari` | Fitur chrona | `plugins/search/chrona.js` |
| `.hokchar` | Fitur hokchar <nama> | `plugins/search/hokchar.js` |
| `.hurawatchdetail` | Fitur hurawatchdetail | `plugins/search/hurawatch_detail.js` |
| `.hurawatchhome` | Fitur hurawatchhome | `plugins/search/hurawatch_home.js` |
| `.hurawatchmovies` | Fitur hurawatchmovies | `plugins/search/hurawatch_movies.js` |
| `.hurawatchsearch` | Fitur hurawatchsearch | `plugins/search/hurawatch_search.js` |
| `.hurawatchtv` | Fitur hurawatchtv | `plugins/search/hurawatch_tv.js` |
| `.image` | Mencari dan mendownload gambar dari Google | `plugins/search/gimage.js` |
| `.imagesearch` | Cari artwork di Pixiv | `plugins/search/bingimage.js` |
| `.imdb` | Cari detail film atau serial dari IMDb/OMDb | `plugins/search/imdb.js` |
| `.imdbinfo` | Cari detail film atau serial dari IMDb/OMDb | `plugins/search/imdb.js` |
| `.indowebnovel` | Cari & baca web novel dari Indowebnovel langsung di chat | `plugins/search/novel.js` |
| `.infodaerah` | Fitur infokota | `plugins/search/infokota.js` |
| `.infokota` | Fitur infokota | `plugins/search/infokota.js` |
| `.infoloker` | Imported from × - vanXone </> V4.6 | `plugins/search/infoloker.js` |
| `.jadwalpuasa` | Fitur jadwalpuasa (dari vanXone-pack) | `plugins/search/internet-jadwalpuasa.js` |
| `.jadwalsalat` | Fitur bilal | `plugins/search/bilal.js` |
| `.jadwalsholat` | Fitur bilal | `plugins/search/bilal.js` |
| `.jasdor` | Fitur jasdor | `plugins/search/jasdor.js` |
| `.jawab` | Cari jawaban di Brainly | `plugins/search/brainly.js` |
| `.jh-amfind` | Cari preset Alight Motion di komentar TikTok | `plugins/search/amfind.js` |
| `.jkt48stalk` | Fitur stalkjkt (dari vanXone-pack) | `plugins/search/stalk-jkt.js` |
| `.jktstalk` | Fitur stalkjkt (dari vanXone-pack) | `plugins/search/stalk-jkt.js` |
| `.kabar` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.kbbi` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.kiblat` | Fitur bilal | `plugins/search/bilal.js` |
| `.komiku` | Fitur komiku (dari vanXone-pack) | `plugins/search/internet-komiku.js` |
| `.kripto` | Fitur kripto | `plugins/search/kripto.js` |
| `.kunci` | Cari chord/kunci gitar lagu | `plugins/search/chords.js` |
| `.kuncigitar` | Cari chord/kunci gitar lagu | `plugins/search/chords.js` |
| `.linkpreview` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.liputan6` | Fitur liputan6 | `plugins/search/liputan6.js` |
| `.liputan6news` | Fitur liputan6 | `plugins/search/liputan6.js` |
| `.lirikspotify` | Fitur lirikspotify | `plugins/search/lirikspotify.js` |
| `.livegoal` | Fitur livegoal | `plugins/search/livegoal.js` |
| `.lk21` | Cari film dan nonton online | `plugins/search/film.js` |
| `.loker` | Fitur searchjob | `plugins/search/searchjob.js` |
| `.lowongankerja` | Fitur searchjob | `plugins/search/searchjob.js` |
| `.lyric` | Cari lirik lagu | `plugins/search/lyrics.js` |
| `.mangalist` | Imported from × - vanXone </> V4.6 | `plugins/search/mangga-pop.js` |
| `.mangaread` | Membaca manga dari Shinigami | `plugins/search/mangaread.js` |
| `.mangatoon` | Cari komik di Mangatoon | `plugins/search/mangatoon.js` |
| `.mangatoonsearch` | Cari komik di Mangatoon | `plugins/search/mangatoon.js` |
| `.maps` | Cari lokasi dan detail tempat menggunakan Apple Maps | `plugins/search/applemaps.js` |
| `.mcaddons` | Mencari Minecraft Bedrock addon dan map terbaru | `plugins/search/mcaddons.js` |
| `.mcmap` | Mencari Minecraft Bedrock addon dan map terbaru | `plugins/search/mcaddons.js` |
| `.mcpe` | Cari map dan addon Minecraft PE dari MCPEDL | `plugins/search/mcpedl.js` |
| `.mcpedl` | Cari map dan addon Minecraft PE dari MCPEDL | `plugins/search/mcpedl.js` |
| `.mcpesearch` | Cari map dan addon Minecraft PE dari MCPEDL | `plugins/search/mcpedl.js` |
| `.meigen` | Cari prompt dari Meigen AI | `plugins/search/migen.js` |
| `.meigens` | Cari prompt dari Meigen AI | `plugins/search/migen.js` |
| `.melolo` | Cari daftar drama pendek berdasarkan kategori dari Melolo | `plugins/search/melolo.js` |
| `.melolodrama` | Cari daftar drama pendek berdasarkan kategori dari Melolo | `plugins/search/melolo.js` |
| `.mistik` | Fitur mistik | `plugins/search/mistik.js` |
| `.mltour` | Imported from × - vanXone </> V4.6 | `plugins/search/mltour.js` |
| `.modapk2` | Cari dan download APK MOD Premium | `plugins/search/apkmod.js` |
| `.movie` | Cari film dan nonton online | `plugins/search/film.js` |
| `.moviebox` | Fitur moviebox | `plugins/search/moviebox.js` |
| `.movieboxdetail` | Fitur movieboxdetail | `plugins/search/moviebox_detail.js` |
| `.movieboxfilter` | Fitur movieboxfilter | `plugins/search/moviebox_filter.js` |
| `.movieboxhome` | Fitur movieboxhome | `plugins/search/moviebox_home.js` |
| `.movieboxranking` | Fitur movieboxranking | `plugins/search/moviebox_ranking.js` |
| `.movieboxsearch` | Fitur movieboxsearch | `plugins/search/moviebox_search.js` |
| `.movieboxstream` | Fitur movieboxstream | `plugins/search/moviebox_stream.js` |
| `.movieboxtrending` | Fitur movieboxtrending | `plugins/search/moviebox_trending.js` |
| `.movieku` | Cari dan tampilkan informasi film lengkap dari Movieku beserta link download dalam berbagai kualitas | `plugins/search/movieku.js` |
| `.mread` | Membaca manga dari Shinigami | `plugins/search/mangaread.js` |
| `.mtoon` | Cari komik di Mangatoon | `plugins/search/mangatoon.js` |
| `.murid` | Fitur murid | `plugins/search/murid.js` |
| `.musiksearch` | Cari lagu dari berbagai sumber | `plugins/search/carimusik-extra.js` |
| `.nasa` | Fitur nasa <query> \| <halaman> \| <image/video/audio> | `plugins/search/nasa.js` |
| `.nerdfont` | Cari font di DaFont | `plugins/search/nerdfont.js` |
| `.nerdfont-ambil` | Cari font di DaFont | `plugins/search/nerdfont-ambil.js` |
| `.nisn` | Fitur murid | `plugins/search/murid.js` |
| `.nonton` | Cari film dan nonton online | `plugins/search/film.js` |
| `.novel` | Cari & baca web novel dari Indowebnovel langsung di chat | `plugins/search/novel.js` |
| `.npm` | Search package di NPM registry | `plugins/search/npm.js` |
| `.npmfind` | Search package di NPM registry | `plugins/search/npm.js` |
| `.npmjs` | Search package di NPM registry | `plugins/search/npm.js` |
| `.npmsearch` | Search package di NPM registry | `plugins/search/npm.js` |
| `.objectgeometrydash` | Cari, list, & download PNG objek Geometry Dash dari wiki resmi (geometrydash.wiki.gg) | `plugins/search/objectgeometrydash.js` |
| `.objgd` | Cari, list, & download PNG objek Geometry Dash dari wiki resmi (geometrydash.wiki.gg) | `plugins/search/objectgeometrydash.js` |
| `.objgdsearch` | Cari, list, & download PNG objek Geometry Dash dari wiki resmi (geometrydash.wiki.gg) | `plugins/search/objectgeometrydash.js` |
| `.og` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.p6` | Cari lagu di YouTube, pilih MP3 atau MP4 lewat tombol - versi 6 | `plugins/search/play6.js` |
| `.pap` | Minta pap cewe, cowo, atau femboy dari Pinterest | `plugins/search/pap.js` |
| `.papcewe` | Minta pap cewe, cowo, atau femboy dari Pinterest | `plugins/search/pap.js` |
| `.papcowo` | Minta pap cewe, cowo, atau femboy dari Pinterest | `plugins/search/pap.js` |
| `.papfemboy` | Minta pap cewe, cowo, atau femboy dari Pinterest | `plugins/search/pap.js` |
| `.pch` | Putar musik ke saluran (convert opus) | `plugins/search/playch.js` |
| `.pddikti` | Cari data Mahasiswa, Dosen, PT, dan Prodi dari PDDIKTI | `plugins/search/pddikti.js` |
| `.phonespec` | Cari spesifikasi HP di GSMArena | `plugins/search/gsmarena.js` |
| `.pin` | Fitur pinterest2 | `plugins/search/pinterest2-x.js` |
| `.pin2` | Cari satu gambar acak di Pinterest dengan tombol next | `plugins/search/pin2.js` |
| `.pin3` | Fitur pinterest3 | `plugins/search/pinterest3.js` |
| `.pindlrich` | Perintah pindlrich <search> <jumlah> | `plugins/search/pin2-2.js` |
| `.pinlive` | Fitur pinlive (dari vanXone-pack) | `plugins/search/search-pinlive.js` |
| `.pinlive2` | Fitur pinlive (dari vanXone-pack) | `plugins/search/search-pinlive.js` |
| `.pinrich` | Cari gambar Pinterest dalam bentuk grid Rich HTML yang bisa di-scroll | `plugins/search/pinsrich.js` |
| `.pins` | Cari gambar di Pinterest (album) | `plugins/search/ov-pin.js` |
| `.pins2` | Cari gambar di Pinterest (Carousel/Swipe) | `plugins/search/pinterest2.js` |
| `.pinsearch` | Cari gambar di Pinterest (album) | `plugins/search/ov-pin.js` |
| `.pinsearch2` | Cari gambar di Pinterest (Carousel/Swipe) | `plugins/search/pinterest2.js` |
| `.pinsr` | Cari gambar Pinterest dalam bentuk grid Rich HTML yang bisa di-scroll | `plugins/search/pinsrich.js` |
| `.pinsrich` | Cari gambar Pinterest dalam bentuk grid Rich HTML yang bisa di-scroll | `plugins/search/pinsrich.js` |
| `.pinstalk` | Fitur pinstalk (dari vanXone-pack) | `plugins/search/stalk-pinterest.js` |
| `.pinterest` | Fitur pinterest | `plugins/search/pinterest.js` |
| `.pinterest2` | Cari satu gambar acak di Pinterest dengan tombol next | `plugins/search/pin2.js` |
| `.pinterest3` | Fitur pinterest3 | `plugins/search/pinterest3.js` |
| `.pinterestrich` | Cari gambar Pinterest dalam bentuk grid Rich HTML yang bisa di-scroll | `plugins/search/pinsrich.js` |
| `.pinterestsearch` | Cari gambar di Pinterest (album) | `plugins/search/ov-pin.js` |
| `.pinterestsearch2` | Cari gambar di Pinterest (Carousel/Swipe) | `plugins/search/pinterest2.js` |
| `.pinterestv` | Search video Pinterest (album) | `plugins/search/pinvid.js` |
| `.pinterestvideo` | Fitur pinterestvideo (dari vanXone-pack) | `plugins/search/search-pinvideo.js` |
| `.pinv` | Search video Pinterest (album) | `plugins/search/pinvid.js` |
| `.pinvid` | Search video Pinterest (album) | `plugins/search/pinvid.js` |
| `.pinvideo` | Search video Pinterest (album) | `plugins/search/pinvid.js` |
| `.pinz` | Cari gambar Pinterest dalam bentuk grid Rich HTML yang bisa di-scroll | `plugins/search/pinsrich.js` |
| `.pixiv` | Cari artwork di Pixiv | `plugins/search/pixiv.js` |
| `.pixivsearch` | Cari artwork di Pixiv | `plugins/search/pixiv.js` |
| `.play6` | Cari lagu di YouTube, pilih MP3 atau MP4 lewat tombol - versi 6 | `plugins/search/play6.js` |
| `.playcall` | Putar musik dari YouTube lewat telpon | `plugins/search/playcall.js` |
| `.playmp4` | Cari dan putar video dari YouTube | `plugins/search/ov-playvid.js` |
| `.playsaluran` | Putar musik ke saluran (convert opus) | `plugins/search/playch.js` |
| `.playsc` | Cari dan download lagu dari SoundCloud | `plugins/search/playsoundcloud.js` |
| `.playsoundcloud` | Cari dan download lagu dari SoundCloud | `plugins/search/playsoundcloud.js` |
| `.playstore` | Fitur playstore <package> | `plugins/search/playstore-x.js` |
| `.playtiktok` | Cari dan kirim satu video TikTok terbaik | `plugins/search/playtiktok.js` |
| `.playvid` | Cari dan putar video dari YouTube | `plugins/search/ov-playvid.js` |
| `.playvideo` | Cari dan putar video dari YouTube | `plugins/search/ov-playvid.js` |
| `.preview` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.promptcari` | Cari prompt AI di PromptHero.com | `plugins/search/promptsearch.js` |
| `.prompthero` | Cari prompt AI di PromptHero.com | `plugins/search/promptsearch.js` |
| `.promptsearch` | Cari prompt AI di PromptHero.com | `plugins/search/promptsearch.js` |
| `.ps` | Imported from × - vanXone </> V4.6 | `plugins/search/playstore.js` |
| `.ptvs` | Cari video TikTok | `plugins/search/ptvsearch.js` |
| `.ptvsearch` | Cari video TikTok | `plugins/search/ptvsearch.js` |
| `.putar-play2` | Putar musik dari YouTube (Siputzx API) | `plugins/search/putar-play2.js` |
| `.qibla` | Fitur bilal | `plugins/search/bilal.js` |
| `.quran` | Fitur quran | `plugins/search/quran.js` |
| `.readmanga` | Membaca manga dari Shinigami | `plugins/search/mangaread.js` |
| `.readweb` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.resep` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.resepmasak` | Cari resep makanan yang lengkap dan enak | `plugins/search/resep.js` |
| `.resepmasakan` | Cari resep makanan yang lengkap dan enak | `plugins/search/resep.js` |
| `.reverseimage` | Fitur yandexreverse | `plugins/search/yandex-reverse.js` |
| `.rss` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.salat` | Fitur bilal | `plugins/search/bilal.js` |
| `.sauceanime` | Identifikasi judul anime dari gambar/screenshot | `plugins/search/animeapaini.js` |
| `.scrapekit` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.scs` | Cari lagu di SoundCloud | `plugins/search/soundcloud-extra.js` |
| `.searchanime` | Identifikasi judul anime dari gambar/screenshot | `plugins/search/animeapaini.js` |
| `.searchcode` | Imported from × - vanXone </> V4.6 | `plugins/search/searchcode.js` |
| `.searchgd` | Cari level Geometry Dash berdasarkan nama | `plugins/search/searchgd.js` |
| `.searchgrup` | Cari grup WhatsApp berdasarkan keyword | `plugins/search/carigrup.js` |
| `.searchjob` | Fitur searchjob | `plugins/search/searchjob.js` |
| `.searchlevel` | Cari level Geometry Dash berdasarkan nama | `plugins/search/searchgd.js` |
| `.searchmangatoon` | Cari komik di Mangatoon | `plugins/search/mangatoon.js` |
| `.searchmcpe` | Cari map dan addon Minecraft PE dari MCPEDL | `plugins/search/mcpedl.js` |
| `.searchmovie` | Fitur moviebox | `plugins/search/moviebox.js` |
| `.searchmusik` | Cari lagu dari berbagai sumber | `plugins/search/carimusik-extra.js` |
| `.searchobjgd` | Cari, list, & download PNG objek Geometry Dash dari wiki resmi (geometrydash.wiki.gg) | `plugins/search/objectgeometrydash.js` |
| `.searchprompt` | Cari prompt AI di PromptHero.com | `plugins/search/promptsearch.js` |
| `.searchthatsong` | Mencari detail sebuah lagu dari lirik atau potongan kata | `plugins/search/searchthatsong.js` |
| `.searchtiktok` | Cari video TikTok | `plugins/search/ttsearch.js` |
| `.searchtiktok2` | Cari video TikTok lalu kirim 5 video hasilnya sebagai album | `plugins/search/tiktoksearch2.js` |
| `.searchtiktokfoto` | Cari foto TikTok dan kirim album gambar | `plugins/search/tiktokfoto.js` |
| `.setkota` | Fitur alma | `plugins/search/alma.js` |
| `.setlahir` | Fitur alma | `plugins/search/alma.js` |
| `.shalat` | Fitur bilal | `plugins/search/bilal.js` |
| `.shio` | Fitur mistik | `plugins/search/mistik.js` |
| `.sholat` | Fitur bilal | `plugins/search/bilal.js` |
| `.sigstick` | Fitur stickerfind (dari vanXone-pack) | `plugins/search/stickersearch.js` |
| `.soundmeme2` | Imported from × - vanXone </> V4.6 | `plugins/search/soundmeme.js` |
| `.spch` | Putar lagu Spotify ke saluran (convert opus) | `plugins/search/splaych.js` |
| `.spek` | Mencari spesifikasi lengkap smartphone dari Carisinyal. | `plugins/search/carisinyal.js` |
| `.spekhp` | Mencari spesifikasi lengkap smartphone dari Carisinyal. | `plugins/search/carisinyal.js` |
| `.spesifikasi` | Mencari spesifikasi lengkap smartphone dari Carisinyal. | `plugins/search/carisinyal.js` |
| `.splay` | Putar musik dari Spotify | `plugins/search/spotplay.js` |
| `.splaych` | Putar lagu Spotify ke saluran (convert opus) | `plugins/search/splaych.js` |
| `.spoplaych` | Putar lagu Spotify ke saluran (convert opus) | `plugins/search/splaych.js` |
| `.spotifylirik` | Fitur lirikspotify | `plugins/search/lirikspotify.js` |
| `.spotifysaluran` | Putar lagu Spotify ke saluran (convert opus) | `plugins/search/splaych.js` |
| `.spotifysearch` | Mencari daftar lagu di Spotify berdasarkan judul atau artis | `plugins/search/spotify.js` |
| `.spotlyrics` | Fitur lirikspotify | `plugins/search/lirikspotify.js` |
| `.spotplay` | Putar musik dari Spotify | `plugins/search/spotplay.js` |
| `.spsearch` | Mencari daftar lagu di Spotify berdasarkan judul atau artis | `plugins/search/spotify.js` |
| `.stalkgi` | Fitur stalkgi (dari vanXone-pack) | `plugins/search/stalk-genshin.js` |
| `.stalkjkt` | Fitur stalkjkt (dari vanXone-pack) | `plugins/search/stalk-jkt.js` |
| `.stalktg` | Fitur stalktg (dari vanXone-pack) | `plugins/search/stalk-tguser.js` |
| `.stalktgch` | Fitur stalktgch (dari vanXone-pack) | `plugins/search/stalk-tgch.js` |
| `.stalktggroup` | Fitur stalktggroup (dari vanXone-pack) | `plugins/search/stalk-tggroup.js` |
| `.stalktiktok` | Fitur stalktiktok (dari vanXone-pack) | `plugins/search/stalk-tiktok.js` |
| `.stalkttrepost` | Fitur stalkttrepost (dari vanXone-pack) | `plugins/search/stalk-ttrepost.js` |
| `.stalkwach` | Fitur stalkwach (dari vanXone-pack) | `plugins/search/stalk-wach.js` |
| `.stickerfind` | Fitur stickerfind (dari vanXone-pack) | `plugins/search/stickersearch.js` |
| `.stickerwa` | Cari sticker WhatsApp | `plugins/search/stikerwa.js` |
| `.stikerwa` | Cari sticker WhatsApp | `plugins/search/stikerwa.js` |
| `.stkrwa` | Cari sticker WhatsApp | `plugins/search/stikerwa.js` |
| `.sts` | Mencari detail sebuah lagu dari lirik atau potongan kata | `plugins/search/searchthatsong.js` |
| `.surah` | Fitur quran | `plugins/search/quran.js` |
| `.tanggal` | Fitur chrona | `plugins/search/chrona.js` |
| `.tencent` | Fitur tencent <kata kunci / link> | `plugins/search/tencent.js` |
| `.tgchstalk` | Fitur stalktgch (dari vanXone-pack) | `plugins/search/stalk-tgch.js` |
| `.tggroupstalk` | Fitur stalktggroup (dari vanXone-pack) | `plugins/search/stalk-tggroup.js` |
| `.tgram` | Imported from × - vanXone </> V4.6 | `plugins/search/telegramch.js` |
| `.tgstalk` | Fitur stalktg (dari vanXone-pack) | `plugins/search/stalk-tguser.js` |
| `.tiktok-repost` | Fitur ttrepost <username> [semua\|nomor] | `plugins/search/tiktok-repost.js` |
| `.tiktokfoto` | Cari foto TikTok dan kirim album gambar | `plugins/search/tiktokfoto.js` |
| `.tiktokphoto` | Fitur tiktokphoto | `plugins/search/tiktokphoto.js` |
| `.tiktokplay` | Cari dan kirim satu video TikTok terbaik | `plugins/search/playtiktok.js` |
| `.tiktoks` | Fitur tiktoks <query> | `plugins/search/tiktoks.js` |
| `.tiktoksearch` | Fitur tiktoks <query> | `plugins/search/tiktoks.js` |
| `.tiktoksearch2` | Cari video TikTok lalu kirim 5 video hasilnya sebagai album | `plugins/search/tiktoksearch2.js` |
| `.tiktoksearchvideo` | Fitur tiktoksearchvideo (dari vanXone-pack) | `plugins/search/ttsearch-2.js` |
| `.today` | Fitur alma | `plugins/search/alma.js` |
| `.toproblox` | Imported from × - vanXone </> V4.6 | `plugins/search/roblox.js` |
| `.trend` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.trending` | Fitur scrapekit kabar | `plugins/search/scrapekit.js` |
| `.ttfoto` | Cari foto TikTok dan kirim album gambar | `plugins/search/tiktokfoto.js` |
| `.ttphoto` | Fitur tiktokphoto | `plugins/search/tiktokphoto.js` |
| `.ttphotosearch` | Cari foto TikTok dan kirim album gambar | `plugins/search/tiktokfoto.js` |
| `.ttplay` | Cari dan kirim satu video TikTok terbaik | `plugins/search/playtiktok.js` |
| `.ttrepost` | Fitur stalkttrepost (dari vanXone-pack) | `plugins/search/stalk-ttrepost.js` |
| `.ttsearch` | Fitur tiktoks <query> | `plugins/search/tiktoks.js` |
| `.ttsearch2` | Cari video TikTok lalu kirim 5 video hasilnya sebagai album | `plugins/search/tiktoksearch2.js` |
| `.uptodown` | Imported from × - vanXone </> V4.6 | `plugins/search/uptodown.js` |
| `.viu` | Fitur viu | `plugins/search/viu.js` |
| `.wachstalk` | Fitur stalkwach (dari vanXone-pack) | `plugins/search/stalk-wach.js` |
| `.waktusalat` | Fitur bilal | `plugins/search/bilal.js` |
| `.wallpaper` | Fitur wallpaper | `plugins/search/wallpaper.js` |
| `.wallpapers` | Fitur wallpaper | `plugins/search/wallpaper.js` |
| `.wasearch` | Cari sticker WhatsApp | `plugins/search/stikerwa.js` |
| `.wassticker` | Cari sticker WhatsApp | `plugins/search/stikerwa.js` |
| `.webnovel` | Cari & baca web novel dari Indowebnovel langsung di chat | `plugins/search/novel.js` |
| `.weton` | Fitur mistik | `plugins/search/mistik.js` |
| `.whatanime` | Identifikasi judul anime dari gambar/screenshot | `plugins/search/animeapaini.js` |
| `.wiki` | Fitur wiki <kata> | `plugins/search/wiki.js` |
| `.wikimedia` | Fitur wikimedia | `plugins/search/wikimedia.js` |
| `.yandex-reverse` | Fitur yandexreverse | `plugins/search/yandex-reverse.js` |
| `.yandexreverse` | Fitur yandexreverse | `plugins/search/yandex-reverse.js` |
| `.youtubesearch` | Mencari video di YouTube berdasarkan kata kunci dan menampilkan detail lengkap beserta thumbnail. | `plugins/search/ov-yts.js` |
| `.ytp2` | Putar video YouTube dalam widget pemutar HTML interaktif (WebSocket) | `plugins/search/ytplay2.js` |
| `.ytplay2` | Putar video YouTube dalam widget pemutar HTML interaktif (WebSocket) | `plugins/search/ytplay2.js` |
| `.ytplay6` | Cari lagu di YouTube, pilih MP3 atau MP4 lewat tombol - versi 6 | `plugins/search/play6.js` |
| `.ytplayer2` | Putar video YouTube dalam widget pemutar HTML interaktif (WebSocket) | `plugins/search/ytplay2.js` |
| `.zodiak` | Fitur mistik | `plugins/search/mistik.js` |

### image — 141 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.3panel` | Membuat meme 3 panel | `plugins/image/meme3.js` |
| `.afinitas` | Bikin card afinitas ML dari fotomu | `plugins/image/afinitasml.js` |
| `.afinitasml` | Bikin card afinitas ML dari fotomu | `plugins/image/afinitasml.js` |
| `.afinitasml2` | Bikin card afinitas ML (versi 2) dari fotomu | `plugins/image/afinitasml2.js` |
| `.albumstory` | Fake Instagram story dengan 2 gambar berbeda | `plugins/image/fakestory4.js` |
| `.angelnick` | Bikin card angel nick dari fotomu | `plugins/image/angelnick.js` |
| `.animehot` | Perintah animehot | `plugins/image/anime-hot.js` |
| `.animeneko` | Fitur animeneko (dari vanXone-pack) | `plugins/image/neko.js` |
| `.animequote` | Membuat gambar quote bertema anime secara custom. | `plugins/image/buatquotes.js` |
| `.animequote2` | Fitur animequotes2 <quotes>\|<user>\|<bg> | `plugins/image/animequotes2.js` |
| `.animequotes2` | Fitur animequotes2 <quotes>\|<user>\|<bg> | `plugins/image/animequotes2.js` |
| `.applecanvas` | Buat gambar pemutar Apple Music dari foto | `plugins/image/applemusic.js` |
| `.applemusic` | Buat gambar pemutar Apple Music dari foto | `plugins/image/applemusic.js` |
| `.applemusic-canvas` | Buat gambar pemutar Apple Music dari foto | `plugins/image/applemusic.js` |
| `.atmfake` | Kartu ATM FIKTIF "VanBank" (contoh hiburan) | `plugins/image/fakeatm.js` |
| `.ba` | Membuat logo Blue Archive style | `plugins/image/balogo.js` |
| `.badminton` | Membuat sertifikat Juara Badminton kustom | `plugins/image/juarabadminton.js` |
| `.badmintoncert` | Membuat sertifikat Juara Badminton kustom | `plugins/image/juarabadminton.js` |
| `.baimage` | Fitur bluearchiveimg (dari vanXone-pack) | `plugins/image/bluearchive.js` |
| `.balogo` | Fitur balogo | `plugins/image/balogo-x.js` |
| `.basket` | Buat gambar basket dengan nama custom | `plugins/image/basket.js` |
| `.bcrowd` | Fitur brandcrowd <nama brand> | `plugins/image/brandcrowd.js` |
| `.bgapi` | Fitur bgapi | `plugins/image/bgapi.js` |
| `.bluearchiveimg` | Fitur bluearchiveimg (dari vanXone-pack) | `plugins/image/bluearchive.js` |
| `.bluearchivelogo` | Membuat logo Blue Archive style | `plugins/image/balogo.js` |
| `.boarding` | Membuat tiket NASA Boarding Pass kustom | `plugins/image/boardingpass.js` |
| `.boardingpass` | Membuat tiket NASA Boarding Pass kustom | `plugins/image/boardingpass.js` |
| `.bq` | Membuat gambar quote bertema anime secara custom. | `plugins/image/buatquotes.js` |
| `.brandcrowd` | Fitur brandcrowd <nama brand> | `plugins/image/brandcrowd.js` |
| `.brooklyn` | Membuat filter Brooklyn pada gambar | `plugins/image/tobrooklyn.js` |
| `.buatgambar` | Generate gambar IQC dengan nama custom | `plugins/image/iqcv3.js` |
| `.buatquotes` | Membuat gambar quote bertema anime secara custom. | `plugins/image/buatquotes.js` |
| `.calendar` | Melihat kalender lengkap tahun 2026 atau per bulan. | `plugins/image/kalender.js` |
| `.calledit` | Membuat edit gambar call WhatsApp dari foto yang dikirim pengguna | `plugins/image/calledit.js` |
| `.canvasstarboy` | Buat gambar efek Starboy dari foto | `plugins/image/o-starboy.js` |
| `.catatan` | Fitur catatan | `plugins/image/katabgwindah.js` |
| `.cecanhijab` | Fitur cewehijab (dari vanXone-pack) | `plugins/image/hijaber.js` |
| `.cecanjapan` | Fitur cewejepang (dari vanXone-pack) | `plugins/image/japan.js` |
| `.cecanmalaysia` | Fitur malaysia (dari vanXone-pack) | `plugins/image/malaysia.js` |
| `.cecanthailand` | Fitur cewethai (dari vanXone-pack) | `plugins/image/thailand.js` |
| `.ceceindo` | Fitur ceweindo (dari vanXone-pack) | `plugins/image/indonesia.js` |
| `.certpacar` | Membuat sertifikat pacar | `plugins/image/pacarsertifikat.js` |
| `.cewechina` | Fitur cewechina (dari vanXone-pack) | `plugins/image/china.js` |
| `.cewehijab` | Fitur cewehijab (dari vanXone-pack) | `plugins/image/hijaber.js` |
| `.ceweindo` | Fitur ceweindo (dari vanXone-pack) | `plugins/image/indonesia.js` |
| `.cewejepang` | Fitur cewejepang (dari vanXone-pack) | `plugins/image/japan.js` |
| `.cewekorea` | Fitur cewekorea (dari vanXone-pack) | `plugins/image/korea.js` |
| `.cewemalaysia` | Fitur malaysia (dari vanXone-pack) | `plugins/image/malaysia.js` |
| `.cewethai` | Fitur cewethai (dari vanXone-pack) | `plugins/image/thailand.js` |
| `.cewevietnam` | Fitur cewevietnam (dari vanXone-pack) | `plugins/image/vietnam.js` |
| `.changemymind` | Membuat meme change my mind | `plugins/image/meme2.js` |
| `.codesnap` | Bikin gambar cuplikan code | `plugins/image/codesnap.js` |
| `.commentquote` | Fitur commentquote teks \| nama \| negara | `plugins/image/commentquote.js` |
| `.cyberspider` | Bikin card cyber spider dari fotomu | `plugins/image/cyberspider.js` |
| `.danafake` | Layar saldo dompet FIKTIF "VanPay" (contoh hiburan) | `plugins/image/fakedana.js` |
| `.darkangel` | Bikin card dark angel dari fotomu | `plugins/image/darkangel.js` |
| `.darkness` | Beri efek gelap pada gambar | `plugins/image/darkness.js` |
| `.dbm` | Membuat meme  | `plugins/image/dbmeme.js` |
| `.dbmeme` | Membuat meme  | `plugins/image/dbmeme.js` |
| `.distractedboy` | Membuat meme  | `plugins/image/dbmeme.js` |
| `.djfake` | Gambar DJ booth dengan teks "now playing" | `plugins/image/fakedj.js` |
| `.drake` | Fitur memedrake <teks1>\|<teks2> | `plugins/image/memedrake.js` |
| `.drakememe` | Membuat meme drake format | `plugins/image/meme1.js` |
| `.drakness` | Beri efek gelap pada gambar | `plugins/image/darkness.js` |
| `.dymc` | Buat gambar dengan efek dynamic circular text | `plugins/image/dymc.js` |
| `.dynamiccircular` | Buat gambar dengan efek dynamic circular text | `plugins/image/dymc.js` |
| `.efekstarboy` | Buat gambar efek Starboy dari foto | `plugins/image/o-starboy.js` |
| `.ektp` | Bikin kartu identitas FIKTIF (contoh hiburan) | `plugins/image/ektp.js` |
| `.facepalm` | Bikin gambar facepalm dari fotomu | `plugins/image/facepalm.js` |
| `.fake-ovo` | Membuat canvas fake ovo | `plugins/image/fakeovo.js` |
| `.fake-tweet` | Buat tweet palsu untuk hiburan | `plugins/image/fake-tweet.js` |
| `.fakeatm` | Kartu ATM FIKTIF "VanBank" (contoh hiburan) | `plugins/image/fakeatm.js` |
| `.fakebank` | Membuat gambar chat iPhone style | `plugins/image/fakebankjago.js` |
| `.fakebankjago` | Membuat gambar chat iPhone style | `plugins/image/fakebankjago.js` |
| `.fakecall` | Fitur fakecall <nama \| durasi> | `plugins/image/fakecall.js` |
| `.fakecallwa` | Membuat gambar fake call WhatsApp (Tersedia versi Android dan iOS) | `plugins/image/fakecall-2.js` |
| `.fakecardatm` | Kartu ATM FIKTIF "VanBank" (contoh hiburan) | `plugins/image/fakeatm.js` |
| `.fakecert` | Bikin fake sertifikat penghargaan (buat konten/gaguan doang) | `plugins/image/fakesertifikat.js` |
| `.fakedana` | Layar saldo dompet FIKTIF "VanPay" (contoh hiburan) | `plugins/image/fakedana.js` |
| `.fakedev` | Bikin gambar fakedev dari fotomu | `plugins/image/fakedev.js` |
| `.fakedev2` | Bikin gambar fakedev 2 dari fotomu | `plugins/image/fakedev2.js` |
| `.fakedev3` | Bikin gambar fakedev 3 dari fotomu | `plugins/image/fakedev3.js` |
| `.fakedev4` | Bikin gambar fakedev 4 dari fotomu | `plugins/image/fakedev4.js` |
| `.fakedev7` | Fitur fakedev7 | `plugins/image/fakedev7.js` |
| `.fakediploma` | Bikin fake ijazah (buat konten/gaguan doang) | `plugins/image/fakeijazah.js` |
| `.fakedj` | Gambar DJ booth dengan teks "now playing" | `plugins/image/fakedj.js` |
| `.fakefbkomen` | Bikin gambar komentar palsu facebook | `plugins/image/fakefbkomen.js` |
| `.fakeff` | Bikin gambar banner Fake FF (Solo) | `plugins/image/fakeff.js` |
| `.fakeff2` | Bikin gambar banner Fake FF (Solo 2) | `plugins/image/fakeff2.js` |
| `.fakeffduo` | Bikin gambar banner Fake FF (Duo) | `plugins/image/fakeffduo.js` |
| `.fakegopay` | Layar dompet FIKTIF "VanPay Go" (contoh hiburan) | `plugins/image/fakegopay.js` |
| `.fakeidcard` | Bikin fake ID Card (buat konten/gaguan doang) | `plugins/image/fakeidcard.js` |
| `.fakeijazah` | Bikin fake ijazah (buat konten/gaguan doang) | `plugins/image/fakeijazah.js` |
| `.fakeijin` | Bikin fake surat ijin (buat konten/gaguan doang) | `plugins/image/fakeijin.js` |
| `.fakeimgios` | Membuat gambar ss ios | `plugins/image/fakeimgios.js` |
| `.fakeinsta` | Membuat fake Instagram story dengan 2 gambar | `plugins/image/fakestory.js` |
| `.fakeizin` | Bikin fake surat ijin (buat konten/gaguan doang) | `plugins/image/fakeijin.js` |
| `.fakekarcis` | Bikin fake karcis bioskop (buat konten/gaguan doang) | `plugins/image/fakekarcis.js` |
| `.fakekartupelajar` | Kartu pelajar FIKTIF (contoh hiburan) | `plugins/image/fakekatubelajat.js` |
| `.fakekps` | Kartu pelajar FIKTIF (contoh hiburan) | `plugins/image/fakekatubelajat.js` |
| `.fakemarriage` | Bikin fake sertifikat nikah (buat konten/gaguan doang) | `plugins/image/fakenikah.js` |
| `.fakeml` | Membuat fake ML profile card | `plugins/image/fakeml.js` |
| `.fakengl` | Membuat screenshot pesan NGL palsu (have fun only) | `plugins/image/fakengl.js` |
| `.fakenikah` | Bikin fake sertifikat nikah (buat konten/gaguan doang) | `plugins/image/fakenikah.js` |
| `.fakeovo` | Membuat canvas fake ovo | `plugins/image/fakeovo.js` |
| `.fakepaspor` | Bikin fake paspor (buat konten/gaguan doang) | `plugins/image/fakepaspor.js` |
| `.fakepassport` | Bikin fake paspor (buat konten/gaguan doang) | `plugins/image/fakepaspor.js` |
| `.fakepesawat` | Bikin fake tiket pesawat (buat konten/gaguan doang) | `plugins/image/faketiket.js` |
| `.fakesertifikat` | Bikin fake sertifikat penghargaan (buat konten/gaguan doang) | `plugins/image/fakesertifikat.js` |
| `.fakesp` | Bikin fake surat panggilan (buat konten/gaguan doang) | `plugins/image/fakesp.js` |
| `.fakespotify` | Fitur fakespotify judul\|artis\|... | `plugins/image/fakespotify.js` |
| `.fakestory` | Membuat fake Instagram story dengan 2 gambar | `plugins/image/fakestory.js` |
| `.fakestory2` | Fake Instagram story dengan 1 gambar full | `plugins/image/fakestory2.js` |
| `.fakestory3` | Fake Instagram story dengan text overlay | `plugins/image/fakestory3.js` |
| `.fakestory4` | Fitur fakestory4 | `plugins/image/fakestory4-x.js` |
| `.fakestudentid` | Kartu pelajar FIKTIF (contoh hiburan) | `plugins/image/fakekatubelajat.js` |
| `.fakesuratpanggil` | Bikin fake surat panggilan (buat konten/gaguan doang) | `plugins/image/fakesp.js` |
| `.faketanda` | Bikin fake ID Card (buat konten/gaguan doang) | `plugins/image/fakeidcard.js` |
| `.faketandapengenal` | Bikin fake ID Card (buat konten/gaguan doang) | `plugins/image/fakeidcard.js` |
| `.faketicket` | Bikin fake tiket pesawat (buat konten/gaguan doang) | `plugins/image/faketiket.js` |
| `.faketiket` | Bikin fake tiket pesawat (buat konten/gaguan doang) | `plugins/image/faketiket.js` |
| `.faketiketfilm` | Bikin fake karcis bioskop (buat konten/gaguan doang) | `plugins/image/fakekarcis.js` |
| `.fakevc` | Fitur fakecall <nama \| durasi> | `plugins/image/fakecall.js` |
| `.fakewa` | Bikin profil WA palsu | `plugins/image/fakewa.js` |
| `.fbkomen` | Bikin gambar komentar palsu facebook | `plugins/image/fakefbkomen.js` |
| `.filterbrooklyn` | Membuat filter Brooklyn pada gambar | `plugins/image/tobrooklyn.js` |
| `.fmeme` | Membuat meme interaktif berbasis canvas teks polisi | `plugins/image/fmeme.js` |
| `.fngl` | Membuat screenshot pesan NGL palsu (have fun only) | `plugins/image/fakengl.js` |
| `.fstory` | Membuat fake Instagram story dengan 2 gambar | `plugins/image/fakestory.js` |
| `.fstory2` | Fake Instagram story dengan 1 gambar full | `plugins/image/fakestory2.js` |
| `.fstory3` | Fake Instagram story dengan text overlay | `plugins/image/fakestory3.js` |
| `.fstory4` | Fake Instagram story dengan 2 gambar berbeda | `plugins/image/fakestory4.js` |
| `.ftweet` | Buat tweet palsu untuk hiburan | `plugins/image/fake-tweet.js` |
| `.gura` | Bikin efek canvas gura dari fotomu | `plugins/image/gura.js` |
| `.guracanvas` | Bikin efek canvas gura dari fotomu | `plugins/image/gura.js` |
| `.hotanime` | Perintah animehot | `plugins/image/anime-hot.js` |
| `.idcardfake` | Bikin fake ID Card (buat konten/gaguan doang) | `plugins/image/fakeidcard.js` |
| `.igc` | Fitur igc <teks> | `plugins/image/igqc.js` |
| `.igqc` | Fitur igc <teks> | `plugins/image/igqc.js` |
| `.igstory` | Membuat fake Instagram story dengan 2 gambar | `plugins/image/fakestory.js` |
| `.igstory2` | Fake Instagram story dengan 1 gambar full | `plugins/image/fakestory2.js` |
| `.igstory3` | Fake Instagram story dengan text overlay | `plugins/image/fakestory3.js` |
| `.igstory4` | Fake Instagram story dengan 2 gambar berbeda | `plugins/image/fakestory4.js` |
| `.igstoryimage` | Membuat gambar layout Instagram Story dari gambarmu. | `plugins/image/igstoryimg.js` |
| `.igstoryimg` | Membuat gambar layout Instagram Story dari gambarmu. | `plugins/image/igstoryimg.js` |
| `.igstorypost` | Membuat gambar simulasi post Instagram Story dari foto profil dan gambarmu. | `plugins/image/igstory.js` |
| `.ijazahfake` | Bikin fake ijazah (buat konten/gaguan doang) | `plugins/image/fakeijazah.js` |
| `.ijinfake` | Bikin fake surat ijin (buat konten/gaguan doang) | `plugins/image/fakeijin.js` |
| `.imageloli` | Perintah imageloli | `plugins/image/loli.js` |
| `.imagepapayang` | Perintah imagepapayang | `plugins/image/papayang.js` |
| `.imagerandom` | Fitur imagerandom (dari vanXone-pack) | `plugins/image/random.js` |
| `.img2ios` | Bikin gambarmu menjadi gaya foto iOS | `plugins/image/img2ios.js` |
| `.imgios` | Membuat gambar ss ios | `plugins/image/fakeimgios.js` |
| `.iqc` | Fitur iqc | `plugins/image/iqc.js` |
| `.iqc-red` | Membuat Fake Quote iOS style tema merah, teks panjang + WEmoji. | `plugins/image/iqcmerah.js` |
| `.iqc-v3` | Generate gambar IQC dengan nama custom | `plugins/image/iqcv3.js` |
| `.iqc2` | Fitur iqc2 | `plugins/image/iqc2-x.js` |
| `.iqc5` | Membuat Fake Quote iOS style tanpa API eksternal. | `plugins/image/iqc5.js` |
| `.iqcmerah` | Membuat Fake Quote iOS style tema merah, teks panjang + WEmoji. | `plugins/image/iqcmerah.js` |
| `.iqcpink` | Fitur iqcpink | `plugins/image/iqcpink.js` |
| `.iqcpinkv2` | Fitur iqcpinkv2 | `plugins/image/iqcpinkv2.js` |
| `.iqcv2` | Fitur iqcv2 <teks> | `plugins/image/iqcv2.js` |
| `.iqcv3` | Generate gambar IQC dengan nama custom | `plugins/image/iqcv3.js` |
| `.iqcwin` | Fitur iqcwin <teks> | `plugins/image/iqcwindows.js` |
| `.iqcwindow` | Fitur iqcwin <teks> | `plugins/image/iqcwindows.js` |
| `.iqcwmp` | Fitur iqcwmp [olive\|silver] <teks> [\| judul] | `plugins/image/iqcwmp.js` |
| `.jarvis` | Fitur jarvis <teks> | `plugins/image/jarvis.js` |
| `.jennie` | Fitur jennie (dari vanXone-pack) | `plugins/image/jeni.js` |
| `.jmk48` | Bikin gambarmu jadi member JMK48 | `plugins/image/jmk48.js` |
| `.juarabadminton` | Membuat sertifikat Juara Badminton kustom | `plugins/image/juarabadminton.js` |
| `.juaraml` | Bikin sertifikat juara Mobile Legends | `plugins/image/juaraml.js` |
| `.justina` | Fitur justina (dari vanXone-pack) | `plugins/image/justinaxie.js` |
| `.kalender` | Fitur kalender | `plugins/image/kalender-x.js` |
| `.karcisfake` | Bikin fake karcis bioskop (buat konten/gaguan doang) | `plugins/image/fakekarcis.js` |
| `.kartuatm` | Kartu ATM FIKTIF "VanBank" (contoh hiburan) | `plugins/image/fakeatm.js` |
| `.kartupelajarfake` | Kartu pelajar FIKTIF (contoh hiburan) | `plugins/image/fakekatubelajat.js` |
| `.katabgwindah` | Fitur catatan | `plugins/image/katabgwindah.js` |
| `.katawindah` | Fitur catatan | `plugins/image/katabgwindah.js` |
| `.komenfb` | Bikin gambar komentar palsu facebook | `plugins/image/fakefbkomen.js` |
| `.ktp` | Bikin kartu identitas FIKTIF (contoh hiburan) | `plugins/image/ektp.js` |
| `.levelcard` | Fitur levelcard [@user] | `plugins/image/levelcard.js` |
| `.listmenumedia` | Menu fitur media: IQC, VOS, dan VOSV2. | `plugins/image/menumedia.js` |
| `.logomaker` | Fitur brandcrowd <nama brand> | `plugins/image/brandcrowd.js` |
| `.loli2` | Perintah imageloli | `plugins/image/loli.js` |
| `.malaysia` | Fitur malaysia (dari vanXone-pack) | `plugins/image/malaysia.js` |
| `.mcard` | Membuat kartu musik (music card) keren dari gambar yang dikirim. | `plugins/image/musiccard.js` |
| `.mediamenu` | Menu fitur media: IQC, VOS, dan VOSV2. | `plugins/image/menumedia.js` |
| `.meme1` | Membuat meme drake format | `plugins/image/meme1.js` |
| `.meme2` | Membuat meme change my mind | `plugins/image/meme2.js` |
| `.meme3` | Membuat meme 3 panel | `plugins/image/meme3.js` |
| `.memedb` | Membuat meme  | `plugins/image/dbmeme.js` |
| `.memedrake` | Fitur memedrake <teks1>\|<teks2> | `plugins/image/memedrake.js` |
| `.memejarvis` | Fitur jarvis <teks> | `plugins/image/jarvis.js` |
| `.menumedia` | Menu fitur media: IQC, VOS, dan VOSV2. | `plugins/image/menumedia.js` |
| `.mlafinitas` | Bikin card afinitas ML dari fotomu | `plugins/image/afinitasml.js` |
| `.mlbbfake` | Membuat fake ML profile card | `plugins/image/fakeml.js` |
| `.mlcard` | Membuat fake ML profile card | `plugins/image/fakeml.js` |
| `.mlfake` | Membuat fake ML profile card | `plugins/image/fakeml.js` |
| `.movieposter` | Buat poster film bergaya sinematik dari nama, genre, dan judul | `plugins/image/movieposter.js` |
| `.movieposterelaina` | Buat poster film bergaya sinematik dari nama, genre, dan judul | `plugins/image/movieposter.js` |
| `.musiccard` | Membuat kartu musik (music card) keren dari gambar yang dikirim. | `plugins/image/musiccard.js` |
| `.mvp` | Buat sertifikat MVP | `plugins/image/mvp.js` |
| `.nasapass` | Membuat tiket NASA Boarding Pass kustom | `plugins/image/boardingpass.js` |
| `.nglfake` | Membuat screenshot pesan NGL palsu (have fun only) | `plugins/image/fakengl.js` |
| `.nikahfake` | Bikin fake sertifikat nikah (buat konten/gaguan doang) | `plugins/image/fakenikah.js` |
| `.nokia` | Buat meme nokia | `plugins/image/nokia.js` |
| `.oh-no` | Membuat meme oh no | `plugins/image/oh-no.js` |
| `.ohno` | Membuat meme oh no | `plugins/image/oh-no.js` |
| `.ohnomeme` | Membuat meme oh no | `plugins/image/oh-no.js` |
| `.p302` | Buat logo 3D metal (p302) | `plugins/image/o-p302.js` |
| `.pacarcert` | Membuat sertifikat pacar | `plugins/image/pacarsertifikat.js` |
| `.pacarsertifikat` | Membuat sertifikat pacar | `plugins/image/pacarsertifikat.js` |
| `.pak-ustad` | Tanya pak ustad (gambar) | `plugins/image/pakustad.js` |
| `.pakustad` | Tanya pak ustad (gambar) | `plugins/image/pakustad.js` |
| `.pakustadz` | Fitur pakustadz | `plugins/image/pakustadz.js` |
| `.papayang2` | Perintah imagepapayang | `plugins/image/papayang.js` |
| `.pasporfake` | Bikin fake paspor (buat konten/gaguan doang) | `plugins/image/fakepaspor.js` |
| `.pff` | Buat gambar profil FF keren | `plugins/image/o-profileff.js` |
| `.polisimeme` | Membuat meme interaktif berbasis canvas teks polisi | `plugins/image/fmeme.js` |
| `.posterfilm` | Buat poster film bergaya sinematik dari nama, genre, dan judul | `plugins/image/movieposter.js` |
| `.profileff` | Buat gambar profil FF keren | `plugins/image/o-profileff.js` |
| `.profileig` | Membuat canvas profile instagram | `plugins/image/o-profileig.js` |
| `.profilff` | Buat gambar profil FF keren | `plugins/image/o-profileff.js` |
| `.qanime2` | Fitur animequotes2 <quotes>\|<user>\|<bg> | `plugins/image/animequotes2.js` |
| `.qc3` | Membuat Fake Quote iOS style dengan informasi baterai dan provider. | `plugins/image/iqc2.js` |
| `.qc5` | Membuat Fake Quote iOS style tanpa API eksternal. | `plugins/image/iqc5.js` |
| `.qnokia` | Fitur quotenokia | `plugins/image/quotenokia.js` |
| `.quoteanime` | Membuat gambar quote bertema anime secara custom. | `plugins/image/buatquotes.js` |
| `.quotenokia` | Fitur quotenokia | `plugins/image/quotenokia.js` |
| `.quotesanime2` | Fitur animequotes2 <quotes>\|<user>\|<bg> | `plugins/image/animequotes2.js` |
| `.quotestory` | Fake Instagram story dengan text overlay | `plugins/image/fakestory3.js` |
| `.quotevos` | Membuat kartu kata-kata HD dengan foto profil WhatsApp pengirim. | `plugins/image/vos.js` |
| `.randomimage` | Fitur imagerandom (dari vanXone-pack) | `plugins/image/random.js` |
| `.rediqc` | Membuat Fake Quote iOS style tema merah, teks panjang + WEmoji. | `plugins/image/iqcmerah.js` |
| `.reminder` | Fitur reminder | `plugins/image/reminder.js` |
| `.sertifikatbadminton` | Membuat sertifikat Juara Badminton kustom | `plugins/image/juarabadminton.js` |
| `.sertifikatfake` | Bikin fake sertifikat penghargaan (buat konten/gaguan doang) | `plugins/image/fakesertifikat.js` |
| `.sertifikatmvp` | Buat sertifikat MVP | `plugins/image/mvp.js` |
| `.sertifikatpacar` | Membuat sertifikat pacar | `plugins/image/pacarsertifikat.js` |
| `.sertifikattolol` | Fitur sertifikattolol | `plugins/image/sertifikattolol.js` |
| `.sertitolol` | Fitur sertifikattolol | `plugins/image/sertifikattolol.js` |
| `.shota` | Perintah shota | `plugins/image/shota.js` |
| `.spfake` | Bikin fake surat panggilan (buat konten/gaguan doang) | `plugins/image/fakesp.js` |
| `.spotifycard` | Membuat kartu musik (music card) keren dari gambar yang dikirim. | `plugins/image/musiccard.js` |
| `.sroast` | Buat stiker roast | `plugins/image/o-sroast.js` |
| `.starboy` | Buat gambar efek Starboy dari foto | `plugins/image/o-starboy.js` |
| `.stickerroast` | Buat stiker roast | `plugins/image/o-sroast.js` |
| `.suratijin` | Bikin fake surat ijin (buat konten/gaguan doang) | `plugins/image/fakeijin.js` |
| `.suratpanggilan` | Bikin fake surat panggilan (buat konten/gaguan doang) | `plugins/image/fakesp.js` |
| `.susutaro` | Memberikan efek Susu Taro pada gambar | `plugins/image/susutaro.js` |
| `.tanggalan` | Melihat kalender lengkap tahun 2026 atau per bulan. | `plugins/image/kalender.js` |
| `.tanyaustad` | Tanya pak ustad (gambar) | `plugins/image/pakustad.js` |
| `.taro` | Memberikan efek Susu Taro pada gambar | `plugins/image/susutaro.js` |
| `.tiketbioskop` | Bikin fake karcis bioskop (buat konten/gaguan doang) | `plugins/image/fakekarcis.js` |
| `.tiketfake` | Bikin fake tiket pesawat (buat konten/gaguan doang) | `plugins/image/faketiket.js` |
| `.tiktok-chat` | Membuat fake chat TikTok dari avatar kamu | `plugins/image/o-tiktokchat.js` |
| `.tiktokchat` | Fitur tiktokchat | `plugins/image/tiktokchat.js` |
| `.tiktokquote` | Buat fake quote chat ala TikTok | `plugins/image/o-ttqc.js` |
| `.tobrooklyn` | Membuat filter Brooklyn pada gambar | `plugins/image/tobrooklyn.js` |
| `.toios` | Bikin gambarmu menjadi gaya foto iOS | `plugins/image/img2ios.js` |
| `.topixel` | Fitur topixel | `plugins/image/topixel.js` |
| `.ttchat` | Membuat fake chat TikTok dari avatar kamu | `plugins/image/o-tiktokchat.js` |
| `.ttq` | Buat fake quote chat ala TikTok | `plugins/image/o-ttqc.js` |
| `.ttqc` | Buat fake quote chat ala TikTok | `plugins/image/o-ttqc.js` |
| `.tweetfake` | Buat tweet palsu untuk hiburan | `plugins/image/fake-tweet.js` |
| `.uhdpaper` | Imported from × - vanXone </> V4.6 | `plugins/image/uhdpaper.js` |
| `.ustad` | Fitur pakustadz | `plugins/image/pakustadz.js` |
| `.ustadz` | Fitur pakustadz | `plugins/image/pakustadz.js` |
| `.vos` | Membuat kartu kata-kata HD dengan foto profil WhatsApp pengirim. | `plugins/image/vos.js` |
| `.vos2` | Membuat gambar kata-kata tema Windows Media Player HD tanpa nama dan foto profil. | `plugins/image/vosv2.js` |
| `.vosv2` | Membuat gambar kata-kata tema Windows Media Player HD tanpa nama dan foto profil. | `plugins/image/vosv2.js` |
| `.watercolor` | Buat gambar teks dengan efek watercolor | `plugins/image/o-watercolortext.js` |
| `.watercolortext` | Buat gambar teks dengan efek watercolor | `plugins/image/o-watercolortext.js` |
| `.wctext` | Buat gambar teks dengan efek watercolor | `plugins/image/o-watercolortext.js` |
| `.wmp` | Fitur iqcwmp [olive\|silver] <teks> [\| judul] | `plugins/image/iqcwmp.js` |

### cek — 136 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.age` | Cek umur mental kamu | `plugins/cek/cekumur.js` |
| `.apes` | Cek seberapa sial kamu | `plugins/cek/ceksial.js` |
| `.baik` | Cek seberapa baik kamu | `plugins/cek/cekbaik.js` |
| `.beautiful` | Cek seberapa cantik kamu | `plugins/cek/cekcantik.js` |
| `.berat` | Cek berat badan random | `plugins/cek/cekberat.js` |
| `.bored` | Cek tingkat keGabutan kamu | `plugins/cek/cekgabut.js` |
| `.cantik` | Cek seberapa cantik kamu | `plugins/cek/cekcantik.js` |
| `.cekalay` | Fitur cekalay [@user] | `plugins/cek/cekalay.js` |
| `.cekbahagia` | Fitur cekbahagia [@user] | `plugins/cek/cekbahagia.js` |
| `.cekbaik` | Fitur cekbaik [@user] | `plugins/cek/cekbaik-x.js` |
| `.cekbaper` | Fitur cekbaper [@user] | `plugins/cek/cekbaper.js` |
| `.cekbau` | Fitur cekbau [@user] | `plugins/cek/cekbau.js` |
| `.cekbego` | Fitur cekbego [@tag/nama] | `plugins/cek/cekbego.js` |
| `.cekberat` | Cek berat badan random | `plugins/cek/cekberat.js` |
| `.cekbersyukur` | Fitur cekbersyukur [@user] | `plugins/cek/cekbersyukur.js` |
| `.cekbijak` | Fitur cekbijak [@user] | `plugins/cek/cekbijak.js` |
| `.cekbodoh` | Fitur cekbodoh [@user] | `plugins/cek/cekbodoh.js` |
| `.cekbucin` | Fitur cekbucin [@tag/nama] | `plugins/cek/cekbucin-x.js` |
| `.cekcantik` | Fitur cekcantik [@tag/nama] | `plugins/cek/cekcantik-x.js` |
| `.cekcerdas` | Fitur cekcerdas [@user] | `plugins/cek/cekcerdas.js` |
| `.cekcerewet` | Fitur cekcerewet [@user] | `plugins/cek/cekcerewet.js` |
| `.cekcreative` | Cek tingkat kreativitas kamu | `plugins/cek/cekcreative.js` |
| `.cekcupu` | Fitur cekcupu [@user] | `plugins/cek/cekcupu-x.js` |
| `.cekcurang` | Fitur cekcurang [@user] | `plugins/cek/cekcurang.js` |
| `.cekdermawan` | Fitur cekdermawan [@user] | `plugins/cek/cekdermawan.js` |
| `.cekfemboy` | Fitur cekfemboy [nama/@user] | `plugins/cek/cekfemboy.js` |
| `.cekgabut` | Cek tingkat keGabutan kamu | `plugins/cek/cekgabut.js` |
| `.cekgacha` | Cek hoki gacha kamu | `plugins/cek/cekgacha.js` |
| `.cekgalak` | Fitur cekgalak [@user] | `plugins/cek/cekgalak.js` |
| `.cekgamer` | Cek seberapa pro gamer kamu | `plugins/cek/cekgamer.js` |
| `.cekganteng` | Fitur cekganteng [@tag/nama] | `plugins/cek/cekganteng-x.js` |
| `.cekgay` | Fitur cekgay [@tag/nama] | `plugins/cek/cekgay.js` |
| `.cekgenit` | Fitur cekgenit [@user] | `plugins/cek/cekgenit.js` |
| `.cekgila` | Cek seberapa gila kamu | `plugins/cek/cekgila.js` |
| `.cekhoki` | Fitur cekhoki [@tag/nama] | `plugins/cek/cekhoki-x.js` |
| `.cekhumoris` | Fitur cekhumoris [@user] | `plugins/cek/cekhumoris.js` |
| `.cekimut` | Fitur cekimut [@user] | `plugins/cek/cekimut-x.js` |
| `.cekintrovert` | Cek tingkat introvert kamu | `plugins/cek/cekintrovert.js` |
| `.cekiq` | Fitur cekiq [@tag/nomor] | `plugins/cek/cekiq.js` |
| `.cekjago` | Fitur cekjago [@user] | `plugins/cek/cekjago.js` |
| `.cekjahat` | Cek seberapa jahat kamu | `plugins/cek/cekjahat.js` |
| `.cekjelek` | Fitur cekjelek [@user] | `plugins/cek/cekjelek.js` |
| `.cekjenius` | Fitur cekjenius [@user] | `plugins/cek/cekjenius.js` |
| `.cekjodoh` | Cek kecocokan jodoh | `plugins/cek/cekjodoh.js` |
| `.cekjomblo` | Fitur cekjomblo [@user] | `plugins/cek/cekjomblo-x.js` |
| `.cekjujur` | Fitur cekjujur [@user] | `plugins/cek/cekjujur.js` |
| `.cekjulid` | Fitur cekjulid [@user] | `plugins/cek/cekjulid.js` |
| `.cekkacung` | Fitur cekkacung [@user] | `plugins/cek/cekkacung.js` |
| `.cekkarismatik` | Fitur cekkarismatik [@user] | `plugins/cek/cekkarismatik.js` |
| `.cekkarma` | Cek tingkat karma kamu | `plugins/cek/cekkarma.js` |
| `.cekkaya` | Fitur cekkaya [@tag/nama] | `plugins/cek/cekkaya-x.js` |
| `.cekkece` | Cek seberapa kece kamu | `plugins/cek/cekkece.js` |
| `.cekkejam` | Fitur cekkejam [@user] | `plugins/cek/cekkejam.js` |
| `.cekkepo` | Fitur cekkepo [@user] | `plugins/cek/cekkepo.js` |
| `.cekkepribadian` | Cek kepribadian kamu | `plugins/cek/cekkepribadian.js` |
| `.cekkeren` | Fitur cekkeren [@user] | `plugins/cek/cekkeren.js` |
| `.cekkhodam` | Fitur cekkhodam [@tag/nama] | `plugins/cek/cekkhodam.js` |
| `.cekkocak` | Fitur cekkocak [@user] | `plugins/cek/cekkocak.js` |
| `.cekkontol` | Fitur cekkontol [@tag/nama] | `plugins/cek/cekkontol.js` |
| `.cekkpopers` | Cek tingkat kpopers kamu | `plugins/cek/cekkpopers.js` |
| `.cekkuat` | Fitur cekkuat [@user] | `plugins/cek/cekkuat.js` |
| `.ceklapar` | Cek tingkat kelaparan kamu | `plugins/cek/ceklapar.js` |
| `.ceklebay` | Fitur ceklebay [@user] | `plugins/cek/ceklebay.js` |
| `.ceklemot` | Fitur ceklemot [@user] | `plugins/cek/ceklemot.js` |
| `.ceklesbi` | Fitur ceklesbi [@tag/nama] | `plugins/cek/ceklesbi.js` |
| `.ceklicik` | Fitur ceklicik [@user] | `plugins/cek/ceklicik.js` |
| `.ceklucu` | Fitur ceklucu [@user] | `plugins/cek/ceklucu.js` |
| `.cekmalas` | Fitur cekmalas [@user] | `plugins/cek/cekmalas-x.js` |
| `.cekmemek` | Fitur cekmemek [@tag/nama] | `plugins/cek/cekmemek.js` |
| `.cekmesum` | Cek seberapa mesum kamu | `plugins/cek/cekmesum.js` |
| `.cekmiskin` | Fitur cekmiskin [@user] | `plugins/cek/cekmiskin.js` |
| `.cekmunafik` | Fitur cekmunafik [@user] | `plugins/cek/cekmunafik.js` |
| `.ceknakal` | Fitur ceknakal [@user] | `plugins/cek/ceknakal.js` |
| `.cekngantuk` | Cek tingkat ngantuk kamu | `plugins/cek/cekngantuk.js` |
| `.cekngeselin` | Fitur cekngeselin [@user] | `plugins/cek/cekngeselin.js` |
| `.ceknoob` | Fitur ceknoob [@user] | `plugins/cek/ceknoob.js` |
| `.ceknyebelin` | Fitur ceknyebelin [@user] | `plugins/cek/ceknyebelin.js` |
| `.cekotaku` | Cek tingkat otaku kamu | `plugins/cek/cekotaku.js` |
| `.cekoverpower` | Cek tingkat overpower kamu | `plugins/cek/cekoverpower.js` |
| `.cekowner` | Fitur cekowner [@user] | `plugins/cek/cekowner.js` |
| `.cekpartner` | Cek detail status partner user | `plugins/cek/cekpartner.js` |
| `.cekpelit` | Fitur cekpelit [@user] | `plugins/cek/cekpelit-x.js` |
| `.cekpelupa` | Fitur cekpelupa [@user] | `plugins/cek/cekpelupa.js` |
| `.cekpemalas` | Fitur cekpemalas [@user] | `plugins/cek/cekpemalas.js` |
| `.cekpemarah` | Fitur cekpemarah [@user] | `plugins/cek/cekpemarah.js` |
| `.cekpemberani` | Fitur cekpemberani [@user] | `plugins/cek/cekpemberani.js` |
| `.cekpenakut` | Fitur cekpenakut [@user] | `plugins/cek/cekpenakut.js` |
| `.cekpendendam` | Fitur cekpendendam [@user] | `plugins/cek/cekpendendam.js` |
| `.cekpintar` | Fitur cekpintar [@tag/nama] | `plugins/cek/cekpintar-x.js` |
| `.cekpinter` | Fitur cekpinter [@user] | `plugins/cek/cekpinter.js` |
| `.cekplayboy` | Fitur cekplayboy [@user] | `plugins/cek/cekplayboy.js` |
| `.cekprocastinator` | Cek tingkat suka menunda | `plugins/cek/cekprocastinator.js` |
| `.cekpsikopat` | Cek seberapa psikopat kamu | `plugins/cek/cekpsikopat.js` |
| `.cekrajin` | Fitur cekrajin [@user] | `plugins/cek/cekrajin.js` |
| `.cekrakus` | Fitur cekrakus [@user] | `plugins/cek/cekrakus.js` |
| `.cekramah` | Fitur cekramah [@user] | `plugins/cek/cekramah.js` |
| `.cekrezeki` | Cek tingkat rezeki kamu hari ini | `plugins/cek/cekrezeki.js` |
| `.cekromantis` | Fitur cekromantis [@user] | `plugins/cek/cekromantis.js` |
| `.ceksabar` | Fitur ceksabar [@user] | `plugins/cek/ceksabar-x.js` |
| `.ceksadboy` | Fitur ceksadboy [@tag/nama] | `plugins/cek/ceksadboy.js` |
| `.ceksadgirl` | Fitur ceksadgirl [@tag/nama] | `plugins/cek/ceksadgirl.js` |
| `.ceksadis` | Fitur ceksadis [@user] | `plugins/cek/ceksadis.js` |
| `.ceksange` | Fitur ceksange [@tag/nama] | `plugins/cek/ceksange.js` |
| `.cekserakah` | Fitur cekserakah [@user] | `plugins/cek/cekserakah.js` |
| `.ceksetia` | Fitur ceksetia [@tag/nama] | `plugins/cek/ceksetia-x.js` |
| `.ceksexy` | Cek seberapa sexy kamu | `plugins/cek/ceksexy.js` |
| `.ceksholeh` | Fitur ceksholeh [@user] | `plugins/cek/ceksholeh.js` |
| `.ceksholehah` | Fitur ceksholehah [@user] | `plugins/cek/ceksholehah.js` |
| `.ceksial` | Cek seberapa sial kamu | `plugins/cek/ceksial.js` |
| `.ceksifat` | Fitur ceksifat [@tag/nama] | `plugins/cek/ceksifat.js` |
| `.ceksigma` | Fitur ceksigma [@user] | `plugins/cek/ceksigma.js` |
| `.ceksirik` | Fitur ceksirik [@user] | `plugins/cek/ceksirik.js` |
| `.ceksisaumur` | Cek sisa umur kamu | `plugins/cek/ceksisaumur.js` |
| `.ceksocmed` | Cek tingkat kecanduan sosmed | `plugins/cek/ceksocmed.js` |
| `.ceksombong` | Fitur ceksombong [@user] | `plugins/cek/ceksombong.js` |
| `.ceksopan` | Fitur ceksopan [@user] | `plugins/cek/ceksopan.js` |
| `.ceksultan` | Fitur ceksultan [@user] | `plugins/cek/ceksultan.js` |
| `.cektampan` | Fitur cektampan [@user] | `plugins/cek/cektampan.js` |
| `.cektegas` | Fitur cektegas [@user] | `plugins/cek/cektegas.js` |
| `.cektinggi` | Cek tinggi badan random | `plugins/cek/cektinggi.js` |
| `.cektolol` | Fitur cektolol [@tag/nama] | `plugins/cek/cektolol.js` |
| `.cektoxic` | Fitur cektoxic [@user] | `plugins/cek/cektoxic.js` |
| `.cektsundere` | Cek tingkat tsundere kamu | `plugins/cek/cektsundere.js` |
| `.cektulus` | Fitur cektulus [@user] | `plugins/cek/cektulus.js` |
| `.cekumur` | Cek umur mental kamu | `plugins/cek/cekumur.js` |
| `.cekwibu` | Cek seberapa wibu kamu | `plugins/cek/cekwibu.js` |
| `.cekyandere` | Cek tingkat yandere kamu | `plugins/cek/cekyandere.js` |
| `.cool` | Cek seberapa kece kamu | `plugins/cek/cekkece.js` |
| `.crazy` | Cek seberapa gila kamu | `plugins/cek/cekgila.js` |
| `.creative` | Cek tingkat kreativitas kamu | `plugins/cek/cekcreative.js` |
| `.cupu` | Cek tingkat kecupuan kamu | `plugins/cek/cekcupu.js` |
| `.cute` | Cek seberapa imut kamu | `plugins/cek/cekimut.js` |
| `.evil` | Cek seberapa jahat kamu | `plugins/cek/cekjahat.js` |
| `.femboy` | Fitur cekfemboy [nama/@user] | `plugins/cek/cekfemboy.js` |
| `.fortune` | Cek tingkat rezeki kamu hari ini | `plugins/cek/cekrezeki.js` |
| `.gabut` | Cek tingkat keGabutan kamu | `plugins/cek/cekgabut.js` |
| `.gamer` | Cek seberapa pro gamer kamu | `plugins/cek/cekgamer.js` |
| `.ganteng` | Cek seberapa ganteng kamu | `plugins/cek/cekganteng.js` |
| `.gila` | Cek seberapa gila kamu | `plugins/cek/cekgila.js` |
| `.handsome` | Cek seberapa ganteng kamu | `plugins/cek/cekganteng.js` |
| `.hoki` | Cek seberapa hoki kamu | `plugins/cek/cekhoki.js` |
| `.hot` | Cek seberapa sexy kamu | `plugins/cek/ceksexy.js` |
| `.hungry` | Cek tingkat kelaparan kamu | `plugins/cek/ceklapar.js` |
| `.imut` | Cek seberapa imut kamu | `plugins/cek/cekimut.js` |
| `.introvert` | Cek tingkat introvert kamu | `plugins/cek/cekintrovert.js` |
| `.iq` | Cek seberapa pintar kamu | `plugins/cek/cekpintar.js` |
| `.jahat` | Cek seberapa jahat kamu | `plugins/cek/cekjahat.js` |
| `.jomblo` | Cek tingkat kejombloan kamu | `plugins/cek/cekjomblo.js` |
| `.karma` | Cek tingkat karma kamu | `plugins/cek/cekkarma.js` |
| `.kaya` | Cek seberapa kaya kamu | `plugins/cek/cekkaya.js` |
| `.kece` | Cek seberapa kece kamu | `plugins/cek/cekkece.js` |
| `.kepribadian` | Cek kepribadian kamu | `plugins/cek/cekkepribadian.js` |
| `.kikir` | Cek seberapa pelit kamu | `plugins/cek/cekpelit.js` |
| `.kind` | Cek seberapa baik kamu | `plugins/cek/cekbaik.js` |
| `.kpop` | Cek tingkat kpopers kamu | `plugins/cek/cekkpopers.js` |
| `.kpopers` | Cek tingkat kpopers kamu | `plugins/cek/cekkpopers.js` |
| `.kreatif` | Cek tingkat kreativitas kamu | `plugins/cek/cekcreative.js` |
| `.lapar` | Cek tingkat kelaparan kamu | `plugins/cek/ceklapar.js` |
| `.lazy` | Cek seberapa malas kamu | `plugins/cek/cekmalas.js` |
| `.loyal` | Cek tingkat kesetiaan kamu | `plugins/cek/ceksetia.js` |
| `.luck` | Cek hoki gacha kamu | `plugins/cek/cekgacha.js` |
| `.lucky` | Cek seberapa hoki kamu | `plugins/cek/cekhoki.js` |
| `.malas` | Cek seberapa malas kamu | `plugins/cek/cekmalas.js` |
| `.match` | Cek kecocokan jodoh | `plugins/cek/cekjodoh.js` |
| `.medsos` | Cek tingkat kecanduan sosmed | `plugins/cek/ceksocmed.js` |
| `.mesum` | Cek seberapa mesum kamu | `plugins/cek/cekmesum.js` |
| `.ngantuk` | Cek tingkat ngantuk kamu | `plugins/cek/cekngantuk.js` |
| `.noob` | Cek tingkat kecupuan kamu | `plugins/cek/cekcupu.js` |
| `.nunda` | Cek tingkat suka menunda | `plugins/cek/cekprocastinator.js` |
| `.op` | Cek tingkat overpower kamu | `plugins/cek/cekoverpower.js` |
| `.otaku` | Cek tingkat otaku kamu | `plugins/cek/cekotaku.js` |
| `.overpower` | Cek tingkat overpower kamu | `plugins/cek/cekoverpower.js` |
| `.ownerinfo` | Fitur cekowner [@user] | `plugins/cek/cekowner.js` |
| `.partnerinfo` | Cek detail status partner user | `plugins/cek/cekpartner.js` |
| `.patience` | Cek tingkat kesabaran kamu | `plugins/cek/ceksabar.js` |
| `.pelit` | Cek seberapa pelit kamu | `plugins/cek/cekpelit.js` |
| `.personality` | Cek kepribadian kamu | `plugins/cek/cekkepribadian.js` |
| `.pintar` | Cek seberapa pintar kamu | `plugins/cek/cekpintar.js` |
| `.pro` | Cek seberapa pro gamer kamu | `plugins/cek/cekgamer.js` |
| `.procrastinator` | Cek tingkat suka menunda | `plugins/cek/cekprocastinator.js` |
| `.psikopat` | Cek seberapa psikopat kamu | `plugins/cek/cekpsikopat.js` |
| `.psycho` | Cek seberapa psikopat kamu | `plugins/cek/cekpsikopat.js` |
| `.rezeki` | Cek tingkat rezeki kamu hari ini | `plugins/cek/cekrezeki.js` |
| `.rich` | Cek seberapa kaya kamu | `plugins/cek/cekkaya.js` |
| `.sabar` | Cek tingkat kesabaran kamu | `plugins/cek/ceksabar.js` |
| `.setia` | Cek tingkat kesetiaan kamu | `plugins/cek/ceksetia.js` |
| `.sexy` | Cek seberapa sexy kamu | `plugins/cek/ceksexy.js` |
| `.sial` | Cek seberapa sial kamu | `plugins/cek/ceksial.js` |
| `.single` | Cek tingkat kejombloan kamu | `plugins/cek/cekjomblo.js` |
| `.sisaumur` | Cek sisa umur kamu | `plugins/cek/ceksisaumur.js` |
| `.sleepy` | Cek tingkat ngantuk kamu | `plugins/cek/cekngantuk.js` |
| `.smart` | Cek seberapa pintar kamu | `plugins/cek/cekpintar.js` |
| `.sosmed` | Cek tingkat kecanduan sosmed | `plugins/cek/ceksocmed.js` |
| `.tall` | Cek tinggi badan random | `plugins/cek/cektinggi.js` |
| `.tinggi` | Cek tinggi badan random | `plugins/cek/cektinggi.js` |
| `.tsundere` | Cek tingkat tsundere kamu | `plugins/cek/cektsundere.js` |
| `.umur` | Cek sisa umur kamu | `plugins/cek/ceksisaumur.js` |
| `.weeb` | Cek seberapa wibu kamu | `plugins/cek/cekwibu.js` |
| `.weight` | Cek berat badan random | `plugins/cek/cekberat.js` |
| `.wibu` | Cek seberapa wibu kamu | `plugins/cek/cekwibu.js` |
| `.yandere` | Cek tingkat yandere kamu | `plugins/cek/cekyandere.js` |

### downloader — 135 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.aio` | All in one downloader (IG, TikTok, FB, Twitter, YouTube, Pinterest, CapCut, dll) | `plugins/downloader/aio-x.js` |
| `.aio2` | Fitur aio2 | `plugins/downloader/aio2.js` |
| `.aiodl` |  | `plugins/downloader/aio.js` |
| `.aiodlv2` | Fitur aiov2 | `plugins/downloader/aiov2.js` |
| `.aiov2` | Fitur aiov2 | `plugins/downloader/aiov2.js` |
| `.alightmotion` | Download project/preset Alight Motion | `plugins/downloader/alightmotion.js` |
| `.alightmotiondl` | Download project/preset Alight Motion | `plugins/downloader/alightmotiondl.js` |
| `.alldl` | Download media dari berbagai platform (YouTube, TikTok, dll) | `plugins/downloader/mediadl.js` |
| `.allinone` | All in one downloader (IG, TikTok, FB, Twitter, YouTube, Pinterest, CapCut, dll) | `plugins/downloader/aio-2.js` |
| `.amcari` | Fitur applemusicdl amcari <judul> | `plugins/downloader/applemusicdl.js` |
| `.amdl` | Download project/preset Alight Motion | `plugins/downloader/alightmotion.js` |
| `.amplay` | Fitur applemusicdl amcari <judul> | `plugins/downloader/applemusicdl.js` |
| `.apkdl` | Fitur apkdl <nama/package> | `plugins/downloader/apkdl.js` |
| `.applecari` | Fitur applemusicdl amcari <judul> | `plugins/downloader/applemusicdl.js` |
| `.applemusic` | Fitur applemusicdl amcari <judul> | `plugins/downloader/applemusicdl.js` |
| `.applemusicdl` | Fitur applemusicdl amcari <judul> | `plugins/downloader/applemusicdl.js` |
| `.appteka` | Fitur appteka <nama \| detail \| dl> | `plugins/downloader/appteka.js` |
| `.autodl` | Fitur autodl on/off | `plugins/downloader/autodl.js` |
| `.bili` | Fitur bili (dari vanXone-pack) | `plugins/downloader/downloader-blibili.js` |
| `.bilibili` | Fitur bili (dari vanXone-pack) | `plugins/downloader/downloader-blibili.js` |
| `.blibli` | Fitur bili (dari vanXone-pack) | `plugins/downloader/downloader-blibili.js` |
| `.boosttiktok` | Perintah tiktokboost | `plugins/downloader/tools-tiktokboost.js` |
| `.bypasslink2` | Fitur bypasslink2 (dari vanXone-pack) | `plugins/downloader/bypass2.js` |
| `.capcut` | Download video CapCut | `plugins/tools/ov-capcutdl.js` |
| `.capcutdl` | Download video CapCut | `plugins/tools/ov-capcutdl.js` |
| `.carousel` | Cari YouTube, tampil carousel 5 hasil dengan tombol Audio & Video (gaya lama) | `plugins/downloader/play3.js` |
| `.cc` | Download video CapCut | `plugins/tools/ov-capcutdl.js` |
| `.ccdl` | Download video CapCut | `plugins/tools/ov-capcutdl.js` |
| `.cfdl` | Download video CocoFun | `plugins/tools/ov-cocofundl.js` |
| `.clipyt` | Potong klip (maks 60 detik) dari video YouTube | `plugins/downloader/ytclip.js` |
| `.cnvmp3` | Fitur cnvmp3 | `plugins/downloader/cnvmp3.js` |
| `.cnvmp4` | Fitur cnvmp3 | `plugins/downloader/cnvmp3.js` |
| `.cocofun` | Download video CocoFun | `plugins/tools/ov-cocofundl.js` |
| `.cocofundl` | Download video CocoFun | `plugins/tools/ov-cocofundl.js` |
| `.dailymotion` | Download video dari Dailymotion | `plugins/downloader/dailymotiondl.js` |
| `.dailymotiondl` | Download video dari Dailymotion | `plugins/downloader/dailymotiondl-x.js` |
| `.dlit` | Fitur dlit | `plugins/downloader/dlit.js` |
| `.dmdl` | Download video dari Dailymotion | `plugins/downloader/dailymotiondl.js` |
| `.douyin` | Download video Douyin | `plugins/downloader/douyin.js` |
| `.douyin2` | Fitur douyin2 | `plugins/downloader/douyin2.js` |
| `.douyindl` | Download video/audio dari Douyin (TikTok China) | `plugins/downloader/douyindl-x.js` |
| `.drivedl` | Fitur drivedl | `plugins/downloader/drivedl.js` |
| `.dydl` | Download video/audio dari Douyin (TikTok China) | `plugins/downloader/douyindl.js` |
| `.facebook` | Fitur facebook | `plugins/downloader/facebook.js` |
| `.facebookdl` | Download video Facebook | `plugins/downloader/facebookdl-x.js` |
| `.fastdl` | Fitur fastdl | `plugins/downloader/fastdl.js` |
| `.fastig` | Fitur fastdl | `plugins/downloader/fastdl.js` |
| `.fb` | Fitur facebook | `plugins/downloader/facebook.js` |
| `.fbdown` | Download video Facebook | `plugins/downloader/facebookdl.js` |
| `.gdrive` |  | `plugins/downloader/gdrive.js` |
| `.gdrivedl` |  | `plugins/downloader/gdrive.js` |
| `.ghclone` |  | `plugins/downloader/gitclone.js` |
| `.gitclone` | Fitur gitclone | `plugins/downloader/gitclone-x.js` |
| `.gitdl` |  | `plugins/downloader/gitclone.js` |
| `.githubdl` | Download repository GitHub sebagai ZIP | `plugins/downloader/githubdl.js` |
| `.googledrive` |  | `plugins/downloader/gdrive.js` |
| `.ig` | Fitur igexport | `plugins/downloader/ig-x.js` |
| `.ig2` | Fitur ig2 (dari vanXone-pack) | `plugins/downloader/ig2.js` |
| `.igaudio` | Fitur igaudio | `plugins/downloader/igmp3.js` |
| `.igdl` | Fitur igdl | `plugins/downloader/igdl.js` |
| `.igexport` | Fitur igexport | `plugins/downloader/ig-x.js` |
| `.igmp3` | Fitur igaudio | `plugins/downloader/igmp3.js` |
| `.instagram` | Fitur igexport | `plugins/downloader/ig-x.js` |
| `.instagramdl` | Download video/foto Instagram (URL, story, posts, reels, highlights) | `plugins/downloader/instagramdl.js` |
| `.instants` | Fitur myinstants (dari vanXone-pack) | `plugins/downloader/down-myinstants.js` |
| `.kfdl` | Download file dari KrakenFiles | `plugins/tools/ov-krakenfiles.js` |
| `.kmk` | Cari dan download komik dari Komikindo sebagai PDF | `plugins/tools/ov-komikindo.js` |
| `.komikindo` | Cari dan download komik dari Komikindo sebagai PDF | `plugins/tools/ov-komikindo.js` |
| `.komikindo2` | Cari dan download komik dari Komikindo sebagai PDF | `plugins/tools/ov-komikindo.js` |
| `.kraken` | Download file dari KrakenFiles | `plugins/tools/ov-krakenfiles.js` |
| `.krakenfiles,kfiles,kf` | Download file dari KrakenFiles | `plugins/tools/ov-krakenfiles.js` |
| `.likee` | Download video Likee | `plugins/tools/ov-likeedl.js` |
| `.likeedl` | Download video Likee | `plugins/tools/ov-likeedl.js` |
| `.lk` | Download video Likee | `plugins/tools/ov-likeedl.js` |
| `.lkdl` | Download video Likee | `plugins/tools/ov-likeedl.js` |
| `.mdl` | Download media dari berbagai platform (YouTube, TikTok, dll) | `plugins/downloader/mediadl.js` |
| `.mediadl` | Download media dari berbagai platform (YouTube, TikTok, dll) | `plugins/downloader/mediadl.js` |
| `.mediadlget` | Download media dari berbagai platform (YouTube, TikTok, dll) | `plugins/downloader/mediadl.js` |
| `.mediafire` | Fitur mediafire | `plugins/downloader/mediafire-x.js` |
| `.mediafiredl` | Download file dari MediaFire | `plugins/downloader/mediafiredl.js` |
| `.mf` |  | `plugins/downloader/mediafire.js` |
| `.mfdl` |  | `plugins/downloader/mediafire.js` |
| `.music` | Fitur music | `plugins/downloader/music.js` |
| `.myinstants` | Fitur myinstants (dari vanXone-pack) | `plugins/downloader/down-myinstants.js` |
| `.ncsplay` | Fitur playncs | `plugins/downloader/playncs.js` |
| `.ncssearch` | Fitur playncs | `plugins/downloader/playncs.js` |
| `.omnify` | Fitur omnify (dari vanXone-pack) | `plugins/downloader/down-aio.js` |
| `.pddl` | Download file dari Pixeldrain | `plugins/downloader/o-pixeldraindl.js` |
| `.pddownload` | Download file dari Pixeldrain | `plugins/downloader/o-pixeldraindl.js` |
| `.pindl` | Download gambar/video dari Pinterest | `plugins/downloader/pindl-x.js` |
| `.pindl2` | Fitur pindl2 | `plugins/downloader/pindl2-x.js` |
| `.pindownload2` |  | `plugins/downloader/pindl2.js` |
| `.pinterestdl` |  | `plugins/downloader/pindl.js` |
| `.pinterestdl2` |  | `plugins/downloader/pindl2.js` |
| `.pixeldrain` | Download file dari Pixeldrain | `plugins/downloader/o-pixeldraindl.js` |
| `.pixeldraindl` | Download file dari Pixeldrain | `plugins/downloader/o-pixeldraindl.js` |
| `.play` | Fitur play | `plugins/downloader/play-x.js` |
| `.play2` | Pemutar musik rich: lagu langsung nyala di kartu + lirik sinkron | `plugins/downloader/play2.js` |
| `.play3` | Cari YouTube, tampil carousel 5 hasil dengan tombol Audio & Video (gaya lama) | `plugins/downloader/play3.js` |
| `.playaudio` | Putar musik dari YouTube | `plugins/downloader/play.js` |
| `.playncs` | Fitur playncs | `plugins/downloader/playncs.js` |
| `.playvanxone` | Fitur playvanxone | `plugins/downloader/playvanxone.js` |
| `.playvid` | Fitur playvid | `plugins/downloader/playvid.js` |
| `.putar` | Putar musik dari YouTube | `plugins/downloader/play.js` |
| `.rednote` | Download video/foto dari RedNote (XiaoHongShu) | `plugins/downloader/o-rednotedl.js` |
| `.rednotedl` | Download video/foto dari RedNote (XiaoHongShu) | `plugins/downloader/o-rednotedl.js` |
| `.reelsdl` | Fitur reelsvideo | `plugins/downloader/reelsvideo.js` |
| `.reelsvideo` | Fitur reelsvideo | `plugins/downloader/reelsvideo.js` |
| `.savetiktok` | Fitur savett | `plugins/downloader/savett.js` |
| `.savett` | Fitur savett | `plugins/downloader/savett.js` |
| `.savetube` | Fitur savetube <link youtube> [audio\|720\|1080] | `plugins/downloader/ytsave.js` |
| `.searchtt` | TikTok HTML Feed Airich — video vertikal langsung di WhatsApp | `plugins/downloader/tiktoksc.js` |
| `.sfile` | Fitur sfile | `plugins/downloader/sfile.js` |
| `.sfile2` | Fitur sfilemobidl | `plugins/downloader/sfilemobidl.js` |
| `.sfiledl` | Fitur sfile | `plugins/downloader/sfile.js` |
| `.sfilemobidl` | Fitur sfilemobidl | `plugins/downloader/sfilemobidl.js` |
| `.shopeedl` | Download video dari Shopee | `plugins/downloader/o-shopeedl.js` |
| `.shopeevid` | Download video dari Shopee | `plugins/downloader/o-shopeedl.js` |
| `.shopeevideo` | Download video dari Shopee | `plugins/downloader/o-shopeedl.js` |
| `.slideshare` | Ambil semua gambar slide dari link SlideShare | `plugins/tools/ov-ssdl.js` |
| `.sly2` | Download sticker pack data from Sticker.ly link | `plugins/downloader/stickerly2.js` |
| `.snackvideo` | Download video SnackVideo | `plugins/downloader/o-snackvideodl.js` |
| `.snackvideodl` | Download video SnackVideo | `plugins/downloader/snackvideodl.js` |
| `.sound` | Fitur myinstants (dari vanXone-pack) | `plugins/downloader/down-myinstants.js` |
| `.soundcloud` | Fitur music | `plugins/downloader/music.js` |
| `.soundcloud-dl` | Fitur scdl <link soundcloud> [nomor] | `plugins/downloader/soundcloud-dl.js` |
| `.spdl` | Fitur spotifymp3 spotcari <judul> | `plugins/downloader/spotifymp3.js` |
| `.spdl2` | Fitur spotidownloader | `plugins/downloader/spotidownloader.js` |
| `.spdlv2` | Fitur spotifyv2 | `plugins/downloader/spotifyv2.js` |
| `.spdlv3` | Fitur spotifyv3 | `plugins/downloader/spotifyv3.js` |
| `.spotcari` | Fitur spotifymp3 spotcari <judul> | `plugins/downloader/spotifymp3.js` |
| `.spotidl` |  | `plugins/downloader/spotifydl.js` |
| `.spotidownloader` | Fitur spotidownloader | `plugins/downloader/spotidownloader.js` |
| `.spotify` | Fitur spotifymp3 spotcari <judul> | `plugins/downloader/spotifymp3.js` |
| `.spotifyd` |  | `plugins/downloader/spotifydl.js` |
| `.spotifydl` | Fitur spotifymp3 spotcari <judul> | `plugins/downloader/spotifymp3.js` |
| `.spotifymp3` | Fitur spotifymp3 spotcari <judul> | `plugins/downloader/spotifymp3.js` |
| `.spotifyplay` | Fitur spotifymp3 spotcari <judul> | `plugins/downloader/spotifymp3.js` |
| `.spotifyv2` | Fitur spotifyv2 | `plugins/downloader/spotifyv2.js` |
| `.spotifyv3` | Fitur spotifyv3 | `plugins/downloader/spotifyv3.js` |
| `.spotmate` | Fitur spotmate | `plugins/downloader/spotmate.js` |
| `.spotmatedl` | Fitur spotmate | `plugins/downloader/spotmate.js` |
| `.spotplay` | Fitur spotifymp3 spotcari <judul> | `plugins/downloader/spotifymp3.js` |
| `.spplay` | Fitur spotifymp3 spotcari <judul> | `plugins/downloader/spotifymp3.js` |
| `.spsearch` | Fitur spotifymp3 spotcari <judul> | `plugins/downloader/spotifymp3.js` |
| `.ssdl` | Ambil semua gambar slide dari link SlideShare | `plugins/tools/ov-ssdl.js` |
| `.ssimg` | Ambil semua gambar slide dari link SlideShare | `plugins/tools/ov-ssdl.js` |
| `.sssthreads` | Fitur sssthreads | `plugins/downloader/sssthreads.js` |
| `.ssstweet` | Fitur ssstweet | `plugins/downloader/ssstweet.js` |
| `.ssstwitter` | Fitur ssstweet | `plugins/downloader/ssstweet.js` |
| `.ssyoutubeytdl` | Fitur ssyoutubeytdl | `plugins/downloader/ssyoutube-ytdl.js` |
| `.ssyt` | Fitur ssyoutubeytdl | `plugins/downloader/ssyoutube-ytdl.js` |
| `.starmaxfilm` | Fitur starmaxfilmdl | `plugins/downloader/starmaxfilm-dl.js` |
| `.starmaxfilmdl` | Fitur starmaxfilmdl | `plugins/downloader/starmaxfilm-dl.js` |
| `.stickerly2` | Download sticker pack data from Sticker.ly link | `plugins/downloader/stickerly2.js` |
| `.stickersly2` | Download sticker pack data from Sticker.ly link | `plugins/downloader/stickerly2.js` |
| `.stickertele` | Fitur stickertele | `plugins/downloader/stickertele.js` |
| `.stikertt` | Ambil stiker dari komentar video TikTok lalu kirim sebagai sticker pack (via API Cloud) | `plugins/downloader/tiktokstiker.js` |
| `.svdl` | Download video SnackVideo | `plugins/downloader/o-snackvideodl.js` |
| `.tb` | Download video/file dari TeraBox | `plugins/downloader/o-terabox.js` |
| `.tbdl` | Download video/file dari TeraBox | `plugins/downloader/o-terabox.js` |
| `.tdl` | Download foto dan video dari postingan Threads tanpa repot! | `plugins/downloader/o-threaddl.js` |
| `.telesticker` | Fitur stickertele | `plugins/downloader/stickertele.js` |
| `.tera` | Download video/file dari TeraBox | `plugins/downloader/o-terabox.js` |
| `.terabox` | Download video/file dari TeraBox | `plugins/downloader/terabox.js` |
| `.teraboxdl` | Download video/file dari TeraBox | `plugins/downloader/o-terabox.js` |
| `.teradl` | Fitur teradl (dari vanXone-pack) | `plugins/downloader/downloader-terabox.js` |
| `.thdlv2` | Fitur threadsv2 | `plugins/downloader/threadsv2.js` |
| `.threaddl` | Download foto dan video dari postingan Threads tanpa repot! | `plugins/downloader/o-threaddl.js` |
| `.threads` | Download foto dan video dari postingan Threads tanpa repot! | `plugins/downloader/o-threaddl.js` |
| `.threadsdl` | Download foto dan video dari postingan Threads tanpa repot! | `plugins/downloader/o-threaddl.js` |
| `.threadssave` | Fitur sssthreads | `plugins/downloader/sssthreads.js` |
| `.threadsv2` | Fitur threadsv2 | `plugins/downloader/threadsv2.js` |
| `.tiktok` | Fitur tiktok | `plugins/downloader/tiktok-x.js` |
| `.tiktok2` |  | `plugins/downloader/tiktok2.js` |
| `.tiktokaudio` |  | `plugins/downloader/ttmp3.js` |
| `.tiktokboost` | Perintah tiktokboost | `plugins/downloader/tools-tiktokboost.js` |
| `.tiktokdl` | Download video/slide TikTok tanpa watermark | `plugins/downloader/tiktokdl.js` |
| `.tiktokdldoc` | Download video TikTok sebagai dokumen | `plugins/tools/ov-tiktokdldoc.js` |
| `.tiktokdoc` | Download video TikTok sebagai dokumen | `plugins/tools/ov-tiktokdldoc.js` |
| `.tiktokimg` | Imported from × - vanXone </> V4.6 | `plugins/downloader/ttimg.js` |
| `.tiktokmp3` |  | `plugins/downloader/ttmp3.js` |
| `.tiktoksc` | TikTok HTML Feed Airich — video vertikal langsung di WhatsApp | `plugins/downloader/tiktoksc.js` |
| `.tiktokslide` | Mengambil semua gambar dari TikTok photo/slideshow | `plugins/downloader/ttslide.js` |
| `.tiktoksticker` | Ambil stiker dari komentar video TikTok lalu kirim sebagai sticker pack (via API Cloud) | `plugins/downloader/tiktokstiker.js` |
| `.tiktokstiker` | Ambil stiker dari komentar video TikTok lalu kirim sebagai sticker pack (via API Cloud) | `plugins/downloader/tiktokstiker.js` |
| `.tt` | Fitur tiktok | `plugins/downloader/tiktok-x.js` |
| `.tt2` |  | `plugins/downloader/tiktok2.js` |
| `.tta` | Fitur tta (dari vanXone-pack) | `plugins/downloader/down-ttmusic.js` |
| `.ttaudio` |  | `plugins/downloader/ttmp3.js` |
| `.ttboost` | Perintah tiktokboost | `plugins/downloader/tools-tiktokboost.js` |
| `.ttdl` |  | `plugins/downloader/tiktok.js` |
| `.ttdl2` |  | `plugins/downloader/tiktok2.js` |
| `.ttdoc` | Download video TikTok sebagai dokumen | `plugins/tools/ov-tiktokdldoc.js` |
| `.tthtml` | TikTok HTML Feed Airich — video vertikal langsung di WhatsApp | `plugins/downloader/tiktoksc.js` |
| `.ttimg` | Imported from × - vanXone </> V4.6 | `plugins/downloader/ttimg.js` |
| `.ttmp3` | Download audio TikTok | `plugins/downloader/ttmp3-x.js` |
| `.ttmusic` | Fitur ttmusic | `plugins/downloader/ttmusic.js` |
| `.ttsticker` | Ambil stiker dari komentar video TikTok lalu kirim sebagai sticker pack (via API Cloud) | `plugins/downloader/tiktokstiker.js` |
| `.ttstiker` | Fitur ttstiker | `plugins/downloader/ttstiker.js` |
| `.ttstiker2` | Fitur ttstiker2 <url tiktok> [jumlah] [anim\|static] | `plugins/downloader/ttstiker2.js` |
| `.ttstory` | Download story TikTok dari username | `plugins/downloader/ttstory.js` |
| `.tw` | Fitur tw (dari vanXone-pack) | `plugins/downloader/downloader-twitter.js` |
| `.twitter` | Fitur twitter | `plugins/downloader/twitter-x.js` |
| `.ucshare` | Fitur ucshare <link / kode> [nomor] | `plugins/downloader/ucshare.js` |
| `.udm` | Download media TikTok, Instagram, Threads, Spotify, X, Pinterest, Facebook, SoundCloud | `plugins/downloader/unduhmedia.js` |
| `.unduhmedia` | Download media TikTok, Instagram, Threads, Spotify, X, Pinterest, Facebook, SoundCloud | `plugins/downloader/unduhmedia.js` |
| `.universaldl` | Download media dari berbagai platform (YouTube, TikTok, dll) | `plugins/downloader/mediadl.js` |
| `.vidssave` | Fitur vidssave | `plugins/downloader/vidssave.js` |
| `.vidssavedl` | Fitur vidssave | `plugins/downloader/vidssave.js` |
| `.xdl` | Fitur tw (dari vanXone-pack) | `plugins/downloader/downloader-twitter.js` |
| `.xhs` | Fitur xhs | `plugins/downloader/Xhs.js` |
| `.xhsdl` | Download video/foto dari RedNote (XiaoHongShu) | `plugins/downloader/o-rednotedl.js` |
| `.xiaohongshu` | Download video/foto dari RedNote (XiaoHongShu) | `plugins/downloader/o-rednotedl.js` |
| `.y2mate` | Fitur y2mate | `plugins/downloader/y2mate.js` |
| `.yp` | Fitur playvanxone | `plugins/downloader/playvanxone.js` |
| `.yt` | Fitur yt (dari vanXone-pack) | `plugins/downloader/down-yt.js` |
| `.yt5so` | Fitur yt5so | `plugins/downloader/yt5so.js` |
| `.yta` | Unduh audio YouTube (link atau judul) | `plugins/downloader/ytmp3.js` |
| `.yta2` | Fitur ytmp3v2 | `plugins/downloader/ytmp3v2.js` |
| `.ytaudio` | Unduh audio YouTube (link atau judul) | `plugins/downloader/ytmp3.js` |
| `.ytaudio2` | Fitur ytmp3v2 | `plugins/downloader/ytmp3v2.js` |
| `.ytclip` | Potong klip (maks 60 detik) dari video YouTube | `plugins/downloader/ytclip.js` |
| `.ytcommunity` | Ambil konten dari YouTube Community Post | `plugins/tools/ov-ytpost.js` |
| `.ytdl` | Fitur ytdl | `plugins/downloader/ytdl.js` |
| `.ytdlmp3` | Fitur ytdl | `plugins/downloader/ytdl.js` |
| `.ytdlmp4` | Fitur ytdl | `plugins/downloader/ytdl.js` |
| `.ytinfo` | Fitur yt (dari vanXone-pack) | `plugins/downloader/down-yt.js` |
| `.ytmp3` | Unduh audio YouTube (link atau judul) | `plugins/downloader/ytmp3.js` |
| `.ytmp3v2` | Fitur ytmp3v2 | `plugins/downloader/ytmp3v2.js` |
| `.ytmp4` | Unduh video YouTube (link atau judul) | `plugins/downloader/ytmp4.js` |
| `.ytmp4is` | Fitur ytmp4is | `plugins/downloader/ytmp4is.js` |
| `.ytmp4v2` | Fitur ytmp4v2 | `plugins/downloader/ytmp4v2.js` |
| `.ytmusic` | Fitur ytmusic | `plugins/downloader/ytmusic.js` |
| `.ytp` | Play YT + lirik by × - vanXone </> | `plugins/downloader/ytplay.js` |
| `.ytplay` | Play YT + lirik by × - vanXone </> | `plugins/downloader/ytplay.js` |
| `.ytpost` | Ambil konten dari YouTube Community Post | `plugins/tools/ov-ytpost.js` |
| `.yts` | Cari video YouTube (daftar pilihan, pilih lalu putar) | `plugins/downloader/yts.js` |
| `.ytsave` | Fitur savetube <link youtube> [audio\|720\|1080] | `plugins/downloader/ytsave.js` |
| `.ytsearch` | Cari video YouTube (daftar pilihan, pilih lalu putar) | `plugins/downloader/yts.js` |
| `.ytshortdown` | Fitur savetube <link youtube> [audio\|720\|1080] | `plugins/downloader/ytsave.js` |
| `.ytupdate` | Ambil konten dari YouTube Community Post | `plugins/tools/ov-ytpost.js` |
| `.ytv` | Unduh video YouTube (link atau judul) | `plugins/downloader/ytmp4.js` |
| `.ytvideo` | Unduh video YouTube (link atau judul) | `plugins/downloader/ytmp4.js` |
| `.ytvis` | Fitur ytmp4is | `plugins/downloader/ytmp4is.js` |
| `.ytvv2` | Fitur ytmp4v2 | `plugins/downloader/ytmp4v2.js` |

### maker — 128 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.1917style` | Fitur 1917style <text> | `plugins/maker/1917style.js` |
| `.3dlogo` | Buat logo dengan efek 3D pop out | `plugins/maker/logo3d.js` |
| `.3dtext` | Buat logo dengan efek 3D pop out | `plugins/maker/logo3d.js` |
| `.acrop` | Potong gambar/video otomatis sesuai rasio | `plugins/maker/autocrop.js` |
| `.advancedglow` | Fitur advancedglow <text> | `plugins/maker/advancedglow.js` |
| `.amongustext` | Fitur amongustext <text> | `plugins/maker/amongustext.js` |
| `.animenote` | Buat quote gaya catatan tulisan tangan di buku notes ala anime | `plugins/maker/notesanime.js` |
| `.appmaker` | Mengubah URL Website menjadi Aplikasi Android (.apk) | `plugins/maker/appmaker.js` |
| `.autocrop` | Potong gambar/video otomatis sesuai rasio | `plugins/maker/autocrop.js` |
| `.bca` | Buat tampilan saldo Fake BCA menggunakan Canvas | `plugins/maker/fakebca.js` |
| `.beautifulmeme` | Fitur beautifulmeme | `plugins/maker/beautifulmeme.js` |
| `.belike` | Jika aku yang menyulap gambar dan videomu jadi meme POV bercahaya~ Karena cintaku tidak pernah bohong! | `plugins/maker/pov.js` |
| `.belumdownload` | Membuat gambar terlihat seperti media yang belum ter-download di WhatsApp | `plugins/maker/fakedownload.js` |
| `.berita` | Fitur berita (dari vanXone-pack) | `plugins/maker/maker-berita.js` |
| `.beritamaker` | Fitur berita (dari vanXone-pack) | `plugins/maker/maker-berita.js` |
| `.bingkai` | Membuat foto bingkai Polaroid gantung yang otomatis menyesuaikan ukuran foto asli (Responsive pure SVG) | `plugins/maker/hangingpolaroid.js` |
| `.blackpinklogo` | Fitur blackpinklogo <text> | `plugins/maker/blackpinklogo.js` |
| `.blackpinkstyle` | Fitur blackpinkstyle <text> | `plugins/maker/blackpinkstyle.js` |
| `.boardquote` | Membuat gambar papan quote/kutipan dengan author custom | `plugins/maker/fakeboard.js` |
| `.bookquote` | Membuat gambar quote estetis gaya halaman buku | `plugins/maker/fakebook.js` |
| `.bratvanxone` | Perintah bratvanxone | `plugins/maker/sticker-vanxonebrat.js` |
| `.canvasiqc3` | Membuat gambar Canvas IQC dari teks | `plugins/maker/iqc3.js` |
| `.canvaswmp1` | Membuat gambar Canvas WMP1 dengan teks custom | `plugins/maker/wmp1.js` |
| `.canvaswmp2` | Membuat gambar Canvas WMP2 dengan teks custom | `plugins/maker/wmp2.js` |
| `.carboncanvas` | Bikin screenshot kode aesthetic seperti Carbon.now.sh (via Canvas lokal) | `plugins/maker/carbonlocal.js` |
| `.carbonlocal` | Bikin screenshot kode aesthetic seperti Carbon.now.sh (via Canvas lokal) | `plugins/maker/carbonlocal.js` |
| `.carbonlv` | Bikin screenshot kode aesthetic seperti Carbon.now.sh (via Canvas lokal) | `plugins/maker/carbonlocal.js` |
| `.carbonsnap` | Bikin screenshot kode aesthetic seperti Carbon.now.sh (via Canvas lokal) | `plugins/maker/carbonlocal.js` |
| `.cardquote` | Generate quote card dengan background gradient dan tipografi elegan | `plugins/maker/quotecard.js` |
| `.cartoonstyle` | Fitur cartoonstyle <text> | `plugins/maker/cartoonstyle.js` |
| `.catatanig` | Bikin Instagram Note dari foto profil/foto reply | `plugins/maker/noteig.js` |
| `.catataninstagram` | Bikin Instagram Note dari foto profil/foto reply | `plugins/maker/noteig.js` |
| `.cc1` | Color Grading CC1 - Dark Cinematic Moody | `plugins/maker/cc1.js` |
| `.cc2` | Color Grading CC2 - Warm Vintage Flash Tone | `plugins/maker/cc2.js` |
| `.cc3` | Color Grading CC3 - Cyberpunk Neon Blue Pink | `plugins/maker/cc3.js` |
| `.chatiphonesticker` | Bikin fake chat iPhone style sticker ✨ | `plugins/maker/iqcsticker.js` |
| `.chmaker` | Membuat gambar profil Channel WhatsApp palsu dengan sentuhan Idol | `plugins/maker/fakech.js` |
| `.crop` | Potong gambar/video otomatis sesuai rasio | `plugins/maker/autocrop.js` |
| `.darkcinematic` | Color Grading CC1 - Dark Cinematic Moody | `plugins/maker/cc1.js` |
| `.darktone` | Mengubah foto biasa menjadi Cinematic Dark Retro Flash Tone presisi | `plugins/maker/cinematic.js` |
| `.defmeme` | Bikin meme dictionary  | `plugins/maker/dictreveal.js` |
| `.deletingtext` | Fitur deletingtext <text> | `plugins/maker/deletingtext.js` |
| `.dictmeme` | Bikin meme dictionary  | `plugins/maker/dictreveal.js` |
| `.dictreveal` | Bikin meme dictionary  | `plugins/maker/dictreveal.js` |
| `.dmtinggi` | 🎀 Bikin gambar Fake DM Tinggi biar temen kamu panik~ Hehe! 🤭 | `plugins/maker/tosdmtinggi.js` |
| `.duar` | Bikin gambar Duar Viral dari foto (background otomatis dihapus) via API Cloud | `plugins/maker/duarviral.js` |
| `.duarviral` | Bikin gambar Duar Viral dari foto (background otomatis dihapus) via API Cloud | `plugins/maker/duarviral.js` |
| `.effectclouds` | Fitur effectclouds <text> | `plugins/maker/effectclouds.js` |
| `.emastulisan` | Buat logo dengan efek emas mewah (gold premium) | `plugins/maker/logogold.js` |
| `.ephoto` | Fitur ephoto | `plugins/maker/ephoto.js` |
| `.fakebca` | Buat tampilan saldo Fake BCA menggunakan Canvas | `plugins/maker/fakebca.js` |
| `.fakeboard` | Membuat gambar papan quote/kutipan dengan author custom | `plugins/maker/fakeboard.js` |
| `.fakebook` | Membuat gambar quote estetis gaya halaman buku | `plugins/maker/fakebook.js` |
| `.fakebuku` | Membuat gambar quote estetis gaya halaman buku | `plugins/maker/fakebook.js` |
| `.fakecal` | Fitur fakecall2 (dari vanXone-pack) | `plugins/maker/maker-fakecallandro.js` |
| `.fakecall2` | Fitur fakecall2 (dari vanXone-pack) | `plugins/maker/maker-fakecallandro.js` |
| `.fakecallandro` | Membuat gambar fake incoming call Android dari foto | `plugins/maker/fakecallandro.js` |
| `.fakecallios` | Fitur fakecallios | `plugins/maker/fakecallios.js` |
| `.fakecardff3` | Membuat kartu profil/lobby Free Fire palsu (v3) | `plugins/maker/fakeff3.js` |
| `.fakecardml2` | Membuat kartu profil Mobile Legends palsu (v2) | `plugins/maker/fakeml2.js` |
| `.fakech` | Fitur fakech (dari vanXone-pack) | `plugins/maker/maker-fakeiosch.js` |
| `.fakechannel` | Fitur fakech (dari vanXone-pack) | `plugins/maker/maker-fakeiosch.js` |
| `.fakedan` | Fitur fakedan (dari vanXone-pack) | `plugins/maker/maker-fakedana.js` |
| `.fakedl` | Membuat gambar terlihat seperti media yang belum ter-download di WhatsApp | `plugins/maker/fakedownload.js` |
| `.fakedownload` | Membuat gambar terlihat seperti media yang belum ter-download di WhatsApp | `plugins/maker/fakedownload.js` |
| `.fakeff3` | Membuat kartu profil/lobby Free Fire palsu (v3) | `plugins/maker/fakeff3.js` |
| `.fakefreefirduo` | Fitur fakefreefirduo (dari vanXone-pack) | `plugins/maker/fakeduoff.js` |
| `.fakegc` | Membuat fake grup kontak iOS dari foto profil | `plugins/maker/fakegc.js` |
| `.fakegroup` | Membuat fake tampilan grup WhatsApp | `plugins/maker/fakegroup.js` |
| `.fakegroupv2` | Imported from × - vanXone </> V4.6 | `plugins/maker/fakegroupv2.js` |
| `.fakegrup` | Membuat fake grup kontak iOS dari foto profil | `plugins/maker/fakegc.js` |
| `.fakeigprofile` | Fitur fakeigprofile | `plugins/maker/fakeigprofile.js` |
| `.fakeigs` | Membuat fake Instagram Story | `plugins/maker/fakeigstory.js` |
| `.fakeigstory` | Membuat fake Instagram Story | `plugins/maker/fakeigstory.js` |
| `.fakeiphonechat` | Membuat fake iPhone chat quoted | `plugins/maker/iqc.js` |
| `.fakelobbyff` | Fitur fakelobbyff | `plugins/maker/fakelobbyff.js` |
| `.fakeml2` | Membuat kartu profil Mobile Legends palsu (v2) | `plugins/maker/fakeml2.js` |
| `.fakenote` | Generate gambar Note speech bubble meme | `plugins/maker/fakenote.js` |
| `.fakenotif` | Membuat gambar tampilan fake notifikasi WhatsApp iOS via AlwaysCodex API | `plugins/maker/fakenotifwa.js` |
| `.fakenotifwa` | Membuat gambar tampilan fake notifikasi WhatsApp iOS via AlwaysCodex API | `plugins/maker/fakenotifwa.js` |
| `.fakeprof` | Bikin gambar profil palsu dengan 9 pilihan template (via API Cloud) | `plugins/maker/fakeprofff.js` |
| `.fakeprofff` | Bikin gambar profil palsu dengan 9 pilihan template (via API Cloud) | `plugins/maker/fakeprofff.js` |
| `.fakeprofile` | Bikin gambar profil palsu dengan 9 pilihan template (via API Cloud) | `plugins/maker/fakeprofff.js` |
| `.fakequotes2` | Buat gambar quotes chat keren | `plugins/maker/fakequotes2.js` |
| `.faketele` | Fitur faketele (dari vanXone-pack) | `plugins/maker/maker-faketele.js` |
| `.faketelegram` | Fitur faketele (dari vanXone-pack) | `plugins/maker/maker-faketele.js` |
| `.faketiktok` | Buat gambar tampilan profil TikTok palsu | `plugins/maker/fakett.js` |
| `.fakett` | Buat gambar tampilan profil TikTok palsu | `plugins/maker/fakett.js` |
| `.fakettprofile` | Buat gambar tampilan profil TikTok palsu | `plugins/maker/fakett.js` |
| `.faketweet` | Fitur faketweet (dari vanXone-pack) | `plugins/maker/maker-faketweet.js` |
| `.fakewafat` | Fitur fakewafat (dari vanXone-pack) | `plugins/maker/maker-fakewafat.js` |
| `.faktur` | Membuat invoice/nota penjualan | `plugins/maker/invoicemaker.js` |
| `.fbca` | Buat tampilan saldo Fake BCA menggunakan Canvas | `plugins/maker/fakebca.js` |
| `.fcalla` | Membuat gambar fake incoming call Android dari foto | `plugins/maker/fakecallandro.js` |
| `.fcallandro` | Membuat gambar fake incoming call Android dari foto | `plugins/maker/fakecallandro.js` |
| `.fch` | Membuat gambar profil Channel WhatsApp palsu dengan sentuhan Idol | `plugins/maker/fakech.js` |
| `.fdl` | Membuat gambar terlihat seperti media yang belum ter-download di WhatsApp | `plugins/maker/fakedownload.js` |
| `.fffake3` | Membuat kartu profil/lobby Free Fire palsu (v3) | `plugins/maker/fakeff3.js` |
| `.fflobby` | Fitur fflobby (dari vanXone-pack) | `plugins/maker/fakeff.js` |
| `.fgc` | Membuat fake tampilan grup WhatsApp | `plugins/maker/fakegroup.js` |
| `.fgopay` | Fitur fgopay (dari vanXone-pack) | `plugins/maker/maker-fakegopay.js` |
| `.filterdark` | Mengubah foto biasa menjadi Cinematic Dark Retro Flash Tone presisi | `plugins/maker/cinematic.js` |
| `.fkebca` | Perintah fkebca | `plugins/maker/maker-fakebca.js` |
| `.flag3dtext` | Fitur flag3dtext <text> | `plugins/maker/flag3dtext.js` |
| `.flagtext` | Fitur flagtext <text> | `plugins/maker/flagtext.js` |
| `.flashmood` | Mengubah foto biasa menjadi Cinematic Dark Retro Flash Tone presisi | `plugins/maker/cinematic.js` |
| `.fprof` | Bikin gambar profil palsu dengan 9 pilihan template (via API Cloud) | `plugins/maker/fakeprofff.js` |
| `.fq2` | Buat gambar quotes chat keren | `plugins/maker/fakequotes2.js` |
| `.frame` | Membuat foto bingkai Polaroid gantung yang otomatis menyesuaikan ukuran foto asli (Responsive pure SVG) | `plugins/maker/hangingpolaroid.js` |
| `.freecreate` | Fitur freecreate <text> | `plugins/maker/freecreate.js` |
| `.galaxystyle` | Fitur galaxystyle <text> | `plugins/maker/galaxystyle.js` |
| `.galaxywallpaper` | Fitur galaxywallpaper <text> | `plugins/maker/galaxywallpaper.js` |
| `.gchat` | Membuat gambar status bar Android (jam, sinyal, baterai) dengan teks custom via API Cloud | `plugins/maker/gchat.js` |
| `.glitchtext` | Fitur glitchtext <text> | `plugins/maker/glitchtext.js` |
| `.glowingtext` | Fitur glowingtext <text> | `plugins/maker/glowingtext.js` |
| `.glowlogo` | Buat logo dengan efek neon glow | `plugins/maker/logoglow.js` |
| `.goldlogo` | Buat logo dengan efek emas mewah (gold premium) | `plugins/maker/logogold.js` |
| `.goldtext` | Buat logo dengan efek emas mewah (gold premium) | `plugins/maker/logogold.js` |
| `.gradienttext` | Fitur gradienttext <text> | `plugins/maker/gradienttext.js` |
| `.gstatusbar` | Membuat gambar status bar Android (jam, sinyal, baterai) dengan teks custom via API Cloud | `plugins/maker/gchat.js` |
| `.gta` | Efek wasted GTA pada foto | `plugins/maker/wasted.js` |
| `.gtawasted` | Efek wasted GTA pada foto | `plugins/maker/wasted.js` |
| `.halfmirror` | Setengah gambar normal, setengah di-mirror (horizontal/vertikal) | `plugins/maker/hazzard.js` |
| `.hangingpolaroid` | Membuat foto bingkai Polaroid gantung yang otomatis menyesuaikan ukuran foto asli (Responsive pure SVG) | `plugins/maker/hangingpolaroid.js` |
| `.hazard` | Setengah gambar normal, setengah di-mirror (horizontal/vertikal) | `plugins/maker/hazzard.js` |
| `.hazzard` | Setengah gambar normal, setengah di-mirror (horizontal/vertikal) | `plugins/maker/hazzard.js` |
| `.hotline` | Imported from × - vanXone </> V4.6 | `plugins/maker/hotline.js` |
| `.ignote` | Bikin Instagram Note dari foto profil/foto reply | `plugins/maker/noteig.js` |
| `.igpost` | Fitur igpost | `plugins/maker/igpost.js` |
| `.igstoryfake` | Membuat fake Instagram Story | `plugins/maker/fakeigstory.js` |
| `.invoicemaker` | Membuat invoice/nota penjualan | `plugins/maker/invoicemaker.js` |
| `.iqc` | Membuat fake iPhone chat quoted | `plugins/maker/iqc.js` |
| `.iqc3` | Membuat gambar Canvas IQC dari teks | `plugins/maker/iqc3.js` |
| `.iqc3maker` | Membuat gambar Canvas IQC dari teks | `plugins/maker/iqc3.js` |
| `.iqcdark` | Fitur iqcdark | `plugins/maker/iqcdark.js` |
| `.iqcm` | Fitur IQC Fake Quote Maker via API | `plugins/maker/iqcmaker.js` |
| `.iqcmaker` | Fitur IQC Fake Quote Maker via API | `plugins/maker/iqcmaker.js` |
| `.iqcs` | Bikin fake chat iPhone style sticker ✨ | `plugins/maker/iqcsticker.js` |
| `.iqcsticker` | Bikin fake chat iPhone style sticker ✨ | `plugins/maker/iqcsticker.js` |
| `.jail` | Efek penjara pada foto | `plugins/maker/jail.js` |
| `.jarvismeme` | Fitur jarvismeme | `plugins/maker/jarvismeme.js` |
| `.kamusmeme` | Bikin meme dictionary  | `plugins/maker/dictreveal.js` |
| `.katatutur` | Buat gambar kata-kata quote estetik di atas kertas | `plugins/maker/quotephoto.js` |
| `.knama` | Buat kolase vertikal 1:2 dengan teks di tengah | `plugins/maker/kolasenama.js` |
| `.kolasenama` | Buat kolase vertikal 1:2 dengan teks di tengah | `plugins/maker/kolasenama.js` |
| `.kompas` | Membuat gambar meme headline berita ala Kompas dari foto | `plugins/maker/kompascanvas.js` |
| `.kompascanvas` | Membuat gambar meme headline berita ala Kompas dari foto | `plugins/maker/kompascanvas.js` |
| `.lighteffects` | Fitur lighteffects <text> | `plugins/maker/lighteffects.js` |
| `.lobbyff` | Fitur lobbyff | `plugins/maker/lobbyff.js` |
| `.logo-3d` | Buat logo dengan efek 3D pop out | `plugins/maker/logo3d.js` |
| `.logo-glow` | Buat logo dengan efek neon glow | `plugins/maker/logoglow.js` |
| `.logo-gold` | Buat logo dengan efek emas mewah (gold premium) | `plugins/maker/logogold.js` |
| `.logo-metal` | Buat logo dengan efek logam/steel | `plugins/maker/logometal.js` |
| `.logo3d` | Buat logo dengan efek 3D pop out | `plugins/maker/logo3d.js` |
| `.logoglow` | Buat logo dengan efek neon glow | `plugins/maker/logoglow.js` |
| `.logogold` | Buat logo dengan efek emas mewah (gold premium) | `plugins/maker/logogold.js` |
| `.logomaker` | Fitur logomaker <text> | `plugins/maker/logomaker.js` |
| `.logometal` | Buat logo dengan efek logam/steel | `plugins/maker/logometal.js` |
| `.luxurygold` | Fitur luxurygold <text> | `plugins/maker/luxurygold.js` |
| `.makeapk` | Mengubah URL Website menjadi Aplikasi Android (.apk) | `plugins/maker/appmaker.js` |
| `.makerquote` | Generate quote card dengan background gradient dan tipografi elegan | `plugins/maker/quotecard.js` |
| `.makingneon` | Fitur makingneon <text> | `plugins/maker/makingneon.js` |
| `.markquote` | Tulis teks di atas gambar latar bergaya tebal | `plugins/maker/marktulis.js` |
| `.marktulis` | Tulis teks di atas gambar latar bergaya tebal | `plugins/maker/marktulis.js` |
| `.matchcut` | Bikin video text match cut dari teks (via API Cloud) | `plugins/maker/textmatch.js` |
| `.meledak` | Edit foto meledak remove bg | `plugins/maker/meledak.js` |
| `.meme2tombol` | Fitur twobuttonsmeme | `plugins/maker/twobuttonsmeme.js` |
| `.meme_jarvis` | Fitur jarvismeme | `plugins/maker/jarvismeme.js` |
| `.metallogo` | Buat logo dengan efek logam/steel | `plugins/maker/logometal.js` |
| `.metaltext` | Buat logo dengan efek logam/steel | `plugins/maker/logometal.js` |
| `.mlfake2` | Membuat kartu profil Mobile Legends palsu (v2) | `plugins/maker/fakeml2.js` |
| `.moody` | Mengubah foto biasa menjadi Cinematic Dark Retro Flash Tone presisi | `plugins/maker/cinematic.js` |
| `.moody1` | Color Grading CC1 - Dark Cinematic Moody | `plugins/maker/cc1.js` |
| `.multicoloredneon` | Fitur multicoloredneon <text> | `plugins/maker/multicoloredneon.js` |
| `.na` | Buat quote gaya catatan tulisan tangan di buku notes ala anime | `plugins/maker/notesanime.js` |
| `.nasacert` | Generate gambar Sertifikat NASA dengan nama custom | `plugins/maker/sertifikatnasa.js` |
| `.neoncity` | Color Grading CC3 - Cyberpunk Neon Blue Pink | `plugins/maker/cc3.js` |
| `.neonglitch` | Fitur neonglitch <text> | `plugins/maker/neonglitch.js` |
| `.neonlogo` | Buat logo dengan efek neon glow | `plugins/maker/logoglow.js` |
| `.nighttone` | Mengubah foto biasa menjadi Cinematic Dark Retro Flash Tone presisi | `plugins/maker/cinematic.js` |
| `.nota` | Membuat invoice/nota penjualan | `plugins/maker/invoicemaker.js` |
| `.noteig` | Bikin Instagram Note dari foto profil/foto reply | `plugins/maker/noteig.js` |
| `.noteinstagram` | Bikin Instagram Note dari foto profil/foto reply | `plugins/maker/noteig.js` |
| `.notesanime` | Buat quote gaya catatan tulisan tangan di buku notes ala anime | `plugins/maker/notesanime.js` |
| `.notifwa` | Membuat gambar tampilan fake notifikasi WhatsApp iOS via AlwaysCodex API | `plugins/maker/fakenotifwa.js` |
| `.papanquote` | Membuat gambar papan quote/kutipan dengan author custom | `plugins/maker/fakeboard.js` |
| `.papercutstyle` | Fitur papercutstyle <text> | `plugins/maker/papercutstyle.js` |
| `.penjara` | Efek penjara pada foto | `plugins/maker/jail.js` |
| `.photoqr` | Fitur photoqr | `plugins/maker/photoqr.js` |
| `.picturequote` | Buat gambar kata-kata quote estetik di atas kertas | `plugins/maker/quotephoto.js` |
| `.pinkgreen` | Efek pink-green bergaya × - vanXone </> by × - vanXone </> 2 | `plugins/maker/pinkgreen.js` |
| `.pixelglitch` | Fitur pixelglitch <text> | `plugins/maker/pixelglitch.js` |
| `.pola` | Membuat foto bingkai Polaroid gantung yang otomatis menyesuaikan ukuran foto asli (Responsive pure SVG) | `plugins/maker/hangingpolaroid.js` |
| `.polaroid2` | Membuat foto bingkai Polaroid gantung yang otomatis menyesuaikan ukuran foto asli (Responsive pure SVG) | `plugins/maker/hangingpolaroid.js` |
| `.pov` | Jika aku yang menyulap gambar dan videomu jadi meme POV bercahaya~ Karena cintaku tidak pernah bohong! | `plugins/maker/pov.js` |
| `.prison` | Efek penjara pada foto | `plugins/maker/jail.js` |
| `.profileff3` | Membuat kartu profil/lobby Free Fire palsu (v3) | `plugins/maker/fakeff3.js` |
| `.profileml2` | Membuat kartu profil Mobile Legends palsu (v2) | `plugins/maker/fakeml2.js` |
| `.qc2` | Kartu chat iPhone (iQC) | `plugins/maker/iqc-extra.js` |
| `.qcard` | Generate quote card dengan background gradient dan tipografi elegan | `plugins/maker/quotecard.js` |
| `.qcwa` | Fitur qcwa | `plugins/maker/qcwa.js` |
| `.qphoto` | Buat gambar kata-kata quote estetik di atas kertas | `plugins/maker/quotephoto.js` |
| `.quote` | Fitur quote (dari vanXone-pack) | `plugins/maker/maker-quote.js` |
| `.quoteboard` | Membuat gambar papan quote/kutipan dengan author custom | `plugins/maker/fakeboard.js` |
| `.quotebuku` | Membuat gambar quote estetis gaya halaman buku | `plugins/maker/fakebook.js` |
| `.quotecard` | Generate quote card dengan background gradient dan tipografi elegan | `plugins/maker/quotecard.js` |
| `.quotephoto` | Buat gambar kata-kata quote estetik di atas kertas | `plugins/maker/quotephoto.js` |
| `.quotepic` | Buat gambar kata-kata quote estetik di atas kertas | `plugins/maker/quotephoto.js` |
| `.quoteschat2` | Buat gambar quotes chat keren | `plugins/maker/fakequotes2.js` |
| `.rainytext` | Fitur rainytext <text> | `plugins/maker/rainytext.js` |
| `.royaltext` | Fitur royaltext <text> | `plugins/maker/royaltext.js` |
| `.sandsummer` | Fitur sandsummer <text> | `plugins/maker/sandsummer.js` |
| `.sertifikat-nasa` | Generate gambar Sertifikat NASA dengan nama custom | `plugins/maker/sertifikatnasa.js` |
| `.sertifikatcinta` | Imported from × - vanXone </> V4.6 | `plugins/maker/sertifikatcinta.js` |
| `.sertifikatlemot` | Imported from × - vanXone </> V4.6 | `plugins/maker/sertifikatlemot.js` |
| `.sertifikatnasa` | Generate gambar Sertifikat NASA dengan nama custom | `plugins/maker/sertifikatnasa.js` |
| `.sertifnasa` | Generate gambar Sertifikat NASA dengan nama custom | `plugins/maker/sertifikatnasa.js` |
| `.statusbarmaker` | Membuat gambar status bar Android (jam, sinyal, baterai) dengan teks custom via API Cloud | `plugins/maker/gchat.js` |
| `.steellogo` | Buat logo dengan efek logam/steel | `plugins/maker/logometal.js` |
| `.story` | Fitur story (dari vanXone-pack) | `plugins/maker/maker-fakestory.js` |
| `.summerbeach` | Fitur summerbeach <text> | `plugins/maker/summerbeach.js` |
| `.symmetry` | Setengah gambar normal, setengah di-mirror (horizontal/vertikal) | `plugins/maker/hazzard.js` |
| `.systeminfo` | Fitur systeminfo | `plugins/maker/systeminfo.js` |
| `.textlogo` | Imported from × - vanXone </> V4.6 | `plugins/maker/textlogo.js` |
| `.textmatch` | Bikin video text match cut dari teks (via API Cloud) | `plugins/maker/textmatch.js` |
| `.textmatchcut` | Bikin video text match cut dari teks (via API Cloud) | `plugins/maker/textmatch.js` |
| `.tg2` | Fitur typogaleri2 (dari vanXone-pack) | `plugins/maker/typogaleri.js` |
| `.timpateks` | Fitur timpateks | `plugins/maker/timpateks.js` |
| `.tmc` | Bikin video text match cut dari teks (via API Cloud) | `plugins/maker/textmatch.js` |
| `.toblonde` | Imported from × - vanXone </> V4.6 | `plugins/maker/toblonde.js` |
| `.tobuildapk` | Mengubah URL Website menjadi Aplikasi Android (.apk) | `plugins/maker/appmaker.js` |
| `.tofigura` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tofigurav2` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tofigurav3` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tofunk` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tojepang` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tokacamata` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tokamboja` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tolego` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.toliquor` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tomaid` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.topeci` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.topiramida` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.toputih` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.toreal` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.toroblox` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.toroh` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tosdm` | 🎀 Bikin gambar Fake DM Tinggi biar temen kamu panik~ Hehe! 🤭 | `plugins/maker/tosdmtinggi.js` |
| `.tosdmtinggi` | 🎀 Bikin gambar Fake DM Tinggi biar temen kamu panik~ Hehe! 🤭 | `plugins/maker/tosdmtinggi.js` |
| `.totato` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.totua` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tounderground` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.toviking` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tozombie` | Fitur tofunk (dari vanXone-pack) | `plugins/maker/maker-hitamkan.js` |
| `.tulismark` | Tulis teks di atas gambar latar bergaya tebal | `plugins/maker/marktulis.js` |
| `.twobuttonsmeme` | Fitur twobuttonsmeme | `plugins/maker/twobuttonsmeme.js` |
| `.typogaleri` | Fitur typogaleri2 (dari vanXone-pack) | `plugins/maker/typogaleri.js` |
| `.typogaleri2` | Fitur typogaleri2 (dari vanXone-pack) | `plugins/maker/typogaleri.js` |
| `.typographytext` | Fitur typographytext <text> | `plugins/maker/typographytext.js` |
| `.underwatertext` | Fitur underwatertext <text> | `plugins/maker/underwatertext.js` |
| `.undownload` | Membuat gambar terlihat seperti media yang belum ter-download di WhatsApp | `plugins/maker/fakedownload.js` |
| `.vcn` | Buat kolase vertikal 1:2 dengan teks di tengah | `plugins/maker/kolasenama.js` |
| `.vcollagename` | Buat kolase vertikal 1:2 dengan teks di tengah | `plugins/maker/kolasenama.js` |
| `.vintage90s` | Color Grading CC2 - Warm Vintage Flash Tone | `plugins/maker/cc2.js` |
| `.viralduar` | Bikin gambar Duar Viral dari foto (background otomatis dihapus) via API Cloud | `plugins/maker/duarviral.js` |
| `.wacall` | Fitur wacall (dari vanXone-pack) | `plugins/maker/maker-wacall.js` |
| `.wanted` | Efek poster wanted | `plugins/maker/wanted.js` |
| `.wantedposter` | Efek poster wanted | `plugins/maker/wanted.js` |
| `.warmflash` | Color Grading CC2 - Warm Vintage Flash Tone | `plugins/maker/cc2.js` |
| `.wasted` | Efek wasted GTA pada foto | `plugins/maker/wasted.js` |
| `.watercolortext` | Fitur watercolortext <text> | `plugins/maker/watercolortext.js` |
| `.web2apk` | Mengubah URL Website menjadi Aplikasi Android (.apk) | `plugins/maker/appmaker.js` |
| `.windowsmaker` | Fitur Windows Media Player Maker via API | `plugins/maker/windowsmaker.js` |
| `.wm2` | Fitur Windows Media Player Maker via API | `plugins/maker/windowsmaker.js` |
| `.wmp1` | Membuat gambar Canvas WMP1 dengan teks custom | `plugins/maker/wmp1.js` |
| `.wmp1meme` | Membuat gambar Canvas WMP1 dengan teks custom | `plugins/maker/wmp1.js` |
| `.wmp2` | Membuat gambar Canvas WMP2 dengan teks custom | `plugins/maker/wmp2.js` |
| `.wmpmeme` | Membuat gambar Canvas WMP2 dengan teks custom | `plugins/maker/wmp2.js` |
| `.wordreveal` | Bikin meme dictionary  | `plugins/maker/dictreveal.js` |
| `.wq` | Fitur wq (dari vanXone-pack) | `plugins/maker/maker-wq.js` |
| `.writetext` | Fitur writetext <text> | `plugins/maker/writetext.js` |
| `.ytcomment` | Fitur ytcomment (dari vanXone-pack) | `plugins/maker/maker-ytcomment.js` |

### sticker — 84 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.addpack` |  | `plugins/sticker/stickpack.js` |
| `.addtspk` |  | `plugins/sticker/stickpack.js` |
| `.albumpack` | Kirim album foto (banyak foto sekaligus) lalu jadikan satu sticker pack native | `plugins/sticker/albumpack.js` |
| `.albumtopack` | Kirim album foto (banyak foto sekaligus) lalu jadikan satu sticker pack native | `plugins/sticker/albumpack.js` |
| `.animebrat` | Membuat sticker brat | `plugins/sticker/animebrat.js` |
| `.animebrat2` | Membuat sticker brat anime versi 2 | `plugins/sticker/animebrat2.js` |
| `.animebrat3` | Membuat sticker brat anime versi 3 | `plugins/sticker/animebrat3.js` |
| `.antic` | Fitur anticolongpack | `plugins/sticker/antic.js` |
| `.anticolong` |  | `plugins/sticker/anticolong.js` |
| `.anticolongsticker` | Mengubah sticker biasa menjadi avatar sticker (locked) | `plugins/sticker/slock.js` |
| `.apack` | Kirim album foto (banyak foto sekaligus) lalu jadikan satu sticker pack native | `plugins/sticker/albumpack.js` |
| `.attp` | Membuat sticker animated text | `plugins/sticker/attp.js` |
| `.attp2` | Membuat sticker animated text | `plugins/sticker/attp.js` |
| `.attp3` | Membuat sticker animated text | `plugins/sticker/attp.js` |
| `.bfilter` | Sticker anime dengan 3 kotak teks | `plugins/sticker/bratfilter.js` |
| `.brat` | Stiker teks gaya brat. Tema: putih (bawaan) / hitam / hijau, blur 0-3 | `plugins/sticker/brat.js` |
| `.brat2` | Stiker teks gaya brat. Tema: putih (bawaan) / hitam / hijau, blur 0-3 | `plugins/sticker/brat.js` |
| `.bratai` | Hehe~ Ai buatin sticker karakter Blue Archive dengan speech bubble brat style~ ⭐ | `plugins/sticker/bratblueai.js` |
| `.bratanim` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.bratanime` | Membuat sticker brat | `plugins/sticker/animebrat.js` |
| `.bratanime2` | Membuat sticker brat anime versi 2 | `plugins/sticker/animebrat2.js` |
| `.bratanime3` | Membuat sticker brat anime versi 3 | `plugins/sticker/animebrat3.js` |
| `.bratanime4` | Membuat sticker anime chibi dengan teks brat style | `plugins/sticker/bratanime4.js` |
| `.bratanimegura` | Membuat sticker anime chibi dengan teks brat style | `plugins/sticker/bratanime4.js` |
| `.bratbahlil` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratblack` | Stiker teks gaya brat. Tema: putih (bawaan) / hitam / hijau, blur 0-3 | `plugins/sticker/brat.js` |
| `.bratblue` | Hehe~ Ai buatin sticker karakter Blue Archive dengan speech bubble brat style~ ⭐ | `plugins/sticker/bratblueai.js` |
| `.bratblueai` | Hehe~ Ai buatin sticker karakter Blue Archive dengan speech bubble brat style~ ⭐ | `plugins/sticker/bratblueai.js` |
| `.bratcewek` | Membuat sticker brat | `plugins/sticker/bratcewek-x.js` |
| `.bratcewek2` | Membuat sticker brat cewek versi 2 | `plugins/sticker/bratcewek2.js` |
| `.bratchara` | Hehe~ Ai buatin sticker karakter Blue Archive dengan speech bubble brat style~ ⭐ | `plugins/sticker/bratblueai.js` |
| `.bratchika` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratemon` | Membuat sticker Doraemon dengan teks di papan | `plugins/sticker/bratemon.js` |
| `.bratemontext` | Membuat sticker Doraemon dengan teks di papan | `plugins/sticker/bratemon.js` |
| `.bratextra` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratf` | Sticker anime dengan 3 kotak teks | `plugins/sticker/bratfilter.js` |
| `.bratfilter` | Sticker anime dengan 3 kotak teks | `plugins/sticker/bratfilter.js` |
| `.bratganime` | Membuat sticker anime chibi dengan teks brat style | `plugins/sticker/bratanime4.js` |
| `.bratgif` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.bratgirl` |  | `plugins/sticker/bratcewek.js` |
| `.bratgirl2` | Membuat sticker brat cewek versi 2 | `plugins/sticker/bratcewek2.js` |
| `.bratgojo` | Bikin brat versi lokal (Gojo & Vermeil) | `plugins/sticker/bratgojo.js` |
| `.bratgojov` |  | `plugins/sticker/bratvidgojo.js` |
| `.bratgojovid` | Bikin brat versi lokal (Gojo & Vermeil) | `plugins/sticker/bratgojo.js` |
| `.bratgreen` | Membuat sticker brat ijo | `plugins/sticker/bratgreen.js` |
| `.bratgura` | Membuat sticker anime chibi dengan teks brat style | `plugins/sticker/bratanime4.js` |
| `.brathd` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratimg` | Stiker teks gaya brat. Tema: putih (bawaan) / hitam / hijau, blur 0-3 | `plugins/sticker/brat.js` |
| `.bratkarakter` | Brat teks gaya karakter | `plugins/sticker/bratkarakter.js` |
| `.bratkobato` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratmenhera` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratnezuko` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratpatrick` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratperempuan` |  | `plugins/sticker/bratcewek.js` |
| `.bratperempuan2` | Membuat sticker brat cewek versi 2 | `plugins/sticker/bratcewek2.js` |
| `.bratpink` |  | `plugins/sticker/bratpink.js` |
| `.bratqiqi` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratrb` | Buat sticker teks transparan gaya brat | `plugins/sticker/bratrb.js` |
| `.bratrbtext` | Buat sticker teks transparan gaya brat | `plugins/sticker/bratrb.js` |
| `.bratremovebg` | Buat sticker teks transparan gaya brat | `plugins/sticker/bratrb.js` |
| `.bratruromiya` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratsquidward` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratsticker` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.brattext` | Stiker teks gaya brat. Tema: putih (bawaan) / hitam / hijau, blur 0-3 | `plugins/sticker/brat.js` |
| `.bratumaru` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.bratv2` |  | `plugins/sticker/bratv2.js` |
| `.bratv3` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.bratvermail` |  | `plugins/sticker/bratvermeil.js` |
| `.bratvermailv` |  | `plugins/sticker/bratvidvermeil.js` |
| `.bratvermeil` | Bikin brat versi lokal (Gojo & Vermeil) | `plugins/sticker/bratgojo.js` |
| `.bratvermeilv` |  | `plugins/sticker/bratvidvermeil.js` |
| `.bratvermeilvid` | Bikin brat versi lokal (Gojo & Vermeil) | `plugins/sticker/bratgojo.js` |
| `.bratvgojo` |  | `plugins/sticker/bratvidgojo.js` |
| `.bratvid` | Membuat sticker brat animated | `plugins/sticker/bratvid-x.js` |
| `.bratvid2` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.bratvid3` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.bratvideo` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.bratvideogojo` |  | `plugins/sticker/bratvidgojo.js` |
| `.bratvidgojo` |  | `plugins/sticker/bratvidgojo.js` |
| `.bratvidv2` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.bratvidvermail` |  | `plugins/sticker/bratvidvermeil.js` |
| `.bratvidvermeil` |  | `plugins/sticker/bratvidvermeil.js` |
| `.bratwhite` | Bikin brat versi custom | `plugins/sticker/bratextra.js` |
| `.cewek` | Membuat sticker cewek dengan teks | `plugins/sticker/bratcewek-2.js` |
| `.cewekbrat` |  | `plugins/sticker/bratcewek.js` |
| `.cewekbrat2` | Membuat sticker brat cewek versi 2 | `plugins/sticker/bratcewek2.js` |
| `.colong` | Mengganti packname dan author pada sticker | `plugins/sticker/swm-2.js` |
| `.delpack` |  | `plugins/sticker/stickpack.js` |
| `.deltspk` |  | `plugins/sticker/stickpack.js` |
| `.emix` | Fitur emojimix 😀+😍 | `plugins/sticker/emojimix-x.js` |
| `.emojimix` | Fitur emojimix 😀+😍 | `plugins/sticker/emojimix-x.js` |
| `.emojimixpack` | Buat stiker pack native dari kombinasi emoji | `plugins/sticker/mixpack.js` |
| `.filterbrat` | Sticker anime dengan 3 kotak teks | `plugins/sticker/bratfilter.js` |
| `.fstik` | Fitur fstik | `plugins/sticker/fstik.js` |
| `.gojovbrat` |  | `plugins/sticker/bratvidgojo.js` |
| `.i2sp` | Ubah 1 media atau 1 album (gambar/video) jadi WhatsApp Sticker Pack | `plugins/sticker/img2sp.js` |
| `.img2sp` | Ubah 1 media atau 1 album (gambar/video) jadi WhatsApp Sticker Pack | `plugins/sticker/img2sp.js` |
| `.kanna` | Membuat sticker Kanna dengan teks | `plugins/sticker/kannabrat.js` |
| `.kannabrat` | Membuat sticker Kanna dengan teks | `plugins/sticker/kannabrat.js` |
| `.kannagen` | Membuat sticker Kanna dengan teks | `plugins/sticker/kannabrat.js` |
| `.line` | Download sticker pack LINE | `plugins/sticker/linesticker.js` |
| `.linepack` | Download sticker pack LINE | `plugins/sticker/linesticker.js` |
| `.linesticker` | Download sticker pack LINE | `plugins/sticker/linesticker.js` |
| `.listmenustiker` | Menu sticker × - vanXone </> | `plugins/sticker/brat-3.js` |
| `.liststiker` | Menu sticker × - vanXone </> | `plugins/sticker/brat-3.js` |
| `.memevid` | Membuat sticker meme dari video | `plugins/sticker/smemevid.js` |
| `.menusticker` | Menu sticker × - vanXone </> | `plugins/sticker/brat-3.js` |
| `.mixemoji` | Gabungkan 2 emoji menjadi 1 | `plugins/sticker/emojimix.js` |
| `.mixpack` | Buat stiker pack native dari kombinasi emoji | `plugins/sticker/mixpack.js` |
| `.nocolong` |  | `plugins/sticker/anticolong.js` |
| `.pack` | Fitur pack | `plugins/sticker/pack.js` |
| `.pinpack` | Cari gambar Pinterest lalu jadikan sticker pack | `plugins/sticker/o-pinpack.js` |
| `.pinsearchpack` | Cari gambar Pinterest lalu jadikan sticker pack | `plugins/sticker/o-pinpack.js` |
| `.pinsticker` | Cari gambar Pinterest lalu jadikan sticker pack | `plugins/sticker/o-pinpack.js` |
| `.ppack` | Cari gambar Pinterest lalu jadikan sticker pack | `plugins/sticker/o-pinpack.js` |
| `.qc` | Membuat sticker quote chat, ketik teks lalu pilih warna lewat tombol | `plugins/sticker/qc-x.js` |
| `.qcstc` | Membuat sticker quote chat dengan warna custom | `plugins/sticker/qc-2.js` |
| `.qcstic` | Membuat sticker quote chat dengan warna custom | `plugins/sticker/qc-2.js` |
| `.qcstick` | Membuat sticker quote chat dengan warna custom | `plugins/sticker/qc-2.js` |
| `.quotechat` |  | `plugins/sticker/qc.js` |
| `.quotesticker` | Membuat sticker quote chat dengan warna custom | `plugins/sticker/qc-2.js` |
| `.reaksi` | Fitur reaksi (dari vanXone-pack) | `plugins/sticker/sticker-reaksi.js` |
| `.replysticker` | Tempelkan stiker ke sebuah pesan (sticker annotation) | `plugins/sticker/stickerreply.js` |
| `.ryo` | Imported from × - vanXone </> V4.6 | `plugins/sticker/megami.js` |
| `.s` | Membuat sticker dari gambar/video dengan opsi crop/resize | `plugins/sticker/sticker-x.js` |
| `.sbrat3` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.sbratvid3` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.searchsticker` | Cari dan kirim sticker pack | `plugins/sticker/o-stickerpack.js` |
| `.sendwmcode` | Kirim kode rahasia smeme ke PM owner | `plugins/sticker/smemecode.js` |
| `.setattr` |  | `plugins/sticker/anticolong.js` |
| `.sgif` | Bikin stiker dari gambar / video / GIF / stiker (reply atau kirim dengan caption). Bisa: .s pack\|author, .s crop | `plugins/sticker/sticker.js` |
| `.slock` | Mengubah sticker biasa menjadi avatar sticker (locked) | `plugins/sticker/slock.js` |
| `.smeme` | Fitur smeme atas\|bawah | `plugins/sticker/smeme-x.js` |
| `.smeme-animated` | Buat stiker meme animasi | `plugins/sticker/o-smeme-animated.js` |
| `.smemecode` | Kirim kode rahasia smeme ke PM owner | `plugins/sticker/smemecode.js` |
| `.smemevid` | Buat stiker meme animasi | `plugins/sticker/o-smeme-animated.js` |
| `.smemevideo` | Membuat sticker meme dari video | `plugins/sticker/smemevid.js` |
| `.spack` | Ubah album foto yang di-reply jadi sticker pack WhatsApp | `plugins/sticker/tostickerpack.js` |
| `.sprem` | Fitur sprem | `plugins/sticker/sprem-x.js` |
| `.spremium` |  | `plugins/sticker/sprem.js` |
| `.squid` | Stiker Squid 3D dengan teks hitam besar dan emoji/WEmoji | `plugins/sticker/squid.js` |
| `.squidboard` | Stiker Squid 3D dengan teks hitam besar dan emoji/WEmoji | `plugins/sticker/squid.js` |
| `.squidward` | Stiker Squid 3D dengan teks hitam besar dan emoji/WEmoji | `plugins/sticker/squid.js` |
| `.sreply` | Tempelkan stiker ke sebuah pesan (sticker annotation) | `plugins/sticker/stickerreply.js` |
| `.stattr` |  | `plugins/sticker/anticolong.js` |
| `.stcqc` | Membuat sticker quote chat dengan warna custom | `plugins/sticker/qc-2.js` |
| `.stcreply` | Tempelkan stiker ke sebuah pesan (sticker annotation) | `plugins/sticker/stickerreply.js` |
| `.sticker` | Membuat sticker dari gambar/video dengan opsi crop/resize | `plugins/sticker/sticker-x.js` |
| `.stickerannot` | Tempelkan stiker ke sebuah pesan (sticker annotation) | `plugins/sticker/stickerreply.js` |
| `.stickergif` | Fitur stickergif (dari vanXone-pack) | `plugins/sticker/sticker-stickers.js` |
| `.stickerlock` | Mengubah sticker biasa menjadi avatar sticker (locked) | `plugins/sticker/slock.js` |
| `.stickerly` | Cari dan download sticker pack dari Sticker.ly | `plugins/sticker/o-stickerly.js` |
| `.stickerlysearch` | Cari dan download sticker pack dari Sticker.ly | `plugins/sticker/o-stickerly.js` |
| `.stickermark` | Mengganti packname dan author pada sticker | `plugins/sticker/swm-2.js` |
| `.stickermeme` | Stiker meme dengan teks atas & bawah (reply gambar) | `plugins/sticker/smeme.js` |
| `.stickerpack` | Cari dan kirim sticker pack | `plugins/sticker/o-stickerpack.js` |
| `.stickerprem` |  | `plugins/sticker/sprem.js` |
| `.stickerreply` | Tempelkan stiker ke sebuah pesan (sticker annotation) | `plugins/sticker/stickerreply.js` |
| `.stickersearch` | Cari dan kirim sticker pack | `plugins/sticker/o-stickerpack.js` |
| `.stickerwm` | Mengganti packname dan author pada sticker | `plugins/sticker/swm-2.js` |
| `.sticketele` |  | `plugins/sticker/sticketele.js` |
| `.stiker` | Membuat sticker dari gambar/video dengan opsi crop/resize | `plugins/sticker/sticker-x.js` |
| `.stikergif` | Fitur stickergif (dari vanXone-pack) | `plugins/sticker/sticker-stickers.js` |
| `.stikerly` | Cari dan download sticker pack dari Sticker.ly | `plugins/sticker/o-stickerly.js` |
| `.stikermeme` | Fitur smeme atas\|bawah | `plugins/sticker/smeme-x.js` |
| `.stikermenu` | Menu sticker × - vanXone </> | `plugins/sticker/brat-3.js` |
| `.stikerteks` | Membuat sticker Brat dari teks | `plugins/sticker/tekss.js` |
| `.stiktele` |  | `plugins/sticker/sticketele.js` |
| `.stikwiki` | Fitur stikwiki (dari vanXone-pack) | `plugins/sticker/sticker-stikwiki.js` |
| `.stly` | Fitur stly (dari vanXone-pack) | `plugins/sticker/stickerly.js` |
| `.swm` | Mengganti packname dan author pada sticker | `plugins/sticker/swm.js` |
| `.take` | Ganti nama pack & author stiker (reply stiker) | `plugins/sticker/take.js` |
| `.tekss` | Membuat sticker Brat dari teks | `plugins/sticker/tekss.js` |
| `.tekssticker` | Membuat sticker Brat dari teks | `plugins/sticker/tekss.js` |
| `.teksstiker` | Teks jadi stiker transparan berwarna | `plugins/sticker/ttp.js` |
| `.teksv2` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.teksvid` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.teksvid2` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.teksvideo` | Stiker animasi brat (teks muncul kata demi kata) | `plugins/sticker/bratvid.js` |
| `.telegramsticker` | Ambil sticker pack dari Telegram dan kirim sebagai sticker pack WhatsApp | `plugins/sticker/telestick.js` |
| `.telestick` | Ambil sticker pack dari Telegram dan kirim sebagai sticker pack WhatsApp | `plugins/sticker/telestick.js` |
| `.tenor` | Fitur tenor (dari vanXone-pack) | `plugins/sticker/sticker-tenor.js` |
| `.tgsticker` | Ambil sticker pack dari Telegram dan kirim sebagai sticker pack WhatsApp | `plugins/sticker/telestick.js` |
| `.togif` | Ubah stiker animasi jadi video (reply stiker) | `plugins/sticker/tovideo.js` |
| `.toimage` | Stiker jadi gambar (reply stiker). Stiker animasi jadi video/GIF | `plugins/sticker/toimg.js` |
| `.toimg` | Stiker jadi gambar (reply stiker). Stiker animasi jadi video/GIF | `plugins/sticker/toimg.js` |
| `.tomp4` | Ubah stiker animasi jadi video (reply stiker) | `plugins/sticker/tovideo.js` |
| `.tospack` | Ubah album foto yang di-reply jadi sticker pack WhatsApp | `plugins/sticker/tostickerpack.js` |
| `.tostickerpack` | Ubah album foto yang di-reply jadi sticker pack WhatsApp | `plugins/sticker/tostickerpack.js` |
| `.tovideo` | Ubah stiker animasi jadi video (reply stiker) | `plugins/sticker/tovideo.js` |
| `.tsp` | Ubah album foto yang di-reply jadi sticker pack WhatsApp | `plugins/sticker/tostickerpack.js` |
| `.tspk` |  | `plugins/sticker/stickpack.js` |
| `.ttp` | Teks jadi stiker transparan berwarna | `plugins/sticker/ttp.js` |
| `.upin` | Stiker Upin dengan teks hitam besar dan emoji/WEmoji | `plugins/sticker/upin.js` |
| `.upinboard` | Stiker Upin dengan teks hitam besar dan emoji/WEmoji | `plugins/sticker/upin.js` |
| `.vidbratgojo` |  | `plugins/sticker/bratvidgojo.js` |
| `.volume` | Mengatur volume audio/video (naik/turunin) | `plugins/sticker/volume.js` |
| `.volumedown` | Mengatur volume audio/video (naik/turunin) | `plugins/sticker/volume.js` |
| `.volumeup` | Mengatur volume audio/video (naik/turunin) | `plugins/sticker/volume.js` |
| `.wm` | Ganti nama pack & author stiker (reply stiker) | `plugins/sticker/take.js` |

### info — 78 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.alive` | Fitur statusbot (dari vanXone-pack) | `plugins/info/info-runtime.js` |
| `.alkitabaudio` | Fitur audioalkitab | `plugins/info/audio.js` |
| `.allmenu` | Tampilkan semua perintah | `plugins/info/allmenu.js` |
| `.audio` | Fitur audioalkitab | `plugins/info/audio.js` |
| `.audioalkitab` | Fitur audioalkitab | `plugins/info/audio.js` |
| `.bachar` | Lihat info character Blue Archive | `plugins/info/bluearchive-char.js` |
| `.baileys` | Versi Baileys & fitur WhatsApp yang didukung | `plugins/info/cekbaileys.js` |
| `.benefitowner` | Lihat penjelasan dan daftar fitur khusus Owner | `plugins/info/benefitowner.js` |
| `.benefitpartner` | Lihat keuntungan menjadi partner bot | `plugins/info/benefitpartner.js` |
| `.benefitprem` | Lihat penjelasan dan daftar fitur khusus Premium | `plugins/info/benefitpremium.js` |
| `.benefitpremium` | Lihat penjelasan dan daftar fitur khusus Premium | `plugins/info/benefitpremium.js` |
| `.bluearchive-char` | Lihat info character Blue Archive | `plugins/info/bluearchive-char.js` |
| `.bmkggempa` | Imported from × - vanXone </> V4.6 | `plugins/info/bmkggempa.js` |
| `.bola` | Lihat jadwal pertandingan sepak bola | `plugins/info/jadwalbola.js` |
| `.botgb` | Menampilkan dan mengatur link Grup Official Bot | `plugins/info/gbbot.js` |
| `.botinfo` | Status & statistik bot/server | `plugins/info/botinfo.js` |
| `.bug` | Kirim laporan bug/saran ke owner | `plugins/info/report.js` |
| `.buildml` | Build hero Mobile Legends | `plugins/info/buildml.js` |
| `.bumiku` | Buat banner nama dengan gaya NASA Landsat | `plugins/info/landsat.js` |
| `.callingcode` | Imported from × - vanXone </> V4.6 | `plugins/info/callingcode.js` |
| `.carapakai` | Panduan singkat memakai bot | `plugins/info/tutorial.js` |
| `.caricmd` | Lihat detail perintah atau cari perintah | `plugins/info/cmd.js` |
| `.carifitur` | Lihat detail perintah atau cari perintah | `plugins/info/cmd.js` |
| `.category` | Menampilkan commands dalam kategori tertentu | `plugins/info/menuhsn.js` |
| `.cekakses` | Cek persyaratan akses banyak fitur sekaligus | `plugins/info/whatrolethis-vanxone.js` |
| `.cekbaileys` | Versi Baileys & fitur WhatsApp yang didukung | `plugins/info/cekbaileys.js` |
| `.cekcmd` | Lihat detail perintah atau cari perintah | `plugins/info/cmd.js` |
| `.cekid` | Lihat ID chat, nomor, dan info grup | `plugins/info/id.js` |
| `.cekkompat` | Versi Baileys & fitur WhatsApp yang didukung | `plugins/info/cekbaileys.js` |
| `.cekplugins` | Fitur cekplugins | `plugins/info/cekplugins.js` |
| `.cekrequest` | Fitur saran <teks> | `plugins/info/saran.js` |
| `.cekrole` | Cek persyaratan akses banyak fitur sekaligus | `plugins/info/whatrolethis-vanxone.js` |
| `.ch` | Join saluran resmi × - vanXone </> 😈 | `plugins/info/saluranbot.js` |
| `.channel` | Join saluran resmi × - vanXone </> 😈 | `plugins/info/saluranbot.js` |
| `.cmd` | Lihat detail perintah atau cari perintah | `plugins/info/cmd.js` |
| `.cmdpopuler` | Perintah paling sering dipakai (global) dan riwayat pemakaianmu | `plugins/info/topcmd.js` |
| `.countplugin2` | Lihat total fitur/command bot secara otomatis | `plugins/info/totalfitur2.js` |
| `.cpu` | Menampilkan informasi sistem (RAM, CPU, Disk, Latency) | `plugins/info/system.js` |
| `.creator2` | Varian kontak owner dari × - vanXone </>. | `plugins/info/creator2.js` |
| `.credit` | Menampilkan credit × - vanXone </>. | `plugins/info/credit.js` |
| `.credits2` | Menampilkan daftar kontributor bot | `plugins/info/tqto2.js` |
| `.cuacaall` | Fitur cuacaall (dari vanXone-pack) | `plugins/info/cuaca.js` |
| `.daftar` | Daftar sebagai pengguna bot (wajib bila owner menyalakan .regis on) | `plugins/info/daftar.js` |
| `.dashboard` | Dashboard status server bergambar | `plugins/info/dashboard.js` |
| `.database` | Fitur database (dari vanXone-pack) | `plugins/info/info-totaluser.js` |
| `.disk` | Menampilkan informasi sistem (RAM, CPU, Disk, Latency) | `plugins/info/system.js` |
| `.distribusi2` | Lihat total fitur/command bot secara otomatis | `plugins/info/totalfitur2.js` |
| `.donasi` | Dukung pengembangan bot | `plugins/info/donasi.js` |
| `.dukung` | Dukung pengembangan bot | `plugins/info/donasi.js` |
| `.f02` | Seleksi masuk F02 | `plugins/info/seleksi.js` |
| `.false` | Fitur true (dari vanXone-pack) | `plugins/info/main-enable.js` |
| `.faq` | Panduan singkat memakai bot | `plugins/info/tutorial.js` |
| `.feedback` | Fitur saran <teks> | `plugins/info/saran.js` |
| `.fitur` | Jumlah fitur bot per kategori | `plugins/info/fiturcount.js` |
| `.fiturterpakai` | Melihat ranking fitur yang paling sering dipakai (global atau per grup) | `plugins/info/topfitur.js` |
| `.football` | Lihat jadwal pertandingan sepak bola | `plugins/info/jadwalbola.js` |
| `.gag` | Menampilkan informasi stok Grow a Garden | `plugins/info/gag.js` |
| `.gag2` | Cek stock Grow a Garden dengan fitur watch | `plugins/info/gag2.js` |
| `.gag2-watch` | Cek informasi stok GAG2 Watch | `plugins/info/gagwatch.js` |
| `.gag2watch` | Cek informasi stok GAG2 Watch | `plugins/info/gagwatch.js` |
| `.gaginfo` | Menampilkan informasi stok Grow a Garden | `plugins/info/gag.js` |
| `.gamenew` | Menu game Youhu untuk × - vanXone </> | `plugins/info/gamenew.js` |
| `.gangguan` | Cek info gangguan/mati lampu PLN di seluruh Indonesia | `plugins/info/matilampu.js` |
| `.gayatampilan` | Lihat & ganti tema tampilan bot (rich) | `plugins/info/tema.js` |
| `.gbbot` | Menampilkan dan mengatur link Grup Official Bot | `plugins/info/gbbot.js` |
| `.gcbot` | Menampilkan dan mengatur link Grup Official Bot | `plugins/info/gbbot.js` |
| `.groupmenu` | Menampilkan semua menu grup beserta fungsi setiap command | `plugins/info/listmenu.js` |
| `.growagarden` | Menampilkan informasi stok Grow a Garden | `plugins/info/gag.js` |
| `.growagarden2` | Cek stock Grow a Garden dengan fitur watch | `plugins/info/gag2.js` |
| `.grupbot` | Menampilkan dan mengatur link Grup Official Bot | `plugins/info/gbbot.js` |
| `.guide` | Tutorial penggunaan bot | `plugins/info/guide.js` |
| `.hargabot` | Menampilkan dan mengatur daftar harga sewa bot | `plugins/info/hargabot.js` |
| `.harilibur` | Menampilkan informasi hari libur dan hari nasional mendatang | `plugins/info/harilibur.js` |
| `.harinasional` | Menampilkan informasi hari libur dan hari nasional mendatang | `plugins/info/harilibur.js` |
| `.help` | Tampilkan daftar perintah | `plugins/info/menu.js` |
| `.heroml` | Imported from × - vanXone </> V4.6 | `plugins/info/listheroml.js` |
| `.hok` | Informasi karakter Honor of Kings | `plugins/info/hok.js` |
| `.hokinfo` | Informasi karakter Honor of Kings | `plugins/info/hok.js` |
| `.honorofkings` | Informasi karakter Honor of Kings | `plugins/info/hok.js` |
| `.howmuchenergy` | Mengecek penggunaan energi banyak fitur sekaligus | `plugins/info/howmuchenergy-vanxone.js` |
| `.hsn` | Menampilkan commands dalam kategori tertentu | `plugins/info/menuhsn.js` |
| `.htmlmenu` | Menu tombol untuk menjalankan semua game HTML × - vanXone </> | `plugins/info/menuhtml.js` |
| `.id` | Lihat ID chat, nomor, dan info grup | `plugins/info/id.js` |
| `.idcard` | Kartu profil bergambar (level, saldo, peringkat) | `plugins/info/kartu.js` |
| `.infobot` | Fitur statusbot (dari vanXone-pack) | `plugins/info/info-runtime.js` |
| `.infotourney` | Info turnamen Mobile Legends terbaru | `plugins/info/infotourney.js` |
| `.jadwalbola` | Lihat jadwal pertandingan sepak bola | `plugins/info/jadwalbola.js` |
| `.jadwalsepakbola` | Lihat jadwal pertandingan sepak bola | `plugins/info/jadwalbola.js` |
| `.jkt48` | Fitur jkt48 (dari vanXone-pack) | `plugins/info/JKT48.js` |
| `.joinch` | Join saluran resmi × - vanXone </> 😈 | `plugins/info/saluranbot.js` |
| `.joinf02` | Seleksi masuk F02 | `plugins/info/seleksi.js` |
| `.juara` | Podium peringkat level tertinggi (bergambar) | `plugins/info/podium.js` |
| `.jumlahfitur` | Jumlah fitur bot per kategori | `plugins/info/fiturcount.js` |
| `.kartu` | Kartu profil bergambar (level, saldo, peringkat) | `plugins/info/kartu.js` |
| `.kartuplayer` | Kartu profil bergambar (level, saldo, peringkat) | `plugins/info/kartu.js` |
| `.keuntunganpartner` | Lihat keuntungan menjadi partner bot | `plugins/info/benefitpartner.js` |
| `.kredit2` | Menampilkan daftar kontributor bot | `plugins/info/tqto2.js` |
| `.lang` | Fitur lang (dari vanXone-pack) | `plugins/info/language.js` |
| `.language` | Fitur lang (dari vanXone-pack) | `plugins/info/language.js` |
| `.lapor` | Kirim laporan bug/saran ke owner | `plugins/info/report.js` |
| `.latency` | Menampilkan informasi sistem (RAM, CPU, Disk, Latency) | `plugins/info/system.js` |
| `.libur` | Menampilkan informasi hari libur dan hari nasional mendatang | `plugins/info/harilibur.js` |
| `.listdemo` | Fitur listdemo | `plugins/info/listdemo.js` |
| `.listgroup` | Menampilkan semua menu grup beserta fungsi setiap command | `plugins/info/listmenu.js` |
| `.listhero` | Imported from × - vanXone </> V4.6 | `plugins/info/listheroml.js` |
| `.listmenu` | Menampilkan semua menu grup beserta fungsi setiap command | `plugins/info/listmenu.js` |
| `.listpremiums` | Fitur listpremiums (dari vanXone-pack) | `plugins/info/info-listprem.js` |
| `.listrik` | Cek info gangguan/mati lampu PLN di seluruh Indonesia | `plugins/info/matilampu.js` |
| `.livebola` | Menampilkan live score pertandingan sepak bola dari Goal.com | `plugins/info/livescore.js` |
| `.livescore` | Menampilkan live score pertandingan sepak bola dari Goal.com | `plugins/info/livescore.js` |
| `.matilampu` | Cek info gangguan/mati lampu PLN di seluruh Indonesia | `plugins/info/matilampu.js` |
| `.mem` | Lihat pemakaian memori (RSS & heap) bot saat ini | `plugins/info/rss.js` |
| `.memoribot` | Lihat pemakaian memori (RSS & heap) bot saat ini | `plugins/info/rss.js` |
| `.menu` | Tampilkan daftar perintah | `plugins/info/menu.js` |
| `.menuall` | Tampilkan semua perintah | `plugins/info/allmenu.js` |
| `.menugamehtml` | Menu tombol untuk menjalankan semua game HTML × - vanXone </> | `plugins/info/menuhtml.js` |
| `.menugroup` | Menampilkan semua menu grup beserta fungsi setiap command | `plugins/info/listmenu.js` |
| `.menuhsn` | Menampilkan commands dalam kategori tertentu | `plugins/info/menuhsn.js` |
| `.menuhtml` | Menu tombol untuk menjalankan semua game HTML × - vanXone </> | `plugins/info/menuhtml.js` |
| `.mh` | Menampilkan commands dalam kategori tertentu | `plugins/info/menuhsn.js` |
| `.mltourney` | Info turnamen Mobile Legends terbaru | `plugins/info/infotourney.js` |
| `.modetampilan` | Lihat / ganti tampilan bot: rich (kartu HTML) atau text | `plugins/info/uimode.js` |
| `.myusage` | Perintah paling sering dipakai (global) dan riwayat pemakaianmu | `plugins/info/topcmd.js` |
| `.namasatelit` | Buat banner nama dengan gaya NASA Landsat | `plugins/info/landsat.js` |
| `.nasaname` | Buat banner nama dengan gaya NASA Landsat | `plugins/info/landsat.js` |
| `.newgame` | Menu game Youhu untuk × - vanXone </> | `plugins/info/gamenew.js` |
| `.off` | Fitur true (dari vanXone-pack) | `plugins/info/main-enable.js` |
| `.officialgb` | Menampilkan dan mengatur link Grup Official Bot | `plugins/info/gbbot.js` |
| `.on` | Fitur true (dari vanXone-pack) | `plugins/info/main-enable.js` |
| `.os` | Fitur os (dari vanXone-pack) | `plugins/info/info-speed.js` |
| `.owner` | Kontak owner bot | `plugins/info/owner.js` |
| `.owner2` | Varian kontak owner dari × - vanXone </>. | `plugins/info/creator2.js` |
| `.ownerbenefits` | Lihat penjelasan dan daftar fitur khusus Owner | `plugins/info/benefitowner.js` |
| `.ownerfitur` | Lihat penjelasan dan daftar fitur khusus Owner | `plugins/info/benefitowner.js` |
| `.panduan` | Tutorial penggunaan bot | `plugins/info/guide.js` |
| `.partnerbenefits` | Lihat keuntungan menjadi partner bot | `plugins/info/benefitpartner.js` |
| `.ping` | Cek bot aktif, kecepatan respons, dan beban server | `plugins/info/ping.js` |
| `.pln` | Cek info gangguan/mati lampu PLN di seluruh Indonesia | `plugins/info/matilampu.js` |
| `.podium` | Podium peringkat level tertinggi (bergambar) | `plugins/info/podium.js` |
| `.premium2` | Varian paket sewa/premium dari × - vanXone </>. | `plugins/info/order2.js` |
| `.premiumbenefits` | Lihat penjelasan dan daftar fitur khusus Premium | `plugins/info/benefitpremium.js` |
| `.premiumfitur` | Lihat penjelasan dan daftar fitur khusus Premium | `plugins/info/benefitpremium.js` |
| `.ram` | Menampilkan informasi sistem (RAM, CPU, Disk, Latency) | `plugins/info/system.js` |
| `.rankfitur` | Melihat ranking fitur yang paling sering dipakai (global atau per grup) | `plugins/info/topfitur.js` |
| `.rankrole` | Lihat leaderboard berdasarkan role user | `plugins/info/toprole.js` |
| `.reg` | Daftar sebagai pengguna bot (wajib bila owner menyalakan .regis on) | `plugins/info/daftar.js` |
| `.register` | Daftar sebagai pengguna bot (wajib bila owner menyalakan .regis on) | `plugins/info/daftar.js` |
| `.report` | Kirim laporan bug/saran ke owner | `plugins/info/report.js` |
| `.riwayat` | Perintah paling sering dipakai (global) dan riwayat pemakaianmu | `plugins/info/topcmd.js` |
| `.rss` | Lihat pemakaian memori (RSS & heap) bot saat ini | `plugins/info/rss.js` |
| `.rt` | Tampilkan lama bot sudah berjalan | `plugins/info/runtime-x.js` |
| `.runtime` | Lama bot aktif dan waktu mulai | `plugins/info/runtime.js` |
| `.saluran` | Join saluran resmi × - vanXone </> 😈 | `plugins/info/saluranbot.js` |
| `.saran` | Kirim laporan bug/saran ke owner | `plugins/info/report.js` |
| `.saranku` | Fitur saran <teks> | `plugins/info/saran.js` |
| `.sc` | Informasi source code bot | `plugins/info/script.js` |
| `.seleksif02` | Seleksi masuk F02 | `plugins/info/seleksi.js` |
| `.serverinfo` | Dashboard status server bergambar | `plugins/info/dashboard.js` |
| `.setgbbot` | Menampilkan dan mengatur link Grup Official Bot | `plugins/info/gbbot.js` |
| `.sethargabot` | Menampilkan dan mengatur daftar harga sewa bot | `plugins/info/hargabot.js` |
| `.sewa2` | Varian paket sewa/premium dari × - vanXone </>. | `plugins/info/order2.js` |
| `.skor` | Menampilkan live score pertandingan sepak bola dari Goal.com | `plugins/info/livescore.js` |
| `.skorbola` | Menampilkan live score pertandingan sepak bola dari Goal.com | `plugins/info/livescore.js` |
| `.soccer` | Lihat jadwal pertandingan sepak bola | `plugins/info/jadwalbola.js` |
| `.socialmedia` | Fitur socialmedia (dari vanXone-pack) | `plugins/info/main-sosmed.js` |
| `.socmed` | Fitur socialmedia (dari vanXone-pack) | `plugins/info/main-sosmed.js` |
| `.statfitur` | Jumlah fitur bot per kategori | `plugins/info/fiturcount.js` |
| `.stats` | Status & statistik bot/server | `plugins/info/botinfo.js` |
| `.status` | Status & statistik bot/server | `plugins/info/botinfo.js` |
| `.statusbot` | Fitur statusbot (dari vanXone-pack) | `plugins/info/info-runtime.js` |
| `.statussaran` | Fitur saran <teks> | `plugins/info/saran.js` |
| `.support` | Dukung pengembangan bot | `plugins/info/donasi.js` |
| `.sysinfo` | Dashboard status server bergambar | `plugins/info/dashboard.js` |
| `.system` | Menampilkan informasi sistem (RAM, CPU, Disk, Latency) | `plugins/info/system.js` |
| `.tampilanbot` | Lihat / ganti tampilan bot: rich (kartu HTML) atau text | `plugins/info/uimode.js` |
| `.tema` | Lihat & ganti tema tampilan bot (rich) | `plugins/info/tema.js` |
| `.tesui` | Tes kanal tombol pada kartu HTML | `plugins/info/uitest.js` |
| `.thanksto2` | Menampilkan daftar kontributor bot | `plugins/info/tqto2.js` |
| `.theme` | Lihat & ganti tema tampilan bot (rich) | `plugins/info/tema.js` |
| `.topcmd` | Perintah paling sering dipakai (global) dan riwayat pemakaianmu | `plugins/info/topcmd.js` |
| `.topf` | Melihat ranking fitur yang paling sering dipakai (global atau per grup) | `plugins/info/topfitur.js` |
| `.topfeature` | Melihat ranking fitur yang paling sering dipakai (global atau per grup) | `plugins/info/topfitur.js` |
| `.topfitur` | Melihat ranking fitur yang paling sering dipakai (global atau per grup) | `plugins/info/topfitur.js` |
| `.toplevel` | Podium peringkat level tertinggi (bergambar) | `plugins/info/podium.js` |
| `.topperan` | Lihat leaderboard berdasarkan role user | `plugins/info/toprole.js` |
| `.toprole` | Lihat leaderboard berdasarkan role user | `plugins/info/toprole.js` |
| `.total` | Fitur total | `plugins/info/total.js` |
| `.totalchat` | Fitur totalpesan (dari vanXone-pack) | `plugins/info/totalpesan.js` |
| `.totalcmd` | Total fitur dan command bot | `plugins/info/totalfitur.js` |
| `.totalcmd2` | Lihat total fitur/command bot secara otomatis | `plugins/info/totalfitur2.js` |
| `.totalcommand` | Total fitur dan command bot | `plugins/info/totalfitur.js` |
| `.totalfeature` | Total fitur dan command bot | `plugins/info/totalfitur.js` |
| `.totalfeature2` | Lihat total fitur/command bot secara otomatis | `plugins/info/totalfitur2.js` |
| `.totalfitur` | Total fitur dan command bot | `plugins/info/totalfitur.js` |
| `.totalfitur2` | Lihat total fitur/command bot secara otomatis | `plugins/info/totalfitur2.js` |
| `.totalpesan` | Fitur totalpesan (dari vanXone-pack) | `plugins/info/totalpesan.js` |
| `.totaltags` | Fitur total | `plugins/info/total.js` |
| `.tourney` | Info turnamen Mobile Legends terbaru | `plugins/info/infotourney.js` |
| `.tqto2` | Menampilkan daftar kontributor bot | `plugins/info/tqto2.js` |
| `.true` | Fitur true (dari vanXone-pack) | `plugins/info/main-enable.js` |
| `.turnamen` | Info turnamen Mobile Legends terbaru | `plugins/info/infotourney.js` |
| `.tutorial` | Tutorial penggunaan bot | `plugins/info/guide.js` |
| `.uimode` | Lihat / ganti tampilan bot: rich (kartu HTML) atau text | `plugins/info/uimode.js` |
| `.uitest` | Tes kanal tombol pada kartu HTML | `plugins/info/uitest.js` |
| `.unreg` | Daftar sebagai pengguna bot (wajib bila owner menyalakan .regis on) | `plugins/info/daftar.js` |
| `.uptime` | Lama bot aktif dan waktu mulai | `plugins/info/runtime.js` |
| `.usul` | Fitur saran <teks> | `plugins/info/saran.js` |
| `.verify` | Daftar sebagai pengguna bot (wajib bila owner menyalakan .regis on) | `plugins/info/daftar.js` |
| `.whatrole` | Cek persyaratan akses banyak fitur sekaligus | `plugins/info/whatrolethis-vanxone.js` |
| `.whatrolethis` | Cek persyaratan akses banyak fitur sekaligus | `plugins/info/whatrolethis-vanxone.js` |
| `.wwchar` | Informasi karakter Wuthering Waves | `plugins/info/wwchar.js` |
| `.youhugame` | Menu game Youhu untuk × - vanXone </> | `plugins/info/gamenew.js` |

### anime — 72 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.aaw` | Auto upload ongoing anime & donghua dari winbu.net (720p Pixeldrain) | `plugins/anime/autoanimewinbu.js` |
| `.alqanime` | Fitur alqanime <on\|off\|status\|test> | `plugins/anime/alqanime.js` |
| `.alqcari` | Cari anime (AlqAnime) lalu download dengan pilihan kualitas | `plugins/anime/animesearch.js` |
| `.alqdl` | Cari anime (AlqAnime) lalu download dengan pilihan kualitas | `plugins/anime/animesearch.js` |
| `.alqsearch` | Cari anime (AlqAnime) lalu download dengan pilihan kualitas | `plugins/anime/animesearch.js` |
| `.alqunduh` | Cari anime (AlqAnime) lalu download dengan pilihan kualitas | `plugins/anime/animesearch.js` |
| `.anibatch` | Fitur anibatch <judul \| detail \| eps \| stream \| dl> | `plugins/anime/anibatch.js` |
| `.anichin` | Fitur anichin | `plugins/anime/anichin.js` |
| `.anilist` | Fitur anilist | `plugins/anime/anilist.js` |
| `.anime-download` | Download anime batch/single episode dari Kusonime | `plugins/anime/animedl.js` |
| `.anime-rekom` | Rekomendasi anime random | `plugins/anime/rekomanime.js` |
| `.anime-waifu` | Random gambar waifu dari berbagai sumber | `plugins/anime/waifu_anime.js` |
| `.animebatch` | Cari anime dari kusonime.com (batch download) | `plugins/anime/kusonime.js` |
| `.animechar` | Cari profil karakter anime dari MyAnimeList | `plugins/anime/character.js` |
| `.animedate` | Kalender rilis anime musim ini (Spring/Summer/Fall/Winter) | `plugins/anime/animedate-x.js` |
| `.animeday` | Menampilkan jadwal tayang anime musim ini (ambil dari API livechart) | `plugins/anime/anischedule.js` |
| `.animedetail` | Fitur otakudesu-detail-download | `plugins/anime/otakudesu-detail-download.js` |
| `.animedl` | Download anime batch/single episode dari Kusonime | `plugins/anime/animedl-x.js` |
| `.animedownload` | Download anime batch/single episode dari Kusonime | `plugins/anime/animedl.js` |
| `.animeepisode` | Fitur otakudesu-detail-download | `plugins/anime/otakudesu-detail-download.js` |
| `.animejadwal` | Menampilkan jadwal tayang anime musim ini (ambil dari API livechart) | `plugins/anime/anischedule.js` |
| `.animekalender` | Kalender rilis anime musim ini (Spring/Summer/Fall/Winter) | `plugins/anime/animedate.js` |
| `.animekomen` | Dapat rekomendasi anime berdasarkan genre atau top rating | `plugins/anime/animereco.js` |
| `.animeku` | Cari anime dari kusonime.com (batch download) | `plugins/anime/kusonime.js` |
| `.animelatest` | Fitur animelatest | `plugins/anime/latest-x.js` |
| `.animemusim` | Info lengkap anime musim ini (Spring/Summer/Fall/Winter) + statistik | `plugins/anime/animeseason.js` |
| `.animepromo` | Cari dan share trailer / PV anime terbaru dari YouTube | `plugins/anime/animetrailer.js` |
| `.animepv` | Cari dan share trailer / PV anime terbaru dari YouTube | `plugins/anime/animetrailer.js` |
| `.animerank` | Dapat rekomendasi anime berdasarkan genre atau top rating | `plugins/anime/animereco.js` |
| `.animereco` | Dapat rekomendasi anime berdasarkan genre atau top rating | `plugins/anime/animereco-x.js` |
| `.animerelease` | Kalender rilis anime musim ini (Spring/Summer/Fall/Winter) | `plugins/anime/animedate.js` |
| `.animerilis` | Kalender rilis anime musim ini (Spring/Summer/Fall/Winter) | `plugins/anime/animedate.js` |
| `.animeseason` | Info lengkap anime musim ini (Spring/Summer/Fall/Winter) + statistik | `plugins/anime/animeseason-x.js` |
| `.animetrailer` | Cari dan share trailer / PV anime terbaru dari YouTube | `plugins/anime/animetrailer-x.js` |
| `.animewall` | Dapatkan random wallpaper anime HD dari berbagai series | `plugins/anime/animewall.js` |
| `.animewallpaper` | Dapatkan random wallpaper anime HD dari berbagai series | `plugins/anime/animewall.js` |
| `.anischedule` | Menampilkan jadwal tayang anime musim ini (ambil dari API livechart) | `plugins/anime/anischedule.js` |
| `.autoanime` | Auto upload ongoing anime & donghua dari winbu.net (720p Pixeldrain) | `plugins/anime/autoanimewinbu.js` |
| `.autoanimewinbu` | Auto upload ongoing anime & donghua dari winbu.net (720p Pixeldrain) | `plugins/anime/autoanimewinbu.js` |
| `.carikomik` | Fitur komikindo-search | `plugins/anime/komikindo-search.js` |
| `.char` | Cari profil karakter anime dari MyAnimeList | `plugins/anime/character.js` |
| `.character` | Cari profil karakter anime dari MyAnimeList | `plugins/anime/character-x.js` |
| `.cosplay` | Perintah cosplay | `plugins/anime/cosplay.js` |
| `.daftarkomik` | Fitur komikindo-daftar | `plugins/anime/komikindo-daftar.js` |
| `.detailmanga` | Melihat detail manga dan daftar 24 chapter terbaru dari Shinigami | `plugins/anime/shinigamidetail.js` |
| `.dlanime` | Download anime batch/single episode dari Kusonime | `plugins/anime/animedl.js` |
| `.donghuaepisode` | Fitur donghub-episode | `plugins/anime/donghub-episode.js` |
| `.donghuagenre` | Fitur donghub-genre | `plugins/anime/donghub-genre.js` |
| `.donghuagenres` | Fitur donghub-genres | `plugins/anime/donghub-genres.js` |
| `.donghuahome` | Fitur donghub-home | `plugins/anime/donghub-home.js` |
| `.donghuaschedule` | Fitur donghub-schedule | `plugins/anime/donghub-schedule.js` |
| `.donghuasearch` | Fitur donghub-search | `plugins/anime/donghub-search.js` |
| `.donghub-detail` | Fitur donghub-detail | `plugins/anime/donghub-detail.js` |
| `.donghub-episode` | Fitur donghub-episode | `plugins/anime/donghub-episode.js` |
| `.donghub-genre` | Fitur donghub-genre | `plugins/anime/donghub-genre.js` |
| `.donghub-genres` | Fitur donghub-genres | `plugins/anime/donghub-genres.js` |
| `.donghub-home` | Fitur donghub-home | `plugins/anime/donghub-home.js` |
| `.donghub-schedule` | Fitur donghub-schedule | `plugins/anime/donghub-schedule.js` |
| `.donghub-search` | Fitur donghub-search | `plugins/anime/donghub-search.js` |
| `.donghubdetail` | Fitur donghub-detail | `plugins/anime/donghub-detail.js` |
| `.donghubepisode` | Fitur donghub-episode | `plugins/anime/donghub-episode.js` |
| `.donghubgenre` | Fitur donghub-genre | `plugins/anime/donghub-genre.js` |
| `.donghubgenres` | Fitur donghub-genres | `plugins/anime/donghub-genres.js` |
| `.donghubhome` | Fitur donghub-home | `plugins/anime/donghub-home.js` |
| `.donghubschedule` | Fitur donghub-schedule | `plugins/anime/donghub-schedule.js` |
| `.donghubsearch` | Fitur donghub-search | `plugins/anime/donghub-search.js` |
| `.donghubstream` | Fitur donghub-episode | `plugins/anime/donghub-episode.js` |
| `.ehentai` | Fitur <query \| url> [-n jumlah] | `plugins/anime/ehentai.js` |
| `.fotorandom002` | × - vanXone </> random image 💗 | `plugins/anime/fotorandom002.js` |
| `.fotovanxone` | × - vanXone </> random image 💗 | `plugins/anime/fotorandom002.js` |
| `.husbu` | Perintah husbu | `plugins/anime/husbu.js` |
| `.ikiru` | Fitur ikiru | `plugins/anime/ikiru.js` |
| `.jadwalanime` | Menampilkan jadwal tayang anime musim ini (ambil dari API livechart) | `plugins/anime/anischedule.js` |
| `.jadwaldonghua` | Fitur donghub-schedule | `plugins/anime/donghub-schedule.js` |
| `.karakter` | Cari profil karakter anime dari MyAnimeList | `plugins/anime/character.js` |
| `.komikdetail` | Fitur komikindo-detail | `plugins/anime/komikindo-detail.js` |
| `.komikindo-daftar` | Fitur komikindo-daftar | `plugins/anime/komikindo-daftar.js` |
| `.komikindo-detail` | Fitur komikindo-detail | `plugins/anime/komikindo-detail.js` |
| `.komikindo-search` | Fitur komikindo-search | `plugins/anime/komikindo-search.js` |
| `.komikindo-stream` | Fitur komikindo-stream | `plugins/anime/komikindo-stream.js` |
| `.komikindo-terbaru` | Fitur komikindo-terbaru | `plugins/anime/komikindo-terbaru.js` |
| `.komikindodaftar` | Fitur komikindo-daftar | `plugins/anime/komikindo-daftar.js` |
| `.komikindodetail` | Fitur komikindo-detail | `plugins/anime/komikindo-detail.js` |
| `.komikindosearch` | Fitur komikindo-search | `plugins/anime/komikindo-search.js` |
| `.komikindostream` | Fitur komikindo-stream | `plugins/anime/komikindo-stream.js` |
| `.komikindoterbaru` | Fitur komikindo-terbaru | `plugins/anime/komikindo-terbaru.js` |
| `.komikshinigami` | Melihat detail manga dan daftar 24 chapter terbaru dari Shinigami | `plugins/anime/shinigamidetail.js` |
| `.komikstream` | Fitur komikindo-stream | `plugins/anime/komikindo-stream.js` |
| `.komikterbaru` | Fitur komikindo-terbaru | `plugins/anime/komikindo-terbaru.js` |
| `.kona` | Cari gambar anime dari konachan | `plugins/anime/konachan.js` |
| `.konachan` | Cari gambar anime dari konachan | `plugins/anime/konachan-x.js` |
| `.konaimg` | Cari gambar anime dari konachan | `plugins/anime/konachan.js` |
| `.konasearch` | Cari gambar anime dari konachan | `plugins/anime/konachan.js` |
| `.kusonime` | Cari anime dari kusonime.com (batch download) | `plugins/anime/kusonime-x.js` |
| `.latestanime` | Imported from × - vanXone </> V4.6 | `plugins/anime/latest.js` |
| `.listgenredonghua` | Fitur donghub-genres | `plugins/anime/donghub-genres.js` |
| `.loli` | Fitur loli | `plugins/anime/loli.js` |
| `.mobinime` | Fitur mobinime | `plugins/anime/mobinime.js` |
| `.musimanime` | Info lengkap anime musim ini (Spring/Summer/Fall/Winter) + statistik | `plugins/anime/animeseason.js` |
| `.neko` | Perintah neko | `plugins/anime/neko.js` |
| `.nekopoi` | Fitur <kata kunci \| latest \| url \| dl url> | `plugins/anime/nekopoi.js` |
| `.nime` | Imported from × - vanXone </> V4.6 | `plugins/anime/story-anime.js` |
| `.nimeku` | Cari anime dari kusonime.com (batch download) | `plugins/anime/kusonime.js` |
| `.nimestor` | Imported from × - vanXone </> V4.6 | `plugins/anime/story-anime.js` |
| `.otakudesu-detail-download` | Fitur otakudesu-detail-download | `plugins/anime/otakudesu-detail-download.js` |
| `.otakudesu-search` | Fitur otakudesu-search | `plugins/anime/otakudesu-search.js` |
| `.otakudesudetaildownload` | Fitur otakudesu-detail-download | `plugins/anime/otakudesu-detail-download.js` |
| `.otakudesusearch` | Fitur otakudesu-search | `plugins/anime/otakudesu-search.js` |
| `.otakudetail` | Fitur otakudesu-detail-download | `plugins/anime/otakudesu-detail-download.js` |
| `.otakudownload` | Fitur otakudesu-detail-download | `plugins/anime/otakudesu-detail-download.js` |
| `.otakusearch` | Fitur otakudesu-search | `plugins/anime/otakudesu-search.js` |
| `.randomfotozero` | × - vanXone </> random image 💗 | `plugins/anime/fotorandom002.js` |
| `.randomwaifu` | Random gambar waifu dari berbagai sumber | `plugins/anime/waifu_anime.js` |
| `.recoanime` | Dapat rekomendasi anime berdasarkan genre atau top rating | `plugins/anime/animereco.js` |
| `.rekanime` | Rekomendasi anime random | `plugins/anime/rekomanime.js` |
| `.rekom-anime` | Rekomendasi anime random | `plugins/anime/rekomanime.js` |
| `.rekomenanime` | Dapat rekomendasi anime berdasarkan genre atau top rating | `plugins/anime/animereco.js` |
| `.searchdonghua` | Fitur donghub-search | `plugins/anime/donghub-search.js` |
| `.season` | Info lengkap anime musim ini (Spring/Summer/Fall/Winter) + statistik | `plugins/anime/animeseason.js` |
| `.shinigami` | Melihat detail manga dan daftar 24 chapter terbaru dari Shinigami | `plugins/anime/shinigamidetail.js` |
| `.shinigami-list` | Fitur shinigami-list | `plugins/anime/shinigami-list.js` |
| `.shinigami-stream` | Fitur shinigami-stream | `plugins/anime/shinigami-stream.js` |
| `.shinigamichapter` | Fitur shinigami-stream | `plugins/anime/shinigami-stream.js` |
| `.shinigamidetail` | Melihat detail manga dan daftar 24 chapter terbaru dari Shinigami | `plugins/anime/shinigamidetail-x.js` |
| `.shinigamilist` | Fitur shinigami-list | `plugins/anime/shinigami-list.js` |
| `.shinigamistream` | Fitur shinigami-stream | `plugins/anime/shinigami-stream.js` |
| `.shngm` | Melihat detail manga dan daftar 24 chapter terbaru dari Shinigami | `plugins/anime/shinigamidetail.js` |
| `.stor` | Imported from × - vanXone </> V4.6 | `plugins/anime/story-anime.js` |
| `.toku` | Cari dan lihat data serial/episode tokusatsu dari TokusatsuIndo | `plugins/anime/tokusatsu.js` |
| `.tokusatsu` | Cari dan lihat data serial/episode tokusatsu dari TokusatsuIndo | `plugins/anime/tokusatsu.js` |
| `.top-anime` | Melihat daftar karakter anime / waifu terpopuler | `plugins/anime/topanime.js` |
| `.topanime` | Melihat daftar karakter anime / waifu terpopuler | `plugins/anime/topanime-x.js` |
| `.tracemoe` | Fitur tracemoe (reply/kirim gambar) | `plugins/anime/tracemoe.js` |
| `.traileranime` | Cari dan share trailer / PV anime terbaru dari YouTube | `plugins/anime/animetrailer.js` |
| `.waifu` | Random gambar waifu dari berbagai sumber | `plugins/anime/waifu_anime-x.js` |
| `.waifu-anime` | Random gambar waifu dari berbagai sumber | `plugins/anime/waifu_anime.js` |
| `.waifupic` | Random gambar waifu dari berbagai sumber | `plugins/anime/waifu_anime.js` |
| `.waifurandom` | Random gambar waifu dari berbagai sumber | `plugins/anime/waifu_anime.js` |
| `.waifutop` | Melihat daftar karakter anime / waifu terpopuler | `plugins/anime/topanime.js` |
| `.wallanime` | Dapatkan random wallpaper anime HD dari berbagai series | `plugins/anime/animewall.js` |
| `.webtoons` | Webtoons WA + PDF + kategori filter | `plugins/anime/webtoons-vanxone.js` |
| `.wpanime` | Dapatkan random wallpaper anime HD dari berbagai series | `plugins/anime/animewall.js` |
| `.wt` | Webtoons WA + PDF + kategori filter | `plugins/anime/webtoons-vanxone.js` |
| `.wutheringwaves` | Menampilkan sheet material karakter Wuthering Waves | `plugins/anime/wuwa.js` |
| `.wuwa` | Menampilkan sheet material karakter Wuthering Waves | `plugins/anime/wuwa.js` |
| `.wuwa-sheets` | Menampilkan sheet material karakter Wuthering Waves | `plugins/anime/wuwa.js` |
| `.wuwasheet` | Menampilkan sheet material karakter Wuthering Waves | `plugins/anime/wuwa.js` |
| `.ya` | Imported from × - vanXone </> V4.6 | `plugins/anime/story-anime.js` |
| `.yande` | Fitur yande | `plugins/anime/yande.js` |

### store — 72 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.addpay` | Fitur addpay (dari vanXone-pack) | `plugins/store/store-payment.js` |
| `.addproduk` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.addsaldo` | 💰 Menambah saldo pengguna secara manual | `plugins/store/tambahsaldo.js` |
| `.addstock` | 📦 Tambah stok item ke produk (hanya di private chat) | `plugins/store/addstok.js` |
| `.addstok` | 📦 Tambah stok item ke produk (hanya di private chat) | `plugins/store/addstok.js` |
| `.addstore` | Fitur addstore (dari vanXone-pack) | `plugins/store/store-addlist.js` |
| `.aoinfo` | Pembayaran QRIS otomatis (order toko, topup saldo, premium) | `plugins/store/autopay.js` |
| `.aosaldo` | Pembayaran QRIS otomatis (order toko, topup saldo, premium) | `plugins/store/autopay.js` |
| `.autoaddproduk` | 🛍️ Menambah produk ke autoorder store | `plugins/store/tambahproduk.js` |
| `.autoaddstok` | 📦 Menambah stok digital ke produk | `plugins/store/addstok-2.js` |
| `.autobeli` | 🛒 Membeli produk autoorder secara otomatis pakai saldo | `plugins/store/beli.js` |
| `.autobuy` | 🛒 Membeli produk autoorder secara otomatis pakai saldo | `plugins/store/beli.js` |
| `.autocekstok` | 📦 Melihat daftar stok digital suatu produk | `plugins/store/cekstok.js` |
| `.autodelproduk` | 🛍️ Menghapus produk dari autoorder store | `plugins/store/hapusproduk.js` |
| `.autodelstok` | 📦 Menghapus stok digital tertentu dari produk | `plugins/store/hapusstok-2.js` |
| `.autohapusproduk` | 🛍️ Menghapus produk dari autoorder store | `plugins/store/hapusproduk.js` |
| `.autohapusstok` | 📦 Menghapus stok digital tertentu dari produk | `plugins/store/hapusstok-2.js` |
| `.autolistproduk` | 🛍️ Menampilkan daftar produk autoorder | `plugins/store/listproduk.js` |
| `.autoliststok` | 📦 Melihat daftar stok digital suatu produk | `plugins/store/cekstok.js` |
| `.autoorder` | 🛒 Membeli produk autoorder secara otomatis pakai saldo | `plugins/store/beli.js` |
| `.autoproduk` | 🛍️ Menampilkan daftar produk autoorder | `plugins/store/listproduk.js` |
| `.autostok` | 📦 Melihat daftar stok digital suatu produk | `plugins/store/cekstok.js` |
| `.autostore` | 🛍️ Menampilkan daftar produk autoorder | `plugins/store/listproduk.js` |
| `.autotambahproduk` | 🛍️ Menambah produk ke autoorder store | `plugins/store/tambahproduk.js` |
| `.autotambahstok` | 📦 Menambah stok digital ke produk | `plugins/store/addstok-2.js` |
| `.batalbayar` | Pembayaran QRIS otomatis (order toko, topup saldo, premium) | `plugins/store/autopay.js` |
| `.bataldonasi` | Fitur bataldonasi | `plugins/store/bataldonasi.js` |
| `.batalkanorder` | Batalkan order | `plugins/store/cancelorder.js` |
| `.batalorder` | Batalkan order | `plugins/store/cancelorder.js` |
| `.batalproses` | Batalkan proses transaksi | `plugins/store/cancelproses.js` |
| `.bayarqris` | Pembayaran QRIS otomatis (order toko, topup saldo, premium) | `plugins/store/autopay.js` |
| `.beli` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.belijadibot` | Beli akses jadibot berbayar via QRIS, pilih durasi | `plugins/store/jadibotbuy.js` |
| `.beliproduk` | Beli produk dengan saldo/koin | `plugins/store/buy.js` |
| `.belisaldo` | Beli produk dengan saldo/koin | `plugins/store/buy.js` |
| `.bukti` | Fitur bukti | `plugins/store/bukti.js` |
| `.buyproduk` | Beli produk dengan saldo/koin | `plugins/store/buy.js` |
| `.buywithkoin` | Beli produk dengan saldo/koin | `plugins/store/buy.js` |
| `.cancelorder` | Batalkan order | `plugins/store/cancelorder.js` |
| `.cancelproses` | Batalkan proses transaksi | `plugins/store/cancelproses.js` |
| `.canceltrx` | Batalkan proses transaksi | `plugins/store/cancelproses.js` |
| `.caritoko` | Fitur caritoko | `plugins/store/caritoko.js` |
| `.cekdonasi` | Fitur cekdonasi | `plugins/store/cekdonasi.js` |
| `.cekorder` | Lihat order kamu | `plugins/store/myorder.js` |
| `.cekotp` | Fitur cekotp <nomor> | `plugins/store/cekotp.js` |
| `.clearstok` | Fitur clearstok | `plugins/store/clearstok.js` |
| `.configdone` | Set template untuk .done | `plugins/store/setdone.js` |
| `.configproses` | Set template untuk .proses | `plugins/store/setproses.js` |
| `.confirm` | ✅ Konfirmasi transaksi toko atau beri limit harian unlimited permanen ke user | `plugins/store/done.js` |
| `.confirmorder` | Konfirmasi order (Admin) | `plugins/store/confirmorder.js` |
| `.deletestok` | 🗑️ Hapus stok item dari produk | `plugins/store/hapusstok.js` |
| `.delorder` | Imported from × - vanXone </> V4.6 | `plugins/store/delorder.js` |
| `.delpay` | Lihat / atur metode pembayaran toko (QRIS, DANA, OVO, GoPay) | `plugins/store/payment.js` |
| `.delproduk` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.delsaldo` | 💰 Mengurangi saldo pengguna secara manual | `plugins/store/kurangisaldo.js` |
| `.delstock` | 🗑️ Hapus stok item dari produk | `plugins/store/hapusstok.js` |
| `.delstok` | 🗑️ Hapus stok item dari produk | `plugins/store/hapusstok.js` |
| `.delstore` | Fitur addstore (dari vanXone-pack) | `plugins/store/store-addlist.js` |
| `.detailproduk` | Lihat detail produk | `plugins/store/productinfo.js` |
| `.donatur` | Fitur donatur | `plugins/store/donatur.js` |
| `.done` | ✅ Konfirmasi transaksi toko atau beri limit harian unlimited permanen ke user | `plugins/store/done.js` |
| `.doneconfig` | Set template untuk .done | `plugins/store/setdone.js` |
| `.doneorder` | Konfirmasi order (Admin) | `plugins/store/confirmorder.js` |
| `.editinfo` | ✏️ Edit informasi toko (hanya di private chat) | `plugins/store/editlist.js` |
| `.editlist` | ✏️ Edit informasi toko (hanya di private chat) | `plugins/store/editlist.js` |
| `.editproduk` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.editstock` | ✏️ Edit stok item produk (hanya di private chat) | `plugins/store/editstok.js` |
| `.editstok` | ✏️ Edit stok item produk (hanya di private chat) | `plugins/store/editstok.js` |
| `.fakepay` | Simulasi pembayaran (sandbox only) | `plugins/store/simulatepay.js` |
| `.gachanokos` | Fitur gachanokos [negara\|auto\|acak] [jumlah] | `plugins/store/gachanokos.js` |
| `.getmsg` | Fitur addstore (dari vanXone-pack) | `plugins/store/store-addlist.js` |
| `.getpay` | Lihat / atur metode pembayaran toko (QRIS, DANA, OVO, GoPay) | `plugins/store/payment.js` |
| `.getstore` | Fitur addstore (dari vanXone-pack) | `plugins/store/store-addlist.js` |
| `.hapusstok` | 🗑️ Hapus stok item dari produk | `plugins/store/hapusstok.js` |
| `.importstock` | 📦 Tambah stok item ke produk (hanya di private chat) | `plugins/store/addstok.js` |
| `.importstok` | 📦 Tambah stok item ke produk (hanya di private chat) | `plugins/store/addstok.js` |
| `.infoproduk` | Lihat detail produk | `plugins/store/productinfo.js` |
| `.isisaldo` | Pembayaran QRIS otomatis (order toko, topup saldo, premium) | `plugins/store/autopay.js` |
| `.isitoko` | Fitur isitoko | `plugins/store/isitoko.js` |
| `.jadibotbuy` | Beli akses jadibot berbayar via QRIS, pilih durasi | `plugins/store/jadibotbuy.js` |
| `.jadibotplans` | Beli akses jadibot berbayar via QRIS, pilih durasi | `plugins/store/jadibotbuy.js` |
| `.katalogcard` | 🛍️ Tampilkan produk sebagai kartu native WhatsApp (productMessage) lengkap dengan tombol beli | `plugins/store/produkcard.js` |
| `.kategori` | Fitur kategori | `plugins/store/kategori.js` |
| `.kirim` | ✅ Konfirmasi transaksi toko atau beri limit harian unlimited permanen ke user | `plugins/store/done.js` |
| `.konfirmorder` | Konfirmasi order (Admin) | `plugins/store/confirmorder.js` |
| `.kurangisaldo` | 💰 Mengurangi saldo pengguna secara manual | `plugins/store/kurangisaldo.js` |
| `.lepasnokos` | Fitur releasenokos <nomor\|all> | `plugins/store/releasenokos.js` |
| `.listorder` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.listpay` | Fitur addpay (dari vanXone-pack) | `plugins/store/store-payment.js` |
| `.listproduk` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.liststock` | 📋 Lihat daftar stok item produk | `plugins/store/liststok.js` |
| `.liststok` | 📋 Lihat daftar stok item produk | `plugins/store/liststok.js` |
| `.liststore` | Fitur addstore (dari vanXone-pack) | `plugins/store/store-addlist.js` |
| `.merchantcek` | Fitur merchantcek | `plugins/store/merchantcek.js` |
| `.minussaldo` | 💰 Mengurangi saldo pengguna secara manual | `plugins/store/kurangisaldo.js` |
| `.myorder` | Lihat order kamu | `plugins/store/myorder.js` |
| `.nokos` | Beli nomor virtual untuk OTP (pakai saldo bot) | `plugins/store/aonokos.js` |
| `.nokos62` | Fitur nokosid [jumlah] | `plugins/store/nokosid.js` |
| `.nokosbatal` | Beli nomor virtual untuk OTP (pakai saldo bot) | `plugins/store/aonokos.js` |
| `.nokosbeli` | Beli nomor virtual untuk OTP (pakai saldo bot) | `plugins/store/aonokos.js` |
| `.nokoscek` | Beli nomor virtual untuk OTP (pakai saldo bot) | `plugins/store/aonokos.js` |
| `.nokosharga` | Beli nomor virtual untuk OTP (pakai saldo bot) | `plugins/store/aonokos.js` |
| `.nokosid` | Fitur nokosid [jumlah] | `plugins/store/nokosid.js` |
| `.nokosriwayat` | Beli nomor virtual untuk OTP (pakai saldo bot) | `plugins/store/aonokos.js` |
| `.nomorid` | Fitur nokosid [jumlah] | `plugins/store/nokosid.js` |
| `.notifnokos` | Fitur notifnokos on\|off\|status | `plugins/store/notifnokos.js` |
| `.omset` | Fitur omset | `plugins/store/omset.js` |
| `.order` | Fitur order | `plugins/store/order.js` |
| `.orderaktif` | Fitur orderaktif | `plugins/store/orderaktif.js` |
| `.orderku` | Lihat order kamu | `plugins/store/myorder.js` |
| `.ordersaldo` | Beli produk dengan saldo/koin | `plugins/store/buy.js` |
| `.pay` | Lihat / atur metode pembayaran toko (QRIS, DANA, OVO, GoPay) | `plugins/store/payment.js` |
| `.payment` | Lihat / atur metode pembayaran toko (QRIS, DANA, OVO, GoPay) | `plugins/store/payment.js` |
| `.payqris` | Pembayaran QRIS otomatis (order toko, topup saldo, premium) | `plugins/store/autopay.js` |
| `.pesanan` | Fitur pesanan | `plugins/store/pesanan.js` |
| `.pesananku` | Lihat order kamu | `plugins/store/myorder.js` |
| `.premqris` | Pembayaran QRIS otomatis (order toko, topup saldo, premium) | `plugins/store/autopay.js` |
| `.process` | Mulai proses transaksi dengan buyer | `plugins/store/proses.js` |
| `.productinfo` | Lihat detail produk | `plugins/store/productinfo.js` |
| `.produk` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.produkcard` | 🛍️ Tampilkan produk sebagai kartu native WhatsApp (productMessage) lengkap dengan tombol beli | `plugins/store/produkcard.js` |
| `.proses` | Mulai proses transaksi dengan buyer | `plugins/store/proses.js` |
| `.prosesconfig` | Set template untuk .proses | `plugins/store/setproses.js` |
| `.prs` | Mulai proses transaksi dengan buyer | `plugins/store/proses.js` |
| `.qrcard` | Fitur qrcard | `plugins/store/qrcard.js` |
| `.rekap` | Fitur rekap | `plugins/store/rekap.js` |
| `.releasenokos` | Fitur releasenokos <nomor\|all> | `plugins/store/releasenokos.js` |
| `.ringkasan` | Fitur ringkasan | `plugins/store/ringkasan.js` |
| `.riwayatbayar` | Pembayaran QRIS otomatis (order toko, topup saldo, premium) | `plugins/store/autopay.js` |
| `.riwayatnokos` | Fitur nokosriwayat | `plugins/store/nokosriwayat.js` |
| `.riwayatorder` | Fitur riwayatorder | `plugins/store/riwayatorder.js` |
| `.sbcek` | Fitur sbcek | `plugins/store/sbcek.js` |
| `.sbmethod` | Fitur sbmethod | `plugins/store/sbmethod.js` |
| `.sbpay` | Fitur sbpay | `plugins/store/sbpay.js` |
| `.selesai` | ✅ Konfirmasi transaksi toko atau beri limit harian unlimited permanen ke user | `plugins/store/done.js` |
| `.selesaiorder` | Konfirmasi order (Admin) | `plugins/store/confirmorder.js` |
| `.setdemo` | Fitur setdemo | `plugins/store/setdemo.js` |
| `.setdone` | Set template untuk .done | `plugins/store/setdone.js` |
| `.setkat` | Fitur setkat | `plugins/store/setkat.js` |
| `.setkirim` | Fitur setkirim | `plugins/store/setkirim.js` |
| `.setlist` | Fitur list | `plugins/store/list.js` |
| `.setpay` | Lihat / atur metode pembayaran toko (QRIS, DANA, OVO, GoPay) | `plugins/store/payment.js` |
| `.setproses` | Set template untuk .proses | `plugins/store/setproses.js` |
| `.showproduk` | 🛍️ Tampilkan produk sebagai kartu native WhatsApp (productMessage) lengkap dengan tombol beli | `plugins/store/produkcard.js` |
| `.simpay` | Simulasi pembayaran (sandbox only) | `plugins/store/simulatepay.js` |
| `.simulatepay` | Simulasi pembayaran (sandbox only) | `plugins/store/simulatepay.js` |
| `.statusbayar` | Pembayaran QRIS otomatis (order toko, topup saldo, premium) | `plugins/store/autopay.js` |
| `.statzelapi` | Fitur statzelapi | `plugins/store/statzelapi.js` |
| `.stock` | 📋 Lihat daftar stok item produk | `plugins/store/liststok.js` |
| `.stok` | 📋 Lihat daftar stok item produk | `plugins/store/liststok.js` |
| `.store` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.strukpdf` | Fitur strukpdf | `plugins/store/strukpdf.js` |
| `.sudahbayar` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.tambahsaldo` | 💰 Menambah saldo pengguna secara manual | `plugins/store/tambahsaldo.js` |
| `.terima` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.tesaluran` | Fitur tesaluran | `plugins/store/tesaluran.js` |
| `.tesscript` | Fitur tesscript | `plugins/store/tesscript.js` |
| `.testpay` | Simulasi pembayaran (sandbox only) | `plugins/store/simulatepay.js` |
| `.toko` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.tokopanduan` | Fitur tokopanduan | `plugins/store/tokopanduan.js` |
| `.tokostat` | Fitur tokostat | `plugins/store/tokostat.js` |
| `.tolak` | Toko: tambah produk, katalog, beli, konfirmasi pembayaran | `plugins/store/produk.js` |
| `.topup` | Pembayaran QRIS otomatis (order toko, topup saldo, premium) | `plugins/store/autopay.js` |
| `.traffic` | Fitur traffic [negara] | `plugins/store/traffic.js` |
| `.trafficgacha` | Fitur traffic [negara] | `plugins/store/traffic.js` |
| `.trafficnokos` | Fitur traffic [negara] | `plugins/store/traffic.js` |
| `.transaksi` | Fitur transaksi | `plugins/store/transaksi.js` |

### rich — 42 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.bird` | Fitur bird | `plugins/rich/bird.js` |
| `.breakoutlive` | Fitur breakoutlive | `plugins/rich/breakoutlive.js` |
| `.calclive` | Fitur calclive | `plugins/rich/calclive.js` |
| `.catatanlive` | Fitur catatanlive | `plugins/rich/catatanlive.js` |
| `.chees` | Fitur chees | `plugins/rich/chees.js` |
| `.destroylive` | Fitur destroylive | `plugins/rich/destroylive.js` |
| `.dinorun` | Fitur dinorun | `plugins/rich/dinorun.js` |
| `.dinox` | Fitur dinox | `plugins/rich/dinox.js` |
| `.dmp3` | Fitur dmp3 | `plugins/rich/dmp3.js` |
| `.flappylive` | Fitur flappylive | `plugins/rich/flappylive.js` |
| `.gamelive` | Fitur gamelive | `plugins/rich/gamelive.js` |
| `.games` | Fitur games | `plugins/rich/games.js` |
| `.generatorlive` | Fitur generatorlive | `plugins/rich/generatorlive.js` |
| `.geodashlive` | Fitur geodashlive | `plugins/rich/geodashlive.js` |
| `.grupx` | Fitur grupx | `plugins/rich/grupx.js` |
| `.isekailive` | Fitur isekailive | `plugins/rich/isekailive.js` |
| `.konverterlive` | Fitur konverterlive | `plugins/rich/konverterlive.js` |
| `.livemenu` | Fitur livemenu | `plugins/rich/livemenu.js` |
| `.mbim` | Fitur mbim | `plugins/rich/mbim.js` |
| `.memorylive` | Fitur memorylive | `plugins/rich/memorylive.js` |
| `.mineslive` | Fitur mineslive | `plugins/rich/mineslive.js` |
| `.musikbot` | Fitur musikbot | `plugins/rich/musikbot.js` |
| `.paintlive` | Fitur paintlive | `plugins/rich/paintlive.js` |
| `.pianolive` | Fitur pianolive | `plugins/rich/pianolive.js` |
| `.pingx` | Fitur pingx | `plugins/rich/pingx.js` |
| `.pinlive` | Fitur pinlive | `plugins/rich/pinlive.js` |
| `.plane` | Fitur plane | `plugins/rich/plane.js` |
| `.pomolive` | Fitur pomolive | `plugins/rich/pomolive.js` |
| `.profilx` | Fitur profilx | `plugins/rich/profilx.js` |
| `.rodalive` | Fitur rodalive | `plugins/rich/rodalive.js` |
| `.spotifylive` | Cari & putar lagu Spotify langsung di kartu WhatsApp | `plugins/rich/spotifylive.js` |
| `.spotlive` | Cari & putar lagu Spotify langsung di kartu WhatsApp | `plugins/rich/spotifylive.js` |
| `.statusx` | Fitur statusx | `plugins/rich/statusx.js` |
| `.strukx` | Fitur strukx | `plugins/rich/strukx.js` |
| `.tetrislive` | Fitur tetrislive | `plugins/rich/tetrislive.js` |
| `.tiktoklive` | Cari & tonton video TikTok langsung di kartu WhatsApp | `plugins/rich/ttlive.js` |
| `.tokox` | Fitur tokox | `plugins/rich/tokox.js` |
| `.toolslive` | Fitur toolslive | `plugins/rich/toolslive.js` |
| `.topx` | Fitur topx | `plugins/rich/topx.js` |
| `.ttchtml` | Fitur ttchtml | `plugins/rich/ttchtml.js` |
| `.ttlive` | Cari & tonton video TikTok langsung di kartu WhatsApp | `plugins/rich/ttlive.js` |
| `.typinglive` | Fitur typinglive | `plugins/rich/typinglive.js` |
| `.wordlelive` | Fitur wordlelive | `plugins/rich/wordlelive.js` |
| `.ytlive` | Cari & putar video/lagu YouTube langsung di kartu WhatsApp | `plugins/rich/ytlive.js` |

### premium — 41 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.age-detect` | Deteksi perkiraan usia dari foto | `plugins/premium/age-detection.js` |
| `.age-detection` | Deteksi perkiraan usia dari foto | `plugins/premium/age-detection.js` |
| `.aiki` | Kirim gambar random kasedaiki | `plugins/premium/kasedaiki.js` |
| `.alight` | Fitur alight | `plugins/premium/alight.js` |
| `.alightmotionprem` | Fitur amprem2 (dari vanXone-pack) | `plugins/premium/am-prem2.js` |
| `.amdrive` | Fitur alight | `plugins/premium/alight.js` |
| `.amfind2` | Fitur amfind <link tiktok> | `plugins/premium/amfinder2.js` |
| `.amfinder` | Fitur amfinder <link video> | `plugins/premium/amfinder.js` |
| `.amlink` | Fitur alight | `plugins/premium/alight.js` |
| `.amprem2` | Fitur amprem2 (dari vanXone-pack) | `plugins/premium/am-prem2.js` |
| `.ampremverify2` | Fitur amprem2 (dari vanXone-pack) | `plugins/premium/am-prem2.js` |
| `.ampreset` | Fitur alight | `plugins/premium/alight.js` |
| `.ampverify` | Fitur amprem2 (dari vanXone-pack) | `plugins/premium/am-prem2.js` |
| `.amtiktok` | Fitur alight | `plugins/premium/alight.js` |
| `.anu` | Imported from × - vanXone </> V4.6 | `plugins/premium/ewe.js` |
| `.bataljadibot` | Batalkan proses jadibot yang sedang dimulai | `plugins/premium/bataljadibot.js` |
| `.batalkan` | Fitur batalkan | `plugins/premium/amprem.js` |
| `.canceljadibot` | Batalkan proses jadibot yang sedang dimulai | `plugins/premium/bataljadibot.js` |
| `.caripreset` | Fitur amfind <link tiktok> | `plugins/premium/amfinder2.js` |
| `.cekswgc` | Fitur cekswgc (dari vanXone-pack) | `plugins/premium/cekswgc.js` |
| `.detectage` | Deteksi perkiraan usia dari foto | `plugins/premium/age-detection.js` |
| `.endjadibot` | Hentikan jadibot kamu | `plugins/premium/stopjadibot.js` |
| `.ewe` | Imported from × - vanXone </> V4.6 | `plugins/premium/ewe.js` |
| `.ewepaksa` | Imported from × - vanXone </> V4.6 | `plugins/premium/ewepaksa.js` |
| `.fstik` | Imported from × - vanXone </> V4.6 | `plugins/premium/fstik.js` |
| `.getcontact` | Fitur gc login <nomor> | `plugins/premium/getcontact.js` |
| `.gpt2image` | Image-to-image memakai GPT2Image | `plugins/premium/gpt2image.js` |
| `.gptimg2img` | Image-to-image memakai GPT2Image | `plugins/premium/gpt2image.js` |
| `.image2image` | Image-to-image memakai GPT2Image | `plugins/premium/gpt2image.js` |
| `.jadibot` | Jadikan nomor kamu sebagai bot sementara | `plugins/premium/jadibot.js` |
| `.jadibotcode` | Fitur jadibotcode | `plugins/premium/jadibot-x.js` |
| `.jadibotqr` | Fitur jadibotcode | `plugins/premium/jadibot-x.js` |
| `.jbot` | Jadikan nomor kamu sebagai bot sementara | `plugins/premium/jadibot.js` |
| `.kasedai` | Kirim gambar random kasedaiki | `plugins/premium/kasedaiki.js` |
| `.kasedaiki` | Kirim gambar random kasedaiki | `plugins/premium/kasedaiki.js` |
| `.nanobananapro` | Edit gambar dengan Nano Banana Pro dari source CANTARELLA | `plugins/premium/nanobananapro.js` |
| `.nanopro` | Edit gambar dengan Nano Banana Pro dari source CANTARELLA | `plugins/premium/nanobananapro.js` |
| `.netflixgen` | Netflix token vip by × - vanXone </> | `plugins/premium/nf-gen.js` |
| `.netflixprem` | Netflix premium token generator | `plugins/premium/netflixprem.js` |
| `.netflixpremium` | Netflix premium token generator | `plugins/premium/netflixprem.js` |
| `.nf-gen` | Netflix token vip by × - vanXone </> | `plugins/premium/nf-gen.js` |
| `.nfgen` | Netflix token vip by × - vanXone </> | `plugins/premium/nf-gen.js` |
| `.nfprem` | Netflix premium token generator | `plugins/premium/netflixprem.js` |
| `.numbgen` | Imported from × - vanXone </> V4.6 | `plugins/premium/numbgen.js` |
| `.perkosa` | Imported from × - vanXone </> V4.6 | `plugins/premium/ewepaksa.js` |
| `.pkbeli` | Fitur pkbeli <id> <qty> | `plugins/premium/pkbeli.js` |
| `.pkdepcancel` | Fitur pkdepcancel | `plugins/premium/pkdepcancel.js` |
| `.pkdeposit` | Fitur pkdeposit <nominal> | `plugins/premium/pkdeposit.js` |
| `.pkdepstatus` | Fitur pkdepstatus | `plugins/premium/pkdepstatus.js` |
| `.pkdetail` | Fitur pkdetail <id> | `plugins/premium/pkdetail.js` |
| `.pkorder` | Fitur pkorder <id> <qty> <ref> | `plugins/premium/pkorder.js` |
| `.pkproduk` | Fitur pkproduk | `plugins/premium/pkproduk.js` |
| `.pkprofil` | Fitur pkprofil | `plugins/premium/pkprofil.js` |
| `.pkriwayat` | Fitur pkriwayat | `plugins/premium/pkriwayat.js` |
| `.pkstatus` | Fitur pkstatus <invoice> | `plugins/premium/pkstatus.js` |
| `.pkstok` | Fitur pkstok <id> | `plugins/premium/pkstok.js` |
| `.premku` | Fitur premku | `plugins/premium/premku.js` |
| `.rentbot` | Jadikan nomor kamu sebagai bot sementara | `plugins/premium/jadibot.js` |
| `.ringkasyt` | Ringkasan video YouTube dengan AI | `plugins/premium/ytsummarize.js` |
| `.sms` | Fitur sms (dari vanXone-pack) | `plugins/premium/zelapi-nokos.js` |
| `.stickerinfo` | Imported from × - vanXone </> V4.6 | `plugins/premium/fstik.js` |
| `.stopjadibot` | Hentikan jadibot kamu | `plugins/premium/stopjadibot.js` |
| `.stopjadibotstart` | Batalkan proses jadibot yang sedang dimulai | `plugins/premium/bataljadibot.js` |
| `.stopjbot` | Hentikan jadibot kamu | `plugins/premium/stopjadibot.js` |
| `.summarizeyt` | Ringkasan video YouTube dengan AI | `plugins/premium/ytsummarize.js` |
| `.swhd2` | Convert document/URL to image/video (HD, Anti-Buffering & Heavy File Support) | `plugins/premium/swhdv2.js` |
| `.swhd3` | Convert document to image/video (Ultra Fast & Zero Buffering) | `plugins/premium/swhdv3.js` |
| `.swhd4` | Convert document/URL to image/video (HD, Heavy File Support, Ultra Fast & Zero Buffering) | `plugins/premium/swhdv4.js` |
| `.swhdv2` | Convert document/URL to image/video (HD, Anti-Buffering & Heavy File Support) | `plugins/premium/swhdv2.js` |
| `.swhdv3` | Convert document to image/video (Ultra Fast & Zero Buffering) | `plugins/premium/swhdv3.js` |
| `.swhdv4` | Convert document/URL to image/video (HD, Heavy File Support, Ultra Fast & Zero Buffering) | `plugins/premium/swhdv4.js` |
| `.talkingphoto` | Mengubah foto menjadi talking photo/video | `plugins/premium/talkingphoto.js` |
| `.talkphoto` | Mengubah foto menjadi talking photo/video | `plugins/premium/talkingphoto.js` |
| `.trial` | Fitur trial | `plugins/premium/trial.js` |
| `.viupremium` | Fitur viuprem [device_id] | `plugins/premium/viuprem.js` |
| `.ytsummarize` | Ringkasan video YouTube dengan AI | `plugins/premium/ytsummarize.js` |
| `.ytsummary` | Ringkasan video YouTube dengan AI | `plugins/premium/ytsummarize.js` |

### broadcast — 32 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.autojasabroadcast` | Jadwalkan JPM otomatis dengan interval dan media | `plugins/broadcast/autojpm.js` |
| `.autojaserm` | Jadwalkan JPM otomatis dengan interval dan media | `plugins/broadcast/autojpm.js` |
| `.autojasher` | Jadwalkan JPM otomatis dengan interval dan media | `plugins/broadcast/autojpm.js` |
| `.autojpm` | Jadwalkan JPM otomatis dengan interval dan media | `plugins/broadcast/autojpm.js` |
| `.autojpmbl` | Blacklist grup dari Auto JPM | `plugins/broadcast/blautojpm.js` |
| `.autojpmtag` | Fitur autojpmtag | `plugins/broadcast/autojpmtag.js` |
| `.autoswgc` | Fitur autoswgc | `plugins/broadcast/autoswgc.js` |
| `.autovcf_off` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.autovcf_on` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.blacklistautojpm` | Blacklist grup dari Auto JPM | `plugins/broadcast/blautojpm.js` |
| `.blacklistjpm` | Blacklist grup dari JPM dengan interactive buttons | `plugins/broadcast/blacklistjpm.js` |
| `.blautojpm` | Blacklist grup dari Auto JPM | `plugins/broadcast/blautojpm.js` |
| `.bljpm` | Blacklist grup dari JPM dengan interactive buttons | `plugins/broadcast/blacklistjpm.js` |
| `.broadcastupdate` | Kirim update/changelog ke semua grup | `plugins/broadcast/jpmupdate.js` |
| `.delayjpm` | Atur jeda antar kirim JPM ke grup | `plugins/broadcast/setdelayjpm.js` |
| `.jaser` | Kirim pesan ke semua grup (JPM) | `plugins/broadcast/jpm.js` |
| `.jaser2` | JPM basic tanpa externalAdReply, support reply pesan | `plugins/broadcast/jpmbasic.js` |
| `.jaseralbum` | Kirim album (multi foto/video) ke semua grup | `plugins/broadcast/jpmalbum.js` |
| `.jasher` | Kirim pesan ke semua grup (JPM) | `plugins/broadcast/jpm.js` |
| `.jeda` | Fitur jeda | `plugins/broadcast/setjeda.js` |
| `.jedajpm` | Atur jeda antar kirim JPM ke grup | `plugins/broadcast/setdelayjpm.js` |
| `.jpm` | Kirim pesan ke semua grup (JPM) | `plugins/broadcast/jpm.js` |
| `.jpmab` | Kirim album (multi foto/video) ke semua grup | `plugins/broadcast/jpmalbum.js` |
| `.jpmalbum` | Kirim album (multi foto/video) ke semua grup | `plugins/broadcast/jpmalbum.js` |
| `.jpmb` | JPM basic tanpa externalAdReply, support reply pesan | `plugins/broadcast/jpmbasic.js` |
| `.jpmbasic` | JPM basic tanpa externalAdReply, support reply pesan | `plugins/broadcast/jpmbasic.js` |
| `.jpmbl` | Blacklist grup dari JPM dengan interactive buttons | `plugins/broadcast/blacklistjpm.js` |
| `.jpmblacklist` | Blacklist grup dari JPM dengan interactive buttons | `plugins/broadcast/blacklistjpm.js` |
| `.jpmch` | Kirim pesan ke semua channel WhatsApp | `plugins/broadcast/jpmch.js` |
| `.jpmchannel` | Kirim pesan ke semua channel WhatsApp | `plugins/broadcast/jpmch.js` |
| `.jpmhidetag` | Kirim pesan ke semua grup dengan hidetag | `plugins/broadcast/jpmht.js` |
| `.jpmht` | Kirim pesan ke semua grup dengan hidetag | `plugins/broadcast/jpmht.js` |
| `.jpmpilih` | Fitur jpmpilih | `plugins/broadcast/jpmpilih.js` |
| `.jpmstatus` | Fitur jpmstatus | `plugins/broadcast/jpmstatus.js` |
| `.jpmtag` | Fitur jpmtag | `plugins/broadcast/jpmtag.js` |
| `.jpmupdate` | Kirim update/changelog ke semua grup | `plugins/broadcast/jpmupdate.js` |
| `.kelolapush` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.kodeunik_off` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.kodeunik_on` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.listblacklistjpm` | Blacklist grup dari JPM dengan interactive buttons | `plugins/broadcast/blacklistjpm.js` |
| `.listblautojpm` | Blacklist grup dari Auto JPM | `plugins/broadcast/blautojpm.js` |
| `.push` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.push2` | Push pesan dengan nama kontak ke semua member grup | `plugins/broadcast/pushkontak2.js` |
| `.pushkontak` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.pushkontak2` | Push pesan dengan nama kontak ke semua member grup | `plugins/broadcast/pushkontak2.js` |
| `.pushkontak_start` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.puskontak` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.puskontak2` | Push pesan dengan nama kontak ke semua member grup | `plugins/broadcast/pushkontak2.js` |
| `.save` | Fitur savenomor | `plugins/broadcast/savenomor.js` |
| `.savecontact` | Fitur savecontact | `plugins/broadcast/savekontak.js` |
| `.savenomor` | Fitur savenomor | `plugins/broadcast/savenomor.js` |
| `.setdelayautoswgc` | Fitur setdelayautoswgc | `plugins/broadcast/setdelayautoswgc.js` |
| `.setdelayjpm` | Atur jeda antar kirim JPM ke grup | `plugins/broadcast/setdelayjpm.js` |
| `.setdelayjpmtag` | Fitur setdelayjpmtag | `plugins/broadcast/setdelayjpmtag.js` |
| `.setdelaypushkontak` | Fitur setdelaypushkontak | `plugins/broadcast/setdelaypushkontak.js` |
| `.setdelayswgc` | Fitur setdelayswgc | `plugins/broadcast/setdelayswgc.js` |
| `.setjedajpm` | Atur jeda antar kirim JPM ke grup | `plugins/broadcast/setdelayjpm.js` |
| `.setjedapush` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.shareupdate` | Kirim update/changelog ke semua grup | `plugins/broadcast/jpmupdate.js` |
| `.simpannomor` | Fitur savenomor | `plugins/broadcast/savenomor.js` |
| `.skipadmin_off` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.skipadmin_on` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.stopautojpm` | Fitur stopautojpm | `plugins/broadcast/stopautojpm.js` |
| `.stopautojpmtag` | Fitur stopautojpmtag | `plugins/broadcast/stopautojpmtag.js` |
| `.stopautoswgc` | Fitur stopautoswgc | `plugins/broadcast/stopautoswgc.js` |
| `.stopjaser` | Hentikan proses JPM | `plugins/broadcast/stopjpm.js` |
| `.stopjasher` | Hentikan proses JPM | `plugins/broadcast/stopjpm.js` |
| `.stopjpm` | Hentikan proses JPM | `plugins/broadcast/stopjpm.js` |
| `.stopjpmb` | Menghentikan JPM Basic yang sedang berjalan | `plugins/broadcast/stopjpmbasic.js` |
| `.stopjpmbasic` | Menghentikan JPM Basic yang sedang berjalan | `plugins/broadcast/stopjpmbasic.js` |
| `.stoppus` | Fitur stoppushkontak | `plugins/broadcast/stoppush.js` |
| `.stoppush` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.stoppushkontak` | Fitur stoppushkontak | `plugins/broadcast/stoppush.js` |
| `.stopswgc` | Fitur stopswgc | `plugins/broadcast/stopswgc.js` |
| `.swgcall` | Fitur swgcall | `plugins/broadcast/swgcall.js` |
| `.updatejpm` | Kirim update/changelog ke semua grup | `plugins/broadcast/jpmupdate.js` |
| `.vcftarget_group` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |
| `.vcftarget_private` | Push pesan ke semua member grup + auto simpan kontak VCF | `plugins/broadcast/pushkontak.js` |

### panel — 32 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.2` | Fitur listusr | `plugins/panel/panelmanage.js` |
| `.addceov1` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addceov2` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addceov3` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addceov4` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addceov5` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.adddomain` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.addgcsellerv1` | Daftarkan grup sebagai GC Seller panel (akses command create server) | `plugins/panel/gcseller.js` |
| `.addgcsellerv2` | Daftarkan grup sebagai GC Seller panel (akses command create server) | `plugins/panel/gcseller.js` |
| `.addgcsellerv3` | Daftarkan grup sebagai GC Seller panel (akses command create server) | `plugins/panel/gcseller.js` |
| `.addgcsellerv4` | Daftarkan grup sebagai GC Seller panel (akses command create server) | `plugins/panel/gcseller.js` |
| `.addgcsellerv5` | Daftarkan grup sebagai GC Seller panel (akses command create server) | `plugins/panel/gcseller.js` |
| `.addownerv1` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addownerv2` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addownerv3` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addownerv4` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addownerv5` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addreseller` | Kelola seller/reseller panel | `plugins/panel/addseller.js` |
| `.addresellerv1` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addresellerv2` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addresellerv3` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addresellerv4` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addresellerv5` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.addseller` | Kelola seller/reseller panel | `plugins/panel/addseller.js` |
| `.addsub` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.adminsv1` | List semua admin panel (v1-v5) | `plugins/panel/listadmin.js` |
| `.adminsv2` | List semua admin panel (v1-v5) | `plugins/panel/listadmin.js` |
| `.adminsv3` | List semua admin panel (v1-v5) | `plugins/panel/listadmin.js` |
| `.adminsv4` | List semua admin panel (v1-v5) | `plugins/panel/listadmin.js` |
| `.adminsv5` | List semua admin panel (v1-v5) | `plugins/panel/listadmin.js` |
| `.autodel` | Auto hapus server Pterodactyl yang tidak aktif selama 1 hari | `plugins/panel/autodelete.js` |
| `.autodelete` | Auto hapus server Pterodactyl yang tidak aktif selama 1 hari | `plugins/panel/autodelete.js` |
| `.bayar` | Fitur belipanel | `plugins/panel/belipanel.js` |
| `.belipanel` | Fitur belipanel | `plugins/panel/belipanel.js` |
| `.cadminv1` | Buat admin panel baru (v1-v5) | `plugins/panel/cadmin.js` |
| `.cadminv2` | Buat admin panel baru (v1-v5) | `plugins/panel/cadmin.js` |
| `.cadminv3` | Buat admin panel baru (v1-v5) | `plugins/panel/cadmin.js` |
| `.cadminv4` | Buat admin panel baru (v1-v5) | `plugins/panel/cadmin.js` |
| `.cadminv5` | Buat admin panel baru (v1-v5) | `plugins/panel/cadmin.js` |
| `.cekdomain` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.cekjeda` | Cek status jeda panel create | `plugins/panel/cekjeda.js` |
| `.cekrenew` | Fitur belipanel | `plugins/panel/belipanel.js` |
| `.cekserver` | Fitur belipanel | `plugins/panel/belipanel.js` |
| `.checkinactive` | Auto hapus server Pterodactyl yang tidak aktif selama 1 hari | `plugins/panel/autodelete.js` |
| `.cpanel` | Menu panel pterodactyl (v1-v5) | `plugins/panel/cpanel.js` |
| `.createadminv1` | Buat admin panel baru (v1-v5) | `plugins/panel/cadmin.js` |
| `.createadminv2` | Buat admin panel baru (v1-v5) | `plugins/panel/cadmin.js` |
| `.createadminv3` | Buat admin panel baru (v1-v5) | `plugins/panel/cadmin.js` |
| `.createadminv4` | Buat admin panel baru (v1-v5) | `plugins/panel/cadmin.js` |
| `.createadminv5` | Buat admin panel baru (v1-v5) | `plugins/panel/cadmin.js` |
| `.createvps` | Fitur createvps | `plugins/panel/createvps.js` |
| `.deladminv1` | Hapus admin panel (v1-v5) | `plugins/panel/deladmin.js` |
| `.deladminv2` | Hapus admin panel (v1-v5) | `plugins/panel/deladmin.js` |
| `.deladminv3` | Hapus admin panel (v1-v5) | `plugins/panel/deladmin.js` |
| `.deladminv4` | Hapus admin panel (v1-v5) | `plugins/panel/deladmin.js` |
| `.deladminv5` | Hapus admin panel (v1-v5) | `plugins/panel/deladmin.js` |
| `.delceov1` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delceov2` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delceov3` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delceov4` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delceov5` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.deldomain` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.delownerv1` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delownerv2` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delownerv3` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delownerv4` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delownerv5` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delreseller` | Kelola seller/reseller panel | `plugins/panel/addseller.js` |
| `.delresellerv1` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delresellerv2` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delresellerv3` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delresellerv4` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delresellerv5` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.delseller` | Kelola seller/reseller panel | `plugins/panel/addseller.js` |
| `.delserverv1` | Hapus server dari panel (v1-v5) | `plugins/panel/delserver.js` |
| `.delserverv2` | Hapus server dari panel (v1-v5) | `plugins/panel/delserver.js` |
| `.delserverv3` | Hapus server dari panel (v1-v5) | `plugins/panel/delserver.js` |
| `.delserverv4` | Hapus server dari panel (v1-v5) | `plugins/panel/delserver.js` |
| `.delserverv5` | Hapus server dari panel (v1-v5) | `plugins/panel/delserver.js` |
| `.delvercel` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.deployvercel` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.detail` | Fitur belipanel | `plugins/panel/belipanel.js` |
| `.envvercel` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.gantidomain` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.garansi` | Fitur belipanel | `plugins/panel/belipanel.js` |
| `.hapusadminv1` | Hapus admin panel (v1-v5) | `plugins/panel/deladmin.js` |
| `.hapusadminv2` | Hapus admin panel (v1-v5) | `plugins/panel/deladmin.js` |
| `.hapusadminv3` | Hapus admin panel (v1-v5) | `plugins/panel/deladmin.js` |
| `.hapusadminv4` | Hapus admin panel (v1-v5) | `plugins/panel/deladmin.js` |
| `.hapusadminv5` | Hapus admin panel (v1-v5) | `plugins/panel/deladmin.js` |
| `.hapusserverv1` | Hapus server dari panel (v1-v5) | `plugins/panel/delserver.js` |
| `.hapusserverv2` | Hapus server dari panel (v1-v5) | `plugins/panel/delserver.js` |
| `.hapusserverv3` | Hapus server dari panel (v1-v5) | `plugins/panel/delserver.js` |
| `.hapusserverv4` | Hapus server dari panel (v1-v5) | `plugins/panel/delserver.js` |
| `.hapusserverv5` | Hapus server dari panel (v1-v5) | `plugins/panel/delserver.js` |
| `.hapustema` | Uninstall tema Pterodactyl via SSH | `plugins/panel/uninstalltema.js` |
| `.installtemabilling` | Install tema Billing untuk panel Pterodactyl via SSH | `plugins/panel/installtemabilling.js` |
| `.installtemaenigma` | Install tema Enigma untuk panel Pterodactyl via SSH | `plugins/panel/installtemaenigma.js` |
| `.installtemanebula` | Install tema Nebula (AtasBawahCantik) untuk panel Pterodactyl via SSH | `plugins/panel/installtemanebula.js` |
| `.installtemastellar` | Install tema Stellar untuk panel Pterodactyl via SSH | `plugins/panel/installtemastellar.js` |
| `.installthemabilling` | Install tema Billing untuk panel Pterodactyl via SSH | `plugins/panel/installtemabilling.js` |
| `.installthemaenigma` | Install tema Enigma untuk panel Pterodactyl via SSH | `plugins/panel/installtemaenigma.js` |
| `.installthemanebula` | Install tema Nebula (AtasBawahCantik) untuk panel Pterodactyl via SSH | `plugins/panel/installtemanebula.js` |
| `.installthemastellar` | Install tema Stellar untuk panel Pterodactyl via SSH | `plugins/panel/installtemastellar.js` |
| `.jedacreate` | Set jeda waktu untuk semua panel create command | `plugins/panel/jedacreate.js` |
| `.jedapanel` | Set jeda waktu untuk semua panel create command | `plugins/panel/jedacreate.js` |
| `.jedastatus` | Cek status jeda panel create | `plugins/panel/cekjeda.js` |
| `.kpanel` | Fitur vanxonepanel | `plugins/panel/vanxonepanel.js` |
| `.listadminv1` | List semua admin panel (v1-v5) | `plugins/panel/listadmin.js` |
| `.listadminv2` | List semua admin panel (v1-v5) | `plugins/panel/listadmin.js` |
| `.listadminv3` | List semua admin panel (v1-v5) | `plugins/panel/listadmin.js` |
| `.listadminv4` | List semua admin panel (v1-v5) | `plugins/panel/listadmin.js` |
| `.listadminv5` | List semua admin panel (v1-v5) | `plugins/panel/listadmin.js` |
| `.listceov1` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listceov2` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listceov3` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listceov4` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listceov5` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listdomain` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.listownerv1` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listownerv2` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listownerv3` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listownerv4` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listownerv5` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listpanelv1` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.listpanelv2` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.listpanelv3` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.listpanelv4` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.listpanelv5` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.listreseller` | Kelola seller/reseller panel | `plugins/panel/addseller.js` |
| `.listresellerv1` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listresellerv2` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listresellerv3` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listresellerv4` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listresellerv5` | Kelola owner/ceo/reseller per server | `plugins/panel/rolemanager.js` |
| `.listseller` | Kelola seller/reseller panel | `plugins/panel/addseller.js` |
| `.listserverv1` | List semua server di panel (v1-v5) | `plugins/panel/listserver.js` |
| `.listserverv2` | List semua server di panel (v1-v5) | `plugins/panel/listserver.js` |
| `.listserverv3` | List semua server di panel (v1-v5) | `plugins/panel/listserver.js` |
| `.listserverv4` | List semua server di panel (v1-v5) | `plugins/panel/listserver.js` |
| `.listserverv5` | List semua server di panel (v1-v5) | `plugins/panel/listserver.js` |
| `.listuserv1` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.listuserv2` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.listuserv3` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.listuserv4` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.listuserv5` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.listvercel` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.menupanel` | Menu panel pterodactyl (v1-v5) | `plugins/panel/cpanel.js` |
| `.mypanel` | Lihat panel pterodactyl milik kamu | `plugins/panel/mypanel.js` |
| `.nebulatheme` | Install tema Nebula (AtasBawahCantik) untuk panel Pterodactyl via SSH | `plugins/panel/installtemanebula.js` |
| `.orders` | Fitur belipanel | `plugins/panel/belipanel.js` |
| `.paneljeda` | Set jeda waktu untuk semua panel create command | `plugins/panel/jedacreate.js` |
| `.panelku` | Lihat panel pterodactyl milik kamu | `plugins/panel/mypanel.js` |
| `.panellog` | Fitur panelriwayat | `plugins/panel/panelriwayat.js` |
| `.panelmanage` | Fitur listusr | `plugins/panel/panelmanage.js` |
| `.panelmenu` | Menu panel pterodactyl (v1-v5) | `plugins/panel/cpanel.js` |
| `.panelrekap` | Fitur panelriwayat | `plugins/panel/panelriwayat.js` |
| `.panelriwayat` | Fitur panelriwayat | `plugins/panel/panelriwayat.js` |
| `.panelrole` | Fitur addresellerp | `plugins/panel/panelrole.js` |
| `.panelsell` | Fitur createadmin | `plugins/panel/panelsell.js` |
| `.panelserver` | Fitur panelriwayat | `plugins/panel/panelriwayat.js` |
| `.panelzan` | Fitur panelriwayat | `plugins/panel/panelriwayat.js` |
| `.pesan` | Fitur belipanel | `plugins/panel/belipanel.js` |
| `.ramlist` | Fitur vanxonepanel | `plugins/panel/vanxonepanel.js` |
| `.redeployvercel` | Fitur vercel deployvercel <nama> | `plugins/panel/vercel.js` |
| `.removetema` | Uninstall tema Pterodactyl via SSH | `plugins/panel/uninstalltema.js` |
| `.renew` | Fitur belipanel | `plugins/panel/belipanel.js` |
| `.resetgcsellerv1` | Daftarkan grup sebagai GC Seller panel (akses command create server) | `plugins/panel/gcseller.js` |
| `.resetgcsellerv2` | Daftarkan grup sebagai GC Seller panel (akses command create server) | `plugins/panel/gcseller.js` |
| `.resetgcsellerv3` | Daftarkan grup sebagai GC Seller panel (akses command create server) | `plugins/panel/gcseller.js` |
| `.resetgcsellerv4` | Daftarkan grup sebagai GC Seller panel (akses command create server) | `plugins/panel/gcseller.js` |
| `.resetgcsellerv5` | Daftarkan grup sebagai GC Seller panel (akses command create server) | `plugins/panel/gcseller.js` |
| `.serverinfov1` | Info detail server (v1-v5) | `plugins/panel/serverinfo.js` |
| `.serverinfov2` | Info detail server (v1-v5) | `plugins/panel/serverinfo.js` |
| `.serverinfov3` | Info detail server (v1-v5) | `plugins/panel/serverinfo.js` |
| `.serverinfov4` | Info detail server (v1-v5) | `plugins/panel/serverinfo.js` |
| `.serverinfov5` | Info detail server (v1-v5) | `plugins/panel/serverinfo.js` |
| `.serversv1` | List semua server di panel (v1-v5) | `plugins/panel/listserver.js` |
| `.serversv2` | List semua server di panel (v1-v5) | `plugins/panel/listserver.js` |
| `.serversv3` | List semua server di panel (v1-v5) | `plugins/panel/listserver.js` |
| `.serversv4` | List semua server di panel (v1-v5) | `plugins/panel/listserver.js` |
| `.serversv5` | List semua server di panel (v1-v5) | `plugins/panel/listserver.js` |
| `.setdo` | Fitur setdo <token> | `plugins/panel/setdo.js` |
| `.setjeda` | Set jeda waktu untuk semua panel create command | `plugins/panel/jedacreate.js` |
| `.setpanel` | Fitur setpanel <domain> <plta> [pltc] | `plugins/panel/setpanel.js` |
| `.setvercel` | Fitur setvercel <token> [teamId] | `plugins/panel/setvercel.js` |
| `.sinfov1` | Info detail server (v1-v5) | `plugins/panel/serverinfo.js` |
| `.sinfov2` | Info detail server (v1-v5) | `plugins/panel/serverinfo.js` |
| `.sinfov3` | Info detail server (v1-v5) | `plugins/panel/serverinfo.js` |
| `.sinfov4` | Info detail server (v1-v5) | `plugins/panel/serverinfo.js` |
| `.sinfov5` | Info detail server (v1-v5) | `plugins/panel/serverinfo.js` |
| `.srv2` | Fitur createadmin | `plugins/panel/panelsell.js` |
| `.statusjeda` | Cek status jeda panel create | `plugins/panel/cekjeda.js` |
| `.temabilling` | Install tema Billing untuk panel Pterodactyl via SSH | `plugins/panel/installtemabilling.js` |
| `.temaenigma` | Install tema Enigma untuk panel Pterodactyl via SSH | `plugins/panel/installtemaenigma.js` |
| `.temanebula` | Install tema Nebula (AtasBawahCantik) untuk panel Pterodactyl via SSH | `plugins/panel/installtemanebula.js` |
| `.temastellar` | Install tema Stellar untuk panel Pterodactyl via SSH | `plugins/panel/installtemastellar.js` |
| `.uinstalltema` | Uninstall tema Pterodactyl via SSH | `plugins/panel/uninstalltema.js` |
| `.uninstalltema` | Uninstall tema Pterodactyl via SSH | `plugins/panel/uninstalltema.js` |
| `.usersv1` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.usersv2` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.usersv3` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.usersv4` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.usersv5` | List semua user di panel (v1-v5) | `plugins/panel/listuser.js` |
| `.vanxonepanel` | Fitur vanxonepanel | `plugins/panel/vanxonepanel.js` |
| `.voucher` | Fitur belipanel | `plugins/panel/belipanel.js` |
| `.vpskontrol` | Fitur vpskontrol | `plugins/panel/vpskontrol.js` |

### stalker — 32 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.avatarmc` | Generate avatar Minecraft (face/bust/body/head 3D) dari username/gamertag - Java & Bedrock general, via MCCompanion API | `plugins/stalker/mcavatar.js` |
| `.cekkdc` | Mengetahui info profil akun Discord berdasarkan ID | `plugins/stalker/stalkdc.js` |
| `.ceknickml` | Mengetahui nama/nickname akun Mobile Legends berdasarkan ID dan Server. | `plugins/stalker/o-stalkml.js` |
| `.coc` | Lihat stats player Clash of Clans | `plugins/stalker/stalkcoc.js` |
| `.cocstalk` | Lihat stats player Clash of Clans | `plugins/stalker/stalkcoc.js` |
| `.communitystalk` | Stalk info detail Community Post YouTube (tanpa download) | `plugins/stalker/ytpoststalk.js` |
| `.countrystalk` | Mencari informasi detail tentang suatu negara | `plugins/stalker/countrystalk.js` |
| `.daftartiktok` | Mendaftarkan username TikTok ke database user | `plugins/stalker/daftartt.js` |
| `.daftartt` | Mendaftarkan username TikTok ke database user | `plugins/stalker/daftartt.js` |
| `.dailygd` | Cek level Daily/Weekly Geometry Dash hari ini | `plugins/stalker/gddaily.js` |
| `.dcstalk` | Stalk akun Discord berdasarkan User ID | `plugins/stalker/discordstalk.js` |
| `.detailgd` | Lihat detail lengkap sebuah level Geometry Dash | `plugins/stalker/levelgd.js` |
| `.discordstalk` | Stalk akun Discord berdasarkan User ID | `plugins/stalker/discordstalk.js` |
| `.dsstalk` | Stalk akun Discord berdasarkan User ID | `plugins/stalker/discordstalk.js` |
| `.ff` | Melihat informasi lengkap akun Free Fire berdasarkan ID. | `plugins/stalker/ffstalk.js` |
| `.ffstalk` | Melihat informasi lengkap akun Free Fire berdasarkan ID. | `plugins/stalker/ffstalk.js` |
| `.ffstalk2` | Stalk ID Free Fire dengan kartu profil, karakter, dan pet - versi 2 | `plugins/stalker/ffstalk2.js` |
| `.freefireid` | Melihat informasi lengkap akun Free Fire berdasarkan ID. | `plugins/stalker/ffstalk.js` |
| `.freefireid2` | Stalk ID Free Fire dengan kartu profil, karakter, dan pet - versi 2 | `plugins/stalker/ffstalk2.js` |
| `.freefirestalk2` | Stalk ID Free Fire dengan kartu profil, karakter, dan pet - versi 2 | `plugins/stalker/ffstalk2.js` |
| `.gddaily` | Cek level Daily/Weekly Geometry Dash hari ini | `plugins/stalker/gddaily.js` |
| `.gdevent` | Cek level Daily/Weekly Geometry Dash hari ini | `plugins/stalker/gddaily.js` |
| `.gdlevel` | Lihat detail lengkap sebuah level Geometry Dash | `plugins/stalker/levelgd.js` |
| `.gdprofile` | Stalk profil player Geometry Dash | `plugins/stalker/stalkgd.js` |
| `.gdstalk` | Stalk profil player Geometry Dash | `plugins/stalker/stalkgd.js` |
| `.gdweekly` | Cek level Daily/Weekly Geometry Dash hari ini | `plugins/stalker/gddaily.js` |
| `.genshin` | Melihat informasi akun Genshin Impact berdasarkan UID. | `plugins/stalker/genshinstalk.js` |
| `.genshinstalk` | Melihat informasi akun Genshin Impact berdasarkan UID. | `plugins/stalker/genshinstalk.js` |
| `.gi` | Melihat informasi akun Genshin Impact berdasarkan UID. | `plugins/stalker/genshinstalk.js` |
| `.igstalk` | Fitur igstalk | `plugins/stalker/igstalk.js` |
| `.igstalk2` | Stalk profil Instagram dengan kartu profil (centang verified) dan foto story - versi 2 | `plugins/stalker/igstalk2.js` |
| `.infolevel` | Lihat detail lengkap sebuah level Geometry Dash | `plugins/stalker/levelgd.js` |
| `.infonegara` | Mencari informasi detail tentang suatu negara | `plugins/stalker/countrystalk.js` |
| `.instagramstalk2` | Stalk profil Instagram dengan kartu profil (centang verified) dan foto story - versi 2 | `plugins/stalker/igstalk2.js` |
| `.levelgd` | Lihat detail lengkap sebuah level Geometry Dash | `plugins/stalker/levelgd.js` |
| `.mcavatar` | Generate avatar Minecraft (face/bust/body/head 3D) dari username/gamertag - Java & Bedrock general, via MCCompanion API | `plugins/stalker/mcavatar.js` |
| `.mcpfp` | Generate avatar Minecraft (face/bust/body/head 3D) dari username/gamertag - Java & Bedrock general, via MCCompanion API | `plugins/stalker/mcavatar.js` |
| `.mlstalk` | Fitur mlstalk | `plugins/stalker/mlstalk.js` |
| `.nickml` | Mengetahui nama/nickname akun Mobile Legends berdasarkan ID dan Server. | `plugins/stalker/o-stalkml.js` |
| `.npms` | Stalk akun NPM (Node Package Manager) | `plugins/stalker/npmstalk.js` |
| `.npmstalk` | Stalk akun NPM (Node Package Manager) | `plugins/stalker/npmstalk.js` |
| `.pinterestid` | Melihat informasi lengkap akun Pinterest berdasarkan username. | `plugins/stalker/o-pintereststalk.js` |
| `.pintereststalk` | Melihat informasi lengkap akun Pinterest berdasarkan username. | `plugins/stalker/o-pintereststalk.js` |
| `.rbxstalk` | Profil lengkap akun Roblox (username / userId) | `plugins/stalker/robloxstalk.js` |
| `.regtt` | Mendaftarkan username TikTok ke database user | `plugins/stalker/daftartt.js` |
| `.roblox` | Profil lengkap akun Roblox (username / userId) | `plugins/stalker/robloxstalk.js` |
| `.robloxfind` | Search Roblox player by username | `plugins/stalker/o-robloxplayer.js` |
| `.robloxplayer` | Search Roblox player by username | `plugins/stalker/o-robloxplayer.js` |
| `.robloxsearch` | Search Roblox player by username | `plugins/stalker/o-robloxplayer.js` |
| `.robloxstalk` | Profil lengkap akun Roblox (username / userId) | `plugins/stalker/robloxstalk.js` |
| `.searchroblox` | Search Roblox player by username | `plugins/stalker/o-robloxplayer.js` |
| `.stalkcoc` | Lihat stats player Clash of Clans | `plugins/stalker/stalkcoc.js` |
| `.stalkdc` | Stalk akun Discord berdasarkan User ID | `plugins/stalker/discordstalk.js` |
| `.stalkdiscord` | Stalk akun Discord berdasarkan User ID | `plugins/stalker/discordstalk.js` |
| `.stalkff` | Melihat informasi lengkap akun Free Fire berdasarkan ID. | `plugins/stalker/ffstalk.js` |
| `.stalkff2` | Stalk ID Free Fire dengan kartu profil, karakter, dan pet - versi 2 | `plugins/stalker/ffstalk2.js` |
| `.stalkgd` | Stalk profil player Geometry Dash | `plugins/stalker/stalkgd.js` |
| `.stalkgenshin` | Melihat informasi akun Genshin Impact berdasarkan UID. | `plugins/stalker/genshinstalk.js` |
| `.stalkig2` | Stalk profil Instagram dengan kartu profil (centang verified) dan foto story - versi 2 | `plugins/stalker/igstalk2.js` |
| `.stalkinstagram2` | Stalk profil Instagram dengan kartu profil (centang verified) dan foto story - versi 2 | `plugins/stalker/igstalk2.js` |
| `.stalkml` | Mengetahui nama/nickname akun Mobile Legends berdasarkan ID dan Server. | `plugins/stalker/o-stalkml.js` |
| `.stalknegara` | Mencari informasi detail tentang suatu negara | `plugins/stalker/countrystalk.js` |
| `.stalknpm` | Stalk akun NPM (Node Package Manager) | `plugins/stalker/npmstalk.js` |
| `.stalkpin` | Melihat informasi lengkap akun Pinterest berdasarkan username. | `plugins/stalker/o-pintereststalk.js` |
| `.stalkpinterest` | Melihat informasi lengkap akun Pinterest berdasarkan username. | `plugins/stalker/o-pintereststalk.js` |
| `.stalkpost` | Stalk info detail Community Post YouTube (tanpa download) | `plugins/stalker/ytpoststalk.js` |
| `.stalkvideo` | Stalk info detail video YouTube (tanpa download) | `plugins/stalker/ytvidstalk.js` |
| `.stalkwa` | Stalk profile WhatsApp | `plugins/stalker/o-wastalk.js` |
| `.stalkxnxx` | Perintah stalkxnxx | `plugins/stalker/stalk-xnxx.js` |
| `.stalkyt` | Stalk channel YouTube | `plugins/stalker/o-ytstalk.js` |
| `.threadsstalk` | Fitur threadsstalk | `plugins/stalker/threadsstalk.js` |
| `.ttprofile` | Fitur ttprofile <username> | `plugins/stalker/ttprofile.js` |
| `.ttregion` | Fitur ttregion <@username> | `plugins/stalker/ttregion.js` |
| `.videostalk` | Stalk info detail video YouTube (tanpa download) | `plugins/stalker/ytvidstalk.js` |
| `.wastalk` | Stalk profile WhatsApp | `plugins/stalker/o-wastalk.js` |
| `.weeklygd` | Cek level Daily/Weekly Geometry Dash hari ini | `plugins/stalker/gddaily.js` |
| `.whatsappstalk` | Stalk profile WhatsApp | `plugins/stalker/o-wastalk.js` |
| `.xnxxstalk` | Perintah stalkxnxx | `plugins/stalker/stalk-xnxx.js` |
| `.xtstalk` | Fitur xtstalk | `plugins/stalker/xtstalk.js` |
| `.youtubestalk` | Stalk channel YouTube | `plugins/stalker/o-ytstalk.js` |
| `.ytpoststalk` | Stalk info detail Community Post YouTube (tanpa download) | `plugins/stalker/ytpoststalk.js` |
| `.ytstalk` | Stalk channel YouTube | `plugins/stalker/o-ytstalk.js` |
| `.ytvidstalk` | Stalk info detail video YouTube (tanpa download) | `plugins/stalker/ytvidstalk.js` |
| `.ytvstalk` | Stalk info detail video YouTube (tanpa download) | `plugins/stalker/ytvidstalk.js` |

### asupan — 31 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.asupan` | Random video asupan | `plugins/asupan/asupan.js` |
| `.asupanrandom` | Random video asupan | `plugins/asupan/asupan.js` |
| `.asupantiktok` | Video TikTok dari username random atau spesifik | `plugins/asupan/asupantiktok.js` |
| `.blackpink` | Perintah blackpink | `plugins/asupan/blackpink.js` |
| `.bocil` | Video bocil | `plugins/asupan/bocil.js` |
| `.bocilvid` | Video bocil | `plugins/asupan/bocil.js` |
| `.bp` | Perintah blackpink | `plugins/asupan/blackpink.js` |
| `.cecan-china` | Fitur china | `plugins/asupan/china.js` |
| `.cecanchina` | Random gambar cewek cantik China | `plugins/asupan/cecanchina.js` |
| `.cecanindo` | Random gambar cewek cantik Indonesia | `plugins/asupan/cecanindo.js` |
| `.cecanjepang` | Random gambar cewek cantik Jepang | `plugins/asupan/cecanjepang.js` |
| `.cecankorea` | Random gambar cewek cantik Korea | `plugins/asupan/cecankorea.js` |
| `.cecanthai` | Random gambar cewek cantik Thailand | `plugins/asupan/cecanthai.js` |
| `.cecanvietnam` | Random gambar cewek cantik Vietnam | `plugins/asupan/cecanvietnam.js` |
| `.cewekchina` | Random gambar cewek cantik China | `plugins/asupan/cecanchina.js` |
| `.cewekcina` | Random gambar cewek cantik China | `plugins/asupan/cecanchina.js` |
| `.cewekindo` | Random gambar cewek cantik Indonesia | `plugins/asupan/cecanindo.js` |
| `.cewekindonesia` | Random gambar cewek cantik Indonesia | `plugins/asupan/cecanindo.js` |
| `.cewekjepang` | Random gambar cewek cantik Jepang | `plugins/asupan/cecanjepang.js` |
| `.cewekjpn` | Random gambar cewek cantik Jepang | `plugins/asupan/cecanjepang.js` |
| `.cewekkor` | Random gambar cewek cantik Korea | `plugins/asupan/cecankorea.js` |
| `.cewekkorea` | Random gambar cewek cantik Korea | `plugins/asupan/cecankorea.js` |
| `.cewekthai` | Random gambar cewek cantik Thailand | `plugins/asupan/cecanthai.js` |
| `.cewekthailand` | Random gambar cewek cantik Thailand | `plugins/asupan/cecanthai.js` |
| `.ceweku` | Fitur cewerandom | `plugins/asupan/cewerandom.js` |
| `.cewekvietnam` | Random gambar cewek cantik Vietnam | `plugins/asupan/cecanvietnam.js` |
| `.cewekvn` | Random gambar cewek cantik Vietnam | `plugins/asupan/cecanvietnam.js` |
| `.cewerandom` | Fitur cewerandom | `plugins/asupan/cewerandom.js` |
| `.china` | Fitur china | `plugins/asupan/china.js` |
| `.ghea` | Fitur gheayubi | `plugins/asupan/gheayubi.js` |
| `.gheayubi` | Fitur gheayubi | `plugins/asupan/gheayubi.js` |
| `.hijaber` | Perintah hijaber | `plugins/asupan/hijaber.js` |
| `.indonesia` | Perintah indonesia | `plugins/asupan/indonesia.js` |
| `.japan` | Perintah jepang | `plugins/asupan/jepang.js` |
| `.jeni` | Perintah jeni | `plugins/asupan/jeni.js` |
| `.jepang` | Perintah jepang | `plugins/asupan/jepang.js` |
| `.jiso` | Perintah jiso | `plugins/asupan/jiso.js` |
| `.jisoo` | Perintah jiso | `plugins/asupan/jiso.js` |
| `.justinaxie` | Perintah justinaxie | `plugins/asupan/justinaxie.js` |
| `.kayes` | Fitur kayes | `plugins/asupan/kayes.js` |
| `.korea` | Perintah korea | `plugins/asupan/korea.js` |
| `.notnot` | Fitur notnot | `plugins/asupan/notnot.js` |
| `.panrika` | Fitur panrika | `plugins/asupan/panrika.js` |
| `.papayang` | Perintah papayang | `plugins/asupan/papayang.js` |
| `.papdoi` | Perintah papayang | `plugins/asupan/papayang.js` |
| `.rose` | Fitur rose | `plugins/asupan/rose.js` |
| `.ryujin` | Fitur ryujin | `plugins/asupan/ryujin.js` |
| `.santuy` | Video santuy | `plugins/asupan/santuy.js` |
| `.santuyvid` | Video santuy | `plugins/asupan/santuy.js` |
| `.thailand` | Fitur thailand | `plugins/asupan/thailand.js` |
| `.tiktokasupan` | Video TikTok dari username random atau spesifik | `plugins/asupan/asupantiktok.js` |
| `.tiktokgirl` | Fitur tiktokgirl | `plugins/asupan/tiktokgirl.js` |
| `.ttasupan` | Video TikTok dari username random atau spesifik | `plugins/asupan/asupantiktok.js` |
| `.ttgirl` | Fitur tiktokgirl | `plugins/asupan/tiktokgirl.js` |
| `.ukht` | Video ukhty | `plugins/asupan/ukhty.js` |
| `.ukhty` | Video ukhty | `plugins/asupan/ukhty.js` |
| `.vietnam` | Fitur vietnam | `plugins/asupan/vietnam.js` |

### audio — 31 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.apulsator` | Fitur apulsator | `plugins/audio/apulsator.js` |
| `.audio8d` | Fitur audio8d | `plugins/audio/audio8d.js` |
| `.bass` | Fitur bass | `plugins/audio/bass.js` |
| `.blown` | Fitur blown | `plugins/audio/blown.js` |
| `.chorus` | Fitur chorus | `plugins/audio/chorus.js` |
| `.cut` | Fitur cutaudio | `plugins/audio/cut.js` |
| `.deep` | Fitur deep | `plugins/audio/deep.js` |
| `.distortion` | Fitur distortion | `plugins/audio/distortion.js` |
| `.earrape` | Fitur earrape | `plugins/audio/earrape.js` |
| `.echo` | Fitur echo | `plugins/audio/echo.js` |
| `.elontts` | Text to Speech dengan suara Elon Musk | `plugins/audio/ttselon.js` |
| `.eminemtts` | Text to Speech dengan suara Eminem | `plugins/audio/ttseminem.js` |
| `.fast` | Fitur fast | `plugins/audio/fast.js` |
| `.fat` | Fitur fat | `plugins/audio/fat.js` |
| `.flanger` | Fitur flanger | `plugins/audio/flanger.js` |
| `.gokutts` | Text to Speech dengan suara Goku | `plugins/audio/ttsgoku.js` |
| `.hololive` | TTS suara karakter Hololive via RVC Hugging Face | `plugins/audio/holotts.js` |
| `.hololivetts` | TTS suara karakter Hololive via RVC Hugging Face | `plugins/audio/holotts.js` |
| `.holotts` | TTS suara karakter Hololive via RVC Hugging Face | `plugins/audio/holotts.js` |
| `.lagu` | Download & putar audio dari YouTube langsung (tanpa API) | `plugins/audio/playzero.js` |
| `.mickeytts` | Text to Speech dengan suara Mickey Mouse | `plugins/audio/ttsmickey.js` |
| `.nahidatts` | Text to Speech dengan suara Nahida | `plugins/audio/ttsnahida.js` |
| `.nightcore` | Fitur nightcore | `plugins/audio/nightcore.js` |
| `.pitch` | Fitur pitch | `plugins/audio/pitch.js` |
| `.play-zero` | Download & putar audio dari YouTube langsung (tanpa API) | `plugins/audio/playzero.js` |
| `.playzero` | Download & putar audio dari YouTube langsung (tanpa API) | `plugins/audio/playzero.js` |
| `.pz` | Download & putar audio dari YouTube langsung (tanpa API) | `plugins/audio/playzero.js` |
| `.reverb` | Fitur reverb | `plugins/audio/reverb.js` |
| `.reverse` | Fitur reverse | `plugins/audio/reverse.js` |
| `.ringtone` | Imported from × - vanXone </> V4.6 | `plugins/audio/ringtone.js` |
| `.robot` | Fitur robot | `plugins/audio/robot.js` |
| `.slow` | Fitur slow | `plugins/audio/slow.js` |
| `.smooth` | Fitur smooth | `plugins/audio/smooth.js` |
| `.tremolo` | Fitur tremolo | `plugins/audio/tremolo.js` |
| `.ttselon` | Text to Speech dengan suara Elon Musk | `plugins/audio/ttselon.js` |
| `.ttselonmusk` | Text to Speech dengan suara Elon Musk | `plugins/audio/ttselon.js` |
| `.ttseminem` | Text to Speech dengan suara Eminem | `plugins/audio/ttseminem.js` |
| `.ttsgoku` | Text to Speech dengan suara Goku | `plugins/audio/ttsgoku.js` |
| `.ttsmickey` | Text to Speech dengan suara Mickey Mouse | `plugins/audio/ttsmickey.js` |
| `.ttsmickeymouse` | Text to Speech dengan suara Mickey Mouse | `plugins/audio/ttsmickey.js` |
| `.ttsnahida` | Text to Speech dengan suara Nahida | `plugins/audio/ttsnahida.js` |
| `.ttsvoice` | Imported from × - vanXone </> V4.6 | `plugins/audio/ttsai.js` |
| `.tupai` | Fitur tupai | `plugins/audio/tupai.js` |
| `.vnholo` | TTS suara karakter Hololive via RVC Hugging Face | `plugins/audio/holotts.js` |

### islam — 26 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.99names` | 99 Nama Allah (Asmaul Husna) | `plugins/islam/asmaulhusna.js` |
| `.akursi` | Fitur ayatkursi (dari vanXone-pack) | `plugins/islam/ayatkursi.js` |
| `.alkitab` | Imported from × - vanXone </> V4.6 | `plugins/islam/alkitab.js` |
| `.asma` | Fitur asma (dari vanXone-pack) | `plugins/islam/asmaulhusna-2.js` |
| `.asmaul` | 99 Nama Allah (Asmaul Husna) | `plugins/islam/asmaulhusna.js` |
| `.audioquran` | Dengarkan audio murottal Al-Quran berdasarkan surah | `plugins/islam/murrotal.js` |
| `.audiosurah` | Fitur audiosurah (dari vanXone-pack) | `plugins/islam/audiosurah.js` |
| `.audiosurat` | Fitur audiosurah (dari vanXone-pack) | `plugins/islam/audiosurah.js` |
| `.autosahur` | Pengingat sahur otomatis (Setiap jam 03:00) | `plugins/islam/autosahur.js` |
| `.ayat` | Kumpulan Ayat Pilihan Al-Quran (Arsy, Kursi, Ruqyah, dll) | `plugins/islam/ayat.js` |
| `.ayatkursi` | Fitur ayatkursi (dari vanXone-pack) | `plugins/islam/ayatkursi.js` |
| `.ayatpilihan` | Kumpulan Ayat Pilihan Al-Quran (Arsy, Kursi, Ruqyah, dll) | `plugins/islam/ayat.js` |
| `.bacaansholat` | Fitur bacaansholat (dari vanXone-pack) | `plugins/islam/bacaansholat.js` |
| `.bacaansolat` | Fitur bacaansholat (dari vanXone-pack) | `plugins/islam/bacaansholat.js` |
| `.berdoa` | Kumpulan fitur Islami (Asmaul Husna, Niat Sholat, Surah, Doa, Artikel, Kata Mutiara) | `plugins/islam/islami.js` |
| `.bulanrajab` | Informasi lengkap tentang Bulan Rajab (doa, amalan, keutamaan, dan peristiwa penting) | `plugins/islam/rajab.js` |
| `.caramandiwajib` | Panduan cara mandi wajib beserta doa | `plugins/islam/mandiwajib.js` |
| `.doatahlil` | Panduan Tahlil Lengkap (Doa, Bacaan, dan Tata Cara) | `plugins/islam/tahlil.js` |
| `.doataubat` | Panduan taubat nasuha lengkap dengan doa, latin, arti, dan tata caranya | `plugins/islam/taubat.js` |
| `.dzikir` | Kumpulan Zikir Harian (Pagi, Petang, Setelah Sholat, dan Lainnya) | `plugins/islam/zikir.js` |
| `.gislam` | Kumpulan fitur Islami (Asmaul Husna, Niat Sholat, Surah, Doa, Artikel, Kata Mutiara) | `plugins/islam/islami.js` |
| `.hitungramadhan2027` | Menghitung mundur waktu menuju bulan suci Ramadhan 2027 ala × - vanXone </> | `plugins/islam/ramadhan2027.js` |
| `.husna` | 99 Nama Allah (Asmaul Husna) | `plugins/islam/asmaulhusna.js` |
| `.islami` | Kumpulan fitur Islami (Asmaul Husna, Niat Sholat, Surah, Doa, Artikel, Kata Mutiara) | `plugins/islam/islami.js` |
| `.istighfar` | Sayyidul Istighfar (Doa Istighfar Terbaik) lengkap Arab, Latin, Arti, dan Keutamaan | `plugins/islam/istighfar.js` |
| `.istikharah` | Panduan Sholat Istikharah lengkap (tata cara, doa, waktu, dan keutamaan) | `plugins/islam/istikharah.js` |
| `.istikharoh` | Panduan Sholat Istikharah lengkap (tata cara, doa, waktu, dan keutamaan) | `plugins/islam/istikharah.js` |
| `.istikhoroh` | Panduan Sholat Istikharah lengkap (tata cara, doa, waktu, dan keutamaan) | `plugins/islam/istikharah.js` |
| `.kisahnabi` | Fitur kisahnabi (dari vanXone-pack) | `plugins/islam/kisahnabi.js` |
| `.malamnisfu` | Informasi lengkap tentang Malam Nisfu Syaban (doa, amalan, keutamaan) | `plugins/islam/nisfusyaban.js` |
| `.mandi-wajib` | Panduan cara mandi wajib beserta doa | `plugins/islam/mandiwajib.js` |
| `.mandiwajib` | Panduan cara mandi wajib beserta doa | `plugins/islam/mandiwajib.js` |
| `.murotalsurah` | Fitur audiosurah (dari vanXone-pack) | `plugins/islam/audiosurah.js` |
| `.murothal` | Imported from × - vanXone </> V4.6 | `plugins/islam/murotal.js` |
| `.murottal` | Dengarkan audio murottal Al-Quran berdasarkan surah | `plugins/islam/murrotal.js` |
| `.murrotal` | Dengarkan audio murottal Al-Quran berdasarkan surah | `plugins/islam/murrotal.js` |
| `.nabi` | Fitur kisahnabi (dari vanXone-pack) | `plugins/islam/kisahnabi.js` |
| `.niatshalat` | Kumpulan fitur Islami (Asmaul Husna, Niat Sholat, Surah, Doa, Artikel, Kata Mutiara) | `plugins/islam/islami.js` |
| `.niatsholat` | Kumpulan fitur Islami (Asmaul Husna, Niat Sholat, Surah, Doa, Artikel, Kata Mutiara) | `plugins/islam/islami.js` |
| `.niatsolat` | Fitur niatsolat (dari vanXone-pack) | `plugins/islam/niatsholat.js` |
| `.nisfu` | Informasi lengkap tentang Malam Nisfu Syaban (doa, amalan, keutamaan) | `plugins/islam/nisfusyaban.js` |
| `.nisfusyaban` | Informasi lengkap tentang Malam Nisfu Syaban (doa, amalan, keutamaan) | `plugins/islam/nisfusyaban.js` |
| `.puasa` | Panduan Puasa Sunnah Lengkap (Senin-Kamis, Dawud, Arafah, Asyura, dll) | `plugins/islam/puasa.js` |
| `.puasadawud` | Panduan Puasa Sunnah Lengkap (Senin-Kamis, Dawud, Arafah, Asyura, dll) | `plugins/islam/puasa.js` |
| `.puasakamis` | Panduan Puasa Sunnah Lengkap (Senin-Kamis, Dawud, Arafah, Asyura, dll) | `plugins/islam/puasa.js` |
| `.puasasenin` | Panduan Puasa Sunnah Lengkap (Senin-Kamis, Dawud, Arafah, Asyura, dll) | `plugins/islam/puasa.js` |
| `.puasasunnah` | Panduan Puasa Sunnah Lengkap (Senin-Kamis, Dawud, Arafah, Asyura, dll) | `plugins/islam/puasa.js` |
| `.quranaudio` | Fitur audiosurah (dari vanXone-pack) | `plugins/islam/audiosurah.js` |
| `.quraudio` | Dengarkan audio murottal Al-Quran berdasarkan surah | `plugins/islam/murrotal.js` |
| `.rajab` | Informasi lengkap tentang Bulan Rajab (doa, amalan, keutamaan, dan peristiwa penting) | `plugins/islam/rajab.js` |
| `.ramadan2027` | Menghitung mundur waktu menuju bulan suci Ramadhan 2027 ala × - vanXone </> | `plugins/islam/ramadhan2027.js` |
| `.ramadhan2027` | Menghitung mundur waktu menuju bulan suci Ramadhan 2027 ala × - vanXone </> | `plugins/islam/ramadhan2027.js` |
| `.sahur` | Pengingat sahur otomatis (Setiap jam 03:00) | `plugins/islam/autosahur.js` |
| `.sayyidul` | Sayyidul Istighfar (Doa Istighfar Terbaik) lengkap Arab, Latin, Arti, dan Keutamaan | `plugins/islam/istighfar.js` |
| `.sayyidulistighfar` | Sayyidul Istighfar (Doa Istighfar Terbaik) lengkap Arab, Latin, Arti, dan Keutamaan | `plugins/islam/istighfar.js` |
| `.selawat` | Kumpulan Sholawat Nabi lengkap dengan Arab, Latin, Arti, dan Keutamaan | `plugins/islam/sholawat.js` |
| `.shalawat` | Kumpulan Sholawat Nabi lengkap dengan Arab, Latin, Arti, dan Keutamaan | `plugins/islam/sholawat.js` |
| `.sholatistikharah` | Panduan Sholat Istikharah lengkap (tata cara, doa, waktu, dan keutamaan) | `plugins/islam/istikharah.js` |
| `.sholawat` | Kumpulan Sholawat Nabi lengkap dengan Arab, Latin, Arti, dan Keutamaan | `plugins/islam/sholawat.js` |
| `.sholawatnabi` | Kumpulan Sholawat Nabi lengkap dengan Arab, Latin, Arti, dan Keutamaan | `plugins/islam/sholawat.js` |
| `.surah2` | Pencarian surah lengkap dengan Arab, bacaan, dan arti. | `plugins/islam/surah.js` |
| `.suratpilihan` | Kumpulan Ayat Pilihan Al-Quran (Arsy, Kursi, Ruqyah, dll) | `plugins/islam/ayat.js` |
| `.syaban` | Informasi lengkap tentang Malam Nisfu Syaban (doa, amalan, keutamaan) | `plugins/islam/nisfusyaban.js` |
| `.tafsir` | Fitur tafsir (dari vanXone-pack) | `plugins/islam/tafsir.js` |
| `.tahlil` | Panduan Tahlil Lengkap (Doa, Bacaan, dan Tata Cara) | `plugins/islam/tahlil.js` |
| `.tahlilan` | Panduan Tahlil Lengkap (Doa, Bacaan, dan Tata Cara) | `plugins/islam/tahlil.js` |
| `.taubat` | Panduan taubat nasuha lengkap dengan doa, latin, arti, dan tata caranya | `plugins/islam/taubat.js` |
| `.taubat-nasuha` | Panduan taubat nasuha lengkap dengan doa, latin, arti, dan tata caranya | `plugins/islam/taubat.js` |
| `.taubatnasuha` | Panduan taubat nasuha lengkap dengan doa, latin, arti, dan tata caranya | `plugins/islam/taubat.js` |
| `.wirid` | Kumpulan Zikir Harian (Pagi, Petang, Setelah Sholat, dan Lainnya) | `plugins/islam/zikir.js` |
| `.zikir` | Kumpulan Zikir Harian (Pagi, Petang, Setelah Sholat, dan Lainnya) | `plugins/islam/zikir.js` |
| `.zikirpagi` | Kumpulan Zikir Harian (Pagi, Petang, Setelah Sholat, dan Lainnya) | `plugins/islam/zikir.js` |
| `.zikirpetang` | Kumpulan Zikir Harian (Pagi, Petang, Setelah Sholat, dan Lainnya) | `plugins/islam/zikir.js` |

### profil — 21 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.bataldaftar` | Batalkan sesi pendaftaran yang sedang aktif | `plugins/profil/bataldaftar.js` |
| `.bdaylist` | Lihat daftar ulang tahun member | `plugins/profil/birthdaylist.js` |
| `.belienergi` | Beli energi dengan koin (1 energi = 100 koin) | `plugins/profil/buyenergi.js` |
| `.belifitur` | Beli fitur premium (1 fitur = 3000 koin) | `plugins/profil/buyfitur.js` |
| `.belipremium` | Beli premium memakai koin | `plugins/profil/premiumshop.js` |
| `.birthdaylist` | Lihat daftar ulang tahun member | `plugins/profil/birthdaylist.js` |
| `.buyenergi` | Beli energi dengan koin (1 energi = 100 koin) | `plugins/profil/buyenergi.js` |
| `.buyenergy` | Beli energi dengan koin (1 energi = 100 koin) | `plugins/profil/buyenergi.js` |
| `.buyfeature` | Beli fitur premium (1 fitur = 3000 koin) | `plugins/profil/buyfitur.js` |
| `.buyfitur` | Beli fitur premium (1 fitur = 3000 koin) | `plugins/profil/buyfitur.js` |
| `.buyprem` | Beli premium memakai koin | `plugins/profil/premiumshop.js` |
| `.buypremium` | Beli premium memakai koin | `plugins/profil/premiumshop.js` |
| `.canceldaftar` | Batalkan sesi pendaftaran yang sedang aktif | `plugins/profil/bataldaftar.js` |
| `.cancelreg` | Batalkan sesi pendaftaran yang sedang aktif | `plugins/profil/bataldaftar.js` |
| `.cekgcprem` | Cek status premium grup (sisa waktu) beserta limit/energi kamu | `plugins/profil/cekpremgc.js` |
| `.ceklevel` | Cek level user | `plugins/profil/level.js` |
| `.ceklimit` | Cek energi user | `plugins/profil/energi.js` |
| `.cekpremgc` | Cek status premium grup (sisa waktu) beserta limit/energi kamu | `plugins/profil/cekpremgc.js` |
| `.cekpremiumgc` | Cek status premium grup (sisa waktu) beserta limit/energi kamu | `plugins/profil/cekpremgc.js` |
| `.cekvip` | Cek status VIP user | `plugins/profil/cekvip.js` |
| `.checkvip` | Cek status VIP user | `plugins/profil/cekvip.js` |
| `.daftarlist` | Lihat daftar user yang sudah terdaftar dengan filter dan pagination | `plugins/profil/listdaftar.js` |
| `.energi` | Cek energi user | `plugins/profil/energi.js` |
| `.energigc` | Cek status premium grup (sisa waktu) beserta limit/energi kamu | `plugins/profil/cekpremgc.js` |
| `.formathastag` | Menampilkan template hastag KGR dengan tombol copy otomatis | `plugins/profil/hastag.js` |
| `.hastag` | Menampilkan template hastag KGR dengan tombol copy otomatis | `plugins/profil/hastag.js` |
| `.level` | Cek level user | `plugins/profil/level.js` |
| `.levelnotif` | Toggle notifikasi level up | `plugins/profil/levelup.js` |
| `.levelup` | Toggle notifikasi level up | `plugins/profil/levelup.js` |
| `.limit` | Cek energi user | `plugins/profil/energi.js` |
| `.limitgc` | Cek status premium grup (sisa waktu) beserta limit/energi kamu | `plugins/profil/cekpremgc.js` |
| `.listdaftar` | Lihat daftar user yang sudah terdaftar dengan filter dan pagination | `plugins/profil/listdaftar.js` |
| `.listultah` | Lihat daftar ulang tahun member | `plugins/profil/birthdaylist.js` |
| `.listuser` | Lihat daftar user yang sudah terdaftar dengan filter dan pagination | `plugins/profil/listdaftar.js` |
| `.lvl` | Cek level user | `plugins/profil/level.js` |
| `.lvlup` | Toggle notifikasi level up | `plugins/profil/levelup.js` |
| `.myenergi` | Cek energi user | `plugins/profil/energi.js` |
| `.premiumshop` | Beli premium memakai koin | `plugins/profil/premiumshop.js` |
| `.premshop` | Beli premium memakai koin | `plugins/profil/premiumshop.js` |
| `.purchaseenergi` | Beli energi dengan koin (1 energi = 100 koin) | `plugins/profil/buyenergi.js` |
| `.purchasefeature` | Beli fitur premium (1 fitur = 3000 koin) | `plugins/profil/buyfitur.js` |
| `.ref` | Sistem kode referral untuk mendapatkan EXP | `plugins/profil/referal.js` |
| `.refer` | Sistem kode referral untuk mendapatkan EXP | `plugins/profil/referal.js` |
| `.referal` | Sistem kode referral untuk mendapatkan EXP | `plugins/profil/referal.js` |
| `.referral` | Sistem kode referral untuk mendapatkan EXP | `plugins/profil/referal.js` |
| `.regcancel` | Batalkan sesi pendaftaran yang sedang aktif | `plugins/profil/bataldaftar.js` |
| `.registeredusers` | Lihat daftar user yang sudah terdaftar dengan filter dan pagination | `plugins/profil/listdaftar.js` |
| `.setbday` | Set tanggal ulang tahun | `plugins/profil/setbirthday.js` |
| `.setbirthday` | Set tanggal ulang tahun | `plugins/profil/setbirthday.js` |
| `.sethastag` | Menampilkan template hastag KGR dengan tombol copy otomatis | `plugins/profil/hastag.js` |
| `.settgl` | Set tanggal ulang tahun | `plugins/profil/setbirthday.js` |
| `.statuspremgc` | Cek status premium grup (sisa waktu) beserta limit/energi kamu | `plugins/profil/cekpremgc.js` |
| `.statusvip` | Cek status VIP user | `plugins/profil/cekvip.js` |
| `.ultahlist` | Lihat daftar ulang tahun member | `plugins/profil/birthdaylist.js` |
| `.usercard` | Menampilkan kartu profil pengguna | `plugins/profil/usercard.js` |
| `.vipinfo` | Cek status VIP user | `plugins/profil/cekvip.js` |
| `.xp-birthday` | Fitur xp-birthday | `plugins/profil/xp-birthday.js` |
| `.xp-ceksn` | Fitur xp-ceksn | `plugins/profil/xp-ceksn.js` |
| `.xp-levelup` | Fitur xp-levelup | `plugins/profil/xp-levelup.js` |
| `.xp-profile` | Fitur xp-profile | `plugins/profil/xp-profile.js` |
| `.xp-register` | Fitur xp-register | `plugins/profil/xp-register.js` |
| `.xp-unregister` | Fitur xp-unregister | `plugins/profil/xp-unregister.js` |

### channel — 16 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.buatch` | Buat saluran baru, ubah nama/deskripsi/foto saluran | `plugins/channel/chmanage.js` |
| `.cekidch` |  | `plugins/channel/cekidch.js` |
| `.chcreate` | Buat saluran baru, ubah nama/deskripsi/foto saluran | `plugins/channel/chmanage.js` |
| `.chdesc` | Buat saluran baru, ubah nama/deskripsi/foto saluran | `plugins/channel/chmanage.js` |
| `.chfollow` | Fitur chfollow <link> | `plugins/channel/chfollow.js` |
| `.chinfo` | Info saluran (nama, ID, pengikut) dari link | `plugins/channel/chinfo.js` |
| `.chmute` | Fitur chmute <link> | `plugins/channel/chmute.js` |
| `.chname` | Buat saluran baru, ubah nama/deskripsi/foto saluran | `plugins/channel/chmanage.js` |
| `.chpp` | Buat saluran baru, ubah nama/deskripsi/foto saluran | `plugins/channel/chmanage.js` |
| `.chstalk` | Lihat info saluran WhatsApp dari link-nya | `plugins/channel/stalkch.js` |
| `.chunfollow` | Fitur chunfollow <link> | `plugins/channel/chunfollow.js` |
| `.chunmute` | Fitur chunmute <link> | `plugins/channel/chunmute.js` |
| `.chvn` | Fitur chvn <id/link saluran> (reply audio) | `plugins/channel/chvn.js` |
| `.cidch` |  | `plugins/channel/convert_idch.js` |
| `.cvidch` |  | `plugins/channel/convert_idch.js` |
| `.idch` |  | `plugins/channel/cekidch.js` |
| `.infoch` | Info saluran (nama, ID, pengikut) dari link | `plugins/channel/chinfo.js` |
| `.playch` |  | `plugins/channel/playch.js` |
| `.postch` | Status saluran (teks berwarna, gambar, video, audio) seperti swgc tapi untuk saluran | `plugins/channel/swch.js` |
| `.reactch` | Fitur rch <url pesan channel> <emoji> | `plugins/channel/reactch.js` |
| `.saluranku` | Atur saluran tujuan bawaan (untuk swch, playch, dll) | `plugins/channel/setch.js` |
| `.setch` | Atur saluran tujuan bawaan (untuk swch, playch, dll) | `plugins/channel/setch.js` |
| `.setsaluran` | Atur saluran tujuan bawaan (untuk swch, playch, dll) | `plugins/channel/setch.js` |
| `.stalkch` | Lihat info saluran WhatsApp dari link-nya | `plugins/channel/stalkch.js` |
| `.stalkchannel` | Lihat info saluran WhatsApp dari link-nya | `plugins/channel/stalkch.js` |
| `.statusch` | Status saluran (teks berwarna, gambar, video, audio) seperti swgc tapi untuk saluran | `plugins/channel/swch.js` |
| `.statussaluran` | Status saluran (teks berwarna, gambar, video, audio) seperti swgc tapi untuk saluran | `plugins/channel/swch.js` |
| `.swch` | Status saluran (teks berwarna, gambar, video, audio) seperti swgc tapi untuk saluran | `plugins/channel/swch.js` |
| `.upch` |  | `plugins/channel/upch.js` |
| `.updatech` | Status saluran (teks berwarna, gambar, video, audio) seperti swgc tapi untuk saluran | `plugins/channel/swch.js` |
| `.upswch` | Status saluran (teks berwarna, gambar, video, audio) seperti swgc tapi untuk saluran | `plugins/channel/swch.js` |
| `.votech` | Fitur votech | `plugins/channel/votech.js` |
| `.votesaluran` | Fitur votech | `plugins/channel/votech.js` |
| `.ytplaych` |  | `plugins/channel/playch.js` |

### primbon — 12 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.artimimpi` | Cari tafsir mimpi | `plugins/primbon/tafsirmimpi.js` |
| `.artinama` | Cek arti nama menurut primbon | `plugins/primbon/artinama.js` |
| `.artinamaku` | Cek arti nama menurut primbon | `plugins/primbon/artinama.js` |
| `.cek_potensi_penyakit` | Fitur cekpotensipenyakit | `plugins/primbon/cek_potensi_penyakit.js` |
| `.cekkesehatan` | Fitur cekpotensipenyakit | `plugins/primbon/cek_potensi_penyakit.js` |
| `.ceknomor` | Cek keberuntungan nomor HP | `plugins/primbon/nomerhoki.js` |
| `.cekpenyakit` | Cek potensi penyakit berdasarkan tanggal lahir | `plugins/primbon/potensipenyakit.js` |
| `.cekpotensipenyakit` | Fitur cekpotensipenyakit | `plugins/primbon/cek_potensi_penyakit.js` |
| `.cocoknama` | Cek kecocokan nama pasangan | `plugins/primbon/kecocokannamapasangan.js` |
| `.hokiweton` | Fitur rejekihokiweton | `plugins/primbon/rejeki_hoki_weton.js` |
| `.horoscope` | Ramalan zodiak | `plugins/primbon/zodiak.js` |
| `.jodohbali` | Fitur ramalanjodohbali | `plugins/primbon/ramalanjodohbali.js` |
| `.jodohnama` | Fitur kecocokannama | `plugins/primbon/kecocokan_nama_pasangan.js` |
| `.jodohprimbon` | Ramalan jodoh berdasarkan primbon Jawa | `plugins/primbon/ramalanjodoh.js` |
| `.kecocokan_nama_pasangan` | Fitur kecocokannama | `plugins/primbon/kecocokan_nama_pasangan.js` |
| `.kecocokannama` | Fitur kecocokannama | `plugins/primbon/kecocokan_nama_pasangan.js` |
| `.kecocokannamapasangan` | Cek kecocokan nama pasangan | `plugins/primbon/kecocokannamapasangan.js` |
| `.matchname` | Cek kecocokan nama pasangan | `plugins/primbon/kecocokannamapasangan.js` |
| `.mimpi` | Cari tafsir mimpi | `plugins/primbon/tafsirmimpi.js` |
| `.namameaning` | Cek arti nama menurut primbon | `plugins/primbon/artinama.js` |
| `.nomerhoki` | Cek keberuntungan nomor HP | `plugins/primbon/nomerhoki.js` |
| `.nomorhoki` | Cek keberuntungan nomor HP | `plugins/primbon/nomerhoki.js` |
| `.penyakit` | Cek potensi penyakit berdasarkan tanggal lahir | `plugins/primbon/potensipenyakit.js` |
| `.petemonbali` | Fitur ramalanjodohbali | `plugins/primbon/ramalanjodohbali.js` |
| `.potensipenyakit` | Cek potensi penyakit berdasarkan tanggal lahir | `plugins/primbon/potensipenyakit.js` |
| `.ramalanjodoh` | Ramalan jodoh berdasarkan primbon Jawa | `plugins/primbon/ramalanjodoh.js` |
| `.ramalanjodohbali` | Fitur ramalanjodohbali | `plugins/primbon/ramalanjodohbali.js` |
| `.ramalanzodiak` | Ramalan zodiak | `plugins/primbon/zodiak.js` |
| `.rejeki_hoki_weton` | Fitur rejekihokiweton | `plugins/primbon/rejeki_hoki_weton.js` |
| `.rejekihokiweton` | Fitur rejekihokiweton | `plugins/primbon/rejeki_hoki_weton.js` |
| `.rejekiweton` | Fitur rejekihokiweton | `plugins/primbon/rejeki_hoki_weton.js` |
| `.sifatbisnis` | Cek sifat usaha/bisnis berdasarkan tanggal lahir | `plugins/primbon/sifatusahabisnis.js` |
| `.sifatusahabisnis` | Cek sifat usaha/bisnis berdasarkan tanggal lahir | `plugins/primbon/sifatusahabisnis.js` |
| `.tafsirmimpi` | Cari tafsir mimpi | `plugins/primbon/tafsirmimpi.js` |
| `.usahabisnis` | Cek sifat usaha/bisnis berdasarkan tanggal lahir | `plugins/primbon/sifatusahabisnis.js` |
| `.zodiakprimbon` | Ramalan zodiak | `plugins/primbon/zodiak.js` |

### tanpa-kategori — 6 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.dl` | Unduh video dari situs mana pun yang didukung yt-dlp | `plugins/downloader/dl.js` |
| `.dla` | Unduh audio (MP3) dari situs mana pun yang didukung yt-dlp | `plugins/downloader/dla.js` |
| `.download` | Unduh video dari situs mana pun yang didukung yt-dlp | `plugins/downloader/dl.js` |
| `.facebook` | Download video Facebook | `plugins/downloader/fb.js` |
| `.fb` | Download video Facebook | `plugins/downloader/fb.js` |
| `.fbdl` | Download video Facebook | `plugins/downloader/fb.js` |
| `.rdl` | Download video Reddit | `plugins/downloader/reddit.js` |
| `.reddit` | Download video Reddit | `plugins/downloader/reddit.js` |
| `.scdl` | Download lagu SoundCloud (MP3) | `plugins/downloader/soundcloud.js` |
| `.soundcloud` | Download lagu SoundCloud (MP3) | `plugins/downloader/soundcloud.js` |
| `.twdl` | Download video/foto Twitter (X) | `plugins/downloader/twitter.js` |
| `.twitter` | Download video/foto Twitter (X) | `plugins/downloader/twitter.js` |
| `.unduh` | Unduh video dari situs mana pun yang didukung yt-dlp | `plugins/downloader/dl.js` |
| `.unduhaudio` | Unduh audio (MP3) dari situs mana pun yang didukung yt-dlp | `plugins/downloader/dla.js` |
| `.x` | Download video/foto Twitter (X) | `plugins/downloader/twitter.js` |

### vps — 6 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.cekdroplet` | Cek detail VPS DigitalOcean | `plugins/vps/cekvps.js` |
| `.cekvps` | Cek detail VPS DigitalOcean | `plugins/vps/cekvps.js` |
| `.deldroplet` | Hapus VPS DigitalOcean | `plugins/vps/delvps.js` |
| `.deletevps` | Hapus VPS DigitalOcean | `plugins/vps/delvps.js` |
| `.delvps` | Hapus VPS DigitalOcean | `plugins/vps/delvps.js` |
| `.infovps` | Cek detail VPS DigitalOcean | `plugins/vps/cekvps.js` |
| `.listdroplet` | List semua VPS DigitalOcean | `plugins/vps/listvps.js` |
| `.listvps` | List semua VPS DigitalOcean | `plugins/vps/listvps.js` |
| `.rebootvps` | Kontrol VPS (on/off/restart) | `plugins/vps/vpskontrol.js` |
| `.restartvps` | Kontrol VPS (on/off/restart) | `plugins/vps/vpskontrol.js` |
| `.sisadroplet` | Cek sisa kuota VPS | `plugins/vps/sisavps.js` |
| `.sisavps` | Cek sisa kuota VPS | `plugins/vps/sisavps.js` |
| `.turnoff` | Kontrol VPS (on/off/restart) | `plugins/vps/vpskontrol.js` |
| `.turnon` | Kontrol VPS (on/off/restart) | `plugins/vps/vpskontrol.js` |
| `.vps1g1c` | Create DigitalOcean VPS | `plugins/vps/createvps.js` |
| `.vps2g1c` | Create DigitalOcean VPS | `plugins/vps/createvps.js` |
| `.vps2g2c` | Create DigitalOcean VPS | `plugins/vps/createvps.js` |
| `.vps4g2c` | Create DigitalOcean VPS | `plugins/vps/createvps.js` |
| `.vps8g4c` | Create DigitalOcean VPS | `plugins/vps/createvps.js` |
| `.vpslist` | List semua VPS DigitalOcean | `plugins/vps/listvps.js` |
| `.vpsquota` | Cek sisa kuota VPS | `plugins/vps/sisavps.js` |
| `.vpsstatus` | Cek detail VPS DigitalOcean | `plugins/vps/cekvps.js` |

### berita — 2 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.beritaff` | Berita terbaru Free Fire dari Garena | `plugins/berita/ffnews.js` |
| `.beritaml` | Berita terbaru Mobile Legends: Bang Bang | `plugins/berita/mlbbnews.js` |
| `.ffnews` | Berita terbaru Free Fire dari Garena | `plugins/berita/ffnews.js` |
| `.freefirenews` | Berita terbaru Free Fire dari Garena | `plugins/berita/ffnews.js` |
| `.mlbbnews` | Berita terbaru Mobile Legends: Bang Bang | `plugins/berita/mlbbnews.js` |
| `.mobilelegendsnews` | Berita terbaru Mobile Legends: Bang Bang | `plugins/berita/mlbbnews.js` |

### nsfw — 2 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.hentairandom` | Random Hentai Video/Image from Vreden API | `plugins/nsfw/randomhentai.js` |
| `.oppai` | Koleksi gambar NSFW anime dari berbagai kategori (Hanya untuk 18+) | `plugins/nsfw/nsfw.js` |
| `.oppaianimee` | Koleksi gambar NSFW anime dari berbagai kategori (Hanya untuk 18+) | `plugins/nsfw/nsfw.js` |
| `.randomhentai` | Random Hentai Video/Image from Vreden API | `plugins/nsfw/randomhentai.js` |
| `.rhentai` | Random Hentai Video/Image from Vreden API | `plugins/nsfw/randomhentai.js` |

### converter — 1 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.imagetovideo` | Gabungkan foto dan lagu menjadi video | `plugins/converter/tokvid.js` |
| `.itv` | Gabungkan foto dan lagu menjadi video | `plugins/converter/tokvid.js` |
| `.phototovideo` | Gabungkan foto dan lagu menjadi video | `plugins/converter/tokvid.js` |
| `.tokvid` | Gabungkan foto dan lagu menjadi video | `plugins/converter/tokvid.js` |

### information — 1 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.bmkg1` | Scraper data peringatan Gempa Terkini langsung dari BMKG | `plugins/information/infogempa1.js` |
| `.gempa1` | Scraper data peringatan Gempa Terkini langsung dari BMKG | `plugins/information/infogempa1.js` |
| `.infogempa1` | Scraper data peringatan Gempa Terkini langsung dari BMKG | `plugins/information/infogempa1.js` |

### linode — 1 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.cekvpslinode` | Linode VPS Management | `plugins/linode/linode.js` |
| `.delinode` | Linode VPS Management | `plugins/linode/linode.js` |
| `.linode16gb` | Linode VPS Management | `plugins/linode/linode.js` |
| `.linode2gb` | Linode VPS Management | `plugins/linode/linode.js` |
| `.linode4gb` | Linode VPS Management | `plugins/linode/linode.js` |
| `.linode8gb` | Linode VPS Management | `plugins/linode/linode.js` |
| `.listlinode` | Linode VPS Management | `plugins/linode/linode.js` |
| `.offlinode` | Linode VPS Management | `plugins/linode/linode.js` |
| `.onlinode` | Linode VPS Management | `plugins/linode/linode.js` |
| `.rebootlinode` | Linode VPS Management | `plugins/linode/linode.js` |
| `.rebuildlinode` | Linode VPS Management | `plugins/linode/linode.js` |
| `.saldolinode` | Linode VPS Management | `plugins/linode/linode.js` |
| `.sisalinode` | Linode VPS Management | `plugins/linode/linode.js` |

### other — 1 plugin

| Perintah | Deskripsi | File |
|---|---|---|
| `.image-tools` | Image generation and editing tools | `plugins/other/ichigobanana.js` |

## 9. Perintah ganda (terdaftar di beberapa plugin)

Command berikut muncul di lebih dari satu file. Dispatcher biasanya memakai plugin pertama/terakhir yang terdaftar, jadi ini perlu diperhatikan saat debug.

| Perintah | File |
|---|---|
| `.acak` | `plugins/tools/acak.js`, `plugins/fun/acak.js` |
| `.achievement` | `plugins/rpg/extra.js`, `plugins/game/pencapaian.js` |
| `.age` | `plugins/tools/umur.js`, `plugins/cek/cekumur.js` |
| `.aichat` | `plugins/ai/termai-autoai.js`, `plugins/ai/gptprompt.js` |
| `.aio` | `plugins/downloader/aio-x.js`, `plugins/downloader/aio.js` |
| `.akuntt` | `plugins/rpg/akuntt-x.js`, `plugins/rpg/akuntt.js` |
| `.alchemy` | `plugins/rpg/alchemy.js`, `plugins/rpg/alchemy-x.js` |
| `.alightmotiondl` | `plugins/downloader/alightmotiondl.js`, `plugins/downloader/alightmotion.js` |
| `.amdl` | `plugins/downloader/alightmotion.js`, `plugins/downloader/applemusicdl.js` |
| `.animedate` | `plugins/anime/animedate-x.js`, `plugins/anime/animedate.js` |
| `.animedl` | `plugins/anime/animedl-x.js`, `plugins/anime/animedl.js` |
| `.animelatest` | `plugins/anime/latest-x.js`, `plugins/anime/latest.js` |
| `.animereco` | `plugins/anime/animereco-x.js`, `plugins/anime/animereco.js` |
| `.animeseason` | `plugins/anime/animeseason-x.js`, `plugins/anime/animeseason.js` |
| `.animetrailer` | `plugins/anime/animetrailer-x.js`, `plugins/anime/animetrailer.js` |
| `.animewall` | `plugins/anime/animewall.js`, `plugins/anime/animewall-x.js` |
| `.anischedule` | `plugins/anime/anischedule.js`, `plugins/anime/anischedule-x.js` |
| `.antam` | `plugins/tools/emas.js`, `plugins/search/scrapekit.js` |
| `.applemusic` | `plugins/downloader/applemusicdl.js`, `plugins/image/applemusic.js` |
| `.arena` | `plugins/rpg/arena.js`, `plugins/rpg/arena-x.js` |
| `.asmaul` | `plugins/search/quran.js`, `plugins/islam/asmaulhusna.js` |
| `.attp` | `plugins/sticker/attp.js`, `plugins/sticker/attp-x.js` |
| `.autoai` | `plugins/group/autoai.js`, `plugins/ai/termai-autoai.js` |
| `.autoanimewinbu` | `plugins/anime/autoanimewinbu.js`, `plugins/anime/autoanimewinbu-x.js` |
| `.ayat` | `plugins/search/quran.js`, `plugins/islam/ayat.js` |
| `.bagitim` | `plugins/tools/tim.js`, `plugins/tools/acakan.js` |
| `.balogo` | `plugins/image/balogo-x.js`, `plugins/image/balogo.js` |
| `.bangun` | `plugins/tools/bangun.js`, `plugins/tools/bangun-x.js` |
| `.bard` | `plugins/ai/gemini.js`, `plugins/ai/termai-chat.js` |
| `.base64` | `plugins/tools/base64.js`, `plugins/tools/base64-x.js` |
| `.beg` | `plugins/rpg/beg.js`, `plugins/rpg/beg-x.js` |
| `.bep` | `plugins/tools/bep.js`, `plugins/tools/keuangan2.js` |
| `.berita` | `plugins/search/berita.js`, `plugins/maker/maker-berita.js` |
| `.berladang` | `plugins/rpg/berladang-x.js`, `plugins/rpg/berladang.js` |
| `.bilibili` | `plugins/downloader/downloader-blibili.js`, `plugins/downloader/bilibili.js` |
| `.biner2text` | `plugins/tools/biner2text-x.js`, `plugins/tools/biner2text.js` |
| `.bingimg` | `plugins/search/bingimage.js`, `plugins/ai/termai-image.js` |
| `.bintang` | `plugins/owner/star.js`, `plugins/search/mistik.js` |
| `.bisakah` | `plugins/fun/bisakah-x.js`, `plugins/fun/bisakah.js` |
| `.blackbox` | `plugins/ai/blackbox.js`, `plugins/ai/blackbox-x.js` |
| `.blacksmith` | `plugins/rpg/blacksmith.js`, `plugins/rpg/blacksmith-x.js` |
| `.bmi` | `plugins/tools/kesehatan.js`, `plugins/tools/bmi.js` |
| `.bonanza` | `plugins/game/game-bonanza.js`, `plugins/game/bonanza.js` |
| `.boss` | `plugins/rpg/boss.js`, `plugins/rpg/boss-x.js` |
| `.bounty` | `plugins/rpg/quest.js`, `plugins/rpg/bounty.js` |
| `.brat` | `plugins/sticker/brat.js`, `plugins/sticker/brat-x.js` |
| `.bratanime` | `plugins/sticker/animebrat.js`, `plugins/sticker/bratanime.js` |
| `.bratbahlil` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratcewek` | `plugins/sticker/bratcewek-x.js`, `plugins/sticker/bratcewek.js` |
| `.bratchika` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratgojovid` | `plugins/sticker/bratgojo.js`, `plugins/sticker/bratvidgojo.js` |
| `.bratgreen` | `plugins/sticker/bratgreen.js`, `plugins/sticker/brat.js` |
| `.brathd` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratimg` | `plugins/sticker/brat.js`, `plugins/sticker/brat-x.js` |
| `.bratkobato` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratmenhera` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratnezuko` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratpatrick` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratqiqi` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratruromiya` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratsquidward` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratumaru` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.bratvermeil` | `plugins/sticker/bratgojo.js`, `plugins/sticker/bratvermeil.js` |
| `.bratvermeilvid` | `plugins/sticker/bratgojo.js`, `plugins/sticker/bratvidvermeil.js` |
| `.bratvid` | `plugins/sticker/bratvid-x.js`, `plugins/sticker/bratvid.js` |
| `.bratvid2` | `plugins/sticker/bratvid.js`, `plugins/sticker/bratvid2.js` |
| `.bratwhite` | `plugins/sticker/bratextra.js`, `plugins/sticker/bratbahlil.js` |
| `.breeding` | `plugins/rpg/breeding-x.js`, `plugins/rpg/breeding.js` |
| `.bunga` | `plugins/tools/keuangan2.js`, `plugins/game/bunga.js` |
| `.buykoin` | `plugins/rpg/buykoin.js`, `plugins/rpg/buykoin-x.js` |
| `.c4` | `plugins/fun/c4.js`, `plugins/game/connect4.js` |
| `.calc` | `plugins/tools/calc-x.js`, `plugins/tools/calc.js` |
| `.calendar` | `plugins/search/chrona.js`, `plugins/image/kalender.js` |
| `.capcut` | `plugins/tools/ov-capcutdl.js`, `plugins/downloader/capcut.js` |
| `.capcutdl` | `plugins/tools/ov-capcutdl.js`, `plugins/downloader/capcutdl.js` |
| `.cat` | `plugins/owner/cat.js`, `plugins/fun/gambarlucu.js` |
| `.catur` | `plugins/game/catur.js`, `plugins/game/chess.js` |
| `.cekbaik` | `plugins/cek/cekbaik-x.js`, `plugins/cek/cekbaik.js` |
| `.cekbanwa` | `plugins/tools/checkban-x.js`, `plugins/tools/checkban.js` |
| `.cekbodoh` | `plugins/cek/cekbodoh.js`, `plugins/fun/cekbodoh.js` |
| `.cekcupu` | `plugins/cek/cekcupu-x.js`, `plugins/cek/cekcupu.js` |
| `.cekgabut` | `plugins/cek/cekgabut.js`, `plugins/cek/cekgabut-x.js` |
| `.cekgay` | `plugins/cek/cekgay.js`, `plugins/fun/cekgay.js` |
| `.cekgila` | `plugins/cek/cekgila.js`, `plugins/cek/cekgila-x.js` |
| `.cekid` | `plugins/tools/cekid.js`, `plugins/info/id.js` |
| `.cekjahat` | `plugins/cek/cekjahat.js`, `plugins/cek/cekjahat-x.js` |
| `.cekkhodam` | `plugins/cek/cekkhodam.js`, `plugins/fun/khodam.js` |
| `.cekkontol` | `plugins/cek/cekkontol.js`, `plugins/fun/cekkontol.js` |
| `.ceklesbi` | `plugins/cek/ceklesbi.js`, `plugins/fun/ceklesbi.js` |
| `.ceklevel` | `plugins/rpg/ceklevel.js`, `plugins/profil/level.js` |
| `.cekmalas` | `plugins/cek/cekmalas-x.js`, `plugins/cek/cekmalas.js` |
| `.cekmemek` | `plugins/cek/cekmemek.js`, `plugins/fun/cekmemek.js` |
| `.ceksange` | `plugins/cek/ceksange.js`, `plugins/fun/ceksange.js` |
| `.ceksifat` | `plugins/cek/ceksifat.js`, `plugins/fun/sifat.js` |
| `.cektolol` | `plugins/cek/cektolol.js`, `plugins/fun/cekbodoh.js` |
| `.cekwa` | `plugins/tools/cekwa-x.js`, `plugins/tools/cekwa.js` |
| `.challenge` | `plugins/fun/tantanganharian.js`, `plugins/rpg/challenge.js` |
| `.character` | `plugins/anime/character-x.js`, `plugins/anime/character.js` |
| `.checkban` | `plugins/tools/checkban-x.js`, `plugins/tools/checkban.js` |
| `.chibi` | `plugins/ai/termai-image.js`, `plugins/ai/o-tochibi.js` |
| `.cicilan` | `plugins/tools/cicilan.js`, `plugins/tools/cicilan-x.js` |
| `.clanbank` | `plugins/rpg/clanbank-x.js`, `plugins/rpg/clanbank.js` |
| `.clanboss` | `plugins/rpg/clanboss.js`, `plugins/rpg/clanboss-x.js` |
| `.clancreate` | `plugins/rpg/clancreate-x.js`, `plugins/rpg/clancreate.js` |
| `.clandemote` | `plugins/rpg/clandemote.js`, `plugins/rpg/clandemote-x.js` |
| `.clandesc` | `plugins/rpg/clandesc-x.js`, `plugins/rpg/clandesc.js` |
| `.claninfo` | `plugins/rpg/claninfo-x.js`, `plugins/rpg/claninfo.js` |
| `.claninvite` | `plugins/rpg/claninvite.js`, `plugins/rpg/claninvite-x.js` |
| `.clanjoin` | `plugins/rpg/clanjoin-x.js`, `plugins/rpg/clanjoin.js` |
| `.clankick` | `plugins/rpg/clankick-x.js`, `plugins/rpg/clankick.js` |
| `.clanleaderboard` | `plugins/rpg/clanleaderboard-x.js`, `plugins/rpg/clanleaderboard.js` |
| `.clanleave` | `plugins/rpg/clanleave-x.js`, `plugins/rpg/clanleave.js` |
| `.clanlevel` | `plugins/rpg/clanlevel-x.js`, `plugins/rpg/clanlevel.js` |
| `.clanmembers` | `plugins/rpg/clanmembers-x.js`, `plugins/rpg/clanmembers.js` |
| `.clanpromote` | `plugins/rpg/clanpromote.js`, `plugins/rpg/clanpromote-x.js` |
| `.clanraid` | `plugins/rpg/clanraid-x.js`, `plugins/rpg/clanraid.js` |
| `.clanrank` | `plugins/rpg/clanrank-x.js`, `plugins/rpg/clanrank.js` |
| `.clanrename` | `plugins/rpg/clanrename.js`, `plugins/rpg/clanrename-x.js` |
| `.clanupgrade` | `plugins/rpg/clanupgrade-x.js`, `plugins/rpg/clanupgrade.js` |
| `.clanwar` | `plugins/rpg/clanwar.js`, `plugins/rpg/clanwar-x.js` |
| `.clanwaraccept` | `plugins/rpg/clanwaraccept.js`, `plugins/rpg/clanwaraccept-x.js` |
| `.clanwarhistory` | `plugins/rpg/clanwarhistory-x.js`, `plugins/rpg/clanwarhistory.js` |
| `.clanwarscore` | `plugins/rpg/clanwarscore.js`, `plugins/rpg/clanwarscore-x.js` |
| `.clanxp` | `plugins/rpg/clanxp-x.js`, `plugins/rpg/clanxp.js` |
| `.claude` | `plugins/ai/claude.js`, `plugins/ai/claudehaiku.js` |
| `.cocofundl` | `plugins/tools/ov-cocofundl.js`, `plugins/downloader/cocofundl.js` |
| `.coinflip` | `plugins/rpg/coinflip.js`, `plugins/game/cf.js` |
| `.compress` | `plugins/tools/compress.js`, `plugins/tools/compress-x.js` |
| `.confess` | `plugins/fun/menfess.js`, `plugins/fun/confess.js` |
| `.cooking` | `plugins/rpg/cooking-x.js`, `plugins/rpg/cooking.js` |
| `.crime` | `plugins/rpg/crime.js`, `plugins/rpg/crime-x.js` |
| `.dadu` | `plugins/fun/dadu.js`, `plugins/game/dadu.js` |
| `.dailymotiondl` | `plugins/downloader/dailymotiondl-x.js`, `plugins/downloader/dailymotiondl.js` |
| `.dam` | `plugins/game/dam.js`, `plugins/game/checkersvanxone.js` |
| `.dare` | `plugins/fun/dare.js`, `plugins/fun/dare-x.js` |
| `.deepseek` | `plugins/ai/deepseek.js`, `plugins/ai/termai-chat.js` |
| `.deposit` | `plugins/rpg/deposit.js`, `plugins/game/deposit.js` |
| `.dinorun` | `plugins/rich/dinorun.js`, `plugins/game/dino.js` |
| `.diskon` | `plugins/tools/diskon.js`, `plugins/tools/diskon-x.js` |
| `.divorce` | `plugins/rpg/divorce.js`, `plugins/rpg/divorce-x.js` |
| `.edit` | `plugins/tools/filter.js`, `plugins/ai/termai-image.js` |
| `.emas` | `plugins/tools/emas.js`, `plugins/search/scrapekit.js` |
| `.emix` | `plugins/sticker/emojimix-x.js`, `plugins/sticker/emojimix.js` |
| `.emojimix` | `plugins/sticker/emojimix-x.js`, `plugins/sticker/emojimix.js` |
| `.enc` | `plugins/tools/enc.js`, `plugins/tools/enc-x.js` |
| `.enchant` | `plugins/rpg/enchant.js`, `plugins/rpg/enchant-x.js` |
| `.enlarger` | `plugins/tools/enlargerai.js`, `plugins/ai/termai-filters.js` |
| `.expedition` | `plugins/rpg/expedition-x.js`, `plugins/rpg/expedition.js` |
| `.facebook` | `plugins/downloader/fb.js`, `plugins/downloader/facebook.js` |
| `.facebookdl` | `plugins/downloader/facebookdl-x.js`, `plugins/downloader/facebookdl.js` |
| `.fakecall` | `plugins/image/fakecall.js`, `plugins/image/fakecall-x.js` |
| `.fakestory` | `plugins/image/fakestory.js`, `plugins/image/fakestory-x.js` |
| `.fakestory2` | `plugins/image/fakestory2.js`, `plugins/image/fakestory2-x.js` |
| `.fakestory3` | `plugins/image/fakestory3.js`, `plugins/image/fakestory3-x.js` |
| `.fakestory4` | `plugins/image/fakestory4-x.js`, `plugins/image/fakestory4.js` |
| `.faktaunik` | `plugins/tools/faktaunik.js`, `plugins/fun/fakta.js` |
| `.faktor` | `plugins/tools/mathkit.js`, `plugins/tools/mathkit-x.js` |
| `.farm` | `plugins/rpg/berladang.js`, `plugins/rpg/farm.js` |
| `.fb` | `plugins/downloader/fb.js`, `plugins/downloader/facebook.js` |
| `.fetch` | `plugins/tools/fetch.js`, `plugins/owner/get.js` |
| `.ffstalk` | `plugins/stalker/ffstalk.js`, `plugins/stalker/ffstalk-x.js` |
| `.ffstalk2` | `plugins/stalker/ffstalk2.js`, `plugins/stalker/ffstalk2-x.js` |
| `.fibonacci` | `plugins/tools/mathkit.js`, `plugins/tools/mathkit-x.js` |
| `.filter` | `plugins/tools/filter.js`, `plugins/ai/termai-filters.js` |
| `.fish` | `plugins/rpg/fish.js`, `plugins/game/mancing.js` |
| `.fortune` | `plugins/cek/cekrezeki.js`, `plugins/fun/fortune.js` |
| `.fotorandom002` | `plugins/anime/fotorandom002.js`, `plugins/anime/fotorandom002-x.js` |
| `.freelance` | `plugins/rpg/freelance.js`, `plugins/rpg/freelance-x.js` |
| `.fstik` | `plugins/premium/fstik.js`, `plugins/sticker/fstik.js` |
| `.gacha` | `plugins/group/undi.js`, `plugins/rpg/gacha.js` |
| `.gachapet` | `plugins/game/gachapet.js`, `plugins/game/gachapet-x.js` |
| `.gajian` | `plugins/rpg/gajian.js`, `plugins/rpg/gajian-x.js` |
| `.games` | `plugins/rich/games.js`, `plugins/game/allgame.js` |
| `.garden` | `plugins/rpg/garden.js`, `plugins/rpg/garden-x.js` |
| `.gempa` | `plugins/tools/gempa.js`, `plugins/search/gempa.js` |
| `.getpp` | `plugins/tools/getpp-x.js`, `plugins/tools/getpp.js` |
| `.getsw` | `plugins/tools/getsw-x.js`, `plugins/tools/getsw.js` |
| `.getweb` | `plugins/tools/getweb.js`, `plugins/tools/fetchweb.js` |
| `.ghibli` | `plugins/ai/termai-image.js`, `plugins/ai/o-toanime.js` |
| `.gift` | `plugins/rpg/gift.js`, `plugins/rpg/gift-x.js` |
| `.gimage` | `plugins/search/gimage.js`, `plugins/search/gimage-x.js` |
| `.gitclone` | `plugins/downloader/gitclone-x.js`, `plugins/downloader/gitclone.js` |
| `.google` | `plugins/search/google.js`, `plugins/search/google-x.js` |
| `.gpt` | `plugins/tools/ai.js`, `plugins/ai/termai-chat.js` |
| `.gpt4` | `plugins/ai/gpt4o.js`, `plugins/ai/gpt4.js` |
| `.grab` | `plugins/rpg/grab-x.js`, `plugins/rpg/grab.js` |
| `.habit` | `plugins/tools/habit-x.js`, `plugins/tools/habit.js` |
| `.hangman` | `plugins/game/hangman-x.js`, `plugins/game/hangman.js` |
| `.hapusbg` | `plugins/tools/removebg-2.js`, `plugins/tools/removebg-x.js` |
| `.hargaemas` | `plugins/tools/emas.js`, `plugins/search/scrapekit.js` |
| `.hargajual` | `plugins/tools/bisnis.js`, `plugins/tools/keuangan2.js` |
| `.harilibur` | `plugins/tools/harilibur.js`, `plugins/info/harilibur.js` |
| `.hd` | `plugins/tools/hd-x.js`, `plugins/tools/hd.js` |
| `.hdr` | `plugins/tools/hd-x.js`, `plugins/tools/hd.js` |
| `.hdvideo` | `plugins/tools/hdvid.js`, `plugins/tools/remini.js` |
| `.hero` | `plugins/fun/superhero.js`, `plugins/rpg/hero.js` |
| `.hijri` | `plugins/tools/hijri.js`, `plugins/tools/hijri-x.js` |
| `.hilo` | `plugins/fun/hilo.js`, `plugins/game/hilo.js` |
| `.hitamkan` | `plugins/ai/termai-image.js`, `plugins/ai/o-toblack.js` |
| `.hitman` | `plugins/rpg/hitman-x.js`, `plugins/rpg/hitman.js` |
| `.hourly` | `plugins/rpg/hourly.js`, `plugins/game/hourly.js` |
| `.hpl` | `plugins/tools/hpl-x.js`, `plugins/tools/hpl.js` |
| `.ig` | `plugins/downloader/ig-x.js`, `plugins/downloader/ig.js` |
| `.igdl` | `plugins/downloader/igdl.js`, `plugins/downloader/ig.js` |
| `.igstalk` | `plugins/tools/igstalk.js`, `plugins/stalker/igstalk.js` |
| `.igstory` | `plugins/image/fakestory.js`, `plugins/image/igstory-x.js` |
| `.igstoryimg` | `plugins/image/igstoryimg.js`, `plugins/image/igstoryimg-x.js` |
| `.imagetoasci` | `plugins/tools/ascii.js`, `plugins/tools/imagetoasci.js` |
| `.img2pdf` | `plugins/tools/img2pdf-x.js`, `plugins/tools/img2pdf.js` |
| `.inflasi` | `plugins/tools/bisnis.js`, `plugins/tools/keuangan2.js` |
| `.ingatkan` | `plugins/tools/remind.js`, `plugins/tools/ingatkan.js` |
| `.instagram` | `plugins/downloader/ig-x.js`, `plugins/downloader/ig.js` |
| `.ipk` | `plugins/tools/ipk-x.js`, `plugins/tools/ipk.js` |
| `.iqc` | `plugins/maker/iqc.js`, `plugins/image/iqc.js` |
| `.iqc2` | `plugins/image/iqc2-x.js`, `plugins/image/iqc2.js` |
| `.isbot` | `plugins/tools/isbot.js`, `plugins/owner/isbot.js` |
| `.jam` | `plugins/tools/waktu.js`, `plugins/tools/worldclock.js` |
| `.jodoh` | `plugins/fun/seru.js`, `plugins/fun/jodoh.js` |
| `.jokes` | `plugins/fun/jokes.js`, `plugins/fun/jokes-x.js` |
| `.jualan` | `plugins/rpg/jualan.js`, `plugins/rpg/jualan-x.js` |
| `.judibola` | `plugins/rpg/rpg-judibola.js`, `plugins/game/judibola.js` |
| `.kalori` | `plugins/tools/kesehatan.js`, `plugins/tools/kalori.js` |
| `.katabijak` | `plugins/fun/katabijak.js`, `plugins/fun/wordofday.js` |
| `.kepribadian` | `plugins/cek/cekkepribadian.js`, `plugins/fun/sifat.js` |
| `.kodebahasa` | `plugins/tools/kodebahasa.js`, `plugins/tools/tools-kodebahasa.js` |
| `.konachan` | `plugins/anime/konachan-x.js`, `plugins/anime/konachan.js` |
| `.konversi` | `plugins/tools/konversi.js`, `plugins/tools/convert.js` |
| `.kripto` | `plugins/tools/crypto.js`, `plugins/search/kripto.js` |
| `.kurir` | `plugins/rpg/kurir.js`, `plugins/rpg/kurir-x.js` |
| `.kurs` | `plugins/tools/kurs.js`, `plugins/tools/kurs-x.js` |
| `.kusonime` | `plugins/anime/kusonime-x.js`, `plugins/anime/kusonime.js` |
| `.lembur` | `plugins/tools/kerja.js`, `plugins/tools/lembur.js` |
| `.leveluprpg` | `plugins/rpg/leveluprpg.js`, `plugins/rpg/leveluprpg-x.js` |
| `.likeedl` | `plugins/tools/ov-likeedl.js`, `plugins/downloader/likeedl.js` |
| `.listrik` | `plugins/tools/listrik.js`, `plugins/info/matilampu.js` |
| `.logomaker` | `plugins/maker/logomaker.js`, `plugins/image/brandcrowd.js` |
| `.lorem` | `plugins/tools/lorem.js`, `plugins/tools/generator.js` |
| `.lottery` | `plugins/rpg/lottery.js`, `plugins/game/lotre.js` |
| `.mafia` | `plugins/game/mafia-x.js`, `plugins/game/mafia.js` |
| `.maling` | `plugins/rpg/maling.js`, `plugins/game/rob.js` |
| `.map` | `plugins/owner/map.js`, `plugins/rpg/map.js` |
| `.margin` | `plugins/tools/bisnis.js`, `plugins/tools/keuangan2.js` |
| `.marry` | `plugins/rpg/marry.js`, `plugins/rpg/marry-x.js` |
| `.mastermind` | `plugins/fun/mastermind.js`, `plugins/game/mastermind.js` |
| `.mbim` | `plugins/rich/mbim.js`, `plugins/game/mbim-youhu.js` |
| `.mcpedl` | `plugins/search/mcpedl.js`, `plugins/search/mcpedl-x.js` |
| `.mediafire` | `plugins/downloader/mediafire-x.js`, `plugins/downloader/mediafire.js` |
| `.meditation` | `plugins/rpg/meditation-x.js`, `plugins/rpg/meditation.js` |
| `.melolo` | `plugins/search/melolo.js`, `plugins/search/melolo-x.js` |
| `.menfess` | `plugins/fun/menfess.js`, `plugins/fun/confess.js` |
| `.merchant` | `plugins/rpg/merchant.js`, `plugins/rpg/merchant-x.js` |
| `.mimpi` | `plugins/primbon/tafsirmimpi.js`, `plugins/fun/mimpi.js` |
| `.minesweeper` | `plugins/game/minesweeper-x.js`, `plugins/game/minesweeper.js` |
| `.misi` | `plugins/rpg/quest.js`, `plugins/rpg/misi.js` |
| `.mlstalk` | `plugins/stalker/mlstalk.js`, `plugins/stalker/o-stalkml.js` |
| `.motivasi` | `plugins/fun/motivasi.js`, `plugins/fun/quotesmotivasi.js` |
| `.nabung` | `plugins/tools/tabungan.js`, `plugins/rpg/couple-tabungan.js` |
| `.nambalban` | `plugins/rpg/nambalban.js`, `plugins/rpg/nambalban-x.js` |
| `.netflixtoken` | `plugins/tools/nftoken-baru.js`, `plugins/tools/nftoken.js` |
| `.nftoken` | `plugins/tools/nftoken-baru.js`, `plugins/tools/nftoken.js` |
| `.ngamen` | `plugins/rpg/ngamen.js`, `plugins/rpg/ngamen-x.js` |
| `.ngemis` | `plugins/rpg/ngemis.js`, `plugins/rpg/beg.js` |
| `.ngojek` | `plugins/rpg/ngojek-x.js`, `plugins/rpg/ngojek.js` |
| `.nobg` | `plugins/tools/removebg-2.js`, `plugins/tools/removebg-x.js` |
| `.npc` | `plugins/rpg/merchant.js`, `plugins/rpg/npc.js` |
| `.nulis` | `plugins/rpg/nulis-x.js`, `plugins/rpg/nulis.js` |
| `.nyapu` | `plugins/rpg/nyapu.js`, `plugins/rpg/nyapu-x.js` |
| `.ocr` | `plugins/tools/ocr-x.js`, `plugins/tools/ocr.js` |
| `.pack` | `plugins/sticker/pack.js`, `plugins/sticker/stickpack.js` |
| `.parkir` | `plugins/rpg/parkir.js`, `plugins/rpg/parkir-x.js` |
| `.patungan` | `plugins/tools/patungan-x.js`, `plugins/tools/patungan.js` |
| `.pdf2img` | `plugins/tools/pdf2img-x.js`, `plugins/tools/pdf2img.js` |
| `.penjara` | `plugins/rpg/penjara.js`, `plugins/maker/jail.js` |
| `.pet` | `plugins/rpg/pet.js`, `plugins/rpg/pet-x.js` |
| `.petshop` | `plugins/rpg/petshop.js`, `plugins/rpg/petshop-x.js` |
| `.pilih` | `plugins/fun/acak.js`, `plugins/fun/pilih.js` |
| `.pindl` | `plugins/downloader/pindl-x.js`, `plugins/downloader/pindl.js` |
| `.pindl2` | `plugins/downloader/pindl2-x.js`, `plugins/downloader/pindl2.js` |
| `.pinlive` | `plugins/rich/pinlive.js`, `plugins/search/search-pinlive.js` |
| `.pinpack` | `plugins/sticker/o-pinpack.js`, `plugins/sticker/pinpack.js` |
| `.pinterest2` | `plugins/search/pin2.js`, `plugins/search/pinterest2-x.js` |
| `.plane` | `plugins/rich/plane.js`, `plugins/game/plane-youhu.js` |
| `.play` | `plugins/downloader/play-x.js`, `plugins/downloader/play.js` |
| `.playvid` | `plugins/downloader/playvid.js`, `plugins/search/ov-playvid.js` |
| `.portofolio` | `plugins/tools/portofolio.js`, `plugins/rpg/saham.js` |
| `.prima` | `plugins/tools/mathkit2.js`, `plugins/tools/mathkit-x.js` |
| `.puji` | `plugins/fun/compliment.js`, `plugins/fun/roast-x.js` |
| `.putuspasangan` | `plugins/fun/putuspasangan.js`, `plugins/rpg/putuspasangan.js` |
| `.qc` | `plugins/sticker/qc-x.js`, `plugins/sticker/qc.js` |
| `.ramalan` | `plugins/fun/ramalan.js`, `plugins/fun/ramalan-x.js` |
| `.ramuan` | `plugins/rpg/alchemy.js`, `plugins/rpg/ramuan.js` |
| `.randommeme` | `plugins/fun/gambarlucu.js`, `plugins/fun/lahelu.js` |
| `.readmore` | `plugins/tools/readmore.js`, `plugins/tools/o-readmore.js` |
| `.rednotedl` | `plugins/downloader/o-rednotedl.js`, `plugins/downloader/rednotedl.js` |
| `.referral` | `plugins/rpg/invite.js`, `plugins/profil/referal.js` |
| `.rekom-anime` | `plugins/anime/rekomanime.js`, `plugins/anime/rekomanime-x.js` |
| `.remini` | `plugins/tools/remini.js`, `plugins/tools/hd.js` |
| `.removebg` | `plugins/tools/removebg-x.js`, `plugins/tools/removebg.js` |
| `.resep` | `plugins/search/scrapekit.js`, `plugins/search/resep.js` |
| `.reverse` | `plugins/tools/balik.js`, `plugins/audio/reverse.js` |
| `.riddle` | `plugins/rpg/riddle.js`, `plugins/game/tebakan.js` |
| `.roast` | `plugins/fun/roast.js`, `plugins/fun/roast-x.js` |
| `.rob` | `plugins/rpg/rob.js`, `plugins/game/rob.js` |
| `.roket` | `plugins/rpg/roket-x.js`, `plugins/rpg/roket.js` |
| `.roulette` | `plugins/fun/roulette.js`, `plugins/game/roulette.js` |
| `.rpg` | `plugins/group/rpg.js`, `plugins/rpg/rpg.js` |
| `.rss` | `plugins/search/scrapekit.js`, `plugins/info/rss.js` |
| `.s` | `plugins/sticker/sticker-x.js`, `plugins/sticker/sticker.js` |
| `.saham` | `plugins/tools/ihsg.js`, `plugins/rpg/saham.js` |
| `.sambungkata` | `plugins/game/sambungkata-x.js`, `plugins/game/game-sambungkata.js` |
| `.sandi` | `plugins/tools/sandi.js`, `plugins/tools/morse.js` |
| `.sawer` | `plugins/rpg/sawer-x.js`, `plugins/rpg/sawer.js` |
| `.season` | `plugins/anime/animeseason.js`, `plugins/rpg/season.js` |
| `.sellall` | `plugins/rpg/sellall-x.js`, `plugins/rpg/sellall.js` |
| `.shazam` | `plugins/tools/shazam.js`, `plugins/tools/whatmusic.js` |
| `.shinigamidetail` | `plugins/anime/shinigamidetail-x.js`, `plugins/anime/shinigamidetail.js` |
| `.shio` | `plugins/tools/zodiak.js`, `plugins/search/mistik.js` |
| `.ship` | `plugins/fun/seru.js`, `plugins/fun/jodoh.js` |
| `.shopeedl` | `plugins/downloader/o-shopeedl.js`, `plugins/downloader/shopeedl.js` |
| `.slow` | `plugins/group/slowmode.js`, `plugins/audio/slow.js` |
| `.smeme` | `plugins/sticker/smeme-x.js`, `plugins/sticker/smeme.js` |
| `.snackvideodl` | `plugins/downloader/snackvideodl.js`, `plugins/downloader/o-snackvideodl.js` |
| `.snippet` | `plugins/tools/simpan.js`, `plugins/owner/snippet.js` |
| `.soundcloud` | `plugins/downloader/soundcloud.js`, `plugins/downloader/music.js` |
| `.speedtest` | `plugins/tools/speedtest.js`, `plugins/owner/speedtest.js` |
| `.spotifydl` | `plugins/downloader/spotifymp3.js`, `plugins/downloader/spotifydl.js` |
| `.spotplay` | `plugins/downloader/spotifymp3.js`, `plugins/search/spotplay.js` |
| `.sprem` | `plugins/sticker/sprem-x.js`, `plugins/sticker/sprem.js` |
| `.spsearch` | `plugins/downloader/spotifymp3.js`, `plugins/search/spotify.js` |
| `.sroast` | `plugins/image/o-sroast.js`, `plugins/image/sroast.js` |
| `.ssweb` | `plugins/tools/ssweb-x.js`, `plugins/tools/ssweb.js` |
| `.stamina` | `plugins/rpg/stamina.js`, `plugins/rpg/stamina-x.js` |
| `.stat` | `plugins/tools/statistik.js`, `plugins/rpg/stat.js` |
| `.statdata` | `plugins/tools/statistik.js`, `plugins/tools/statdata.js` |
| `.steal` | `plugins/rpg/steal-x.js`, `plugins/rpg/steal.js` |
| `.sticker` | `plugins/sticker/sticker-x.js`, `plugins/sticker/sticker.js` |
| `.stickerly` | `plugins/sticker/o-stickerly.js`, `plugins/sticker/stickerly-x.js` |
| `.stiker` | `plugins/sticker/sticker-x.js`, `plugins/sticker/sticker.js` |
| `.stor` | `plugins/anime/story-anime.js`, `plugins/anime/story-anime-x.js` |
| `.streamer` | `plugins/rpg/streamer.js`, `plugins/rpg/streamer-x.js` |
| `.suitpvp` | `plugins/game/suitpvp.js`, `plugins/game/suitpvp-x.js` |
| `.swgc` | `plugins/owner/swgc.js`, `plugins/group/swgc.js` |
| `.tabungan` | `plugins/tools/tabungan.js`, `plugins/rpg/couple-tabungan.js` |
| `.takaran` | `plugins/tools/takaran.js`, `plugins/tools/takaran-x.js` |
| `.tanya` | `plugins/tools/ai.js`, `plugins/fun/acak.js` |
| `.tarik` | `plugins/fun/blackjack.js`, `plugins/game/withdraw.js` |
| `.tarot` | `plugins/fun/tarot.js`, `plugins/fun/tarot-x.js` |
| `.tdee` | `plugins/tools/kesehatan.js`, `plugins/tools/kalori.js` |
| `.tebakanime` | `plugins/game/tebakanime-x.js`, `plugins/game/tebakanime.js` |
| `.tebakbendera` | `plugins/game/tebakbendera.js`, `plugins/game/tebakbendera-x.js` |
| `.tebakheroml` | `plugins/game/game-tebakheroml.js`, `plugins/game/tebakheroml.js` |
| `.tebakhewan` | `plugins/game/tebakhewan.js`, `plugins/game/tebakhewan-x.js` |
| `.tebakjkt` | `plugins/game/game-tebakjkt.js`, `plugins/game/tebakjkt.js` |
| `.tebakkalimat` | `plugins/game/tebakkalimat.js`, `plugins/game/tebakkalimat-x.js` |
| `.tebakkata` | `plugins/game/tebakkata.js`, `plugins/game/hangman.js` |
| `.tebakmakanan` | `plugins/game/tebakmakanan-x.js`, `plugins/game/tebakmakanan.js` |
| `.tebaknegara` | `plugins/game/tebaknegara.js`, `plugins/game/tebaknegara-x.js` |
| `.tebakprofesi` | `plugins/game/tebakprofesi.js`, `plugins/game/tebakprofesi-x.js` |
| `.tebaksurah` | `plugins/game/tebaksurah.js`, `plugins/game/game-tebaksurah.js` |
| `.tebaktebakan` | `plugins/game/tebakan.js`, `plugins/game/tebaktebakan.js` |
| `.teka` | `plugins/fun/icebreaker.js`, `plugins/game/tts.js` |
| `.tekateki` | `plugins/game/tekateki.js`, `plugins/game/game-tekateki.js` |
| `.telegramsticker` | `plugins/sticker/telestick.js`, `plugins/sticker/fstik.js` |
| `.tempmail` | `plugins/tools/tempmail.js`, `plugins/tools/tempmail-x.js` |
| `.terabox` | `plugins/downloader/terabox.js`, `plugins/downloader/o-terabox.js` |
| `.terbilang` | `plugins/tools/terbilang.js`, `plugins/tools/terbilang-x.js` |
| `.text2biner` | `plugins/tools/text2biner-x.js`, `plugins/tools/text2biner.js` |
| `.thr` | `plugins/tools/kerja.js`, `plugins/tools/finansial.js` |
| `.threaddl` | `plugins/downloader/o-threaddl.js`, `plugins/downloader/threaddl.js` |
| `.tictactoe` | `plugins/game/tictactoe-x.js`, `plugins/game/ttt.js` |
| `.tidur` | `plugins/tools/kesehatan.js`, `plugins/tools/tidur.js` |
| `.tiktok` | `plugins/downloader/tiktok-x.js`, `plugins/downloader/tiktok.js` |
| `.tiktokchat` | `plugins/image/tiktokchat.js`, `plugins/image/o-tiktokchat.js` |
| `.toanime` | `plugins/ai/termai-filters.js`, `plugins/ai/o-toanime.js` |
| `.todo` | `plugins/tools/todo-x.js`, `plugins/tools/todo.js` |
| `.toimg` | `plugins/sticker/toimg.js`, `plugins/sticker/toimg-x.js` |
| `.tokusatsu` | `plugins/anime/tokusatsu.js`, `plugins/anime/tokusatsu-x.js` |
| `.tomp3` | `plugins/tools/tomp3.js`, `plugins/tools/tomp3-x.js` |
| `.topanime` | `plugins/anime/topanime-x.js`, `plugins/anime/topanime.js` |
| `.toplevel` | `plugins/rpg/top.js`, `plugins/info/podium.js` |
| `.toreal` | `plugins/maker/maker-hitamkan.js`, `plugins/ai/termai-filters.js` |
| `.tourl` | `plugins/tools/tourl-x.js`, `plugins/tools/tourl.js` |
| `.tovideo` | `plugins/sticker/tovideo.js`, `plugins/sticker/tovideo-x.js` |
| `.tozombie` | `plugins/maker/maker-hitamkan.js`, `plugins/ai/termai-image.js` |
| `.training` | `plugins/rpg/training.js`, `plugins/rpg/training-x.js` |
| `.translate` | `plugins/tools/translate-x.js`, `plugins/tools/translate.js` |
| `.treasure` | `plugins/rpg/treasure.js`, `plugins/rpg/treasure-x.js` |
| `.truth` | `plugins/fun/truth.js`, `plugins/fun/truth-x.js` |
| `.tt` | `plugins/downloader/tiktok-x.js`, `plugins/downloader/tiktok.js` |
| `.ttimg` | `plugins/downloader/ttimg.js`, `plugins/downloader/ttimg-x.js` |
| `.ttmp3` | `plugins/downloader/ttmp3-x.js`, `plugins/downloader/ttmp3.js` |
| `.ttp` | `plugins/sticker/ttp.js`, `plugins/sticker/ttp-x.js` |
| `.ttqc` | `plugins/image/o-ttqc.js`, `plugins/image/ttqc.js` |
| `.tts` | `plugins/tools/tts.js`, `plugins/game/tts.js` |
| `.ttstiker` | `plugins/downloader/ttstiker.js`, `plugins/downloader/tiktokstiker.js` |
| `.turnamen` | `plugins/rpg/turnamen.js`, `plugins/info/infotourney.js` |
| `.twitter` | `plugins/downloader/twitter-x.js`, `plugins/downloader/twitter.js` |
| `.ulartangga` | `plugins/game/ulartangga-x.js`, `plugins/game/ulartangga.js` |
| `.umur` | `plugins/tools/umur.js`, `plugins/cek/ceksisaumur.js` |
| `.undi` | `plugins/tools/acakan.js`, `plugins/group/undi.js` |
| `.upgrade` | `plugins/rpg/enchant.js`, `plugins/rpg/upgrade.js` |
| `.urutan` | `plugins/tools/tim.js`, `plugins/tools/acakan.js` |
| `.use` | `plugins/rpg/use.js`, `plugins/rpg/use-x.js` |
| `.voice` | `plugins/tools/voice.js`, `plugins/tools/voice-x.js` |
| `.volume` | `plugins/tools/bangun-x.js`, `plugins/sticker/volume.js` |
| `.waping` | `plugins/tools/waping-x.js`, `plugins/tools/waping.js` |
| `.watercolortext` | `plugins/maker/watercolortext.js`, `plugins/image/o-watercolortext.js` |
| `.web2apk` | `plugins/tools/webtoapk.js`, `plugins/maker/appmaker.js` |
| `.werewolf` | `plugins/fun/werewolf.js`, `plugins/game/werewolf.js` |
| `.weton` | `plugins/tools/hari.js`, `plugins/search/mistik.js` |
| `.whatmusic` | `plugins/tools/whatmusic-x.js`, `plugins/tools/whatmusic.js` |
| `.wiki` | `plugins/tools/wiki.js`, `plugins/search/wiki.js` |
| `.woodcut` | `plugins/rpg/woodcut.js`, `plugins/rpg/woodcut-x.js` |
| `.work` | `plugins/rpg/work.js`, `plugins/game/work.js` |
| `.wuwa` | `plugins/anime/wuwa.js`, `plugins/anime/wuwa-x.js` |
| `.ww` | `plugins/fun/werewolf.js`, `plugins/game/werewolf.js` |
| `.wwkill` | `plugins/fun/werewolf.js`, `plugins/game/wwkill.js` |
| `.wyr` | `plugins/fun/wyr.js`, `plugins/fun/roast-x.js` |
| `.yts` | `plugins/downloader/yts.js`, `plugins/downloader/yts-x.js` |
| `.ytstalk` | `plugins/stalker/o-ytstalk.js`, `plugins/stalker/ytstalk.js` |
| `.zakat` | `plugins/tools/zakat.js`, `plugins/tools/zakat-x.js` |
| `.zodiak` | `plugins/tools/zodiak.js`, `plugins/search/mistik.js` |
| `.zonawaktu` | `plugins/tools/waktukit.js`, `plugins/tools/worldclock.js` |
