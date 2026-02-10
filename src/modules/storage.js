/**
 * STORAGE MODULE
 * Menangani pengiriman data ke Backend MongoDB Atlas
 * Semua data disimpan di cloud database, tidak ada penyimpanan lokal.
 */

const API_URL = 'http://localhost:5000/api'; // Sesuaikan dengan port server.js Anda

export const storage = {
    /**
     * Menyimpan data absensi baru ke MongoDB Atlas
     */
    async saveAbsensi(payload) {
        try {
            const response = await fetch(`${API_URL}/absen`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (response.ok) {
                return { success: true, message: "Data berhasil dikirim ke MongoDB Atlas!" };
            } else {
                throw new Error(result.message || "Gagal mengirim data");
            }
        } catch (error) {
            console.error("Gagal koneksi ke MongoDB Atlas:", error);
            return {
                success: false,
                message: "Gagal terhubung ke server. Pastikan koneksi internet stabil."
            };
        }
    },

    /**
     * Mengambil semua data rekap dari MongoDB Atlas
     */
    async getRekap() {
        try {
            const response = await fetch(`${API_URL}/rekap`);
            if (!response.ok) throw new Error("Gagal mengambil data");
            return await response.json();
        } catch (error) {
            console.error("Gagal koneksi ke MongoDB Atlas:", error);
            throw error; // Lempar error agar UI bisa menangani
        }
    }
};
