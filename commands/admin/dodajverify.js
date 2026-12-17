const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require("discord.js");
const { ServerConfig } = require("../../schemas");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("dodajverify")
    .setDescription("Postavi verifikacionu poruku sa emoji reakcijom za dobijanje rola")
    .addChannelOption(opt =>
      opt.setName("kanal")
        .setDescription("Kanal u koji se šalje poruka")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("poruka")
        .setDescription("Poruka koju bot šalje (za novi red piši \\n)")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("emoji")
        .setDescription("Emoji na koji član klikne (npr. ✅)")
        .setRequired(true)
    )
    .addRoleOption(opt =>
      opt.setName("rol")
        .setDescription("Rol koji se dodeljuje kada klikne emoji")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const kanal = interaction.options.getChannel("kanal");
    const poruka = interaction.options.getString("poruka").replace(/\\n/g, "\n");
    const emoji = interaction.options.getString("emoji");
    const rol = interaction.options.getRole("rol");
    const guildId = interaction.guild.id;

    const embed = new EmbedBuilder()
      .setColor("#5865F2")
      .setTitle("✅ Verifikacija")
      .setDescription(poruka)
      .setTimestamp()
      .setFooter({ text: "Opii Bot" });

    let posilataPoruka;
    try {
      posilataPoruka = await kanal.send({ embeds: [embed] });
      await posilataPoruka.react(emoji);
    } catch (e) {
      return interaction.reply({ content: `❌ Greška pri slanju poruke: ${e.message}`, ephemeral: true });
    }

    await ServerConfig.findOneAndUpdate(
      { guildId },
      { $setOnInsert: { guildId } },
      { upsert: true, new: true }
    );

    await ServerConfig.updateOne(
      { guildId },
      {
        $push: {
          "verifyReactions": {
            messageId: posilataPoruka.id,
            channelId: kanal.id,
            emoji: emoji,
            roleId: rol.id,
          }
        }
      }
    );

    await interaction.reply({
      content: `✅ Verifikaciona poruka postavljena u <#${kanal.id}>! Klik na ${emoji} daje rol **${rol.name}**.`,
      ephemeral: true
    });
  }
};