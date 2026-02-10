/**
 * Security Logic Protection
 * Memblokir akses ke DevTools dan proteksi interaksi ilegal
 */

(function() {
    'use strict';

    // 1. Blokir Klik Kanan (Context Menu)
    document.addEventListener('contextmenu', (e) => {
        e.preventDefault();
    }, false);

    // 2. Blokir Shortcuts Keyboard (F12, Ctrl+Shift+I, Ctrl+U, dll)
    document.addEventListener('keydown', (e) => {
        // F12
        if (e.key === 'F12') {
            e.preventDefault();
            return false;
        }

        // Ctrl + Shift + I (Inspect Element)
        if (e.ctrlKey && e.shiftKey && e.key === 'I') {
            e.preventDefault();
            return false;
        }

        // Ctrl + Shift + J (Console)
        if (e.ctrlKey && e.shiftKey && e.key === 'J') {
            e.preventDefault();
            return false;
        }

        // Ctrl + U (View Source)
        if (e.ctrlKey && e.key === 'u') {
            e.preventDefault();
            return false;
        }

        // Ctrl + S (Save Page)
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            return false;
        }
    }, false);

    // 3. Deteksi Sederhana jika Console Terbuka
    // Jika user memaksa buka console lewat menu browser, bersihkan console terus-menerus
    setInterval(() => {
        const threshold = 160;
        const widthThreshold = window.outerWidth - window.innerWidth > threshold;
        const heightThreshold = window.outerHeight - window.innerHeight > threshold;
        
        if (widthThreshold || heightThreshold) {
            console.clear();
            console.log("%c🛑 AREA TERPROTEKSI", "color: red; font-size: 24px; font-weight: bold;");
            console.log("Dilarang keras memodifikasi kode sistem!");
        }
    }, 1000);

    // 4. Mencegah Drag & Drop elemen (Terutama foto/canvas)
    document.addEventListener('dragstart', (e) => {
        e.preventDefault();
    }, false);

})();