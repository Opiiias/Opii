const { Events } = require("discord.js");
const { ServerConfig } = require("../schemas");

module.exports = {
  name: Events.MessageReactionAdd,
  async execute(reaction, user) {
    if (user.bot) return;

    try {
      if (reaction.partial) await reaction.fetch();
    } catch {
      return;
    }

    const guild = reaction.message.guild;
    if (!guild) return;

    const config = await ServerConfig.findOne({ guildId: guild.id });
    if (!config?.verifyReactions?.length) return;

    const emojiIdentifier = reaction.emoji.id || reaction.emoji.name;

    const match = config.verifyReactions.find(vr =>
      vr.messageId === reaction.message.id &&
      (vr.emoji === emojiIdentifier || vr.emoji === reaction.emoji.name)
    );

    if (!match) return;

    try {
      const member = await guild.members.fetch(user.id);
      const rol = await guild.roles.fetch(match.roleId);

      if (!rol) return;
      if (member.roles.cache.has(rol.id)) return;

      await member.roles.add(rol);
    } catch (e) {
      console.error("Greška pri dodeli rola preko reakcije:", e.message);
    }
  }
};