const { TempAccess } = require("../schemas");

module.exports = {
  name: "ready",
  once: true,
  async execute(client) {
    setInterval(async () => {
      try {
        const sada = new Date();
        const istekli = await TempAccess.find({ expiresAt: { $lte: sada } });

        for (const zapis of istekli) {
          try {
            const guild = await client.guilds.fetch(zapis.guildId);
            const channel = await guild.channels.fetch(zapis.channelId).catch(() => null);
            if (channel) {
              await channel.permissionOverwrites.delete(zapis.userId).catch(() => {});
            }
          } catch (e) {
            console.error("Greška pri zaključavanju isteklog pristupa:", e.message);
          }
          await TempAccess.deleteOne({ _id: zapis._id });
        }
      } catch (e) {
        console.error("TempAccess loop greška:", e.message);
      }
    }, 60 * 1000); // provera svakog minuta

    console.log("⏳ TempAccess checker pokrenut.");
  },
};