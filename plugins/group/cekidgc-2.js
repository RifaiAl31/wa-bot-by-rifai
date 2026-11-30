// group/cekidgc — satu file: metadata + kode fitur (gabungan dari engine3/plugins/group/cekidgc.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "cekidgc",
  "command": [
    "idgrup",
    "groupid",
    "groupinfo"
  ],
  "category": "group",
  "desc": "Cek ID dan info lengkap grup",
  "usage": ".cekidgc [link grup]",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/group").split('\\').join('/')
module.exports = __vx.plugin("group/cekidgc", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekidgc.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const sharp = __vxDef(require("sharp"));
  const config = __vxDef(require("../../lib/ext/config.e3.js"));
  const axios = __vxDef(require("axios"));
  const te = __vxDef(require("../../lib/ext/src/lib/vanxone-error.js"));
  
  const pluginConfig = {
    name: "cekidgc",
    alias: ["idgc", "idgrup", "groupid", "infogc", "groupinfo"],
    category: "group",
    description: "Cek ID dan info lengkap grup",
    usage: ".cekidgc [link grup]",
    example: ".cekidgc https://chat.whatsapp.com/xxxxx",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    isAdmin: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true,
  };
  
  function formatDate(timestamp) {
    if (!timestamp) return "—";
    const d = new Date(
      typeof timestamp === "number" && timestamp < 1e12
        ? timestamp * 1000
        : timestamp,
    );
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  
  async function handler(m, { sock }) {
    await m.react("⏳");
  
    try {
      const input = m.text?.trim();
      let groupJid = null;
      let groupMeta = null;
  
      if (input && input.includes("chat.whatsapp.com/")) {
        const inviteCode = input
          .split("chat.whatsapp.com/")[1]
          ?.split(/[\s?]/)[0];
  
        if (!inviteCode) {
          m.react("✘");
          return m.reply(`── .✦ ──\n\n> Link grup tidak valid .☘︎ ݁˖`);
        }
  
        try {
          groupMeta = await sock.groupGetInviteInfo(inviteCode);
          groupJid = groupMeta?.id;
        } catch {
          m.react("✘");
          return m.reply(
            `── .✦ ──\n\n> Link grup tidak valid atau sudah expired .☘︎ ݁˖`,
          );
        }
      } else if (input && input.endsWith("@g.us")) {
        groupJid = input;
        try {
          groupMeta = await sock.groupMetadata(groupJid);
        } catch {
          m.react("✘");
          return m.reply(
            `── .✦ ──\n\n> Tidak bisa mengakses grup tersebut .☘︎ ݁˖`,
          );
        }
      } else if (m.isGroup) {
        groupJid = m.chat;
        groupMeta = await sock.groupMetadata(groupJid);
      } else {
        return m.reply(
          `── .✦ 𝗖𝗘𝗞 𝗜𝗗 𝗚𝗥𝗨𝗣 ✦. ── 𝜗ৎ\n\n` +
            `> Gunakan di grup atau masukkan link grup\n\n` +
            `> \`${m.prefix}cekidgc\` — di dalam grup\n` +
            `> \`${m.prefix}cekidgc https://chat.whatsapp.com/xxx\``,
        );
      }
  
      if (!groupMeta || !groupJid) {
        m.react("✘");
        return m.reply(`── .✦ ──\n\n> Tidak dapat menemukan info grup .☘︎ ݁˖`);
      }
  
      const groupName = groupMeta.subject || "Unknown";
      const participants = groupMeta.participants || [];
      const memberCount = participants.length || groupMeta.size || 0;
      const admins = participants.filter(
        (p) => p.admin === "admin" || p.admin === "superadmin",
      );
      const adminCount = admins.length;
      const groupOwner = groupMeta.owner || groupMeta.subjectOwner || "—";
      const createdAt = formatDate(groupMeta.creation);
      const groupDesc = groupMeta.desc || "—";
      const descPreview =
        groupDesc.length > 120 ? groupDesc.slice(0, 120) + "..." : groupDesc;
      const isRestrict = groupMeta.restrict ? "Admin Only" : "Semua Member";
      const isAnnounce = groupMeta.announce ? "Aktif" : "Nonaktif";
      const isCommunity = groupMeta.isCommunity ? "✓ Ya" : "✘ Tidak";
      const joinMode = groupMeta.joinApprovalMode ? "Perlu Approval" : "Bebas";
  
      let ppBuffer = null;
      try {
        const ppUrl = await sock.profilePictureUrl(groupJid, "image");
        if (ppUrl) {
          ppBuffer = Buffer.from(
            (
              await axios.get(ppUrl, {
                responseType: "arraybuffer",
                timeout: 10000,
              })
            ).data,
          );
        }
      } catch {}
  
      const saluranId = config.saluran?.id || "120363424132521336@newsletter";
      const saluranName = config.saluran?.name || config.bot?.name || "LUXURY";
  
      const infoText =
        `── .✦ 𝗚𝗥𝗢𝗨𝗣 𝗜𝗡𝗙𝗢 ✦. ── 𝜗ৎ\n\n` +
        `╭─〔 ${groupName} 〕───⬣\n` +
        `│  ✦ ɴᴀᴍᴀ        : *${groupName}*\n` +
        `│  ✦ ɪᴅ             : \`${groupJid}\`\n` +
        `│  ✦ ᴍᴇᴍʙᴇʀ     : *${memberCount}*\n` +
        `│  ✦ ᴀᴅᴍɪɴ        : *${adminCount}*\n` +
        `│  ✦ ᴏᴡɴᴇʀ       : @${groupOwner.replace(/@.+/g, "")}\n` +
        `│  ✦ ᴅɪʙᴜᴀᴛ       : *${createdAt}*\n` +
        `│  ✦ ᴋᴏᴍᴜɴɪᴛᴀs : *${isCommunity}*\n` +
        `│  ✦ ᴇᴅɪᴛ ɪɴꜰᴏ   : *${isRestrict}*\n` +
        `│  ✦ ᴀɴɴᴏᴜɴᴄᴇ : *${isAnnounce}*\n` +
        `│  ✦ ᴊᴏɪɴ ᴍᴏᴅᴇ  : *${joinMode}*\n` +
        `│  ✦ ᴅᴇsᴋʀɪᴘsɪ  : ${descPreview}\n` +
        `╰──────────────⬣\n\n` +
        `.☘︎ ݁˖ © ${config.bot?.name || "LUXURY"}`;
  
      const buttons = [
        {
          name: "cta_copy",
          buttonParamsJson: JSON.stringify({
            display_text: "✦ Copy ID Grup",
            copy_code: groupJid,
          }),
        },
      ];
  
      if (ppBuffer) {
        let headerImage = null;
        try {
          headerImage = await sharp(ppBuffer)
            .resize(300, 300, { fit: "cover" })
            .jpeg({ quality: 80 })
            .toBuffer();
        } catch {}
  
        await sock.sendButtons(
          m.chat,
          {
            ...(headerImage ? { image: headerImage } : {}),
            text: infoText,
            footer: `© ${config.bot?.name || "LUXURY"}`,
            buttons,
            contextInfo: {
              mentionedJid: [m.sender, groupOwner],
              forwardingScore: 9999,
              isForwarded: true,
              forwardedNewsletterMessageInfo: {
                newsletterJid: saluranId,
                newsletterName: saluranName,
                serverMessageId: 127,
              },
            },
          },
          { quoted: m },
        );
      } else {
        await sock.sendButtons(
          m.chat,
          {
            text: infoText,
            footer: `© ${config.bot?.name || "LUXURY"}`,
            buttons,
            contextInfo: {
              mentionedJid: [m.sender, groupOwner],
              forwardingScore: 9999,
              isForwarded: true,
              forwardedNewsletterMessageInfo: {
                newsletterJid: saluranId,
                newsletterName: saluranName,
                serverMessageId: 127,
              },
            },
          },
          { quoted: m },
        );
      }
  
      await m.react("✓");
    } catch (error) {
      console.error("[CekIdGc] Error:", error.message);
      await m.react("✘");
      m.reply(te(m.prefix, m.command, m.pushName));
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
