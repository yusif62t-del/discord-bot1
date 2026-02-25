const { Collection } = require('discord.js');
const config = require('../config.json');

const badWords = [
    "كل تبن","تبن","زق","امك","ابوك","كلب","غبي",
    "كس","كس امك","قواد","شرموط","قحبه","انيك","كل زق"
];

module.exports = {
    name: 'messageCreate',

    async execute(message, client, db, saveDB) {

        if (!message.guild) return;
        if (message.author.bot) return;

        const content = message.content.toLowerCase();

        // ==============================
        // ✅ نظام الحماية (قبل الأوامر)
        // ==============================

        if (!client.isWhitelisted || !client.isWhitelisted(message.author.id)) {

            // ===== منع الروابط =====
            const linkRegex = /(https?:\/\/|discord\.gg|www\.)/gi;

            if (linkRegex.test(content)) {

                await message.delete().catch(() => {});

                await message.member.timeout(
                    7 * 24 * 60 * 60 * 1000,
                    "نشر روابط"
                ).catch(() => {});

                return message.channel.send(
                    `🚫 ${message.author} تم إعطاؤك تايم اوت أسبوع بسبب نشر رابط`
                );
            }

            // ===== نظام السب =====
            if (badWords.some(word => content.includes(word))) {

                await message.delete().catch(() => {});

                if (!db.warnings) db.warnings = {};
                if (!db.warnings[message.author.id])
                    db.warnings[message.author.id] = 0;

                db.warnings[message.author.id]++;
                saveDB();

                const count = db.warnings[message.author.id];

                if (count === 1) {
                    return message.channel.send(
                        `⚠️ ${message.author} تحذير أول بسبب السب`
                    );
                }

                if (count === 2) {
                    await message.member.timeout(
                        5 * 60 * 1000,
                        "المخالفة الثانية - سب"
                    ).catch(() => {});

                    return message.channel.send(
                        `⏳ ${message.author} تم إعطاؤك تايم اوت 5 دقائق`
                    );
                }

                if (count >= 3) {
                    await message.guild.members.ban(
                        message.author.id,
                        { reason: "المخالفة الثالثة - سب" }
                    ).catch(() => {});

                    delete db.warnings[message.author.id];
                    saveDB();

                    return message.channel.send(
                        `🔨 ${message.author.tag} تم تبنيده`
                    );
                }
            }
        }

        // ==============================
        // ✅ نظام الأوامر
        // ==============================

        if (!message.content.startsWith(config.prefix)) return;

        const args = message.content
            .slice(config.prefix.length)
            .trim()
            .split(/ +/);

        const commandName = args.shift()?.toLowerCase();

        const command =
            client.commands.get(commandName) ||
            client.commands.find(
                cmd => cmd.aliases && cmd.aliases.includes(commandName)
            );

        if (!command) return;

        if (command.ownerOnly && message.author.id !== config.ownerId) {
            return message.reply('❌ هذا الأمر متاح فقط لمالك البوت!');
        }

        if (command.permissions &&
            !message.member.permissions.has(command.permissions)) {
            return message.reply('❌ ليس لديك الصلاحيات الكافية!');
        }

        if (!client.cooldowns) client.cooldowns = new Collection();

        if (!client.cooldowns.has(command.name)) {
            client.cooldowns.set(command.name, new Collection());
        }

        const now = Date.now();
        const timestamps = client.cooldowns.get(command.name);
        const cooldownAmount = (command.cooldown || 3) * 1000;

        if (timestamps.has(message.author.id)) {
            const expirationTime =
                timestamps.get(message.author.id) + cooldownAmount;

            if (now < expirationTime) {
                const timeLeft = (expirationTime - now) / 1000;
                return message.reply(
                    `⏱️ انتظر ${timeLeft.toFixed(1)} ثانية`
                );
            }
        }

        timestamps.set(message.author.id, now);
        setTimeout(
            () => timestamps.delete(message.author.id),
            cooldownAmount
        );

        try {
            await command.execute(message, args, client, db, saveDB);
        } catch (error) {
            console.error(error);
            message.reply('❌ حدث خطأ أثناء تنفيذ الأمر!');
        }
    }
};