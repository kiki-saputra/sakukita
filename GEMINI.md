# Aktifkan scan Gemini di SakuKita

Gunakan proyek Supabase yang sama dengan akun SakuKita. Hanya pemilik dengan ID yang dikonfigurasi bisa memakai kuota Gemini.

1. Buat kunci di [Google AI Studio](https://aistudio.google.com/apikey). Periksa kuota, biaya dan ketentuan penggunaan data untuk paketmu. Batasi kunci ke Generative Language API jika tersedia.
2. Di [Supabase Dashboard](https://supabase.com/dashboard), pilih proyekmu. Buka **Authentication → Users**, cari email login SakuKita dan salin **User UID**.
3. Buka **Edge Functions → Secrets**. Tambahkan dua secret berikut dan simpan.

   | Nama | Isi |
   | --- | --- |
   | `GEMINI_API_KEY` | Kunci dari Google AI Studio |
   | `RECEIPT_USER_ID` | User UID dari langkah 2 |
   | `GEMINI_MODEL` | `gemini-3.5-flash-lite` (opsional, menggantikan pilihan default) |

4. Di **Edge Functions**, buka **scan-receipt → Code** atau buat fungsi bernama `scan-receipt` melalui editor. Ganti isi index.ts dengan [kode terbaru](supabase/functions/scan-receipt/index.ts) dan deploy. Jangan salin API key ke kode. Fungsi memverifikasi sesi dan mencocokkan UID sebelum menghubungi Google.
5. Masuk ke akun cloud dan uji foto tanpa data sensitif. Periksa toko, tanggal, barang dan total. Konfirmasi sebelum menyimpan. Untuk transaksi terpisah, diskon dibagi proporsional. Jika gagal, kirim ulang atau isi manual. Setiap pengiriman dapat memakai kuota.
6. Izin pengiriman foto bisa diingat 90 hari per akun di profil browser yang sama dan dicabut melalui Atur → Privasi Smart Scan. Foto dikompresi di perangkat, diteruskan melalui Supabase ke Google dan tidak disimpan di catatan. Pemrosesan mengikuti kebijakan penyedia. Catatan tersimpan mengikuti pengaturan backup dan sinkronisasi.

## Pembaruan v36

Scan hanya menggunakan Gemini langsung. Pembaruan aplikasi tidak mengganti fungsi yang sudah terpasang atau secret model di Supabase. Untuk memakai model Lite pada fungsi lama, ubah GEMINI_MODEL di Secrets. Untuk memakai instruksi yang diringkas, perbarui fungsi sesuai langkah 4. Gemini 3.5 Flash Lite memakai tingkat thinking minimal secara default.

## Uji lokal v42

Fungsi yang sama menerima gambar JPEG atau JSON untuk Catat cepat dan Saku Insight. Catat cepat mengirim teks yang disetujui. Insight hanya mengirim total pemasukan, total pengeluaran dan batas budget. Dikte memakai layanan pengenalan suara browser yang mungkin memproses audio di server penyedia. Periksa hasil sebelum menyimpan. Transfer antar dompet sendiri tetap perlu dicatat lewat menu Transfer agar tidak dihitung sebagai pengeluaran.

Di komputer tepercaya dengan Python, Pillow, font DejaVu Sans Mono dan variabel lingkungan GEMINI_API_KEY, jalankan `python tools/models.py` untuk melihat kandidat yang mendukung generateContent. Dukungan gambar dan kuota bergantung pada model serta akun. Jangan masukkan kunci ke frontend.

Perintah `python tools/models.py --test ID_MODEL_A ID_MODEL_B` mengirim tiga permintaan per model ke Google dan dapat memakai kuota berbayar. Alat ini memeriksa tanggal, empat harga dan total dari struk fiktif yang sama. Median hanya mencakup hasil yang tepat. Pengukuran langsung ini belum mencakup latensi Supabase atau variasi foto nyata. Alat tidak mengubah model aktif.

## Tanya Saku (v48)

Perbarui fungsi `scan-receipt` dengan `supabase/functions/scan-receipt/index.ts` sebelum menerbitkan antarmuka v48. Fungsi baru tetap menerima permintaan v47. Pengaturan akses akun tetap berlaku.

Setiap pengiriman meneruskan pertanyaan (maksimal 320 karakter) dan hingga empat pasangan pesan terakhir dalam tab yang sama. Umum tidak mengambil catatan. Keuanganku menambahkan bulan, tanggal hari ini, total masuk, total keluar dan budget bulan pilihan. Riwayat di memori dibatasi 20 pasangan per tab dan direset saat memuat ulang. Hapus obrolan membersihkan tab aktif di aplikasi. Kebijakan penyedia tetap berlaku untuk pesan yang telah dikirim. Respons tidak dapat menulis transaksi.
