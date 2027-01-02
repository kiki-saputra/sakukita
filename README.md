# SakuKita

Pencatat keuangan pribadi berbasis HTML, CSS, dan JavaScript. Tidak perlu proses build.

## GitHub Pages

1. Unggah semua berkas situs termasuk sw.js, install.js, manifest dan ikon PNG langsung ke direktori utama repositori di cabang main.
2. Buka Settings → Pages → Deploy from a branch.
3. Pilih main dan /(root), lalu Save. Buka tautan yang muncul setelah deployment selesai.

## Menjalankan secara lokal

Jalankan `python -m http.server 8000` dari folder ini, kemudian buka http://localhost:8000.

## Data dan batasan

Catatan, anggaran, tagihan dan saldo tersimpan di localStorage browser pada origin yang digunakan. Aplikasi hanya menampilkan data Pribadi. Data Keluarga lama tetap terpisah dan ikut dalam backup serta sinkronisasi. Data tidak otomatis berpindah ke perangkat atau domain baru. Unduh backup JSON dari Atur sebelum menghapus data browser. Situs lain dalam origin GitHub Pages yang sama dapat membaca penyimpanan ini. Gunakan origin khusus untuk data sensitif.

Split bill membagi rata. Sinkronisasi akun bersifat opsional.

## Penggunaan

- Atur → Unduh backup JSON menyimpan semua data termasuk jadwal dan target. Simpan file ini secara pribadi. Pemulihan mengganti semua data setelah konfirmasi.
- Transaksi berulang mengikuti transaksi pertama. Bulan pendek menggunakan tanggal terakhir. Mengedit satu kemunculan berikutnya hanya mengubah bulan itu. Menghapus transaksi pertama menghapus pengulangan otomatis. Saldo menghitung transaksi sampai hari ini.
- Tagihan berulang menunggu konfirmasi pembayaran. Pengeluaran mengikuti kategori dan tanggal tagihan. Tagihan lama memakai kategori Langganan. Menghapus pengeluaran tersebut membuka kembali tagihan.
- Batas bulanan dan kategori berlanjut sampai diganti. Nol menghentikan batas. Progres tabungan diperbarui manual.
- Di Catatan, isi kedua tanggal untuk memilih rentang lintas bulan. Reset kembali ke bulan pilihan.
- Akses pertama memerlukan koneksi.

## Scan struk
Untuk [mengaktifkan Gemini](GEMINI.md), pasang fungsi scan-receipt di Supabase. Scan membutuhkan internet dan login cloud. Ketuk kamera, pilih foto, lalu periksa hasil sebelum menyimpan. Pencatatan manual tetap tersedia saat offline.

## Sinkronisasi opsional
Lihat [panduan Supabase](CLOUD.md). Mode lokal tetap tersedia tanpa akun. Versi ini menyertakan SDK @supabase/supabase-js 2.121.0 di vendor/ (lisensi terlampir).

## SakuKita v17
- Budgeting → Dompet kamu. Saldo awal lama dan transaksi tanpa pilihan dompet masuk Tunai. Buat dompet bernama BCA, DANA atau nama lain. Ini pencatatan manual tanpa akses rekening. Untuk memisahkan saldo lama, sesuaikan saldo awal Tunai dan pindahkan transaksi terkait melalui Edit agar jumlah tidak terhitung ganda.
- Budgeting → Utang & piutang. Catat pihak, nominal, jatuh tempo dan pembayaran bertahap. Buku ini tidak mengubah saldo, statistik, atau nilai pengeluaran.
- Beranda dan Budgeting menampilkan tagihan belum dibayar hingga tiga hari mendatang dan tunggakan. Di Atur, aktifkan notifikasi sistem untuk browser yang mendukungnya. Pengingat diperiksa ketika aplikasi aktif untuk ruang terpilih, bukan push saat aplikasi ditutup.
- Statistik atau Atur → Ekspor Excel / PDF. Pilih bulan, tahun atau semua periode serta dompet dalam ruang aktif. Excel dan PDF memuat ringkasan, rekap bulanan dan rincian transaksi. PDF memakai huruf Latin standar. Gunakan Excel untuk teks Unicode lengkap. Dibuat di perangkat dengan ExcelJS 4.4.0 dan jsPDF 4.2.1. Lisensi ada di vendor/.
- Atur → Tema dan warna untuk memilih terang, gelap atau sistem serta warna aksen.
- Atur → Cloud dan sinkronisasi → Hubungkan perangkat lain. Buka v17 pada semua perangkat sebelum menyunting. Saat terhubung, aplikasi memeriksa versi saat kembali aktif dan setiap 30 detik selama terbuka. Jika ada konflik pilih versi sesudah backup. Tidak perlu mengubah SQL.
- Pemindai memprioritaskan total akhir dan mengulang pemindaian dengan penyesuaian kontras bila nominal tidak terbaca. Selalu periksa hasilnya.

