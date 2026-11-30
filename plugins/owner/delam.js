// owner/delam — satu file: metadata + kode fitur (gabungan dari engine7/plugins/owner/delam.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "delam",
  "command": [
    "delam",
    "delamrole",
    "unam",
    "removeam"
  ],
  "category": "owner",
  "desc": "Hapus role AM (jadi free)",
  "usage": ".delam <@tag|reply|628xxx>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/delam", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/delam.js'
  const __vxExports = {};
  /**
   * .delam <@tag|reply|628xxx>  → role jadi free
   */
  const { getRole, setRole, canManageTarget, extractTarget, isRealOwner } = require("../../lib/ext/src/lib/am-roles.js");
  
  const pluginConfig = {
    name: "delam",
    alias: ["delamrole", "unam", "removeam"],
    category: "owner",
    description: "Hapus role AM (jadi free)",
    usage: ".delam <@tag|reply|628xxx>",
    example: ".delam 6283xxx",
    isOwner: false,
    isPremium: false,
    cooldown: 3,
    isEnabled: true,
  };
  
  async function handler(m, { text, prefix, command, isOwner }) {
    const pfx = prefix || ".";
    const target = extractTarget(m, text || "");
    if (!target) {
      return m.reply(
        `*DEL AM ROLE*\n\nFormat: *${pfx}${command}* <@tag|reply|nomer>\nTarget akan jadi *free*.`
      );
    }
  
    // fallback ke m.isOwner kalau context.isOwner nggak ke-pass (jaga-jaga)
    const ownerFlag = Boolean(isOwner || m.isOwner || isRealOwner(m.sender));
    const actorRole = ownerFlag ? "owner" : getRole(m.sender, false);
    const targetRole = getRole(target, false);
  
    if (targetRole === "free") {
      return m.reply(`ℹ️ Target sudah *free*.`);
    }
  
    if (!ownerFlag && actorRole === "free") {
      return m.reply(`❌ Kamu tidak punya izin.`);
    }
  
    // reseller+ can only remove lower ranks; owner asli/bot bisa hapus role apapun
    if (!ownerFlag) {
      if (!canManageTarget(actorRole, targetRole)) {
        return m.reply(
          `❌ Role *${actorRole}* tidak bisa menghapus *${targetRole}*.`
        );
      }
      // reseller only removes member, etc. — canManageTarget already rank-based
    }
  
    setRole(target, "free", { by: m.sender });
    return m.reply(
      `✅ Role AM dihapus\n👤 ${target.replace(/\D/g, "")}\n🎖️ Sekarang: *free*`
    );
  }
  
  const config = pluginConfig;
  
  const __vxDefault = { config: pluginConfig, handler };
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => config });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
