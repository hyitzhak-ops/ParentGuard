const cron = require('node-cron');
const { db } = require('./database');

function initCronJobs() {
    // Run daily at midnight
    cron.schedule('0 0 * * *', () => {
        console.log('Running daily cleanup job...');
        
        // Calculate the timestamp for 7 days ago
        const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
        
        try {
            // Delete visits older than 7 days
            db.run('DELETE FROM visits WHERE start_time < ?', [sevenDaysAgo]);
            
            // Delete youtube activity older than 7 days
            db.run('DELETE FROM youtube_activity WHERE timestamp < ?', [sevenDaysAgo]);
            
            console.log(`Cleanup complete.`);
            
            // clean up orphaned risk_analysis (where entity_id no longer exists)
            db.run(`
                DELETE FROM risk_analysis 
                WHERE type = 'visit' 
                AND entity_id NOT IN (SELECT id FROM visits)
            `);
            db.run(`
                DELETE FROM risk_analysis 
                WHERE type = 'video' 
                AND entity_id NOT IN (SELECT id FROM youtube_activity)
            `);
            
        } catch (error) {
            console.error('Error during cleanup job:', error);
        }
    });
}

module.exports = { initCronJobs };
