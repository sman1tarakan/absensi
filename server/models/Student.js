const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema({
    nis: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    nama: {
        type: String,
        required: true,
        trim: true
    },
    kelas: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    no_hp: {
        type: String,
        trim: true
    },
    alamat: {
        type: String,
        trim: true
    },
    tanggal_lahir: {
        type: Date
    },
    jenis_kelamin: {
        type: String,
        enum: ['Laki-laki', 'Perempuan'],
        default: 'Laki-laki'
    },
    status: {
        type: String,
        enum: ['Aktif', 'Tidak Aktif'],
        default: 'Aktif'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Student', StudentSchema);
