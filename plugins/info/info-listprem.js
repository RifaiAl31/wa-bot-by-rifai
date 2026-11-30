// info/info-listprem — satu file: metadata + kode fitur (gabungan dari engine2/plugins/info/info-listprem.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "listpremiums"
  ],
  "category": "info",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur listpremiums (dari LUXURY-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/info").split('\\').join('/')
module.exports = __vx.plugin("info/info-listprem", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/info-listprem.js'
  const __vxExports = {};
  let handler = async (m) => {
  	let response = '• *PREMIUM SUBSCRIPTION*\n\n';
  	let totalPremium = 0;
  
  	for (let user in global.db.data.users) {
  		if (global.db.data.users[user].premium) {
  			let number = user.split('@')[0];
  			let name = global.db.data.users[user].name || '';
  			let days = Math.abs(Math.floor((global.db.data.users[user].premiumTime - new Date()) / (24 * 60 * 60 * 1000)));
  			let hours = Math.abs(Math.floor((global.db.data.users[user].premiumTime - new Date()) / (60 * 60 * 1000))) % 24;
  			let minutes = Math.abs(Math.floor((global.db.data.users[user].premiumTime - new Date()) / (60 * 1000))) % 60;
  
  			response += `∝───────•••───────\n◦  *${number}*\n•  ${name}\n*Active period*: ${days} Hari ${hours} Jam ${minutes} Menit\n∝───────•••───────\n`;
  
  			totalPremium++;
  		}
  	}
  
  	response += `┌  ◦  Total Premium : *${totalPremium}*\n`;
  	response += '└  ◦  Upgrade Premium: *.owner*';
  
  	m.reply(response, m.from, {
  		contextInfo: {
  			mentionedJid: Object.keys(global.db.data.users).filter((jid) => global.db.data.users[jid].premium),
  		},
  	});
  };
  
  handler.help = ['listpremium'];
  handler.command = /^(listprem(ium|iums)?)$/i;
  handler.tags = ['info'];
  
  const __vxDefault = handler;
  
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
