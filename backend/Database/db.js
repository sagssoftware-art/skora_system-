const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Database connection
const db = new sqlite3.Database('./Database.db', (err) => {
    if (err) {
        console.error('❌ Database connection error:', err.message);
    } else {
        console.log('✅ Connected to SkoraStu SQLite database.');
    }
});

// Enable Foreign Key Support (Security purposes)
db.run("PRAGMA foreign_keys = ON;");

// --- USER INFORMATION TABLES ---

// 1. Student Table
db.run(`CREATE TABLE IF NOT EXISTS student_info (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    birthday TEXT NOT NULL,
    address TEXT NOT NULL,
    current_grade INTEGER NOT NULL,
    email TEXT NOT NULL UNIQUE,
    mobile TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    mother_name TEXT NOT NULL,
    mother_nic TEXT NOT NULL,
    father_name TEXT NOT NULL,
    father_nic TEXT NOT NULL,
    class_id TEXT, -- Main Assigned Class
    register_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`);

// 2. Teacher Table
db.run(`CREATE TABLE IF NOT EXISTS teachers_info (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fullname TEXT NOT NULL,
    nic_number TEXT NOT NULL UNIQUE,
    salary_number TEXT NOT NULL UNIQUE,
    subject TEXT NOT NULL,
    address TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    mobile_number TEXT NOT NULL,
    password TEXT NOT NULL,
    register_date DATETIME DEFAULT CURRENT_TIMESTAMP
);`);

// 3. Principal Table
db.run(`CREATE TABLE IF NOT EXISTS principal_info (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fullname TEXT NOT NULL,
    number TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`);

// --- INFRASTRUCTURE TABLES ---

// 4. Servers Table (Google-style multi-tenant system)
db.run(`CREATE TABLE IF NOT EXISTS skopro_servers (
    id INTEGER PRIMARY KEY AUTOINCREMENT, 
    name TEXT NOT NULL UNIQUE, 
    admin TEXT NOT NULL
);`);

// 5. Classes Table
db.run(`CREATE TABLE IF NOT EXISTS class_list (
    class_id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_name TEXT NOT NULL,
    teacher_number TEXT NOT NULL,
    server_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (server_id) REFERENCES skopro_servers(id)
);`);

// --- PERMISSIONS & REQUESTS (CRITICAL FOR YOUR SYSTEM) ---

// 6. Class Permissions (Teacher access to servers)
db.run(`CREATE TABLE IF NOT EXISTS class_permission (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_number TEXT NOT NULL,
    server_id INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    FOREIGN KEY (server_id) REFERENCES skopro_servers(id)
);`);

// 7. Unified Classroom Requests (Student join requests)
// මම මෙතන duplicate ටේබල් අයින් කරලා මේක විතරක් ඉතුරු කළා. 
db.run(`CREATE TABLE IF NOT EXISTS class_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id TEXT NOT NULL, -- Student's Mobile
    class_id INTEGER NOT NULL,
    teacher_number TEXT NOT NULL,
    status TEXT DEFAULT 'pending', -- pending, accepted, rejected
    requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES class_list(class_id)
);`);

// 8. Enrolled Classes (After teacher acceptance)
db.run(`CREATE TABLE IF NOT EXISTS student_classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id TEXT NOT NULL,
    class_id INTEGER NOT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES class_list(class_id)
);`);

// --- ACADEMIC CONTENT TABLES ---

// 9. Notice Board
db.run(`CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES class_list(class_id)
);`);

// 10. Study Materials
db.run(`CREATE TABLE IF NOT EXISTS study_materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    link TEXT NOT NULL,
    type TEXT, -- PDF, Video, Link
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES class_list(class_id)
);`);

// 11. Quiz & Exam Results
db.run(`CREATE TABLE IF NOT EXISTS quiz_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id TEXT NOT NULL,
    subject TEXT NOT NULL,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`);

// 12. Assignments
db.run(`CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    due_date TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES class_list(class_id)
);`);

module.exports = db;