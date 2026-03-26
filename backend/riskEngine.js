const { db } = require('./database');

function escapeSql(val) {
     if (val === null || val === undefined) return 'NULL';
     if (typeof val === 'number') return val;
     return `'${val.toString().replace(/'/g, "''")}'`;
}

function getRiskKeywords() {
    try {
        const row = db.run("SELECT value FROM config WHERE key = 'keywords'");
        return row && row.length > 0 ? JSON.parse(row[0].value) : ['adult', 'sex', 'porn', 'gambling', 'bet', 'casino', 'violence', 'gore'];
    } catch (e) {
        return ['adult', 'sex', 'porn', 'gambling', 'bet', 'casino', 'violence', 'gore']; // Fallback
    }
}

function getDomainBlacklist() {
    try {
        const row = db.run("SELECT value FROM config WHERE key = 'blacklist'");
        return row && row.length > 0 ? JSON.parse(row[0].value) : [];
    } catch (e) {
        return [];
    }
}

function determineRiskLevel(score) {
    if (score <= 30) return 'low';
    if (score <= 70) return 'medium';
    return 'high';
}

const HIGH_RISK_KEYWORDS = [
    'porn', 'sex', 'xxx', 'x-rated', 'nsfw', 'naked', 'nudity', 'erotic', 'pussy', 'dick', 'cock', 'blowjob',
    'פורנו', 'סקס', 'עירום', 'מיני', 'יחסי מין', 'פורנוגרפיה',
    'casino', 'gambling', 'poker', 'slots', 'jackpot', 'betting', 'wagering',
    'הימורים', 'קזינו', 'פוקר', 'הימורי ספורט'
];

function analyzeText(text, isDomain = false) {
    if (!text) return { score: 0, reason: null, category: null };
    
    text = text.toLowerCase();
    
    // Check blacklist first if it's a domain
    if (isDomain) {
        const blacklist = getDomainBlacklist();
        if (blacklist.some(domain => text.includes(domain))) {
            return { score: 100, reason: 'Blacklisted domain', category: 'blacklist' };
        }
    }

    const keywords = getRiskKeywords();
    let score = 0;
    const matches = [];
    let isHighRiskHit = false;

    for (const keyword of keywords) {
        const kw = keyword.toLowerCase();
        if (text.includes(kw)) {
            // Check if it's a high-priority keyword
            if (HIGH_RISK_KEYWORDS.includes(kw)) {
                score = Math.max(score, 85); // Immediate high risk
                isHighRiskHit = true;
            } else {
                score += 35; // Increment for other keywords
            }
            matches.push(keyword);
        }
    }

    if (score > 0) {
        // Boost score if multiple matches
        if (matches.length > 1 && !isHighRiskHit) {
            score += 20;
        }

        return {
            score: Math.min(score, 100),
            reason: `Matched keywords: ${matches.join(', ')}`,
            category: 'keywords'
        };
    }

    return { score: 0, reason: null, category: null };
}

function analyzeRisk(entityId, type, url, domain, title) {
    // 1. Analyze domain
    const domainAnalysis = analyzeText(domain, true);
    if (domainAnalysis.score === 100) {
       saveRiskAnalysis(entityId, type, domainAnalysis.score, determineRiskLevel(domainAnalysis.score), domainAnalysis.reason, domainAnalysis.category);
       return;
    }

    // 2. Analyze URL & Title
    const urlAnalysis = analyzeText(url);
    const titleAnalysis = analyzeText(title);

    let maxScore = Math.max(urlAnalysis.score, titleAnalysis.score);
    let reason = 'Safe activity';
    let category = 'safe';

    if (maxScore > 0) {
        if (urlAnalysis.score >= titleAnalysis.score) {
            reason = urlAnalysis.reason;
            category = urlAnalysis.category;
        } else {
            reason = titleAnalysis.reason;
            category = titleAnalysis.category;
        }
        
        // Boost score if multiple signals
        if (urlAnalysis.score > 0 && titleAnalysis.score > 0) {
             maxScore = Math.min(maxScore + 20, 100);
        }
    }
    
    saveRiskAnalysis(entityId, type, maxScore, determineRiskLevel(maxScore), reason, category);
}

function saveRiskAnalysis(entityId, type, score, level, reason, category) {
    try {
        console.log(`[RiskEngine] Saving analysis for ${type} ${entityId}: level=${level}, score=${score}`);
        db.run(`
            INSERT INTO risk_analysis (entity_id, type, risk_score, risk_level, reason, category)
            VALUES (${escapeSql(entityId)}, ${escapeSql(type)}, ${escapeSql(score)}, ${escapeSql(level)}, ${escapeSql(reason)}, ${escapeSql(category)})
        `);
    } catch (error) {
        console.error('Error saving risk analysis inside riskEngine:', error);
    }
}

module.exports = {
    analyzeRisk,
    determineRiskLevel
};
