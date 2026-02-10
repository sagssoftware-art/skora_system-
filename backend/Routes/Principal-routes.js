const express = require('express');
const router = express.Router();
const db = require('../Database/db');

// --- Register Route ---
router.post('/register', (req, res) => {
    const { fullname, mobileNumber, password } = req.body;
    const sql = `INSERT INTO principal_info(fullname, number, password) VALUES (?,?,?)`;
    const params = [fullname, mobileNumber, password];

    db.run(sql, params, function(err) {
        if (err) {
            if (err.message.includes("UNIQUE constraint failed")) {
                return res.json({ msg: false });
            }
            console.error(err.message);
            return res.status(500).json({ msg: "Failed to register principal." });
        }
        return res.status(201).json({
            msg: true,
            principalId: this.lastID
        });
    });
});

// --- Login Route ---
router.post('/login', (req, res) => {
    const { mobileNumber, password } = req.body;
    const sql = `SELECT * FROM principal_info WHERE number = ?`;

    db.get(sql, [mobileNumber], (err, user) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ msg: "Server error" });
        }
        // Check if user exists and password matches
        if (user && user.password === password) {
            return res.status(200).json({
                msg: true,
                principal: {
                    user
                }
            });
        } else {
            // Generic error message for security (don't reveal if number exists)
            return res.status(401).json({ msg: "Invalid mobile number or password" });
        }
    });
});

// සර්වර් එකේ සම්පූර්ණ විස්තර (Stats) ලබා ගැනීම
router.get('/server-stats/:admin_number', (req, res) => {
    const admin_number = req.params.admin_number;
    
    // SQL query එක මගින් එකවර ගුරුවරු ගණන සහ පන්ති ගණන ලබා ගැනීම
    const sql = `
        SELECT 
            s.id, s.name,
            (SELECT COUNT(*) FROM class_permission WHERE server_id = s.id AND status = 'accepted') as teacher_count,
            (SELECT COUNT(*) FROM class_list WHERE server_id = s.id) as class_count
        FROM skopro_servers s
        WHERE s.admin = ?`;

    db.all(sql, [admin_number], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

router.get('/requests/:admin_number', (req, res) => {
    const sql = `SELECT cp.id, cp.teacher_number, s.name as server_name 
                 FROM class_permission cp 
                 JOIN skopro_servers s ON cp.server_id = s.id 
                 WHERE s.admin = ? AND cp.status = 'pending'`;
    db.all(sql, [req.params.admin_number], (err, rows) => {
        res.json(rows);
    });
});


// Request එකක් Accept හෝ Reject කිරීමට
router.post('/handle-request', (req, res) => {
    const { id, action } = req.body; // action = 'accepted' or 'rejected'
    db.run("UPDATE class_permission SET status = ? WHERE id = ?", [action, id], (err) => {
        res.json({ success: true });
    });
});



module.exports = router;