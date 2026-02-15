const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors"); 
const app = express();
app.use(express.json());
app.use(cors());

const db = new sqlite3.Database("./carts.db");

db.run(`CREATE TABLE IF NOT EXISTS carts (
    sessionId TEXT PRIMARY KEY,
    items TEXT,
    lastUpdated INTEGER
)`);

app.post("/cart", (req, res) => {
    const { sessionId, items } = req.body;
    const lastUpdated = Date.now();
    db.run(
        `INSERT INTO carts (sessionId, items, lastUpdated)
         VALUES (?, ?, ?)
         ON CONFLICT(sessionId) DO UPDATE SET items=?, lastUpdated=?`,
        [sessionId, JSON.stringify(items), lastUpdated, JSON.stringify(items), lastUpdated],
        (err) => {
            if (err) return res.status(500).json({ success: false, error: err.message });
            res.json({ success: true });
        }
    );
});

app.get("/cart/:sessionId", (req, res) => {
    const sessionId = req.params.sessionId;
    db.get(`SELECT items, lastUpdated FROM carts WHERE sessionId=?`, [sessionId], (err, row) => {
        if (err) return res.status(500).json({ items: {} });
        if (!row) return res.json({ items: {} });

        if (Date.now() - row.lastUpdated > 7*24*60*60*1000) {
            db.run(`DELETE FROM carts WHERE sessionId=?`, [sessionId]);
            return res.json({ items: {} });
        }

        res.json({ items: JSON.parse(row.items) });
    });
});

const path = require("path");
app.use(express.static(path.join(__dirname)));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});


app.listen(3000, () => console.log("Server running on http://localhost:3000"));
