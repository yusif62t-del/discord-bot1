const chalk = require('chalk');
const config = require('../config.json');

module.exports = {
    name: 'clientReady',
    once: true,

    async execute(_, client, db, saveDB) {

        console.log(chalk.green.bold('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
        console.log(chalk.cyan.bold('           🛡️  بوت الحماية الاحترافي  🛡️'));
        console.log(chalk.green.bold('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
        console.log(chalk.yellow(`┌─ اسم البوت: ${chalk.white(client.user.tag)}`));
        console.log(chalk.yellow(`├─ عدد السيرفرات: ${chalk.white(client.guilds.cache.size)}`));
        console.log(chalk.yellow(`├─ عدد الأعضاء: ${chalk.white(client.users.cache.size)}`));
        console.log(chalk.yellow(`├─ البادئة: ${chalk.white(config.prefix)}`));
        console.log(chalk.yellow(`└─ الحالة: ${chalk.green.bold('متصل ✅')}`));
        console.log(chalk.green.bold('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
        console.log(chalk.magenta('🔰 جميع أنظمة الحماية مفعلة'));
        console.log(chalk.green.bold('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'));

        // ================= تأكد من وجود backup =================
        if (!db.backup) {
            db.backup = {
                roles: [],
                channels: [],
                members: []
            };
        }

        // ================= تغيير اسم البوت (اختياري) =================
        if (config.botName && config.botName !== client.user.username) {
            try {
                await client.user.setUsername(config.botName);
                console.log(chalk.green(`✅ تم تغيير اسم البوت إلى: ${config.botName}`));
            } catch (error) {
                console.log(chalk.red('❌ فشل تغيير اسم البوت (Rate Limit)'));
            }
        }

        // ================= تعيين حالة البوت =================
        client.user.setPresence({
            activities: [{
                name: `${config.prefix}help | حماية احترافية`,
                type: 3
            }],
            status: 'dnd'
        });

        // ================= إنشاء نسخة احتياطية أولية =================
        const guild = client.guilds.cache.get(config.guildId);

        if (!guild) {
            console.log(chalk.red('❌ لم يتم العثور على السيرفر في config.guildId'));
            return;
        }

        if (!config.backupEnabled) {
            console.log(chalk.yellow('⚠️ نظام النسخ الاحتياطي غير مفعل في الإعدادات'));
            saveDB();
            return;
        }

        console.log(chalk.blue('📦 جاري إنشاء نسخة احتياطية أولية...'));

        try {

            await guild.roles.fetch();
            await guild.channels.fetch();
            await guild.members.fetch();

            db.backup.roles = guild.roles.cache.map(role => ({
                id: role.id,
                name: role.name,
                color: role.color,
                permissions: role.permissions.bitfield.toString(),
                position: role.position,
                hoist: role.hoist,
                mentionable: role.mentionable
            }));

            db.backup.channels = guild.channels.cache.map(channel => ({
                id: channel.id,
                name: channel.name,
                type: channel.type,
                position: channel.position,
                parentId: channel.parentId
            }));

            db.backup.members = guild.members.cache.map(member => ({
                id: member.id,
                username: member.user.username,
                roles: member.roles.cache.map(r => r.id)
            }));

            saveDB();

            console.log(chalk.green('✅ تم إنشاء النسخة الاحتياطية بنجاح\n'));

        } catch (error) {
            console.error(chalk.red('❌ فشل إنشاء النسخة الاحتياطية:'), error);
        }
    }
};