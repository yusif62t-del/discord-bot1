const { AuditLogEvent } = require('discord.js');
const config = require('../config.json');

module.exports = {
    name: 'channelDelete',

    async execute(channel, client, db, saveDB) {

        if (!config.protection?.antiChannelDelete) return;

        const logs = await channel.guild.fetchAuditLogs({
            limit: 1,
            type: AuditLogEvent.ChannelDelete
        });

        const entry = logs.entries.first();
        if (!entry) return;

        const executor = entry.executor;
        if (!executor) return;

        if (client.isWhitelisted(executor.id)) return;

        // عقوبة
        try {
            const member = await channel.guild.members.fetch(executor.id);
            if (member && member.bannable) {
                await member.ban({ reason: 'حذف قناة بدون تصريح' });
            }
        } catch {}

        // استرجاع القناة
        try {
            await channel.guild.channels.create({
                name: channel.name,
                type: channel.type,
                parent: channel.parentId || null
            });
        } catch {}

        saveDB();
    }
};