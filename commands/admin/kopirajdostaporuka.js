const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, WebhookClient, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kopirajdostaporuka")
    .setDescription("Kopira više poruka odjednom u različite kanale")
    .addStringOption(option =>
      option.setName("lista")
        .setDescription("ID poruke-ID kanala, svaki par u novom redu (koristi \\n)")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const lista = interaction.options.getString("lista").replace(/\\n/g, "\n");
    const linije = lista.split("\n").map(l => l.trim()).filter(l => l.length > 0);

    let uspesno = 0;
    let neuspesno = 0;
    let greske = [];

    for (const linija of linije) {
      // Podrzava format "porukaid-kanalid" ili "porukaid kanalid" ili "porukaid,kanalid"
      const delovi = linija.split(/[-, ]+/).filter(d => d.length > 0);

      if (delovi.length < 2) {
        neuspesno++;
        greske.push(`Loš format: ${linija}`);
        continue;
      }

      const porukaid = delovi[0];
      const ciljKanalId = delovi[1];

      try {
        // Pronadji originalni kanal - prvo probaj trenutni kanal, pa fetch po serveru
        let izvorniKanal = null;
        const guild = interaction.guild;
        await guild.channels.fetch();

        for (const [, ch] of guild.channels.cache) {
          if (!ch.isTextBased?.()) continue;
          try {
            const test = await ch.messages.fetch(porukaid).catch(() => null);
            if (test) {
              izvorniKanal = ch;
              break;
            }
          } catch {}
        }

        if (!izvorniKanal) {
          neuspesno++;
          greske.push(`Poruka ${porukaid} nije nađena ni u jednom kanalu`);
          continue;
        }

        const poruka = await izvorniKanal.messages.fetch(porukaid);

        const ciljKanal = await interaction.client.channels.fetch(ciljKanalId).catch(() => null);
        if (!ciljKanal) {
          neuspesno++;
          greske.push(`Kanal ${ciljKanalId} nije nađen`);
          continue;
        }

        // Webhook
        const webhooks = await ciljKanal.fetchWebhooks();
        let webhook = webhooks.find(w => w.owner?.id === interaction.client.user.id);
        if (!webhook) {
          webhook = await ciljKanal.createWebhook({
            name: "Kopiraj Poruku",
            avatar: interaction.client.user.displayAvatarURL(),
          });
        }
        const webhookClient = new WebhookClient({ id: webhook.id, token: webhook.token });

        // Kopiraj dugmad (samo link dugmad)
        let kopiraniRedovi = undefined;
        if (poruka.components && poruka.components.length > 0) {
          kopiraniRedovi = [];
          for (const red of poruka.components) {
            const noviRed = new ActionRowBuilder();
            for (const komponenta of red.components) {
              if (komponenta.style === ButtonStyle.Link && komponenta.url) {
                const noviDugme = new ButtonBuilder()
                  .setLabel(komponenta.label || "Otvori link")
                  .setStyle(ButtonStyle.Link)
                  .setURL(komponenta.url);
                if (komponenta.emoji) noviDugme.setEmoji(komponenta.emoji);
                noviRed.addComponents(noviDugme);
              }
            }
            if (noviRed.components.length > 0) kopiraniRedovi.push(noviRed);
          }
          if (kopiraniRedovi.length === 0) kopiraniRedovi = undefined;
        }

        const options = {
          username: poruka.author.username,
          avatarURL: poruka.author.displayAvatarURL(),
          content: poruka.content || undefined,
          embeds: poruka.embeds.length > 0 ? poruka.embeds.map(e => EmbedBuilder.from(e)) : undefined,
          files: poruka.attachments.size > 0 ? [...poruka.attachments.values()].map(a => a.url) : undefined,
          components: kopiraniRedovi,
        };

        await webhookClient.send(options);
        uspesno++;

        // Mala pauza da ne udarimo rate limit
        await new Promise(r => setTimeout(r, 800));

      } catch (err) {
        neuspesno++;
        greske.push(`${linija}: ${err.message}`);
      }
    }

    let rezultat = `✅ Uspešno kopirano: **${uspesno}**\n❌ Neuspešno: **${neuspesno}**`;
    if (greske.length > 0) {
      rezultat += `\n\n**Greške:**\n${greske.slice(0, 10).join("\n")}`;
      if (greske.length > 10) rezultat += `\n...i još ${greske.length - 10}`;
    }

    await interaction.editReply(rezultat.slice(0, 1900));
  }
};