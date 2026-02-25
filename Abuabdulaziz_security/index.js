const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const fs = require('fs');
const config = require('./config.json');
const chalk = require('chalk');

const client = new Client({
    intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildBans,
    GatewayIntentBits.GuildEmojisAndStickers,
    GatewayIntentBits.GuildIntegrations,
    GatewayIntentBits.GuildWebhooks,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent
],
    partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction
    ]
});

client.commands = new Collection();
client.cooldowns = new Collection();


// ================= قاعدة البيانات =================

let db = {
    backup: {
        roles: [],
        channels: [],
        members: [],
        settings: {}
    },
    whitelist: config.whitelist || [],
    permanentRoles: config.permanentRoles || [],
    trustedUsers: {},
    warnings: {},
    antiRaid: { joins: [] }
};

function saveDB() {
    fs.writeFileSync('./database.json', JSON.stringify(db, null, 2));
}

// تحميل قاعدة البيانات إذا موجودة
if (fs.existsSync('./database.json')) {
    db = JSON.parse(fs.readFileSync('./database.json', 'utf8'));
}


// ================= تحميل الأوامر =================

if (fs.existsSync('./commands')) {
    const commandFiles = fs.readdirSync('./commands').filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
        const command = require(`./commands/${file}`);
        client.commands.set(command.name, command);
    }
}


// ================= تحميل الأحداث (النظام المصحح) =================

if (fs.existsSync('./events')) {
    const eventFiles = fs.readdirSync('./events').filter(file => file.endsWith('.js'));

    for (const file of eventFiles) {
        const event = require(`./events/${file}`);

        if (event.once) {
            client.once(event.name, (...args) => {
                event.execute(...args, client, db, saveDB);
            });
        } else {
            client.on(event.name, (...args) => {
                event.execute(...args, client, db, saveDB);
            });
        }
    }
}


// ================= دوال مساعدة =================

client.sendLog = async (embed) => {
    try {
        const logChannel = client.channels.cache.get(config.logChannelId);
        if (logChannel) await logChannel.send({ embeds: [embed] });
    } catch (error) {
        console.error('خطأ في إرسال اللوق:', error);
    }
};

client.isWhitelisted = (userId) => {
    return userId === config.ownerId || db.whitelist.includes(userId);
};


// ================= النسخ الاحتياطي التلقائي =================

function autoBackup() {
    if (!config.backupEnabled) return;

    setInterval(async () => {

        const guild = client.guilds.cache.get(config.guildId);
        if (!guild) return;

        console.log(chalk.blue('[نظام النسخ الاحتياطي] جاري الحفظ...'));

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
        console.log(chalk.green('[نظام النسخ الاحتياطي] تم الحفظ ✅'));

    }, config.autoBackupInterval || 600000);
}


// ================= تسجيل الدخول =================

cclient.login(process.env.TOKEN)
    .then(() => {
        console.log(chalk.green(`تم تسجيل الدخول كبوت ${client.user.tag}`));
        autoBackup();
    })
    .catch(error => {
        console.error(chalk.red('خطأ في تسجيل الدخول:'), error);
        process.exit(1);
    });

process.on('unhandledRejection', error => {
    console.error(chalk.red('خطأ غير معالج:'), error);
});

process.on('uncaughtException', error => {
    console.error(chalk.red('استثناء غير معالج:'), error);
});

module.exports = client;