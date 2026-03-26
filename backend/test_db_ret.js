const { db, initDb } = require('./database');
initDb();
const url = 'http://test-' + Date.now() + '.com';
const res = db.run(`INSERT INTO visits (url, domain, title, start_time) VALUES ('${url}', 'test.com', 'Test', ${Date.now()})`);
console.log('--- INSERT TEST ---');
console.log('Result type:', typeof res);
console.log('Result value:', JSON.stringify(res, null, 2));

const rs = db.run('SELECT id FROM visits ORDER BY id DESC LIMIT 1');
console.log('Last ID from query:', rs[0].id);

if (res === rs[0].id) {
    console.log('MATCH: db.run returns the ID');
} else if (Array.isArray(res)) {
    console.log('db.run returns an array');
} else {
    console.log('db.run returns something else');
}
