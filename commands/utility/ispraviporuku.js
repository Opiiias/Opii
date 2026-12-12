const { Events, EmbedBuilder, WebhookClient } = require("discord.js");
const { CustomCommand } = require("../schemas");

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

        if (poruka.webhookId) {
          // Poruka je poslata preko webhook-a, moramo da koristimo webhook za edit
          const webhooks = await kanal.fetchWebhooks();
          const webhook = webhooks.find(w => w.id === poruka.webhookId);

          if (!webhook) {
            return interaction.reply({ content: "❌ Ne mogu da nađem webhook koji je poslao ovu poruku.", ephemeral: true });
          }

          const webhookClient = new WebhookClient({ id: webhook.id, token: webhook.token });
          await webhookClient.editMessage(porukaid, { embeds: [noviEmbed] });
        } else {
          // Poruka je poslata direktno od bota
          await poruka.edit({ embeds: [noviEmbed] });
        }

        await interaction.reply({ content: "✅ Poruka je uspešno izmenjena!", ephemeral: true });
      } catch (err) {
        await interaction.reply({ content: `❌ Greška: ${err.message}`, ephemeral: true });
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