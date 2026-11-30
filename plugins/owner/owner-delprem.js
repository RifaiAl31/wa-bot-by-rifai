// owner/owner-delprem — satu file: metadata + kode fitur (gabungan dari engine2/plugins/owner/owner-delprem.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "delpremuser"
  ],
  "category": "owner",
  "owner": true,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur delpremuser (dari LUXURY-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/owner-delprem", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/owner-delprem.js'
  const __vxExports = {};
  let handler = async (m, { conn, text }) => {
    let who;
  
    if (m.quoted) {
      // Reply pesan
      who = m.quoted.sender;
    } else if (m.mentionedJid && m.mentionedJid.length) {
      // Tag pengguna
      who = m.mentionedJid[0];
    } else if (text) {
      // Nomor telepon
      let phone = text.replace(/\D/g, '');
      if (!phone) throw 'Masukkan nomor yang valid.';
      who = phone + '@s.whatsapp.net';
    } else {
      throw `Gunakan salah satu cara berikut:
  
  • .delprem @tag
  • .delprem 628xxxxxxxxxx
  • Reply pesan pengguna lalu ketik .delprem`;
    }
  
    let users = global.db.data.users;
  
    if (!users[who]) throw 'User tidak ditemukan di database.';
  
    users[who].premium = false;
    users[who].premiumTime = 0;
  
    conn.reply(
      m.chat,
      `✅ Berhasil menghapus status premium dari @${
        who.split('@')[0]
      }`,
      m,
      {
        mentions: [who]
      }
    );
  };
  
  handler.help = ['delprem'];
  handler.tags = ['owner'];
  handler.command = /^delprem(user)?$/i;
  handler.owner = true;
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
