// premium/am-prem2 — satu file: metadata + kode fitur (gabungan dari engine2/plugins/premium/am-prem2.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "alightmotionprem",
    "amprem2",
    "ampremverify2",
    "ampverify"
  ],
  "category": "premium",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur amprem2 (dari LUXURY-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/premium").split('\\').join('/')
module.exports = __vx.plugin("premium/am-prem2", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/am-prem2.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  /* 
   * Name   : Alight Motion Prem V2 
   * Type   : ESM 
   * Url    : https://am.neonode.my.id 
   */ 
  
  const axios = __vxDef(require("axios"));
  
  const API_URL = 'https://am.neonode.my.id/api';
  
  // Session sementara untuk menyimpan email user
  const sessions = new Map();
  
  /**
   * Fungsi untuk mengirim magic link
   */
  async function sendLink(email) {
    try {
      const { data } = await axios.post(
        `${API_URL}/send-link`,
        { email },
        {
          headers: { 'content-type': 'application/json' },
          timeout: 30000
        }
      );
      return data;
    } catch (error) {
      return error.response?.data || { success: false, message: error.message };
    }
  }
  
  /**
   * Fungsi untuk memverifikasi magic link
   */
  async function verifyLink(email, magicLink) {
    try {
      const { data } = await axios.post(
        `${API_URL}/verify-link`,
        { email, magicLink },
        {
          headers: { 'content-type': 'application/json' },
          timeout: 30000
        }
      );
      return data;
    } catch (error) {
      return error.response?.data || { success: false, message: error.message };
    }
  }
  
  /**
   * Fungsi untuk memvalidasi format email
   */
  function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
  
  // Tambahkan isOwner di parameter
  let handler = async (m, { conn, text, usedPrefix, command, isOwner }) => {
    // --- TAMBAHAN LOGIKA BYPASS PREMIUM ---
    let chat = global.db.data.chats[m.chat] || {};
    let user = global.db.data.users[m.sender] || {};
    let isPremium = user.premium;
    let amMode = chat.am_mode;
  
    // Jika AM Mode mati DAN user bukan premium DAN bukan owner, tolak aksesnya
    if (!amMode && !isPremium && !isOwner) {
        return m.reply(`❌ *Akses Ditolak!*\n\nFitur ini khusus pengguna *Premium*. \nMintalah owner bot untuk mengaktifkan *AM Mode* (Ketik: *${usedPrefix}ammode on*) agar fitur ini gratis digunakan di grup ini!`);
    }
    // ----------------------------------------
  
    text = text?.trim();
  
    /* ============================================================
       VERIFY MAGIC LINK
    ============================================================ */
    if (command === 'ampremverify2' || command === 'ampverify') {
      if (!text) {
        return m.reply(
          `❌ *Magic link belum diberikan*\n\n` +
          `Contoh:\n` +
          `${usedPrefix}${command} https://am.neonode.my.id/...`
        );
      }
  
      const session = sessions.get(m.sender);
      if (!session) {
        return m.reply(
          `❌ *Session tidak ditemukan*\n\n` +
          `Silakan mulai ulang dengan:\n` +
          `${usedPrefix}amprem2 email@gmail.com`
        );
      }
  
      await m.reply('⏳ Memverifikasi magic link...');
      
      const result = await verifyLink(session.email, text);
      
      if (!result?.success) {
        return m.reply(
          `❌ *Verifikasi gagal*\n\n` +
          `${result?.message || 'Magic link tidak valid atau sudah kedaluwarsa.'}`
        );
      }
  
      // Hapus sesi setelah berhasil
      sessions.delete(m.sender);
      
      // ======== FORMAT RESULT SUKSES ========
      let resMsg = `✅ *Berhasil diverifikasi!*\n`;
      resMsg += `📝 ${result.message || 'verifikasi berhasil, premium aktif.'}\n\n`;
      
      if (result.data) {
        const d = result.data;
        
        resMsg += `👤 *INFO AKUN*\n`;
        resMsg += `• *Email:* ${d.email || '-'}\n`;
        resMsg += `• *UID:* ${d.uid || '-'}\n`;
        resMsg += `• *Status:* ${d.status || '-'}\n\n`;
        
        resMsg += `💎 *INFO PREMIUM*\n`;
        resMsg += `• *Plan:* ${d.planName || '-'}\n`;
        resMsg += `• *Tipe:* ${d.subscriptionType || '-'}\n`;
        resMsg += `• *Membership:* ${d.membershipStatus || '-'}\n`;
        resMsg += `• *Order ID:* ${d.orderId || '-'}\n`;
        resMsg += `• *Berlaku Sampai:* ${d.validUntil || '-'}`;
      }
  
      // Kirim pesan Info Akun & Premium tanpa ID Token
      return m.reply(resMsg);
    }
  
    /* ============================================================
       SEND MAGIC LINK
    ============================================================ */
    if (!text) {
      return m.reply(
        `✨ *Alight Motion Premium V2*\n\n` +
        `Masukkan email kamu.\n\n` +
        `Contoh:\n` +
        `${usedPrefix}${command} email@gmail.com\n\n` +
        `Setelah magic link diterima, gunakan:\n` +
        `${usedPrefix}ampverify <magic-link>`
      );
    }
  
    const email = text.split(/\s+/)[0].trim();
    
    if (!validEmail(email)) {
      return m.reply(
        `❌ *Email tidak valid*\n\n` +
        `Contoh:\n` +
        `${usedPrefix}${command} email@gmail.com`
      );
    }
  
    await m.reply(
      `⏳ *Mengirim magic link...*\n\n` +
      `📧 Email: ${email}`
    );
  
    const result = await sendLink(email);
    
    if (!result?.success) {
      return m.reply(
        `❌ *Gagal mengirim magic link*\n\n` +
        `${result?.message || 'Terjadi kesalahan pada server.'}`
      );
    }
  
    // Simpan email ke dalam memori/session sementara
    sessions.set(m.sender, { email, createdAt: Date.now() });
    
    return m.reply(
      `✅ *Magic link berhasil dikirim!*\n\n` +
      `📧 Email: ${email}\n\n` +
      `📩 Silakan cek inbox atau folder spam.\n` +
      `🔗 Salin magic link yang dikirim.\n\n` +
      `Kemudian kirim:\n` +
      `${usedPrefix}ampverify <magic-link>\n\n` +
      `⚠️ Jangan bagikan magic link kepada orang lain.`
    );
  };
  
  handler.help = ['amprem2 <email>', 'ampremverify2 <magic-link>'];
  handler.tags = ['premium'];
  handler.command = ['amprem2', 'alightmotionprem', 'ampremverify2', 'ampverify'];
  // handler.premium = true // Dihapus/dicomment agar blok bypass custom di atas bisa dieksekusi
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
