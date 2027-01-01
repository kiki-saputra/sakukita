# SakuKita

Pencatat keuangan pribadi berbasis HTML, CSS, dan JavaScript. Tidak perlu proses build.

## GitHub Pages

1. Unggah semua berkas situs termasuk sw.js, install.js, manifest dan ikon PNG langsung ke direktori utama repositori di cabang main.
2. Buka Settings → Pages → Deploy from a branch.
3. Pilih main dan /(root), lalu Save. Buka tautan yang muncul setelah deployment selesai.

## Menjalankan secara lokal

Jalankan `python -m http.server 8000` dari folder ini, kemudian buka http://localhost:8000.

## Data dan batasan

Catatan, anggaran, tagihan dan saldo tersimpan di localStorage browser pada origin yang digunakan. Ruang keluarga hanya memisahkan data lokal. Data tidak otomatis berpindah ke perangkat atau domain baru. Unduh backup JSON dari Atur sebelum menghapus data browser. Situs lain dalam origin GitHub Pages yang sama dapat membaca penyimpanan ini. Gunakan origin khusus untuk data sensitif.

Fitur suara bergantung pada dukungan browser dan dapat mengirim audio ke layanan pengenal suara. Periksa nominal sebelum menyimpan. Split bill membagi rata. Pemindaian struk dan sinkronisasi akun belum tersedia.

## Penggunaan

- Atur → Unduh backup JSON menyimpan data kedua ruang termasuk jadwal dan target. Simpan file ini secara pribadi. Pemulihan mengganti semua data setelah konfirmasi.
- Transaksi berulang mengikuti transaksi pertama. Bulan pendek menggunakan tanggal terakhir. Mengedit satu kemunculan berikutnya hanya mengubah bulan itu. Menghapus transaksi pertama menghapus pengulangan otomatis. Saldo menghitung transaksi sampai hari ini.
- Tagihan berulang menunggu konfirmasi pembayaran. Pengeluaran dicatat pada tanggal tagihan. Menghapus pengeluaran tersebut membuka kembali tagihan.
- Batas bulanan dan kategori berlanjut sampai diganti. Nol menghentikan batas. Progres tabungan diperbarui manual.
- Di Catatan, isi kedua tanggal untuk memilih rentang lintas bulan. Reset kembali ke bulan pilihan.
- Akses pertama memerlukan koneksi. Pengenalan suara mungkin memerlukan internet.
