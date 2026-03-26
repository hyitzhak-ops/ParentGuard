const { analyzeRisk, determineRiskLevel } = require('./riskEngine');
const { db, initDb } = require('./database');

// Mock db.run to avoid writing to the real database during tests
const originalDbRun = db.run;
let analysisResults = [];
db.run = (query, params) => {
    if (query.includes('INSERT INTO risk_analysis')) {
        // Extract values from the query (simplified for testing)
        // This is a bit hacky but works for a scratch script
        analysisResults.push({ query });
        return 1;
    }
    return originalDbRun(query, params);
};

initDb();

const testCases = [
    { url: 'https://www.888casino.com', domain: '888casino.com', title: 'Online Casino & Gambling' },
    { url: 'https://www.pornhub.com', domain: 'pornhub.com', title: 'Pornhub: Free Porn Videos' },
    { url: 'https://www.bet365.com', domain: 'bet365.com', title: 'bet365 - Online Sports Betting' },
    { url: 'https://www.sex.com', domain: 'sex.com', title: 'Sex.com - The world\'s most famous domain name' },
    { url: 'https://www.google.com', domain: 'google.com', title: 'Google' }
];

console.log('--- Risk Analysis Test ---');
testCases.forEach((tc, index) => {
    console.log(`\nTesting: ${tc.url}`);
    analyzeRisk(index + 1000, 'visit', tc.url, tc.domain, tc.title);
    
    // Check if it was logged and what the level was
    // Note: analyzeRisk calls saveRiskAnalysis which calls db.run
});

// Since db.run was called asynchronously in server.js via setTimeout, 
// but in our test we are calling analyzeRisk directly (which calls saveRiskAnalysis synchronously),
// we can check the results immediately if saveRiskAnalysis is synchronous.
// Looking at riskEngine.js, saveRiskAnalysis is synchronous.

console.log('\n--- Analysis Results ---');
// We need to extract the risk_level from the logged queries
analysisResults.forEach((res, i) => {
    const match = res.query.match(/VALUES \([^,]+, [^,]+, [^,]+, '([^']+)'/);
    const level = match ? match[1] : 'unknown';
    console.log(`Case ${i}: ${testCases[i].url} -> Risk Level: ${level}`);
});
