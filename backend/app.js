const express = require('express');
const cors = require('cors');
const studentRoutes = require('./Routes/Student-routes');
const teacherRoutes =  require('./Routes/Teacher-routes');
const principalRoutes = require('./Routes/Principal-routes')
const studentDashRoutes = require('./Routes/student-dashboard');
const skoproRoutes = require('./Routes/skora-server');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.use('/students', studentRoutes);
app.use('/teachers', teacherRoutes);
app.use('/principal', principalRoutes);
app.use('/studentDash', studentDashRoutes);
app.use('/server', skoproRoutes);

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
})