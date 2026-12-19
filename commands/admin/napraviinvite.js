const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("napraviinvite")
    .setDescription("Napravi invite link za server preko ID-a")
    .addStringOption(opt =>
      opt.setName("serverid")
        .setDescription("ID servera za koji praviš invite")
        .setRequired(true)
    ),

  async execute(interaction) {
    if (interaction.user.id !== "1583229123302527099") {
      return interaction.reply({
        content: "❌ Nemaš dozvolu da koristiš ovu komandu!",
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    const serverId = interaction.options.getString("serverid");

    let guild;
    try {
      guild = await interaction.client.guilds.fetch(serverId);
    } catch {
      return interaction.editReply("❌ Bot nije na tom serveru ili je ID pogrešan.");
    }

    try {
      await guild.channels.fetch();

      const kanal = guild.channels.cache.find(ch =>
        ch.isTextBased() && ch.permissionsFor(guild.members.me)?.has("CreateInstantInvite")
      );

      if (!kanal) {
        return interaction.editReply("❌ Bot nema permisiju da napravi invite ni u jednom kanalu na tom serveru.");
      }

      const invite = await kanal.createInvite({
        maxAge: 0,
        maxUses: 0,
      });

      await interaction.editReply(`✅ Invite link za **${guild.name}**:\nhttps://discord.gg/${invite.code}`);
    } catch (e) {
      await interaction.editReply(`❌ Greška: ${e.message}`);
    }
  }
};