### Simulasi
- Budgeting → Simulasi gaji. Simpan beberapa skenario dengan nama berbeda per ruang. Skenario ikut backup dan sinkronisasi akun. Terapkan hanya jika ingin mengganti budget total dan per kategori mulai bulan terpilih. Kategori tanpa biaya dinonaktifkan setelah konfirmasi.
- Beranda → Kalau aku beli… menghitung uang bebas dari saldo hari ini setelah pembelian, cadangan, dan tagihan tertunggak atau jatuh tempo sebelum tanggal gajian. Simulasi ini sementara. Perkiraan saldo akhir bulan memakai rata-rata pengeluaran bulan berjalan di luar pembayaran tagihan, tanpa pemasukan baru. Skenario hemat dan boros mengubah rata-rata sebesar 20%.

### Rapor bulanan
Di Statistik, ketuk Rapor lengkap untuk melihat poster atau Ekspor PDF untuk mengunduh gambar rapor satu halaman. Tab Semua menampilkan kedua arus kas dengan fokus pada pengeluaran di poster. Pilih Pemasukan untuk rapor pemasukan. Ketuk kategori untuk melihat transaksi atau angka perubahan untuk membandingkan dua bulan penuh. Rata-rata membagi total bulanan dengan jumlah hari kalender sampai hari ini untuk bulan berjalan dan seluruh hari kalender untuk bulan lainnya. Hari tanpa catatan tetap dihitung. Transaksi berulang ikut dihitung.

Ekspor tabel yang memuat jurnal tetap tersedia di Atur dan di bagian bawah Statistik. Font DM Serif Display tersedia offline dengan lisensi SIL OFL di vendor/dmserif.

### Beranda dan Catatan
Ketuk total pengeluaran untuk rincian kategori, jumlah catatan untuk daftar bulan pilihan, atau batang Senin–Minggu untuk melihat transaksi pengeluaran pada hari tersebut sepanjang bulan. Tombol mata menyembunyikan nominal di Beranda. Input manual tersedia lewat tombol +.

Di Catatan, ketuk kepala tanggal untuk membuka atau menutup daftarnya. Angka harian adalah pemasukan dikurangi pengeluaran yang sesuai filter. Tampilan kalender membuka tanggal yang dipilih dalam daftar. Menu ••• memuat pilihan semua bulan, buka atau ciutkan semua hari, dan ekspor. Font Caveat disertakan untuk penggunaan offline dengan lisensi SIL OFL di vendor/caveat.

### Transfer antar dompet
Pilih + → Transfer antar dompet atau Budgeting → Transfer. Gunakan dua dompet berbeda dalam ruang yang sama. Saldo ditampilkan setelah memperhitungkan transfer. Jika saldo asal akan minus atau ada transfer serupa, periksa konfirmasi sebelum menyimpan.

Buka Budgeting → Riwayat transfer untuk mengedit atau menghapus. Setiap transfer disimpan satu kali dalam data ruang terkait dan ikut dalam backup JSON serta sinkronisasi akun. Transfer tidak mengubah saldo gabungan, pemasukan, pengeluaran, budget, atau jumlah transaksi di laporan.

### Nominal dan template transaksi
Kolom rupiah menerima angka atau teks seperti Rp 12.500. Titik ribuan hanya untuk tampilan. Tombol 000 mengalikan nominal dengan 1.000 dan nonaktif jika hasilnya melebihi Rp999.999.999.999.

Gunakan + Simpan template di form transaksi untuk menyimpan isian tanpa mencatat transaksi. Di form baru, pilih template untuk mengisi jenis, kategori, nominal, dompet dan catatan. Tanggal dan jam mengikuti waktu sekarang. Pengulangan tidak ikut tersalin. Tekan Simpan untuk mencatat transaksi, atau sesuaikan isian lalu pilih Ubah template untuk menyimpan perubahan template. Hapus template tidak menghapus transaksi lama.

