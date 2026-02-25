const { AuditLogEvent } = require('discord.js');
const config = require('../config.json');

module.exports = {
    name: 'roleDelete',

    async execute(role, client, db, saveDB) {

        if (!config.protection?.antiRoleDelete) return;

        const guild = role.guild;

        // ==========================
        // حفظ الأعضاء اللي كان عندهم الرتبة
        // ==========================
        await guild.members.fetch();

        const membersWithRole = guild.members.cache
            .filter(member => member.roles.cache.has(role.id))
            .map(member => member.id);

        // ==========================
        // معرفة من حذف الرتبة
        // ==========================
        const logs = await guild.fetchAuditLogs({
            limit: 1,
            type: AuditLogEvent.RoleDelete
        });

        const entry = logs.entries.first();
        if (!entry) return;

        const executor = entry.executor;
        if (!executor) return;

        if (executor.id === guild.ownerId) return;
        if (client.isWhitelisted(executor.id)) return;

        // ==========================
        // 🔨 تبنيد المخرب
        // ==========================
        try {
            const member = await guild.members.fetch(executor.id);
            if (member.bannable) {
                await member.ban({ reason: 'حذف رتبة بدون تصريح' });
            }
        } catch {}

        // ==========================
        // ♻️ إعادة إنشاء الرتبة
        // ==========================
        let newRole;
        try {
            newRole = await guild.roles.create({
                name: role.name,
                color: role.color,
                permissions: role.permissions,
                hoist: role.hoist,
                mentionable: role.mentionable,
                reason: "استرجاع تلقائي - نظام الحماية"
            });
        } catch {
            return;
        }

        // ==========================
        // 👥 إعادة الرتبة للأعضاء
        // ==========================
        for (const memberId of membersWithRole) {
            const member = guild.members.cache.get(memberId);
            if (!member) continue;

            try {
                await member.roles.add(newRole);
            } catch {}
        }

        saveDB();
    }
};