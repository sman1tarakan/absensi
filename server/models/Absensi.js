const mongoose = require('mongoose');

const AbsensiSchema = new mongoose.Schema({
    nis: { type: String, required: true },
    nama: { type: String, required: true },
    status: { type: String, required: true, default: 'Hadir' }, // Tambah field status
    foto: { type: String, required: true }, // Menyimpan Base64 string dari kamera
    ttd: { type: String, required: true },  // Menyimpan Base64 string dari canvas
    waktu: { type: Date, default: Date.now }
}, {
    timestamps: true // Menambahkan createdAt dan updatedAt secara otomatis
});

module.exports = mongoose.model('Absensi', AbsensiSchema);