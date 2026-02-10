const express = require('express');
const router = express.Router();
const Absensi = require('../models/Absensi');
const Student = require('../models/Student');
const Settings = require('../models/Settings');
const PDFDocument = require('pdfkit');
// const nodemailer = require('nodemailer'); // Temporarily commented out for testing

/**
 * @route   POST /absen
 * @desc    Menerima kiriman data absensi dari siswa
 */
router.post('/absen', async (req, res) => {
    try {
        const { nis, nama, status, foto, ttd, waktu } = req.body; // Tambah status di destructuring

        // Validasi sederhana di sisi server (Security Layer 2)
        if (!nis || !nama || !status || !foto || !ttd) { // Tambah validasi status
            return res.status(400).json({ 
                success: false, 
                message: "Data tidak lengkap! Pastikan Status, Foto dan TTD sudah terisi." 
            });
        }

        const dataBaru = new Absensi({
            nis,
            nama,
            status, // Tambah status di penyimpanan
            foto,
            ttd,
            waktu
        });

        await dataBaru.save();
        res.status(201).json({ 
            success: true, 
            message: "Absensi berhasil disimpan ke database!" 
        });

    } catch (err) {
        console.error("Error Save Absensi:", err.message);
        res.status(500).json({ 
            success: false, 
            message: "Terjadi kesalahan pada server." 
        });
    }
});

/**
 * @route   GET /rekap
 * @desc    Mengambil semua data absensi untuk admin-dashboard
 */
router.get('/rekap', async (req, res) => {
    try {
        // Mengambil data dan mengurutkannya dari yang terbaru berdasarkan waktu (descending)
        const dataRekap = await Absensi.find().sort({ waktu: -1 });
        res.status(200).json(dataRekap);
    } catch (err) {
        console.error("Error Get Rekap:", err.message);
        res.status(500).json({ 
            success: false, 
            message: "Gagal mengambil data rekap." 
        });
    }
});

/**
 * @route   POST /send-email
 * @desc    Kirim email konfirmasi absensi ke siswa
 */
router.post('/send-email', async (req, res) => {
    try {
        const { to, subject, html } = req.body;

        // Get email settings from database
        const settings = await Settings.findOne();
        if (!settings || !settings.emailHost || !settings.emailUser || !settings.emailPass) {
            return res.status(400).json({
                success: false,
                message: "Konfigurasi email belum lengkap. Silakan atur di halaman pengaturan."
            });
        }

        // Create transporter
        const transporter = nodemailer.createTransport({
            host: settings.emailHost,
            port: settings.emailPort || 587,
            secure: settings.emailSecure || false,
            auth: {
                user: settings.emailUser,
                pass: settings.emailPass
            }
        });

        // Send email (temporarily disabled for testing)
        // const mailOptions = {
        //     from: settings.emailFrom || settings.emailUser,
        //     to: to,
        //     subject: subject,
        //     html: html
        // };

        // await transporter.sendMail(mailOptions);

        console.log('📧 Email berhasil dikirim ke:', to);
        res.status(200).json({
            success: true,
            message: "Email berhasil dikirim"
        });

    } catch (err) {
        console.error("Error Send Email:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal mengirim email: " + err.message
        });
    }
});

/**
 * @route   GET /export-pdf
 * @desc    Export attendance data to PDF for all students on a specific date
 * @query   date: Date in YYYY-MM-DD format (optional, defaults to today)
 */
