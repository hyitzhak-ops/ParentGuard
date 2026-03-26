const sqlite = require('sqlite-sync');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

const dbPath = path.join(dataDir, 'database.sqlite');
sqlite.connect(dbPath);

function initDb() {
    sqlite.run(`
        CREATE TABLE IF NOT EXISTS visits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            url TEXT NOT NULL,
            domain TEXT NOT NULL,
            title TEXT,
            start_time INTEGER NOT NULL,
            end_time INTEGER,
            duration INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    sqlite.run(`
        CREATE TABLE IF NOT EXISTS youtube_activity (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            video_id TEXT NOT NULL,
            title TEXT,
            channel TEXT,
            watch_time INTEGER DEFAULT 0,
            timestamp INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    sqlite.run(`
        CREATE TABLE IF NOT EXISTS risk_analysis (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            entity_id INTEGER NOT NULL,
            type TEXT NOT NULL CHECK(type IN ('visit', 'video')),
            risk_score INTEGER NOT NULL,
            risk_level TEXT NOT NULL CHECK(risk_level IN ('low', 'medium', 'high')),
            reason TEXT,
            category TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    sqlite.run(`
        CREATE TABLE IF NOT EXISTS config (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            key TEXT UNIQUE NOT NULL,
            value TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // Initialize default config if not exists
    const checkConfig = sqlite.run('SELECT count(*) as count FROM config');
    if (checkConfig && checkConfig[0].count === 0 || true) { // Force update for this task to ensure new keywords are present
        const defaultKeywords = [
            // Adult Content (English)
            'adult', 'sex', 'porn', 'xxx', 'x-rated', 'nsfw', 'naked', 'nudity', 'erotic', 'pussy', 'dick', 'cock', 'blowjob',
            // Adult Content (Hebrew)
            'פורנו', 'סקס', 'עירום', 'מיני', 'יחסי מין', 'פורנוגרפיה',
            // Gambling (English)
            'gambling', 'bet', 'casino', 'poker', 'slots', 'betting', 'wagering', 'jackpot', 'bookie', 'casino-online',
            // Gambling (Hebrew)
            'הימורים', 'קזינו', 'פוקר', 'הימורי ספורט', 'ווינר', 'טוטו',
            // Other Risks
            'violence', 'gore', 'weapon', 'drug'
        ];
        
        // Use a more robust check for existing config to avoid duplicates or just overwrite for now since it's a dev tool
        sqlite.run("DELETE FROM config WHERE key = 'keywords'");
        sqlite.run('INSERT INTO config (key, value) VALUES (?, ?)', ['keywords', JSON.stringify(defaultKeywords)]);
        
        // Also ensure blacklist exists
        const checkBlacklist = sqlite.run("SELECT count(*) as count FROM config WHERE key = 'blacklist'");
        if (checkBlacklist && checkBlacklist[0].count === 0) {
            sqlite.run('INSERT INTO config (key, value) VALUES (?, ?)', ['blacklist', JSON.stringify([])]);
        }
    }
}

module.exports = {
    db: sqlite,
    initDb,
    dbPath
};
