const { SlashCommandBuilder } = require("discord.js");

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
      option.setName("naslov")
        .setDescription("Novi naslov (ostavi prazno da ne menjaš)")
        .setRequired(false)
    )
    .addStringOption(option =>
      option.setName("link")
        .setDescription("Novi link (ostavi prazno da ne menjaš)")
        .setRequired(false)
    )
    .addStringOption(option =>
      option.setName("opis")
        .setDescription("Novi opis (ostavi prazno da ne menjaš)")
        .setRequired(false)
    )
    .addAttachmentOption(option =>
      option.setName("slika")
        .setDescription("Nova slika (ostavi prazno da ne menjaš)")
        .setRequired(false)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const porukaid = interaction.options.getString("porukaid");
    const noviNaslov = interaction.options.getString("naslov");
    const noviLink = interaction.options.getString("link");
    const noviOpis = interaction.options.getString("opis");
    const novaSlika = interaction.options.getAttachment("slika");

    let poruka;
    try {
      poruka = await interaction.channel.messages.fetch(porukaid);
    } catch (err) {
      return interaction.editReply(`❌ Ne mogu da nađem poruku u ovom kanalu. Greška: ${err.message}`);
    }

    if (poruka.author.id !== interaction.client.user.id) {
      return interaction.editReply("❌ Ova poruka nije poslata od strane bota, ne mogu da je izmenim.");
    }

    if (poruka.embeds.length === 0) {
      return interaction.editReply("❌ Ova poruka nema embed sadržaj za izmenu.");
    }

    const originalniEmbed = poruka.embeds[0];
    const { EmbedBuilder } = require("discord.js");
    const noviEmbed = EmbedBuilder.from(originalniEmbed);

    if (noviNaslov) noviEmbed.setTitle(noviNaslov);
    if (noviOpis) noviEmbed.setDescription(noviOpis);
    if (novaSlika) noviEmbed.setImage(novaSlika.url);
    if (noviLink) noviEmbed.setURL(noviLink);

    try {
      await poruka.edit({ embeds: [noviEmbed] });
      await interaction.editReply("✅ Poruka je uspešno izmenjena!");
    } catch (err) {
      await interaction.editReply(`❌ Greška pri izmeni: ${err.message}`);
    }
  }
};