const { analyzeRisk } = require('./riskEngine');
const { db, initDb } = require('./database');
const fs = require('fs');
const path = require('path');

// Use a test database
const testDbPath = path.join(__dirname, 'data', 'test_database.sqlite');
if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

// We need to re-initialize the database with the test path
// Since database.js automatically connects on require, this is tricky.
// However, we can use the existing db since it's a dev environment.
// For verification, I'll just use the real db but with specific test IDs.

initDb(); // Ensure tables are ready

const testCases = [
    { url: 'https://www.888casino.com', domain: '888casino.com', title: 'Online Casino & Gambling', expected: 'high' },
    { url: 'https://www.pornhub.com', domain: 'pornhub.com', title: 'Pornhub: Free Porn Videos', expected: 'high' },
    { url: 'https://www.bet365.com', domain: 'bet365.com', title: 'bet365 - Online Sports Betting', expected: 'high' },
    { url: 'https://www.sex.com', domain: 'sex.com', title: 'Sex.com - domain', expected: 'high' },
    { url: 'https://www.google.com', domain: 'google.com', title: 'Google Search', expected: 'low' },
    { url: 'https://www.wikipedia.org', domain: 'wikipedia.org', title: 'Wikipedia', expected: 'low' },
    { url: 'https://www.hebrewgambling.co.il', domain: 'hebrewgambling.co.il', title: 'הימורים אונליין', expected: 'high' },
    { url: 'https://www.adultcontent.co.il', domain: 'adultcontent.co.il', title: 'פורנו בעברית', expected: 'high' }
];

console.log('--- Risk Analysis Verification ---');
console.log('Running tests...');

let passed = 0;
testCases.forEach((tc, index) => {
    const entityId = 999000 + index;
    // Clear previous if any
    db.run(`DELETE FROM risk_analysis WHERE entity_id = ${entityId}`);
    
    // Analyze
    analyzeRisk(entityId, 'visit', tc.url, tc.domain, tc.title);
    
    // Check results
    const results = db.run(`SELECT risk_level, reason FROM risk_analysis WHERE entity_id = ${entityId}`);
    const actual = (results && results.length > 0) ? results[0].risk_level : 'none';
    const reason = (results && results.length > 0) ? results[0].reason : '';
    
    if (actual === tc.expected) {
        console.log(`[PASS] ${tc.url} -> ${actual}`);
        passed++;
    } else {
        console.log(`[FAIL] ${tc.url} -> Expected: ${tc.expected}, Actual: ${actual} (Reason: ${reason})`);
    }
});

console.log(`\nResults: ${passed}/${testCases.length} tests passed.`);

if (passed === testCases.length) {
    console.log('ALL TESTS PASSED!');
    process.exit(0);
} else {
    console.log('SOME TESTS FAILED.');
    process.exit(1);
}
