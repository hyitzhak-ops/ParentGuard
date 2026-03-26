const { db, initDb } = require('./database');
initDb();

async function testDeletion() {
    console.log('--- Testing Deletion Functionality ---');
    
    // 1. Setup a test record
    const url = 'https://delete-test-' + Date.now() + '.com';
    const lastId = db.run(`INSERT INTO visits (url, domain, title, start_time) VALUES ('${url}', 'delete-test.com', 'Delete Test', ${Date.now()})`);
    db.run(`INSERT INTO risk_analysis (entity_id, type, risk_score, risk_level, reason) VALUES (${lastId}, 'visit', 80, 'high', 'Test deletion')`);
    
    console.log('Created test visit with ID:', lastId);

    // 2. Verify it exists
    const checkBefore = db.run(`SELECT * FROM visits WHERE id = ${lastId}`);
    if (!checkBefore || checkBefore.length === 0) {
        console.error('FAILED: Record not created');
        process.exit(1);
    }

    // 3. Delete single record
    console.log('Deleting single record...');
    db.run(`DELETE FROM visits WHERE id = ${lastId}`);
    db.run(`DELETE FROM risk_analysis WHERE entity_id = ${lastId} AND type = 'visit'`);

    // 4. Verify single deletion
    const checkAfter = db.run(`SELECT * FROM visits WHERE id = ${lastId}`);
    const checkRiskAfter = db.run(`SELECT * FROM risk_analysis WHERE entity_id = ${lastId} AND type = 'visit'`);

    if (checkAfter.length === 0 && checkRiskAfter.length === 0) {
        console.log('SUCCESS: Single deletion works!');
    } else {
        console.error('FAILED: Single deletion did not clean up correctly');
        process.exit(1);
    }

    process.exit(0);
}

testDeletion();
