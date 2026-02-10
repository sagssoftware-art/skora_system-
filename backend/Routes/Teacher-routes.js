const express = require('express');
const router = express.Router();
const db = require('../Database/db');

// --- 1. Teacher Registration & Login ---
router.post('/register', (req, res) => {
    const { fullname, idNumber, salaryNumber, subject, address, email, mobileNumber, password } = req.body;
    const sql = `INSERT INTO teachers_info (fullname, nic_number, salary_number, subject, address, email, mobile_number, password) VALUES (?,?,?,?,?,?,?,?)`;
    const params = [fullname, idNumber, salaryNumber, subject, address, email, mobileNumber, password];

    db.run(sql, params, function(err) {
        if (err) {
            if (err.message.includes("UNIQUE constraint failed")) {
                return res.json({ msg: false, info: "Email, NIC or Salary Number already exists." });
            }
            return res.status(500).json({ msg: "Failed to register TEACHER." });
        }
        res.status(201).json({ msg: true, teacherId: this.lastID });
    });
});

router.post('/login', (req, res) => {
    const { mobileNumber, password } = req.body;
    const sql = `SELECT * FROM teachers_info WHERE mobile_number = ? AND password = ?`;
    db.get(sql, [mobileNumber, password], (err, teacher) => {
        if (err) return res.status(500).json({ msg: "Server error" });
        if (teacher) {
            res.json({
                msg: true,
                teacher: { id: teacher.id, fullname: teacher.fullname, number: teacher.mobile_number }
            });
        } else {
            res.status(401).json({ msg: false, info: "Invalid mobile number or password" });
        }
    });
});

// --- 2. Classroom Management ---
router.get('/my-approved-servers/:teacher_number', (req, res) => {
    const sql = `
        SELECT s.id, s.name 
        FROM class_permission cp 
        JOIN skopro_servers s ON cp.server_id = s.id 
        WHERE cp.teacher_number = ? AND cp.status = 'accepted'`;
    db.all(sql, [req.params.teacher_number], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

router.post('/create-class', (req, res) => {
    const { class_name, teacher_number, server_id } = req.body;
    const sql = "INSERT INTO class_list (class_name, teacher_number, server_id) VALUES (?, ?, ?)";
    db.run(sql, [class_name, teacher_number, server_id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, class_id: this.lastID });
    });
});

router.get('/my-classes/:teacher_number', (req, res) => {
    const sql = `
        SELECT cl.*, s.name as server_name 
        FROM class_list cl 
        JOIN skopro_servers s ON cl.server_id = s.id 
        WHERE cl.teacher_number = ?`;
    db.all(sql, [req.params.teacher_number], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

router.get('/my-class-id/:teacher_number', (req, res) => {
    const sql = `SELECT class_id FROM class_list WHERE teacher_number = ? LIMIT 1`;
    db.get(sql, [req.params.teacher_number], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        row ? res.json(row) : res.status(404).json({ message: "Class not found" });
    });
});

// --- 3. Student Enrollment ---
router.get('/student-requests/:teacher_number', (req, res) => {
    const sql = `
        SELECT cr.id, cr.student_id, cr.class_id, cl.class_name, si.username as student_name
        FROM class_requests cr
        JOIN class_list cl ON cr.class_id = cl.class_id
        JOIN student_info si ON cr.student_id = si.mobile
        WHERE cr.teacher_number = ? AND cr.status = 'pending'`;
    db.all(sql, [req.params.teacher_number], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

router.post('/approve-student', (req, res) => {
    const { request_id } = req.body;
    db.get("SELECT student_id, class_id FROM class_requests WHERE id = ?", [request_id], (err, row) => {
        if (err || !row) return res.status(404).json({ error: "Request not found" });
        const { student_id, class_id } = row;
        db.run(`UPDATE class_requests SET status = 'accepted' WHERE id = ?`, [request_id], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            db.run(`INSERT OR IGNORE INTO student_classes (student_id, class_id) VALUES (?, ?)`, [student_id, class_id], () => {
                db.run(`UPDATE student_info SET class_id = ? WHERE mobile = ?`, [class_id, student_id], () => {
                    res.json({ success: true, message: "Student enrolled!" });
                });
            });
        });
    });
});

// --- 4. Announcements ---
router.post('/add-announcement', (req, res) => {
    const { class_id, content } = req.body;
    db.run("INSERT INTO announcements (class_id, content) VALUES (?, ?)", [class_id, content], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id: this.lastID });
    });
});

router.get('/announcements/:class_id', (req, res) => {
    const sql = `SELECT * FROM announcements WHERE class_id = ? ORDER BY created_at DESC`;
    db.all(sql, [req.params.class_id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// --- 5. Study Materials (අලුතෙන් එකතු කළ කොටස) ---
router.post('/add-material', (req, res) => {
    const { class_id, title, link, type } = req.body;
    db.run("INSERT INTO study_materials (class_id, title, link, type) VALUES (?, ?, ?, ?)", [class_id, title, link, type], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

router.get('/materials/:class_id', (req, res) => {
    const sql = `SELECT * FROM study_materials WHERE class_id = ? ORDER BY id DESC`;
    db.all(sql, [req.params.class_id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// --- 6. Academic & Reports ---
router.post('/add-assignment', (req, res) => {
    const { class_id, title, description, due_date } = req.body;
    db.run(`INSERT INTO assignments (class_id, title, description, due_date) VALUES (?, ?, ?, ?)`, [class_id, title, description, due_date], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id: this.lastID });
    });
});

router.get('/class-students/:classId', (req, res) => {
    const sql = `
        SELECT si.mobile as student_id, si.username 
        FROM student_classes sc
        JOIN student_info si ON sc.student_id = si.mobile
        WHERE sc.class_id = ?`;
    db.all(sql, [req.params.classId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

router.post('/update-student-report', (req, res) => {
    const { student_id, subject, score } = req.body;
    db.run(`INSERT INTO quiz_results (student_id, subject, score, total_questions) VALUES (?, ?, ?, ?)`, [student_id, subject, score, 100], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});


// ටීචර්ට එන student requests ටික ලබා ගැනීම
router.get('/student-requests/:teacher_number', (req, res) => {
    const sql = `
        SELECT r.id, s.username as student_name, c.class_name 
        FROM class_requests r
        JOIN student_info s ON r.student_id = s.id
        JOIN class_list c ON r.class_id = c.class_id
        WHERE r.teacher_number = ? AND r.status = 'pending'`;
    
    db.all(sql, [req.params.teacher_number], (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Request එකක් Accept හෝ Reject කිරීම
router.post('/student-request-action', (req, res) => {
    const { request_id, status } = req.body;
    const sql = `UPDATE class_requests SET status = ? WHERE id = ?`;
    
    db.run(sql, [status, request_id], function(err) {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({ success: true, message: `Request ${status} successfully` });
    });
});

module.exports = router;