const express = require('express');
const router = express.Router();
const db = require('../Database/db');

router.get('/my-servers/:adminNumber', (req, res) => {
    const { adminNumber } = req.params;
    const sql = "SELECT id, name, admin FROM skopro_servers WHERE admin = ?"; // id එකත් select කරන්න
    
    db.all(sql, [adminNumber], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        console.log("Servers found:", rows); // මේකෙන් බලාගන්න පුළුවන් id එක එනවද කියලා
        res.json(rows);
    });
});
router.get('/check/:name', (req, res) => {
    const { name } = req.params;
    const sql = "SELECT * FROM skopro_servers WHERE name = ?";
    
    db.get(sql, [name], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (row) {
            res.json({ available: false, message: "Name already taken!" });
        } else {
            res.json({ available: true, message: "Server name is available!" });
        }
    });
});

// සියලුම සර්වර් ලබා ගැනීමට
router.get('/all-servers', (req, res) => {
    db.all("SELECT id, name FROM skopro_servers", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});


router.post('/join-request', (req, res) => {
    const { teacher_number, server_id } = req.body;
    db.run("INSERT INTO class_permission (teacher_number, server_id) VALUES (?, ?)", 
    [teacher_number, server_id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, message: "Request sent!" });
    });
});

router.get('/check-permission/:number', (req, res) => {
    const { number } = req.params;
    db.get("SELECT status, server_id FROM class_permission WHERE teacher_number = ? AND status = 'accepted'", 
    [number], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(row || { status: 'none' });
    });
});

router.post('/create', (req, res) => {
    const { name, admin } = req.body; 
    const sql = "INSERT INTO skopro_servers (name, admin) VALUES (?, ?)";
    
    db.run(sql, [name, admin], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id: this.lastID });
    });
});

// ගුරුවරයාගේ සියලුම රික්වෙස්ට් වල තත්ත්වය ලබා ගැනීම
router.get('/my-permissions/:number', (req, res) => {
    const { number } = req.params;
    db.all("SELECT server_id, status FROM class_permission WHERE teacher_number = ?", [number], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows); // [{server_id: 1, status: 'accepted'}, ...]
    });
});

// ලැබී ඇති requests බැලීමට



module.exports = router;