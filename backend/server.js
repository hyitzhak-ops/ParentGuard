const express = require('express');
const cors = require('cors');
const { db, initDb } = require('./database');
const { analyzeRisk } = require('./riskEngine');
const exportImportRoutes = require('./exportImport');
const { initCronJobs } = require('./cronjobs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize stuff
initDb();
initCronJobs();

// --- TRACKING ENDPOINTS ---

app.post('/visit', (req, res) => {
    console.log('[API] Received /visit request:', req.body.url);
    const { url, domain, title, start_time, end_time, duration } = req.body;

    if (!url || !domain || !start_time) {
        console.warn('[API] Missing required visit data:', { url, domain, start_time });
        return res.status(400).json({ error: 'Missing required visit data' });
    }

    try {
        function escapeSql(val) {
             if (val === null || val === undefined) return 'NULL';
             if (typeof val === 'number') return val;
             return `'${val.toString().replace(/'/g, "''")}'`;
        }

        const query = `
            INSERT INTO visits (url, domain, title, start_time, end_time, duration)
            VALUES (${escapeSql(url)}, ${escapeSql(domain)}, ${escapeSql(title)}, ${start_time}, ${end_time || 'NULL'}, ${duration || 'NULL'})
        `;
        
        const insertRes = db.run(query);
        console.log('[API] Insert visit result:', insertRes);

        if (insertRes && insertRes.error) {
             console.error('[API] Database error inserting visit:', insertRes.error);
             return res.status(500).json({ error: 'Database error', detail: insertRes.error });
        }

        // Robust ID retrieval
        let lastId = (typeof insertRes === 'number') ? insertRes : null;
        if (!lastId) {
             const rs = db.run('SELECT id FROM visits ORDER BY id DESC LIMIT 1');
             if (rs && rs.length > 0) lastId = rs[0].id;
        }
             
        console.log('[API] Final lastId for risk analysis:', lastId);

        // Asynchronously analyze risk
        if (lastId) {
            setTimeout(() => {
                 analyzeRisk(lastId, 'visit', url, domain, title);
            }, 0);
        }

        res.status(201).json({ id: lastId });
        
    } catch (error) {
        console.error('Error inserting visit:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.patch('/visit/:id', (req, res) => {
    const { id } = req.params;
    const { duration, end_time } = req.body;

    if (duration === undefined || !end_time) {
        return res.status(400).json({ error: 'Missing duration or end_time' });
    }

    try {
        const query = `
            UPDATE visits 
            SET duration = ${duration}, end_time = ${end_time}
            WHERE id = ${id}
        `;
        const result = db.run(query);
        console.log(`[API] Updated visit ${id} duration to ${duration}ms`);
        res.status(200).json({ success: true });
    } catch (error) {
        console.error(`[API] Error updating visit ${id}:`, error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.patch('/youtube/:id', (req, res) => {
    const { id } = req.params;
    const { watch_time } = req.body;

    if (watch_time === undefined) {
        return res.status(400).json({ error: 'Missing watch_time' });
    }

    try {
        const query = `
            UPDATE youtube_activity 
            SET watch_time = ${watch_time}
            WHERE id = ${id}
        `;
        const result = db.run(query);
        console.log(`[API] Updated youtube ${id} watch_time to ${watch_time}ms`);
        res.status(200).json({ success: true });
    } catch (error) {
        console.error(`[API] Error updating youtube ${id}:`, error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.post('/youtube', (req, res) => {
    console.log('[API] Received /youtube request:', req.body.video_id);
    const { video_id, title, channel, watch_time, timestamp } = req.body;

    if (!video_id || !timestamp) {
        return res.status(400).json({ error: 'Missing required youtube data' });
    }

    try {
        function escapeSql(val) {
             if (val === null || val === undefined) return 'NULL';
             if (typeof val === 'number') return val;
             return `'${val.toString().replace(/'/g, "''")}'`;
        }

        const query = `
            INSERT INTO youtube_activity (video_id, title, channel, watch_time, timestamp)
            VALUES (${escapeSql(video_id)}, ${escapeSql(title)}, ${escapeSql(channel)}, ${watch_time || 0}, ${timestamp})
        `;
        const insertRes = db.run(query);
        
        let lastId = (typeof insertRes === 'number') ? insertRes : null;
        if (!lastId) {
            const rs = db.run('SELECT id FROM youtube_activity ORDER BY id DESC LIMIT 1');
            if (rs && rs.length > 0) lastId = rs[0].id;
        }
            
        if (lastId) {
            setTimeout(() => {
                analyzeRisk(lastId, 'video', `https://youtube.com/watch?v=${video_id}`, 'youtube.com', title);
            }, 0);
        }

        res.status(201).json({ id: lastId });
    } catch (error) {
         console.error('Error inserting youtube activity:', error);
         res.status(500).json({ error: 'Database error' });
    }
});

// --- DASHBOARD ENDPOINTS ---

app.get('/visits', (req, res) => {
    try {
        console.log('[API] GET /visits requested');
        const visits = db.run(`
            SELECT v.*, r.risk_score, r.risk_level, r.reason 
            FROM visits v
            LEFT JOIN risk_analysis r ON v.id = r.entity_id AND r.type = 'visit'
            ORDER BY v.id DESC
        `) || [];
        
        let formattedVisits = visits;
        if (visits.length === 1 && visits[0].columns && visits[0].values) {
             formattedVisits = visits[0].values.map(row => {
                  const obj = {};
                  visits[0].columns.forEach((col, idx) => { obj[col] = row[idx]; });
                  return obj;
             });
        }
        
        // Final sanity check on the data format before sending
        console.log(`[API] Returning ${formattedVisits.length} visits`);
        res.json(formattedVisits);
    } catch (error) {
        console.error('[API] Error in GET /visits:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.delete('/visits', (req, res) => {
    try {
        console.log('[API] DELETE /visits (Clear All) requested');
        db.run('DELETE FROM visits');
        db.run("DELETE FROM risk_analysis WHERE type = 'visit'");
        res.status(204).send();
    } catch (error) {
        console.error('[API] Error in DELETE /visits:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.delete('/visits/:id', (req, res) => {
    const { id } = req.params;
    try {
        console.log(`[API] DELETE /visits/${id} requested`);
        db.run(`DELETE FROM visits WHERE id = ${id}`);
        db.run(`DELETE FROM risk_analysis WHERE entity_id = ${id} AND type = 'visit'`);
        res.status(204).send();
    } catch (error) {
        console.error(`[API] Error in DELETE /visits/${id}:`, error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.delete('/youtube', (req, res) => {
    try {
        console.log('[API] DELETE /youtube (Clear All) requested');
        db.run('DELETE FROM youtube_activity');
        db.run("DELETE FROM risk_analysis WHERE type = 'video'");
        res.status(204).send();
    } catch (error) {
        console.error('[API] Error in DELETE /youtube:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.delete('/youtube/:id', (req, res) => {
    const { id } = req.params;
    try {
        console.log(`[API] DELETE /youtube/${id} requested`);
        db.run(`DELETE FROM youtube_activity WHERE id = ${id}`);
        db.run(`DELETE FROM risk_analysis WHERE entity_id = ${id} AND type = 'video'`);
        res.status(204).send();
    } catch (error) {
        console.error(`[API] Error in DELETE /youtube/${id}:`, error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.get('/youtube', (req, res) => {
    try {
        const videos = db.run(`
            SELECT y.*, r.risk_score, r.risk_level, r.reason 
            FROM youtube_activity y
            LEFT JOIN risk_analysis r ON y.id = r.entity_id AND r.type = 'video'
            ORDER BY y.timestamp DESC
        `) || [];
        let formattedVideos = videos;
        if (videos.length === 1 && videos[0].columns && videos[0].values) {
             formattedVideos = videos[0].values.map(row => {
                  const obj = {};
                  videos[0].columns.forEach((col, idx) => { obj[col] = row[idx]; });
                  return obj;
             });
        }
        res.json(formattedVideos);
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
});

app.get('/risk-analysis', (req, res) => {
    try {
        const risks = db.run(`
            SELECT * FROM risk_analysis ORDER BY created_at DESC
        `) || [];
        
        let formattedRisks = risks;
        if (risks.length === 1 && risks[0].columns && risks[0].values) {
             formattedRisks = risks[0].values.map(row => {
                  const obj = {};
                  risks[0].columns.forEach((col, idx) => { obj[col] = row[idx]; });
                  return obj;
             });
        }
        res.json(formattedRisks);
    } catch (error) {
        console.error('[API] Error in GET /risk-analysis:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.get('/stats', (req, res) => {
    try {
         const tRes = db.run('SELECT SUM(duration) as total FROM visits');
         const sRes = db.run('SELECT COUNT(DISTINCT domain) as count FROM visits');
         const rRes = db.run("SELECT COUNT(*) as count FROM risk_analysis WHERE risk_level IN ('medium', 'high')");
         
         const totalTime = tRes && tRes[0] ? tRes[0].total : 0;
         const totalSites = sRes && sRes[0] ? sRes[0].count : 0;
         const riskyCount = rRes && rRes[0] ? rRes[0].count : 0;
         
         res.json({ totalBrowsingTimeMs: totalTime || 0, totalUniqueSites: totalSites || 0, riskyEventsCount: riskyCount || 0 });
    } catch (error) {
         res.status(500).json({ error: 'Database error' });
    }
});

// --- EXPORT/IMPORT ---
app.use('/', exportImportRoutes);

// --- START SERVER ---
app.listen(PORT, '0.0.0.0', () => {
    console.log(`ParentGuard Backend running on http://127.0.0.1:${PORT}`);
});
