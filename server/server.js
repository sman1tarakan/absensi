// const express = require('express');
// const mongoose = require('mongoose');
// const cors = require('cors');
// const bodyParser = require('body-parser');
// require('dotenv').config(); // Load isi file .env ke dalam process.env
// const app = express();
// const PORT = process.env.PORT || 5000; // Mengambil port dari .env atau default ke 5000

// // Middleware
// app.use(cors());
// // Tingkatkan limit karena data foto/ttd (Base64) berukuran besar
// app.use(bodyParser.json({ limit: '10mb' })); 

// // 1. Koneksi ke MongoDB (Versi Modern)
// mongoose.connect(process.env.MONGO_URI)
//     .then(() => console.log('✅ Terhubung ke Database via .env'))
//     .catch(err => console.error('❌ Gagal koneksi:', err));

// // 2. Integrasi Routes API dari file terpisah
// app.use('/api', require('./routes/api.js'));

// // Jalankan Server
// app.listen(PORT, () => {
//     console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
// });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config(); // Load isi file .env ke dalam process.env
const app = express();
const PORT = process.env.PORT || 5000; // Mengambil port dari .env atau default ke 5000

// Middleware
app.use(cors());
// Tingkatkan limit karena data foto/ttd (Base64) berukuran besar
app.use(bodyParser.json({ limit: '10mb' })); 

// 1. Koneksi ke MongoDB Atlas
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Terhubung ke MongoDB Atlas'))
    .catch(err => console.error('❌ Gagal koneksi ke MongoDB Atlas:', err));

// 2. Integrasi Routes API dari file terpisah
app.use('/api', require('./routes/api.js'));

// Jalankan Server
app.listen(PORT, () => {
    console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
});