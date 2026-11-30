import { rbRun, rbRegister } from '../../lib/engine/plugins.js'
import { buttonsToText } from '../../lib/platform/wa.js'

// ───────── logika fitur (sebelumnya di lib/) ─────────
const feature = async ({ rbG, rbLib }) => {
  const axios = (__m => __m.default ?? __m)((await import('axios')))
  const BASE_URL = 'https://smsku.zelapi.eu.cc/api';
  const activePolls = (globalThis.__nokosPolls ||= new Map());
  const owners = (globalThis.__nokosOwners ||= new Map());
  const OWNER_TTL = 6 * 60 * 60 * 1000;

  // nomor milik pengirim (dicatat saat gacha / nokosid)
  const myNumbers = (m) => {
    const now = Date.now();
    const out = [];
    for (const [num, v] of owners) {
      if (now - v.at > OWNER_TTL) { owners.delete(num); continue; }
      if (v.sender === m.sender) out.push(num);
    }
    return out;
  };

  // kirim pesan bertombol; kalau gagal, kirim teks biasa + daftar tombolnya
  const sendBtn = async (sock, m, body, buttons, footer) => {
    try {
      return await sock.sendButtons(m.chat, {
        text: body,
        footer: footer || global.namebot || 'ZELAPI Nokos',
        buttons: buttons.slice(0, 10)
      }, { quoted: m });
    } catch {
      const extra = buttonsToText(buttons);
      return sock.sendMessage(m.chat, { text: extra ? `${body}\n\n${extra}` : body }, { quoted: m });
    }
  };

  const handler = async (m, { sock, text, args, command, reply, usedPrefix, prefix }) => {
    const cmd = command.toLowerCase();
    const p = usedPrefix ?? prefix ?? '.';

    try {
      if (cmd === 'cekotp') {
        // tanpa nomor → tampilkan daftar nomor milik user sebagai pilihan
        if (!text) {
          const list = myNumbers(m);
          if (!list.length) {
            return sendBtn(sock, m,
              '❌ Masukkan nomor!\n*ᴄᴏɴᴛᴏʜ:* `' + p + 'cekotp 6288269202428`\n\nBelum ada nomor aktif atas nama kamu.',
              [
                { type: 'reply', text: '🇮🇩 Nokos Indonesia (+62)', id: `${p}nokosid` },
                { type: 'reply', text: '🎲 Gacha Nokos', id: `${p}gachanokos` },
                { type: 'copy', text: '📋 Salin Format', code: `${p}cekotp 6288269202428` }
              ]);
          }
          return sendBtn(sock, m,
            `📞 *NOMOR AKTIF KAMU (${list.length})*\n\nPilih nomor yang mau dicek OTP-nya.`,
            [
              {
                type: 'list',
                text: '📞 Pilih Nomor',
                sections: [{
                  title: 'Nomor kamu',
                  rows: list.slice(0, 10).map(n => ({ title: `+${n}`, description: 'Cek OTP terbaru', id: `${p}cekotp ${n}` }))
                }]
              },
              { type: 'reply', text: '🇮🇩 Nokos Baru (+62)', id: `${p}nokosid` }
            ]);
        }

        const numClean = text.replace(/\D/g, '');
        if (numClean.length < 8 || numClean.length > 15) {
          return reply('❌ Nomor tidak valid.\n*ᴄᴏɴᴛᴏʜ:* `' + p + 'cekotp 6288269202428`');
        }
        await reply(`🔍 Memeriksa OTP untuk nomor +${numClean}...`);

        const { data } = await axios.get(`${BASE_URL}/latest_otp`, {
          params: { number: numClean },
          timeout: 15000
        });

        if (!data || !data.success) {
          throw new Error(data?.error || 'ɢᴀɢᴀʟ memeriksa OTP.');
        }

        if (data.has_otp && data.otp_code) {
          if (activePolls.has(numClean)) {
            clearInterval(activePolls.get(numClean));
            activePolls.delete(numClean);
          }
          return sendBtn(sock, m,
            `📩 *OTP DITERIMA!*\n\n` +
            `📞 *Nomor:* +${numClean}\n` +
            `🔑 *Kode OTP:* \`${data.otp_code}\`\n` +
            `🕒 *Waktu:* Baru saja`,
            [
              { type: 'copy', text: '📋 Salin OTP', code: String(data.otp_code) },
              { type: 'copy', text: '📋 Salin Nomor', code: numClean },
              { type: 'reply', text: '🗑 Lepas Nomor', id: `${p}releasenokos ${numClean}` },
              { type: 'reply', text: '🇮🇩 Nokos Baru (+62)', id: `${p}nokosid` }
            ]);
        }

        const monitoring = activePolls.has(numClean);
        return sendBtn(sock, m,
          `⏳ *BELUM ADA OTP*\n\n` +
          `📞 *Nomor:* +${numClean}\n` +
          (monitoring
            ? `ℹ️ Kode OTP belum masuk. Bot masih memantau OTP secara otomatis.`
            : `ℹ️ Kode OTP belum masuk. Pemantauan otomatis tidak aktif untuk nomor ini, tekan *Cek Lagi* untuk memeriksa ulang.`),
          [
            { type: 'reply', text: '🔄 Cek Lagi', id: `${p}cekotp ${numClean}` },
            { type: 'copy', text: '📋 Salin Nomor', code: numClean },
            { type: 'reply', text: '🗑 Lepas Nomor', id: `${p}releasenokos ${numClean}` }
          ]);
      }

    } catch (err) {
      const errorMsg = err.response?.data?.error || err.response?.data?.message || err.message || 'Terjadi kesalahan sistem.';
      const num = (text || '').replace(/\D/g, '');
      return sendBtn(sock, m, `❌ *Error:* ${errorMsg}`, num
        ? [{ type: 'reply', text: '🔄 Coba Lagi', id: `${p}cekotp ${num}` }]
        : [{ type: 'reply', text: '🎲 Gacha Nokos', id: `${p}gachanokos` }]);
    }
  };

  handler.help = ['cekotp <nomor>'];
  handler.tags = ['otp', 'gacha']
  handler.command = ['cekotp']
  handler.limit = 2
  return handler
}

rbRegister("gacha-nokos/cekotp", feature)

let handler = (m, ctx) => rbRun("gacha-nokos/cekotp", m, ctx)

handler.command = ['cekotp']
handler.help = ["cekotp <nomor>"]
handler.tags = ['gacha-nokos']
handler.limit = 2

export default handler
