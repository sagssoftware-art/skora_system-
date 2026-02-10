const express = require('express');
const router = express.Router();
const db = require('../Database/db');

router.post('/userinfo', (req, res) => {
    let user = {}
    const { number } = req.body;
    const sql = 'SELECT * FROM student_info WHERE mobile = ?'
    db.all(sql, [number], (err, row) => {
        if(err) {
            console.log(err);
            return;
        }
        res.send(row)
    })
})

module.exports = router;