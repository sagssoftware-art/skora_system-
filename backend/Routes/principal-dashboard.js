const express = require('express');
const router = express.Router();
const db = require('../Database/db');

router.post('/create/server', (req, res) => {
    console.log(req);
    res.json({msg: "OK"})
})

module.exports = router;