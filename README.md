# clipper

PWA untuk memotong video sendiri menjadi klip 9:16 (15/30/60 detik) dengan hook, plus caption funnel TOFU/MOFU/BOFU untuk 10 topik.

Jalankan: `python3 -m http.server 8000`, buka http://localhost:8000. Di ponsel perlu HTTPS.

- Perekaman berlangsung real-time; tab harus tetap terbuka.
- Format hasil mengikuti browser: MP4 jika didukung, selain itu WebM.
- Isi konten ada di `content.js`.
