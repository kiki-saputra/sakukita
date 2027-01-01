# SakuKita

Pencatat keuangan pribadi berbasis HTML, CSS, dan JavaScript. Tidak perlu proses build.

## GitHub Pages

1. Unggah index.html, style.css, app.js dan README.md langsung ke direktori utama repositori di cabang main.
2. Buka Settings → Pages → Deploy from a branch.
3. Pilih main dan /(root), lalu Save. Buka tautan yang muncul setelah deployment selesai.

## Menjalankan secara lokal

Jalankan `python -m http.server 8000` dari folder ini, kemudian buka http://localhost:8000.

## Data dan batasan

Catatan, anggaran, tagihan dan saldo tersimpan di localStorage browser pada origin yang digunakan. Ruang keluarga hanya memisahkan data lokal. Data tidak otomatis berpindah ke perangkat atau domain baru. Salin CSV per bulan sebelum menghapus data browser. Situs lain dalam origin GitHub Pages yang sama dapat membaca penyimpanan ini. Gunakan origin khusus untuk data sensitif.

Fitur suara bergantung pada dukungan browser dan dapat mengirim audio ke layanan pengenal suara. Periksa nominal sebelum menyimpan. Split bill membagi rata. Pemindaian struk dan sinkronisasi akun belum tersedia.
