const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { VerifySaljeteConfig } = require("../../schemas");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("verifysaljete")
    .setDescription("Napravi privremenu verifikaciju za otključavanje kanala")
    .addChannelOption(opt => opt.setName("kanal").setDescription("Kanal gde se šalje poruka").setRequired(true))
    .addStringOption(opt => opt.setName("naslov").setDescription("Naslov poruke").setRequired(true))
    .addStringOption(opt => opt.setName("opis").setDescription("Opis poruke (za novi red piši \\n)").setRequired(true))
    .addStringOption(opt => opt.setName("dugme").setDescription("Tekst na dugmetu").setRequired(true))
    .addStringOption(opt => opt.setName("kanali").setDescription("Kanali koji se otključavaju, odvojeni zarezom (#kanal1, #kanal2)").setRequired(true))
    .addIntegerOption(opt => opt.setName("minuta").setDescription("Koliko minuta ostaju otključani").setRequired(true).setMinValue(1))
    .addStringOption(opt => opt.setName("tag")
      .setDescription("Tag uz poruku")
      .setRequired(false)
      .addChoices(
        { name: "@everyone", value: "@everyone" },
        { name: "@here", value: "@here" },
        { name: "Bez taga", value: "none" }
      ))
    .addStringOption(opt => opt.setName("boja").setDescription("Boja embeda (hex, npr. #5865F2)").setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const kanalPoruke = interaction.options.getChannel("kanal");
    const naslov = interaction.options.getString("naslov");
    const opis = interaction.options.getString("opis").replace(/\\n/g, "\n");
    const dugmeTekst = interaction.options.getString("dugme");
    const kanaliInput = interaction.options.getString("kanali");
    const minuta = interaction.options.getInteger("minuta");
    const tag = interaction.options.getString("tag") || "none";
    const boja = interaction.options.getString("boja") || "#5865F2";

    const ids = kanaliInput.match(/\d{17,20}/g);
    if (!ids || ids.length === 0) {
      return interaction.editReply("❌ Nisi uneo validne kanale!");
    }

    const guild = interaction.guild;

    // Zaključaj kanale za @everyone
    for (const channelId of ids) {
      try {
        const channel = await guild.channels.fetch(channelId);
        if (channel) {
          await channel.permissionOverwrites.edit(guild.id, { ViewChannel: false });
        }
      } catch (e) {
        console.error(`Greška pri zaključavanju kanala ${channelId}:`, e.message);
      }
    }

    const embed = new EmbedBuilder()
      .setColor(boja)
      .setTitle(naslov)
      .setDescription(opis)
      .setFooter({ text: `Pristup traje ${minuta} minuta` })
      .setTimestamp();

    const tagContent = tag === "none" ? null : tag;

    const poruka = await kanalPoruke.send({
      content: tagContent,
      embeds: [embed],
      allowedMentions: { parse: ["everyone"] },
    });

    const dugme = new ButtonBuilder()
      .setCustomId(`verifysaljete_${poruka.id}`)
      .setLabel(dugmeTekst)
      .setStyle(ButtonStyle.Success);

    const row = new ActionRowBuilder().addComponents(dugme);
    await poruka.edit({ components: [row] });

    await VerifySaljeteConfig.create({
      guildId: guild.id,
      messageId: poruka.id,
      unlockChannelIds: ids,
      timerMinutes: minuta,
    });

    await interaction.editReply(`✅ Verifikacija postavljena u <#${kanalPoruke.id}>!\n🔒 Zaključani kanali: ${ids.map(id => `<#${id}>`).join(", ")}`);
  }
};