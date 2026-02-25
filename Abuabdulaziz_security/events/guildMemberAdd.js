const config = require('../config.json');

module.exports = {
    name: 'guildMemberAdd',

    async execute(member, client, db, saveDB) {

        if (!config.protection?.antiRaid) return;

        const now = Date.now();
        db.antiRaid.joins.push(now);

        // احذف الانضمامات القديمة
        db.antiRaid.joins = db.antiRaid.joins.filter(t => now - t < 10000);

        if (db.antiRaid.joins.length >= 5) {

            try {
                await member.ban({ reason: 'Raid detected' });
            } catch {}
        }

        saveDB();
    }
};