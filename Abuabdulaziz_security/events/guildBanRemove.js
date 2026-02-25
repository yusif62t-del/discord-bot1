const { EmbedBuilder, AuditLogEvent } = require("discord.js");

module.exports = {
  name: "guildBanRemove",
  async execute(ban) {

    const { guild, user } = ban;

    const fetchedLogs = await guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.MemberBanRemove
    });

    const unbanLog = fetchedLogs.entries.first();
    if (!unbanLog) return;

    const { executor, target } = unbanLog;
    if (target.id !== user.id) return;

    const logChannel = guild.channels.cache.get("LOG_CHANNEL_ID");
    if (!logChannel) return;

    const embed = new EmbedBuilder()
      .setColor("Orange")
      .setTitle("⚠️ محاولة فك بان غير مصرح!")
      .setDescription(`
**المخالف:** ${executor} (${executor.id})
**الشخص المفكوك عنه البان:** ${user} (${user.id})
**الإجراء:** بند المخالف
      `)
      .setTimestamp();

    await guild.members.ban(executor.id, {
      reason: "محاولة فك بان غير مصرح بها"
    }).catch(() => {});

    logChannel.send({ embeds: [embed] });
  }
};