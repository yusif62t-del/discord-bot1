module.exports = {
    name: 'protection',

    async execute(message, args, client, db, saveDB) {

        if (!client.isWhitelisted(message.author.id))
            return message.reply('❌ ما عندك صلاحية.');

        const option = args[0];
        if (!option) return message.reply('اكتب: on / off');

        db.settings = db.settings || {};
        db.settings.protectionEnabled = option === 'on';

        saveDB();

        message.reply(`✅ تم ${option === 'on' ? 'تفعيل' : 'تعطيل'} نظام الحماية`);
    }
};