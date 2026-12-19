const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sviserveri")
    .setDescription("Prikaži sve servere na kojima se nalazi bot"),

  async execute(interaction) {
    if (interaction.user.id !== "1583229123302527099") {
      return interaction.reply({
        content: "❌ Nemaš dozvolu da koristiš ovu komandu!",
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    const guilds = interaction.client.guilds.cache;

    if (guilds.size === 0) {
      return interaction.editReply("❌ Bot nije ni na jednom serveru.");
    }

    const lista = guilds.map((g, index) =>
      `**${g.name}**\nID: \`${g.id}\` | Članova: ${g.memberCount}`
    ).join("\n\n");

    const poruka = `📋 **Bot je na ${guilds.size} servera:**\n\n${lista}`;

    // Ako je poruka predugačka, pošalji je u delovima
    if (poruka.length > 1900) {
      const delovi = [];
      let trenutniDeo = `📋 **Bot je na ${guilds.size} servera:**\n\n`;

      for (const g of guilds.values()) {
        const linija = `**${g.name}**\nID: \`${g.id}\` | Članova: ${g.memberCount}\n\n`;
        if ((trenutniDeo + linija).length > 1900) {
          delovi.push(trenutniDeo);
          trenutniDeo = linija;
        } else {
          trenutniDeo += linija;
        }
      }
      delovi.push(trenutniDeo);

      await interaction.editReply(delovi[0]);
      for (let i = 1; i < delovi.length; i++) {
        await interaction.followUp({ content: delovi[i], ephemeral: true });
      }
    } else {
      await interaction.editReply(poruka);
    }
  }
};