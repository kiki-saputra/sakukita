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
