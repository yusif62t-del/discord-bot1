module.exports = {
    name: 'restore',
    description: 'استرجاع رتب الأعضاء من النسخة الاحتياطية',
    ownerOnly: true, // يخليه للمالك فقط

    async execute(message, args, client, db, saveDB) {

        const guild = message.guild;

        if (!db.backup || !db.backup.members.length) {
            return message.reply('❌ لا توجد نسخة احتياطية محفوظة');
        }

        await message.reply('⏳ جاري استرجاع الرتب...');

        await guild.members.fetch();

        for (const memberData of db.backup.members) {

            const member = guild.members.cache.get(memberData.id);
            if (!member) continue;

            const validRoles = memberData.roles.filter(roleId => {
                const role = guild.roles.cache.get(roleId);
                return role && role.editable;
            });

            try {
                await member.roles.set(validRoles);
                console.log(`تمت إعادة الرتب لـ ${member.user.tag}`);
            } catch (err) {
                console.log(`فشل إعطاء الرتب لـ ${memberData.id}`);
            }
        }

        message.channel.send('✅ تم استرجاع الرتب بنجاح');
    }
};