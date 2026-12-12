const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ispraviporuku")
    .setDescription("Izmeni postojeću poruku koju je bot postavio")
    .addStringOption(option =>
      option.setName("porukaid")
        .setDescription("ID poruke koju želiš da izmeniš")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("kanalid")
        .setDescription("ID kanala gde se poruka nalazi (ako nije u ovom kanalu)")
        .setRequired(false)
    ),

  async execute(interaction) {
    const porukaid = interaction.options.getString("porukaid");
    const kanalidOpcija = interaction.options.getString("kanalid");

    let targetChannel = interaction.channel;
    if (kanalidOpcija) {
      try {
        targetChannel = await interaction.client.channels.fetch(kanalidOpcija);
      } catch (err) {
        return interaction.reply({ content: `❌ Ne mogu da nađem kanal. Greška: ${err.message}`, ephemeral: true });
      }
    }

    let poruka;
    try {
      poruka = await targetChannel.messages.fetch(porukaid);
    } catch (err) {
      return interaction.reply({ content: `❌ Ne mogu da nađem poruku. Greška: ${err.message}`, ephemeral: true });
    }

    if (poruka.author.id !== interaction.client.user.id) {
      return interaction.reply({ content: "❌ Ova poruka nije poslata od strane bota, ne mogu da je izmenim.", ephemeral: true });
    }

    if (poruka.embeds.length === 0) {
      return interaction.reply({ content: "❌ Ova poruka nema embed sadržaj za izmenu.", ephemeral: true });
    }

    const embed = poruka.embeds[0];

    const naslovInput = new TextInputBuilder()
      .setCustomId("naslov")
      .setLabel("Naslov")
      .setStyle(TextInputStyle.Short)
      .setValue(embed.title || "")
      .setRequired(false);

    const opisInput = new TextInputBuilder()
      .setCustomId("opis")
      .setLabel("Opis")
      .setStyle(TextInputStyle.Paragraph)
      .setValue(embed.description || "")
      .setRequired(false);

    const linkInput = new TextInputBuilder()
      .setCustomId("link")
      .setLabel("Link (URL embeda)")
      .setStyle(TextInputStyle.Short)
      .setValue(embed.url || "")
      .setRequired(false);

    const slikaInput = new TextInputBuilder()
      .setCustomId("slika")
      .setLabel("Link slike")
      .setStyle(TextInputStyle.Short)
      .setValue(embed.image?.url || "")
      .setRequired(false);

    const modal = new ModalBuilder()
      .setCustomId(`ispraviporuku_${targetChannel.id}_${porukaid}`)
      .setTitle("Izmeni poruku")
      .addComponents(
        new ActionRowBuilder().addComponents(naslovInput),
        new ActionRowBuilder().addComponents(opisInput),
        new ActionRowBuilder().addComponents(linkInput),
        new ActionRowBuilder().addComponents(slikaInput),
      );

    await interaction.showModal(modal);
  }
};