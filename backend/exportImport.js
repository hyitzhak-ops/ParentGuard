const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const { db, dbPath } = require('./database');

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const exportDir = path.join(__dirname, 'exports');
if (!fs.existsSync(exportDir)) {
    fs.mkdirSync(exportDir);
}

const dataDir = path.join(__dirname, 'data');

const upload = multer({ dest: uploadDir });

// Export Settings Only
router.post('/export/settings', (req, res) => {
    try {
        const configRows = db.run('SELECT key, value FROM config');
        const settings = {};
        
        if (configRows && !configRows.error) {
            for (const row of configRows) {
                try {
                    settings[row.key] = JSON.parse(row.value);
                } catch (e) {
                    settings[row.key] = row.value;
                }
            }
        }
        
        res.json(settings);
    } catch (error) {
        console.error('Error exporting settings', error);
        res.status(500).json({ error: 'Failed to export settings' });
    }
});

// Export Full System
router.post('/export/full', (req, res) => {
    try {
        const zip = new AdmZip();
        
        // 1. Add DB file
        zip.addLocalFile(dbPath);
        
        // 2. Add config.json
        const configRows = db.run('SELECT key, value FROM config');
        const configData = {};
        if (configRows && !configRows.error) {
            for (const row of configRows) {
                try {
                    configData[row.key] = JSON.parse(row.value);
                } catch (e) {
                    configData[row.key] = row.value;
                }
            }
        }
        zip.addFile("config.json", Buffer.from(JSON.stringify(configData, null, 2)));
        
        // 3. Add metadata.json
        const metadata = {
            export_date: new Date().toISOString(),
            app_version: "1.0.0"
        };
        zip.addFile("metadata.json", Buffer.from(JSON.stringify(metadata, null, 2)));
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const exportFileName = `ParentGuard_Export_${timestamp}.zip`;
        const exportFilePath = path.join(exportDir, exportFileName);
        
        zip.writeZip(exportFilePath);
        
        res.download(exportFilePath, exportFileName, (err) => {
            if (err) console.error("Download error:", err);
            // Cleanup zip after sending
            fs.unlinkSync(exportFilePath);
        });
        
    } catch (error) {
        console.error('Error exporting full system', error);
        res.status(500).json({ error: 'Failed to export system' });
    }
});

// Import System
router.post('/import', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    const mode = req.body.mode || 'replace'; // 'replace' or 'merge'
    const tempDir = path.join(uploadDir, req.file.filename + '_extracted');

    try {
        const zip = new AdmZip(req.file.path);
        zip.extractAllTo(tempDir, true);

        const extractedDbPath = path.join(tempDir, 'database.sqlite');
        const configPath = path.join(tempDir, 'config.json');
        const metadataPath = path.join(tempDir, 'metadata.json');

        if (!fs.existsSync(extractedDbPath) || !fs.existsSync(configPath) || !fs.existsSync(metadataPath)) {
            throw new Error('Invalid export package: missing required files.');
        }

        if (mode === 'replace') {
            fs.copyFileSync(extractedDbPath, dbPath);
            // Re-connect to the new DB file
            db.connect(dbPath);
            console.log("Database replaced and reconnected.");
            res.json({ message: 'Import successful. Database replaced.' });

        } else if (mode === 'merge') {
            const extractedDbName = 'imported_db';
            db.run(`ATTACH DATABASE '${extractedDbPath}' AS ${extractedDbName}`);
            
            // Merge Visits
            db.run(`
                INSERT INTO main.visits (url, domain, title, start_time, end_time, duration, created_at)
                SELECT url, domain, title, start_time, end_time, duration, created_at
                FROM ${extractedDbName}.visits
                WHERE NOT EXISTS (
                    SELECT 1 FROM main.visits v 
                    WHERE v.url = ${extractedDbName}.visits.url AND v.start_time = ${extractedDbName}.visits.start_time
                )
            `);

            // Merge Youtube Activity
            db.run(`
                INSERT INTO main.youtube_activity (video_id, title, channel, watch_time, timestamp, created_at)
                SELECT video_id, title, channel, watch_time, timestamp, created_at
                FROM ${extractedDbName}.youtube_activity
                WHERE NOT EXISTS (
                    SELECT 1 FROM main.youtube_activity y
                    WHERE y.video_id = ${extractedDbName}.youtube_activity.video_id AND y.timestamp = ${extractedDbName}.youtube_activity.timestamp
                )
            `);
            
            // Merge Config
            db.run(`
                INSERT OR IGNORE INTO main.config (key, value, created_at)
                SELECT key, value, created_at FROM ${extractedDbName}.config
            `);

            db.run(`DETACH DATABASE ${extractedDbName}`);
            res.json({ message: 'Import (merge) successful.' });
        } else {
             res.status(400).json({ error: 'Invalid mode' });
        }

    } catch (error) {
        console.error('Import error', error);
        res.status(500).json({ error: error.message || 'Import failed' });
    } finally {
        // Cleanup temp files
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
    }
});

module.exports = router;
