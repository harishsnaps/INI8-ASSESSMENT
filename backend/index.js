const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = 5000;
// MIDDLEWARE
app.use(cors());
app.use(express.json());
// STORAGE CONFIGURATION FOR MULTER
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, 'uploads');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = `${Date.now()}-${file.originalname}`;
        cb(null, uniqueName);
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new Error('Only PDF files are allowed!'), false);
    }
};

const upload = multer({ storage: storage, fileFilter: fileFilter });

// DB SETUP
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) console.error('DB Error:', err.message);
    else {
        console.log('Connected to SQLite.');
        db.run(`CREATE TABLE IF NOT EXISTS documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            filepath TEXT NOT NULL,
            filesize INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
    }
});

// ROUTES
// 1. UPLOAD: POST /documents/upload
app.post('/documents/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Please upload a PDF file' });
    }
    const { originalname, filename, path: filepath, size } = req.file;
    const sql = `INSERT INTO documents (filename, filepath, filesize) VALUES (?, ?, ?)`;
    const params = [originalname, filename, size];
    db.run(sql, params, function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({
            message: 'File uploaded successfully',
            id: this.lastID,
            filename: originalname
        });
    });
});

// 2. LIST: GET /documents
app.get('/documents', (req, res) => {
    db.all(`SELECT * FROM documents ORDER BY created_at DESC`, [], (err, rows) => {
        if (err)
            return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 3. DOWNLOAD: GET /documents/:id
app.get('/documents/:id', (req, res) => {
    const id = req.params.id;
    db.get(`SELECT * FROM documents WHERE id = ?`, [id], (err, row) => {
        if (err) 
            return res.status(500).json({ error: err.message });
        if (!row) 
            return res.status(404).json({ error: 'File not found' });

        const filePath = path.join(__dirname, 'uploads', row.filepath);
        
        res.download(filePath, row.filename, (err) => {
            if (err) {
                console.error("Download error:", err);
                res.status(500).json({ error: 'Could not download file' });
            }
        });
    });
});

// 4. DELETE: DELETE /documents/:id
app.delete('/documents/:id', (req, res) => {
    const id = req.params.id;
    db.get(`SELECT filepath FROM documents WHERE id = ?`, [id], (err, row) => {
        if (err) 
            return res.status(500).json({ error: err.message });
        if (!row) 
            return res.status(404).json({ error: 'File not found' });
        const filePath = path.join(__dirname, 'uploads', row.filepath);

        fs.unlink(filePath, (err) => {
            if (err && err.code !== 'ENOENT') {
                console.error("File deletion error:", err);
            }
            db.run(`DELETE FROM documents WHERE id = ?`, [id], function(err) {
                if (err) 
                    return res.status(500).json({ error: err.message });
                res.json({ message: 'File deleted successfully' });
            });
        });
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});