const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { ServerConfig, BannedWord } = require("../../schemas");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("zabranjenereci")
    .setDescription("Upravljanje zabranjenim rečima")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(sub => sub
      .setName("dodaj")
      .setDescription("Dodaj zabranjenu reč")
      .addStringOption(opt => opt.setName("rec").setDescription("Reč koju zabranjuješ").setRequired(true)))
    .addSubcommand(sub => sub
      .setName("obrisi")
      .setDescription("Obriši zabranjenu reč")
      .addStringOption(opt => opt.setName("rec").setDescription("Reč koju uklanjaš").setRequired(true)))
    .addSubcommand(sub => sub
      .setName("lista")
      .setDescription("Prikaži sve zabranjene reči"))
    .addSubcommand(sub => sub
      .setName("akcija")
      .setDescription("Akcija kada neko napiše zabranjenu reč")
      .addStringOption(opt => opt.setName("tip")
        .setDescription("Akcija")
        .setRequired(true)
        .addChoices(
          { name: "Samo obriši", value: "delete" },
          { name: "Upozori", value: "warn" },
          { name: "Timeout", value: "timeout" },
          { name: "Kick", value: "kick" },
          { name: "Ban", value: "ban" }
        ))
      .addIntegerOption(opt => opt.setName("minuta").setDescription("Minuti timeouta (samo za timeout)").setRequired(false).setMinValue(1)))
    .addSubcommand(sub => sub
      .setName("ukljuci")
      .setDescription("Uključi AutoMod zabranjenih reči"))
    .addSubcommand(sub => sub
      .setName("iskljuci")
      .setDescription("Isključi AutoMod zabranjenih reči")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    const embed = new EmbedBuilder().setTimestamp().setFooter({ text: "Opii Bot" });

    await ServerConfig.findOneAndUpdate(
      { guildId },
      { $setOnInsert: { guildId, guildName: interaction.guild.name } },
      { upsert: true, new: true }
    );

    if (sub === "dodaj") {
      const rec = interaction.options.getString("rec").toLowerCase().trim();
      try {
        await BannedWord.create({ guildId, word: rec, addedBy: interaction.user.id });
        embed.setColor(0x2ecc71).setTitle("✅ Reč dodata").setDescription(`\`${rec}\``);
      } catch {
        embed.setColor(0xe74c3c).setTitle("❌ Greška").setDescription("Ta reč je već u listi.");
      }
    } else if (sub === "obrisi") {
      const rec = interaction.options.getString("rec").toLowerCase().trim();
      await BannedWord.deleteOne({ guildId, word: rec });
      embed.setColor(0xe74c3c).setTitle("✅ Reč obrisana").setDescription(`\`${rec}\``);
    } else if (sub === "lista") {
      const reci = await BannedWord.find({ guildId }).select("word");
      embed.setColor(0x3498db).setTitle("📋 Zabranjene reči")
        .setDescription(reci.length ? reci.map(r => `\`${r.word}\``).join(", ") : "Nema zabranjenih reči.");
    } else if (sub === "akcija") {
      const tip = interaction.options.getString("tip");
      const minuta = interaction.options.getInteger("minuta") || 10;
      await ServerConfig.updateOne({ guildId }, {
        "autoMod.bannedWords.action": tip,
        "autoMod.bannedWords.timeoutDuration": minuta
      });
      embed.setColor(0x3498db).setTitle("✅ Akcija postavljena").setDescription(`Akcija: **${tip.toUpperCase()}**${tip === "timeout" ? ` (${minuta} min)` : ""}`);
    } else if (sub === "ukljuci") {
      await ServerConfig.updateOne({ guildId }, {
        "autoMod.enabled": true,
        "autoMod.bannedWords.enabled": true
      });
      embed.setColor(0x2ecc71).setTitle("✅ AutoMod zabranjenih reči UKLJUČEN");
    } else if (sub === "iskljuci") {
      await ServerConfig.updateOne({ guildId }, { "autoMod.bannedWords.enabled": false });
      embed.setColor(0xe74c3c).setTitle("❌ AutoMod zabranjenih reči ISKLJUČEN");
    }

    return interaction.reply({ embeds: [embed], ephemeral: true });
  },
};