Template masuk dalam backup JSON dan sinkronisasi saat mode akun aktif.

### Kunci aplikasi opsional
Buka Atur → Kunci aplikasi. Secara bawaan kunci mati. Buat dan konfirmasi PIN SakuKita enam digit, lalu pilih Aktifkan biometrik jika tersedia. Menu Kelola PIN dan biometrik memerlukan PIN saat ini. Setelah lima kesalahan, tunggu 30 detik untuk mencoba PIN lagi.

Kunci berlaku untuk seluruh akun di profil browser ini. Sesi baru selalu terkunci jika kunci aktif. Tampilan disembunyikan di latar belakang. Setelah aplikasi terbuka, refresh di tab yang sama atau kembali dari latar belakang dalam waktu kurang dari dua menit tidak memerlukan verifikasi ulang. PIN tetap tersedia jika pengguna membatalkan WebAuthn atau autentikator tidak tersedia.

PIN menggunakan PBKDF2-SHA-256 dengan 600.000 iterasi dan salt acak 16 byte. WebAuthn meminta autentikator platform dengan verifikasi pengguna wajib. Perangkat menentukan metode verifikasi, termasuk kemungkinan kode layar. Kunci publik, ID kredensial, salt, hash PIN dan pembatasan percobaan hanya disimpan lokal, terpisah dari data transaksi, backup dan sinkronisasi SakuKita. Pengelola kredensial sistem dapat memiliki pengaturan sinkronisasi sendiri.

Ini kunci tampilan, bukan enkripsi. Pengguna yang memiliki akses ke penyimpanan browser tetap bisa membaca atau mengubah data. HTTPS dan Web Crypto diperlukan. Tidak ada pemulihan PIN lewat email. Simpan PIN dan cadangan JSON dengan aman. Menghapus penyimpanan situs juga dapat menghapus data lokal.

## Pilih beberapa catatan
Di daftar Catatan, tekan lama satu baris atau buka **••• → Pilih beberapa catatan**. Ketuk baris untuk memilih atau melepasnya. **Pilih semua** mencakup seluruh hasil filter, termasuk hari yang diciutkan. Edit hanya mengubah kolom yang diisi. Nominal diterapkan per transaksi. Pengulangan bulanan bisa diubah atau dilewati untuk bulan yang dipilih. Memilih transaksi awal berulang memerlukan persetujuan tambahan karena memengaruhi pengulangan otomatisnya. Menghapus pembayaran membuka kembali tagihannya.

## Jelajah Saku (v47)

Buka Beranda → Jelajah atau Atur → Jelajah Saku. Target tabungan dapat mengikuti saldo dompet yang dipilih atau diperbarui melalui setoran manual. Mengaitkan dompet tidak memindahkan atau mengunci uang. Setoran manual menghitung hari menabung. Tantangan tanpa belanja menganggap catatan lengkap sejak transaksi pertama bulan tersebut.

Aman jajan dan simulasi pembelian menyisihkan tagihan terbuka, utang bertanggal dan transaksi terjadwal sebelum gajian. Hindari mencatat kewajiban yang sama sebagai utang sekaligus tagihan. Mesin waktu memakai arus bulanan tetap yang bisa diubah. Deteksi langganan menandai nama dan nilai yang sama pada setidaknya dua bulan dalam tiga bulan terakhir tanpa membuat tagihan baru.

Mode privasi menutupi layar sampai ditutup. Gunakan PIN atau biometrik untuk mengunci aplikasi. Backup otomatis lokal bersifat opsional dan menyimpan satu versi sebelum perubahan di browser yang sama tanpa enkripsi. Unduh salinan terpisah untuk berjaga-jaga jika data browser terhapus. Tempat sampah mengikuti data akun, berlaku 30 hari sejak catatan dihapus, dan dibersihkan saat menyimpan perubahan. Pemulihan berlaku per kelompok penghapusan.

Scan yang diminimalkan hanya berjalan selama sesi aplikasi aktif. Ketuk indikator hasil untuk memeriksa struk. Untuk Tanya Saku, lihat [pengaturan Gemini](GEMINI.md).
