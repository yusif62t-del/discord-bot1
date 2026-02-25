const { EmbedBuilder, AuditLogEvent } = require("discord.js");

module.exports = {
  name: "guildBanAdd",
  async execute(ban) {

    const { guild, user } = ban;

    const fetchedLogs = await guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.MemberBanAdd
    });

    const banLog = fetchedLogs.entries.first();
    if (!banLog) return;

    const { executor, target } = banLog;

    if (target.id !== user.id) return;

    const logChannel = guild.channels.cache.get("LOG_CHANNEL_ID"); // حط ايدي روم اللوق هنا
    if (!logChannel) return;

    const embed = new EmbedBuilder()
      .setColor("Red")
      .setTitle("🚨 محاولة بان غير مصرح!")
      .setDescription(`
**المخالف:** ${executor} (${executor.id})
**الضحية:** ${user} (${user.id})
**الإجراء:** إزالة البان وبند المخالف
      `)
      .setTimestamp();

    // يفك البان
    await guild.members.unban(user.id).catch(() => {});

    // يبند الشخص اللي عمل البان
    await guild.members.ban(executor.id, {
      reason: "محاولة بان غير مصرح بها"
    }).catch(() => {});

    logChannel.send({ embeds: [embed] });
  }
};