# SakuKita Cloud (opsional)

1. Buat proyek khusus di https://supabase.com/dashboard dengan paket Free. Jangan aktifkan add-on berbayar.
2. Di SQL Editor jalankan seluruh isi supabase.sql dari repositori SakuKita. Periksa bahwa RLS aktif dan hanya ada policy sakukita_owner pada sakukita_data.
3. Di Authentication → URL Configuration gunakan Site URL https://kiki-saputra.github.io/sakukita/ dan tambahkan https://kiki-saputra.github.io/sakukita/?cloud=1 ke Redirect URLs. Aktifkan Email. Tautan masuk harus dibuka di browser yang sama. Pengiriman email bawaan Supabase memiliki batas penerima dan kuota.
4. Untuk Google, buat OAuth Client ID jenis Web application di Google Cloud. Daftarkan callback persis seperti pada halaman provider Google Supabase (https://PROJECT_REF.supabase.co/auth/v1/callback). Masukkan Client ID dan Client Secret hanya di dashboard Supabase → Authentication → Providers → Google. Aktifkan provider dan izinkan akun uji jika dibutuhkan.
5. Di setiap perangkat buka Atur → Cloud dan sinkronisasi. Isi Project URL dan publishable key sb_publishable_... dari proyek yang sama. Jangan pernah memasukkan secret key, service_role, password database atau token di aplikasi, chat atau GitHub.
6. Unduh backup JSON sebelum beralih. Masuk lalu pilih Buka data akun. Jika akun kosong, setujui penyalinan data lokal. Jika sudah berisi, versi cloud dibuka secara terpisah. Keluar mengembalikan mode lokal. Data offline akun tetap ada di browser. Jangan gunakan perangkat bersama.

Sinkronisasi hanya berjalan ketika aplikasi terbuka, saat kembali online dan saat menyimpan. Tunggu status tersinkron sebelum beralih perangkat. Penyimpanan penuh, kuota dan proyek yang dijeda dapat menghentikan sinkronisasi. Satu snapshot memuat dua ruang dan preferensi. Ruang Keluarga belum dibagikan ke akun berbeda. Perubahan yang bertabrakan memerlukan pemilihan satu versi utuh. Simpan backup JSON terpisah secara rutin, karena sinkronisasi juga meneruskan penghapusan. Foto struk tidak ikut dikirim.

Data cloud dapat dibaca pengelola database. RLS membatasi pengguna biasa. Aplikasi lain pada origin GitHub Pages yang sama dapat mengakses penyimpanan lokal dan sesi. Untuk data sensitif gunakan origin khusus, dan sesuaikan URL Auth.
