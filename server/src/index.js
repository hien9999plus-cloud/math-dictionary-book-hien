require('express-async-errors');
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(process.env.UPLOAD_DIR || path.join(__dirname, '../uploads')));  // ảnh công thức lấy từ file Word
app.use('/api', require('./routes/terms'));
app.use('/api/admin', require('./routes/admin'));

// Khi build xong client (npm run build), Express phục vụ luôn giao diện
const dist = path.join(__dirname, '../../client/dist');
app.use(express.static(dist));
app.get('*', (req, res, next) => (req.path.startsWith('/api') ? next() : res.sendFile(path.join(dist, 'index.html'), (e) => e && next())));

app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Lỗi máy chủ' }); });
app.listen(process.env.PORT || 5000, () => console.log('API chạy tại http://localhost:' + (process.env.PORT || 5000)));