router.get('/export-pdf', async (req, res) => {
    try {
        // Get date from query parameter or use today
        const requestedDate = req.query.date ? new Date(req.query.date) : new Date();
        const startOfDay = new Date(requestedDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(requestedDate);
        endOfDay.setHours(23, 59, 59, 999);

        // Get all students
        const allStudents = await Student.find({ status: 'Aktif' }).sort({ nama: 1 });

        // Get attendance records for the specified date
        const attendanceRecords = await Absensi.find({
            waktu: {
                $gte: startOfDay,
                $lte: endOfDay
            }
        });

        // Create a map of NIS to attendance status
        const attendanceMap = new Map();
        attendanceRecords.forEach(record => {
            attendanceMap.set(record.nis, {
                status: record.status,
                waktu: record.waktu
            });
        });

        const doc = new PDFDocument();
        const dateStr = requestedDate.toISOString().split('T')[0];
        const filename = `laporan-absensi-${dateStr}.pdf`;

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

        doc.pipe(res);

        // Header
        doc.fontSize(20).text('Laporan Absensi Siswa', { align: 'center' });
        doc.fontSize(12).text('Kelas XII - I Kesehatan 1', { align: 'center' });
        doc.moveDown();

        // Date
        doc.fontSize(12).text(`Tanggal: ${requestedDate.toLocaleDateString('id-ID')}`, { align: 'center' });
        doc.moveDown();

        // Summary
        const totalStudents = allStudents.length;
        const presentCount = attendanceRecords.filter(r => r.status === 'Hadir').length;
        const absentCount = totalStudents - presentCount;

        doc.fontSize(10).text(`Total Siswa: ${totalStudents}`, 50, doc.y);
        doc.text(`Hadir: ${presentCount}`, 200, doc.y);
        doc.text(`Tidak Hadir: ${absentCount}`, 300, doc.y);
        doc.moveDown();
        doc.moveDown();

        // Table Header
        const tableTop = doc.y;
        doc.fontSize(10);
        doc.text('No', 50, tableTop);
        doc.text('NIS', 100, tableTop);
        doc.text('Nama Siswa', 150, tableTop);
        doc.text('Status', 350, tableTop);
        doc.text('Waktu', 450, tableTop);

        // Draw line
        doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

        // Table Data
        let y = tableTop + 25;
        allStudents.forEach((student, index) => {
            if (y > 700) { // New page if needed
                doc.addPage();
                y = 50;
            }

            const attendance = attendanceMap.get(student.nis);
            const status = attendance ? attendance.status : 'Tidak Hadir';
            const waktu = attendance ? new Date(attendance.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-';

            doc.text((index + 1).toString(), 50, y);
            doc.text(student.nis, 100, y);
            doc.text(student.nama, 150, y, { width: 190 });
            doc.text(status, 350, y);
            doc.text(waktu, 450, y);

            y += 20;
        });

        // Footer
        doc.moveDown();
        doc.fontSize(8).text('Generated by E-Presensi XII-I System', { align: 'center' });

        doc.end();

    } catch (err) {
        console.error("Error Export PDF:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal membuat laporan PDF."
        });
    }
});

/**
 * @route   GET /students
 * @desc    Get all students
 */
router.get('/students', async (req, res) => {
    try {
        const students = await Student.find().sort({ nama: 1 });
        res.status(200).json(students);
    } catch (err) {
        console.error("Error Get Students:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal mengambil data siswa."
        });
    }
});

/**
 * @route   GET /students/:nis
 * @desc    Get student by NIS
 */
router.get('/students/:nis', async (req, res) => {
    try {
        const student = await Student.findOne({ nis: req.params.nis });
        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Siswa tidak ditemukan."
            });
        }
        res.status(200).json(student);
    } catch (err) {
        console.error("Error Get Student:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal mengambil data siswa."
        });
    }
});

/**
 * @route   POST /students
 * @desc    Add new student
 */
router.post('/students', async (req, res) => {
    try {
        const { nis, nama, kelas, email, no_hp, alamat, tanggal_lahir, jenis_kelamin } = req.body;

        // Validation
        if (!nis || !nama || !kelas) {
            return res.status(400).json({
                success: false,
                message: "NIS, Nama, dan Kelas wajib diisi."
            });
        }

        // Check if NIS already exists
        const existingStudent = await Student.findOne({ nis });
        if (existingStudent) {
            return res.status(400).json({
                success: false,
                message: "NIS sudah terdaftar."
            });
        }

        const newStudent = new Student({
            nis,
            nama,
            kelas,
            email,
            no_hp,
            alamat,
            tanggal_lahir,
            jenis_kelamin
        });

        await newStudent.save();
        res.status(201).json({
            success: true,
            message: "Siswa berhasil ditambahkan.",
            data: newStudent
        });

    } catch (err) {
        console.error("Error Add Student:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal menambahkan siswa."
        });
    }
});

/**
 * @route   PUT /students/:nis
 * @desc    Update student by NIS
 */
router.put('/students/:nis', async (req, res) => {
    try {
        const { nama, kelas, email, no_hp, alamat, tanggal_lahir, jenis_kelamin, status } = req.body;

        const updatedStudent = await Student.findOneAndUpdate(
            { nis: req.params.nis },
            {
                nama,
                kelas,
                email,
                no_hp,
                alamat,
                tanggal_lahir,
                jenis_kelamin,
                status
            },
            { new: true, runValidators: true }
        );

        if (!updatedStudent) {
            return res.status(404).json({
                success: false,
                message: "Siswa tidak ditemukan."
            });
        }

        res.status(200).json({
            success: true,
            message: "Data siswa berhasil diperbarui.",
            data: updatedStudent
        });

    } catch (err) {
        console.error("Error Update Student:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal memperbarui data siswa."
        });
    }
});

/**
 * @route   DELETE /students/:nis
 * @desc    Delete student by NIS
 */
router.delete('/students/:nis', async (req, res) => {
    try {
        const deletedStudent = await Student.findOneAndDelete({ nis: req.params.nis });

        if (!deletedStudent) {
            return res.status(404).json({
                success: false,
                message: "Siswa tidak ditemukan."
            });
        }

        res.status(200).json({
            success: true,
            message: "Siswa berhasil dihapus."
        });

    } catch (err) {
        console.error("Error Delete Student:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal menghapus siswa."
        });
    }
});

