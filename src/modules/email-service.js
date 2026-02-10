/**
 * EMAIL SERVICE MODULE
 * Menangani pengiriman email konfirmasi absensi ke siswa
 */

export const emailService = {
    /**
     * Kirim email konfirmasi absensi
     * @param {Object} data - Data absensi siswa
     */
    async sendConfirmationEmail(data) {
        try {
            const response = await fetch('http://localhost:5000/api/send-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    to: data.email,
                    subject: 'Konfirmasi Absensi - XII-I Kesehatan',
                    html: this.generateEmailTemplate(data)
                })
            });

            if (response.ok) {
                console.log('Email sent successfully');
                return true;
            } else {
                console.error('Failed to send email');
                return false;
            }
        } catch (error) {
            console.error('Error sending email:', error);
            return false;
        }
    },

    /**
     * Generate HTML template untuk email
     * @param {Object} data - Data siswa
     * @returns {string} HTML email template
     */
    generateEmailTemplate(data) {
        const date = new Date(data.waktu);
        const formattedDate = date.toLocaleDateString('id-ID', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const formattedTime = date.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit'
        });

        return `
            <!DOCTYPE html>
            <html lang="id">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Konfirmasi Absensi</title>
                <style>
                    body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
                    .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
                    .header { text-align: center; color: #333; border-bottom: 2px solid #10b981; padding-bottom: 20px; margin-bottom: 30px; }
                    .content { color: #555; line-height: 1.6; }
                    .status { display: inline-block; padding: 8px 16px; border-radius: 20px; color: white; font-weight: bold; }
                    .status.hadir { background-color: #10b981; }
                    .status.izin { background-color: #f59e0b; }
                    .status.sakit { background-color: #ef4444; }
                    .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; color: #888; font-size: 12px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>✅ Konfirmasi Absensi</h1>
                        <p>E-Presensi XII-I Kesehatan</p>
                    </div>

                    <div class="content">
                        <p>Halo <strong>${data.nama}</strong>,</p>

                        <p>Absensi Anda telah berhasil dicatat dengan detail sebagai berikut:</p>

                        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                            <tr>
                                <td style="padding: 8px 0; font-weight: bold;">NIS:</td>
                                <td>${data.nis}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; font-weight: bold;">Nama:</td>
                                <td>${data.nama}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; font-weight: bold;">Tanggal:</td>
                                <td>${formattedDate}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; font-weight: bold;">Waktu:</td>
                                <td>${formattedTime}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; font-weight: bold;">Status:</td>
                                <td><span class="status ${data.status.toLowerCase()}">${data.status}</span></td>
                            </tr>
                        </table>

                        <p>Terima kasih telah melakukan absensi tepat waktu.</p>

                        <p>Salam,<br>
                        <strong>Tim E-Presensi XII-I</strong></p>
                    </div>

                    <div class="footer">
                        <p>Email ini dikirim secara otomatis oleh sistem E-Presensi XII-I Kesehatan.<br>
                        Jika Anda memiliki pertanyaan, silakan hubungi administrator sekolah.</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    }
};
