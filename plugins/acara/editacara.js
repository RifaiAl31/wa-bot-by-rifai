// .editacara ID — buka formulir Rich HTML dengan data lama terisi.
const wizard = require('../../lib/eventWizard')

module.exports = {
  name: 'editacara',
  command: ['editacara'],
  category: 'acara',
  emoji: '✏️',
  desc: 'Edit acara (hanya pembuat/owner)',
  usage: '<ID>',
  run: async (ctx) => {
    const res = await wizard.startEdit(ctx, ctx.args[0])
    if (res && res.error) await ctx.reply(`⚠️ ${res.error}`)
  }
}
