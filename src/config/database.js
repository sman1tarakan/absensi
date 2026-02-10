/**
 * DATABASE CONFIGURATION
 * Menggunakan MongoDB Atlas untuk semua data siswa
 * Data siswa disimpan di database cloud, bukan hardcoded di file ini
 */

/**
 * Fungsi untuk mencari siswa berdasarkan NIS dari MongoDB Atlas
 * Mengambil data dari API endpoint /api/students/:nis
 */
export const findSiswaByNIS = async (nis) => {
    try {
        const response = await fetch(`http://localhost:5000/api/students/${nis}`);
        if (!response.ok) {
            return null;
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching student data:', error);
        return null;
    }
};

/**
 * Fungsi untuk mengambil semua data siswa dari MongoDB Atlas
 */
export const getAllStudents = async () => {
    try {
        const response = await fetch('http://localhost:5000/api/students');
        if (!response.ok) {
            throw new Error('Gagal mengambil data siswa');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching all students:', error);
        return [];
    }
};
