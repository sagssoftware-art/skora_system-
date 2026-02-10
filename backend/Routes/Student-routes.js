const express = require('express');
const router = express.Router();
const db = require('../Database/db');

// --- 🔐 AUTHENTICATION ---

router.post('/register', (req, res) => {
    const { birthday, address, grade, email, number, username, password, mother, motherNIC, father, fatherNIC } = req.body;
    const sql = `INSERT INTO student_info ( birthday, address, current_grade, email, mobile, username, password, mother_name, mother_nic, father_name, father_nic) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [birthday, address, grade, email, number, username, password, mother, motherNIC, father, fatherNIC ];
    
    db.run(sql, params, function(err) {
        if (err) {
            if (err.message.includes("UNIQUE constraint failed")) {
                return res.json({ msg: false });
            }
            console.error(err.message);
            return res.status(500).json({ msg: "Failed to register student." });
        }
        res.status(201).json({ msg: true, studentId: this.lastID });
    });
});

router.post('/login', (req, res) => {
    const { number, password } = req.body;
    const sql = `SELECT * FROM student_info WHERE mobile = ? AND password = ?`;
    db.get(sql, [number, password], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ msg: "Server error" });
        }
        if (row) {
            res.json({ 
                msg: true, 
                user: {
                    id: row.id,
                    username: row.username,
                    grade: row.current_grade,
                    mobile: row.mobile // රිපෝට් වලට අවශ්‍ය වෙන්න පුළුවන්
                } 
            });
        } else {
            res.json({ msg: false, info: "Invalid mobile number or password" });
        }
    });
});

// --- 🔍 CLASS SEARCH & JOIN ---

router.get('/search-classes', (req, res) => {
    const { query } = req.query;
    let sql = `
        SELECT cl.class_id, cl.class_name, cl.server_id, s.name as server_name, cl.teacher_number 
        FROM class_list cl
        JOIN skopro_servers s ON cl.server_id = s.id`;
    
    let params = [];
    if (query) {
        sql += ` WHERE cl.class_name LIKE ? OR s.name LIKE ?`;
        params = [`%${query}%`, `%${query}%`];
    }

    db.all(sql, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// පන්තියකට සම්බන්ධ වීමට රික්වෙස්ට් කිරීම
router.post('/join-class-request', (req, res) => {
    const { student_id, class_id, teacher_number } = req.body;
    
    // 1. දැනටමත් රික්වෙස්ට් එකක් දාලද බලනවා (Duplicate Requests වළක්වන්න)
    const checkSql = `SELECT * FROM class_requests WHERE student_id = ? AND class_id = ?`;
    db.get(checkSql, [student_id, class_id], (err, row) => {
        if (row) return res.json({ success: false, message: "Request already sent/pending!" });

        // 2. පන්ති 5 සීමාව පරීක්ෂා කිරීම
        db.get("SELECT COUNT(*) as count FROM class_requests WHERE student_id = ? AND status = 'accepted'", [student_id], (err, countRow) => {
            if (countRow.count >= 5) {
                return res.json({ success: false, message: "You can only join up to 5 classes!" });
            }

            const sql = "INSERT INTO class_requests (student_id, class_id, teacher_number, status) VALUES (?, ?, ?, 'pending')";
            db.run(sql, [student_id, class_id, teacher_number], function(err) {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ success: true, message: "Request sent successfully!" });
            });
        });
    });
});

// ළමයා සම්බන්ධ වී ඇති (Accepted) පන්ති පමණක් ගැනීම
router.get('/my-classes/:studentId', (req, res) => {
    const { studentId } = req.params;
    const sql = `
        SELECT cl.class_id, cl.class_name, s.name as server_name 
        FROM class_requests r
        JOIN class_list cl ON r.class_id = cl.class_id
        JOIN skopro_servers s ON cl.server_id = s.id
        WHERE r.student_id = ? AND r.status = 'accepted'`;
    
    db.all(sql, [studentId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// --- 📢 ANNOUNCEMENTS & MATERIALS (Shared for Teacher & Student) ---

router.get('/announcements/:classId', (req, res) => {
    const { classId } = req.params;
    const sql = "SELECT * FROM announcements WHERE class_id = ? ORDER BY created_at DESC";
    db.all(sql, [classId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

router.get('/materials/:classId', (req, res) => {
    const sql = "SELECT * FROM study_materials WHERE class_id = ? ORDER BY created_at DESC";
    db.all(sql, [req.params.classId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

router.get('/my-assignments/:class_id', (req, res) => {
    const { class_id } = req.params;
    const sql = `SELECT * FROM assignments WHERE class_id = ? ORDER BY created_at DESC`;
    db.all(sql, [class_id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// --- 📊 REPORTS ---

router.get('/my-full-reports/:mobile', (req, res) => {
    const { mobile } = req.params;
    const studentQuery = `SELECT id, username FROM student_info WHERE mobile = ?`;

    db.get(studentQuery, [mobile], (err, student) => {
        if (err || !student) return res.status(404).json({ message: "Student not found" });

        const reportsQuery = `SELECT * FROM quiz_results WHERE student_id = ? ORDER BY completed_at DESC`;
        db.all(reportsQuery, [student.id], (err, reports) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({
                username: student.username,
                reports: reports || []
            });
        });
    });
});


// ශිෂ්‍යයා යවපු Requests වල status එක බලාගැනීමට (Pending/Rejected/Accepted)
router.get('/my-requests/:student_id', (req, res) => {
    const { student_id } = req.params;
    const sql = `
        SELECT r.status, cl.class_name, s.name as server_name 
        FROM class_requests r
        JOIN class_list cl ON r.class_id = cl.class_id
        JOIN skopro_servers s ON cl.server_id = s.id
        WHERE r.student_id = ?`;

    db.all(sql, [student_id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

module.exports = router;    