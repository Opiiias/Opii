const { Events, EmbedBuilder } = require("discord.js");
const { CustomCommand, VerifySaljeteConfig, TempAccess } = require("../schemas");

module.exports = {
  name: Events.InteractionCreate,
  once: false,
  async execute(interaction, client) {
    // Select menu za dajmirolsrv
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith("dajrol_")) {
      await interaction.deferUpdate();

      const [, serverId, userId] = interaction.customId.split("_");
      const rolId = interaction.values[0];

      try {
        const guild = await interaction.client.guilds.fetch(serverId);
        const member = await guild.members.fetch(userId);
        const rol = await guild.roles.fetch(rolId);

        if (member.roles.cache.has(rol.id)) {
          return interaction.editReply({
            content: `❌ Korisnik već ima rol **${rol.name}**!`,
            components: []
          });
        }

        await member.roles.add(rol);
        await interaction.editReply({
          content: `✅ Uspešno dodat rol **${rol.name}** korisniku **${member.user.tag}** na serveru **${guild.name}**!`,
          components: []
        });
      } catch (e) {
        await interaction.editReply({
          content: `❌ Greška pri dodeli rola: ${e.message}`,
          components: []
        });
      }
      return;
    }

    // Modal submit za ispraviporuku
    if (interaction.isModalSubmit() && interaction.customId.startsWith("ispraviporuku_")) {
      const delovi = interaction.customId.replace("ispraviporuku_", "").split("_");
      const kanalId = delovi[0];
      const porukaid = delovi[1];

      try {
        const kanal = await interaction.client.channels.fetch(kanalId);
        const poruka = await kanal.messages.fetch(porukaid);
        const noviEmbed = EmbedBuilder.from(poruka.embeds[0]);

        const noviNaslov = interaction.fields.getTextInputValue("naslov");
        const noviOpis = interaction.fields.getTextInputValue("opis");
        const noviLink = interaction.fields.getTextInputValue("link");
        const novaSlika = interaction.fields.getTextInputValue("slika");

        if (noviNaslov) noviEmbed.setTitle(noviNaslov);
        if (noviOpis) noviEmbed.setDescription(noviOpis);
        if (noviLink) noviEmbed.setURL(noviLink);
        if (novaSlika) noviEmbed.setImage(novaSlika);

        await poruka.edit({ embeds: [noviEmbed] });
        await interaction.reply({ content: "✅ Poruka je uspešno izmenjena!", ephemeral: true });
      } catch (err) {
        await interaction.reply({ content: `❌ Greška: ${err.message}`, ephemeral: true });
      }
      return;
    }

    // Dugme za verifysaljete
    if (interaction.isButton() && interaction.customId.startsWith("verifysaljete_")) {
      const messageId = interaction.customId.replace("verifysaljete_", "");
      await interaction.deferReply({ ephemeral: true });

      try {
        const config = await VerifySaljeteConfig.findOne({ messageId });
        if (!config) {
          return interaction.editReply("❌ Ova verifikacija više nije aktivna.");
        }

        const guild = interaction.guild;
        const member = interaction.member;
        const expiresAt = new Date(Date.now() + config.timerMinutes * 60 * 1000);

        for (const channelId of config.unlockChannelIds) {
          try {
            const channel = await guild.channels.fetch(channelId);
            if (!channel) continue;

            await channel.permissionOverwrites.edit(member.id, { ViewChannel: true });

            await TempAccess.findOneAndUpdate(
              { guildId: guild.id, userId: member.id, channelId },
              { expiresAt },
              { upsert: true }
            );
          } catch (e) {
            console.error(`Greška pri otključavanju kanala ${channelId}:`, e.message);
          }
        }

        const kanaliTekst = config.unlockChannelIds.map(id => `<#${id}>`).join(", ");
        await interaction.editReply(
          `✅ Otključali ste na **${config.timerMinutes} minuta** kanale: ${kanaliTekst}\n\n` +
          `Kada istekne dozvola, samo opet kliknite dugme za verifikaciju kako bi vam se ponovo otključalo.`
        );
      } catch (e) {
        await interaction.editReply(`❌ Greška: ${e.message}`);
      }
      return;
    }

    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (command) {
      try {
        await command.execute(interaction, client);
      } catch (err) {
        console.error(`❌ Greška u komandi ${interaction.commandName}:`, err);
        const msg = { content: "❌ Greška pri izvršavanju komande.", ephemeral: true };
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(msg);
        } else {
          await interaction.reply(msg);
        }
      }
      return;
    }

    if (!interaction.guild) return;

    const custom = await CustomCommand.findOne({
      guildId: interaction.guild.id,
      name: interaction.commandName,
    });

    if (custom) {
      const embed = new EmbedBuilder()
        .setColor(custom.color || "#5865F2")
        .setTitle(custom.name.charAt(0).toUpperCase() + custom.name.slice(1))
        .setDescription(custom.description);

      if (custom.imageUrl) embed.setImage(custom.imageUrl);
      if (custom.link) embed.setURL(custom.link);

      embed.setFooter({ text: `Opii Bot • ${interaction.guild.name}` }).setTimestamp();
      await interaction.reply({ embeds: [embed] });
    }
  },
};