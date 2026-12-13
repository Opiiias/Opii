const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { ServerConfig } = require("../../schemas");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("brisilinkove")
    .setDescription("Automatski briše sve linkove u određenim kanalima")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(sub => sub
      .setName("ukljuci")
      .setDescription("Uključi brisanje linkova"))
    .addSubcommand(sub => sub
      .setName("iskljuci")
      .setDescription("Isključi brisanje linkova"))
    .addSubcommand(sub => sub
      .setName("dodaj-kanale")
      .setDescription("Dodaj kanale gde se brišu linkovi")
      .addStringOption(opt => opt.setName("kanali").setDescription("Kanali odvojeni zarezom (#kanal1, #kanal2)").setRequired(true)))
    .addSubcommand(sub => sub
      .setName("ukloni-kanale")
      .setDescription("Ukloni kanale iz liste")
      .addStringOption(opt => opt.setName("kanali").setDescription("Kanali odvojeni zarezom").setRequired(true)))
    .addSubcommand(sub => sub
      .setName("akcija")
      .setDescription("Šta se dešava onome ko pošalje link")
      .addStringOption(opt => opt.setName("tip")
        .setDescription("Akcija")
        .setRequired(true)
        .addChoices(
          { name: "Samo obriši", value: "none" },
          { name: "Timeout", value: "timeout" },
          { name: "Kick", value: "kick" },
          { name: "Ban", value: "ban" }
        ))
      .addIntegerOption(opt => opt.setName("minuta").setDescription("Minuti (timeout) ili dani (ban), minimum 1").setRequired(false).setMinValue(1)))
    .addSubcommand(sub => sub
      .setName("info")
      .setDescription("Prikaži podešavanja")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    await ServerConfig.findOneAndUpdate(
      { guildId },
      { $setOnInsert: { guildId, guildName: interaction.guild.name } },
      { upsert: true, new: true }
    );

    if (sub === "ukljuci") {
      await ServerConfig.updateOne({ guildId }, { "brisiLinkove.enabled": true });
      return interaction.reply({ content: "✅ Brisanje linkova UKLJUČENO!", ephemeral: true });
    }

    if (sub === "iskljuci") {
      await ServerConfig.updateOne({ guildId }, { "brisiLinkove.enabled": false });
      return interaction.reply({ content: "❌ Brisanje linkova ISKLJUČENO!", ephemeral: true });
    }

    if (sub === "dodaj-kanale") {
      const input = interaction.options.getString("kanali");
      const ids = input.match(/\d{17,20}/g);
      if (!ids || ids.length === 0) {
        return interaction.reply({ content: "❌ Nisi uneo validne kanale!", ephemeral: true });
      }
      await ServerConfig.updateOne({ guildId }, { $addToSet: { "brisiLinkove.kanali": { $each: ids } } });
      return interaction.reply({ content: `✅ Dodato ${ids.length} kanala: ${ids.map(id => `<#${id}>`).join(", ")}`, ephemeral: true });
    }

    if (sub === "ukloni-kanale") {
      const input = interaction.options.getString("kanali");
      const ids = input.match(/\d{17,20}/g);
      if (!ids || ids.length === 0) {
        return interaction.reply({ content: "❌ Nisi uneo validne kanale!", ephemeral: true });
      }
      await ServerConfig.updateOne({ guildId }, { $pull: { "brisiLinkove.kanali": { $in: ids } } });
      return interaction.reply({ content: `✅ Uklonjeno ${ids.length} kanala.`, ephemeral: true });
    }

    if (sub === "akcija") {
      const tip = interaction.options.getString("tip");
      const minuta = interaction.options.getInteger("minuta") || 1;
      await ServerConfig.updateOne({ guildId }, {
        "brisiLinkove.akcija": tip,
        "brisiLinkove.vreme": minuta
      });
      return interaction.reply({
        content: `✅ Akcija postavljena: **${tip.toUpperCase()}**${tip === "timeout" ? ` (${minuta} min)` : tip === "ban" ? ` (${minuta} dana)` : ""}`,
        ephemeral: true
      });
    }

    if (sub === "info") {
      const config = await ServerConfig.findOne({ guildId });
      const bl = config?.brisiLinkove;
      return interaction.reply({
        content:
          `**Brisi Linkove podešavanja:**\n` +
          `Status: ${bl?.enabled ? "🟢 Uključeno" : "🔴 Isključeno"}\n` +
          `Akcija: ${bl?.akcija?.toUpperCase() || "Nije postavljena"}\n` +
          `Kanali: ${bl?.kanali?.length ? bl.kanali.map(id => `<#${id}>`).join(", ") : "Nema kanala"}`,
        ephemeral: true
      });
    }
  },
};