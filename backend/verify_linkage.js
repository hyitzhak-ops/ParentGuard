const { db, initDb } = require('./database');
const { analyzeRisk } = require('./riskEngine');

initDb();

async function runTest() {
    console.log('--- Testing Entity ID Linkage ---');
    
    const url = 'https://www.casino-verification-' + Date.now() + '.com';
    const domain = 'casino-verification-test.com';
    const title = 'Verification Casino Site';
    const startTime = Date.now();

    // 1. Insert visit
    const lastId = db.run(`INSERT INTO visits (url, domain, title, start_time) VALUES ('${url}', '${domain}', '${title}', ${startTime})`);
    console.log('Inserted visit ID:', lastId);

    if (typeof lastId !== 'number') {
        console.error('FAILED: lastId is not a number. Value:', lastId);
        process.exit(1);
    }

    // 2. Analyze risk
    console.log('Analyzing risk...');
    analyzeRisk(lastId, 'visit', url, domain, title);

    // 3. Verify linkage
    console.log('Verifying linkage...');
    const res = db.run(`
        SELECT v.id, v.url, r.risk_level, r.entity_id 
        FROM visits v 
        JOIN risk_analysis r ON v.id = r.entity_id 
        WHERE v.id = ${lastId} AND r.type = 'visit'
    `);

    console.log('Database Result:', JSON.stringify(res, null, 2));

    if (res && res.length > 0 && res[0].id === lastId && res[0].entity_id === lastId) {
        console.log('SUCCESS: Linkage is correct!');
        process.exit(0);
    } else {
        console.error('FAILED: Linkage not found or incorrect.');
        process.exit(1);
    }
}

runTest();
