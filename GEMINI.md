# Aktifkan scan Gemini di SakuKita

Gunakan proyek Supabase yang sama dengan akun SakuKita. Hanya pemilik dengan ID yang dikonfigurasi bisa memakai kuota Gemini.

1. Buat kunci di [Google AI Studio](https://aistudio.google.com/apikey). Periksa kuota, biaya dan ketentuan penggunaan data untuk paketmu. Batasi kunci ke Generative Language API jika tersedia.
2. Di [Supabase Dashboard](https://supabase.com/dashboard), pilih proyekmu. Buka **Authentication → Users**, cari email login SakuKita dan salin **User UID**.
3. Buka **Edge Functions → Secrets**. Tambahkan dua secret berikut dan simpan.

   | Nama | Isi |
   | --- | --- |
   | `GEMINI_API_KEY` | Kunci dari Google AI Studio |
   | `RECEIPT_USER_ID` | User UID dari langkah 2 |

   Opsional, set `GEMINI_MODEL` ke ID model yang mendukung gambar dan keluaran JSON terstruktur jika `gemini-2.5-flash` tidak tersedia. Jangan kirim kunci ke chat, GitHub atau form aplikasi.
4. Buka **Edge Functions → Deploy a new function → Via Editor**. Beri nama persis `scan-receipt`. Ganti seluruh isi `index.ts` dengan [kode fungsi](supabase/functions/scan-receipt/index.ts) lalu tekan **Deploy**. Jika proyek memakai kunci JWT asimetris dan gateway menolak token valid, nonaktifkan pemeriksaan JWT legacy khusus fungsi ini saja. Kode fungsi tetap memverifikasi token ke Supabase Auth dan mencocokkan UID sebelum menghubungi Google.
5. Masuk ke SakuKita, buka kamera, pilih Gemini dan coba struk tanpa data pribadi. Pastikan label hasil menunjukkan **Gemini**. Ketuk **Lihat rincian struk** untuk memeriksa harga per baris. Koreksi total jika perlu sebelum menyimpan atau membagi rata. Mulai v33, transaksi gabungan menyertakan rincian pilihan di catatan. Mode pisah membuat transaksi per baris positif dan membagi diskon secara proporsional. Pilih Total saja untuk mengabaikan rincian.
6. Jika hasil berlabel OCR lokal, cek nama fungsi, UID, model dan kuota. Saat offline, OCR lokal memerlukan cache aplikasi yang sudah lengkap.

Foto dikompresi di perangkat. Fungsi ini tidak menyimpan foto atau mencatat isi struk ke log. Pemrosesan Google mengikuti ketentuan layanan Gemini API. Gunakan OCR lokal untuk struk sensitif.

## Memperbarui fungsi lama ke v32

Pembaruan GitHub Pages hanya memperbarui aplikasi. Buka **Edge Functions → scan-receipt → Code** dan ganti seluruh isi index.ts dengan [kode terbaru](supabase/functions/scan-receipt/index.ts), lalu pilih **Deploy updates**. Nama fungsi dan dua secret tetap sama. Tidak perlu mengubah JWT untuk mendiagnosis 502.

Coba scan ulang. Kode lama hanya memberi pesan umum 502. Versi ini menampilkan alasan yang diketahui saat beralih ke OCR. Log diagnostik aplikasi hanya memuat kode tetap dan status HTTP jika tersedia. QUOTA dapat berarti batas sesaat atau kuota habis. MODEL berarti model tidak ditemukan atau tidak didukung. Cek ID model yang tersedia untuk proyek di Google AI Studio sebelum mengganti GEMINI_MODEL. Jalankan tes simulasi dengan Node 24 melalui `node tests/scan.cjs`.

## Smart Scan v33

Setujui pengiriman foto sekali atau ingat izin 90 hari per akun dan profil browser. Cabut izin melalui Atur → Privasi Smart Scan. OCR lokal tidak mengirim foto. Catatan tersimpan mengikuti mekanisme backup dan sinkronisasi biasa. Jika sudah memakai fungsi v32 dengan model yang bekerja, tidak perlu deploy ulang.

## Uji Google langsung dan OpenRouter di v35

Fitur opsional ini memerlukan fungsi baru. Scan biasa tetap memakai scan-receipt tanpa perubahan.

1. Cek biaya dan buat kunci khusus dengan batas kredit di [OpenRouter](https://openrouter.ai/settings/keys).
2. Tambahkan `OPENROUTER_API_KEY` di Supabase → Edge Functions → Secrets. Gunakan proyek yang sudah memiliki `RECEIPT_USER_ID` dan `GEMINI_API_KEY`. Jangan kirim kunci ke chat atau masukkan ke GitHub.
3. Di Edge Functions → Deploy a new function → Via Editor, buat `compare-receipt` dengan isi [index.ts pembanding](supabase/functions/compare-receipt/index.ts). Pertahankan fungsi lama.
4. Kedua jalur meminta gemini-3.5-flash-lite. Jika model tidak tersedia di salah satu akun, atur secret COMPARE_MODEL ke ID Gemini yang tersedia pada keduanya dan mendukung gambar serta JSON schema. Gunakan ID tanpa awalan google/. Pengaturan ini terpisah dari GEMINI_MODEL untuk scan biasa.
5. Saat login dan online, buka Scan struk → Metode scan → Uji Google vs OpenRouter. Pilih struk contoh tanpa informasi pribadi. Setiap persetujuan menjalankan dua permintaan yang bisa berbayar. Foto dikirim ke Google serta ke OpenRouter dan penyedia modelnya. Kebijakan retensi masing-masing berlaku.
6. Kedua permintaan berjalan paralel. Hasil tampil setelah keduanya selesai atau mencapai batas waktu 30 detik per penyedia. Waktu dihitung dari Supabase hingga jawaban diproses, tanpa unggahan HP. Periksa juga akurasi barang dan total. Bandingkan beberapa struk jika anggaran memungkinkan. Satu hasil tidak memastikan jalur tercepat. Tidak ada pergantian otomatis.