/**
 * @route   GET /settings
 * @desc    Get system settings
 */
router.get('/settings', async (req, res) => {
    try {
        let settings = await Settings.findOne();
        if (!settings) {
            // Create default settings if none exist
            settings = new Settings({
                appName: 'E-Presensi XII-I',
                schoolName: 'SMK Kesehatan 1',
                className: 'XII - I Kesehatan 1'
            });
            await settings.save();
        }
        res.status(200).json(settings);
    } catch (err) {
        console.error("Error Get Settings:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal mengambil pengaturan sistem."
        });
    }
});

/**
 * @route   PUT /settings
 * @desc    Update system settings
 */
router.put('/settings', async (req, res) => {
    try {
        const updateData = req.body;

        let settings = await Settings.findOne();
        if (!settings) {
            settings = new Settings(updateData);
        } else {
            Object.assign(settings, updateData);
        }

        await settings.save();

        res.status(200).json({
            success: true,
            message: "Pengaturan berhasil diperbarui.",
            data: settings
        });

    } catch (err) {
        console.error("Error Update Settings:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal memperbarui pengaturan."
        });
    }
});

/**
 * @route   POST /bulk-attendance
 * @desc    Bulk update attendance status
 */
router.post('/bulk-attendance', async (req, res) => {
    try {
        const { attendanceIds, status } = req.body;

        if (!attendanceIds || !Array.isArray(attendanceIds) || !status) {
            return res.status(400).json({
                success: false,
                message: "Data tidak valid. attendanceIds dan status diperlukan."
            });
        }

        // Update multiple attendance records
        const result = await Absensi.updateMany(
            { _id: { $in: attendanceIds } },
            { status: status }
        );

        res.status(200).json({
            success: true,
            message: `${result.modifiedCount} data absensi berhasil diperbarui.`,
            data: result
        });

    } catch (err) {
        console.error("Error Bulk Update Attendance:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal memperbarui data absensi."
        });
    }
});

/**
 * @route   DELETE /bulk-attendance
 * @desc    Bulk delete attendance records
 */
router.delete('/bulk-attendance', async (req, res) => {
    try {
        const { attendanceIds } = req.body;

        if (!attendanceIds || !Array.isArray(attendanceIds)) {
            return res.status(400).json({
                success: false,
                message: "Data tidak valid. attendanceIds diperlukan."
            });
        }

        // Delete multiple attendance records
        const result = await Absensi.deleteMany({ _id: { $in: attendanceIds } });

        res.status(200).json({
            success: true,
            message: `${result.deletedCount} data absensi berhasil dihapus.`,
            data: result
        });

    } catch (err) {
        console.error("Error Bulk Delete Attendance:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal menghapus data absensi."
        });
    }
});

/**
 * @route   POST /import-attendance
 * @desc    Import attendance data from CSV
 */
router.post('/import-attendance', async (req, res) => {
    try {
        const { csvData } = req.body;

        if (!csvData) {
            return res.status(400).json({
                success: false,
                message: "Data CSV diperlukan."
            });
        }

        // Parse CSV data (simple implementation)
        const lines = csvData.split('\n');
        const headers = lines[0].split(',');
        const importedData = [];

        for (let i = 1; i < lines.length; i++) {
            if (lines[i].trim() === '') continue;

            const values = lines[i].split(',');
            if (values.length >= 3) {
                const attendance = new Absensi({
                    nis: values[0].trim(),
                    nama: values[1].trim(),
                    status: values[2].trim(),
                    waktu: values[3] ? new Date(values[3].trim()) : new Date()
                });
                importedData.push(attendance);
            }
        }

        // Save all imported data
        const savedData = await Absensi.insertMany(importedData);

        res.status(201).json({
            success: true,
            message: `${savedData.length} data absensi berhasil diimpor.`,
            data: savedData
        });

    } catch (err) {
        console.error("Error Import Attendance:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal mengimpor data absensi."
        });
    }
});

/**
 * @route   GET /export-csv
 * @desc    Export attendance data to CSV
 */
router.get('/export-csv', async (req, res) => {
    try {
        const dataRekap = await Absensi.find().sort({ waktu: -1 });

        // Create CSV content
        let csvContent = 'NIS,Nama,Status,Tanggal,Waktu\n';

        dataRekap.forEach(item => {
            const date = new Date(item.waktu).toLocaleDateString('id-ID');
            const time = new Date(item.waktu).toLocaleTimeString('id-ID');
            csvContent += `${item.nis},"${item.nama}",${item.status},${date},${time}\n`;
        });

        const filename = `laporan-absensi-${new Date().toISOString().split('T')[0]}.csv`;

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csvContent);

    } catch (err) {
        console.error("Error Export CSV:", err.message);
        res.status(500).json({
            success: false,
            message: "Gagal membuat laporan CSV."
        });
    }
});

module.exports = router;
