/**
 * EXPORTER MODULE
 * Menangani konversi data JSON ke format CSV/Excel.
 * Diperbaiki: Isi CSV mencakup seluruh data siswa, dengan info hadir/tidak hadir dan status.
 */

import { getAllStudents } from '../config/database.js'; // Import fungsi untuk mengambil data siswa dari MongoDB Atlas

export const exporter = {
    /**
     * Mengekspor data absensi lengkap (seluruh siswa) ke file CSV
     * @param {Array} data - Array objek data absensi (hanya yang sudah absen)
     */
    toCSV(data) {
        if (data.length === 0) {
            alert("Tidak ada data untuk diekspor!");
            return;
        }

        // 1. Definisikan Header Kolom yang Deskriptif
        const headers = ["No", "NIS", "Nama Siswa", "Kelas", "Waktu Absen", "Status"];
        
        // 2. Petakan seluruh data siswa (bukan hanya yang absen)
        const rows = (await getAllStudents()).map((siswa, index) => {
            // Cari apakah siswa ini sudah absen berdasarkan NIS
            const absensi = data.find(item => item.nis === siswa.nis);
            
            let waktuAbsen = "";
            let status = "Tidak Hadir";
            
            if (absensi) {
                // Jika sudah absen, isi waktu dan status dari data
                const date = new Date(absensi.waktu);
                waktuAbsen = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`;
                status = absensi.status; // Gunakan status dari data (Hadir, Izin, Sakit)
            }
            
            return [
                index + 1,
                `'${siswa.nis}`,        // Petik tunggal agar NIS dianggap teks
                `"${siswa.nama}"`,      // Kutip untuk nama dengan spasi
                `"${siswa.kelas}"`,     // Kolom Kelas dari data siswa
                `"${waktuAbsen}"`,      // Waktu absen (kosong jika tidak hadir)
                status                  // Status Hadir/Izin/Sakit/Tidak Hadir
            ];
        });

        // 3. Gabungkan Header dan Baris dengan pemisah koma
        const csvContent = [
            headers.join(","),
            ...rows.map(row => row.join(","))
        ].join("\n");

        // 4. Tambahkan BOM untuk encoding UTF-8 (agar Excel baca karakter Indonesia dengan benar)
        const csvWithBOM = '\ufeff' + csvContent;

        // 5. Buat file Blob dan trigger download
        const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        
        // Nama file yang menarik dan deskriptif
        const today = new Date();
        const fileDate = `${today.getDate().toString().padStart(2, '0')}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getFullYear()}`;
        const fileName = `Rekap_Absensi_Lengkap_XII-I_${fileDate}.csv`;
        
        link.setAttribute("href", url);
        link.setAttribute("download", fileName);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};