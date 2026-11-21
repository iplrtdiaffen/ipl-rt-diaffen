PEMBUATAN APLIKASI IPL RT 007 DIAFFEN BSI

Buat aplikasi web responsif bernama IPL RT 007 DIAFFEN BSI untuk pengelolaan administrasi, tagihan IPL, pembayaran, dan keuangan RT 007 RW 015, Klaster Diaffen BSI, Desa Cibinong, Kecamatan Gunung Sindur, Kabupaten Bogor.

Aplikasi harus menggunakan bahasa Indonesia, desain modern, profesional, sederhana, dan mudah digunakan melalui HP Android.

A. SISTEM LOGIN DAN HAK AKSES

Buat tiga jenis pengguna:

1. ADMIN / KETUA RT

- Akses seluruh data dan fitur aplikasi.
- Mengelola data rumah, pemilik, penghuni, tagihan, pembayaran, dan keuangan.
- Mengelola akun warga dan bendahara.
- Melihat seluruh laporan.

2. BENDAHARA

- Mengelola pembayaran dan pencatatan keuangan.
- Memasukkan pemasukan dan pengeluaran.
- Melihat laporan keuangan.
- Tidak boleh mengubah pengaturan keamanan atau menghapus data utama.

3. WARGA

- Setiap rumah memiliki satu akun utama.
- Akun warga terhubung dengan satu rumah.
- Hanya dapat melihat tagihan, tunggakan, pembayaran, dan informasi rumah sendiri.
- Tidak dapat melihat informasi keuangan pribadi atau transaksi rumah warga lain.

Admin dapat membuat dan mengelola akun warga tanpa mengharuskan seluruh warga mendaftar sendiri.

B. DASHBOARD ADMIN

Tampilkan ringkasan:

- Total rumah: 151 rumah.
- Total rumah yang sudah membayar.
- Total rumah yang belum membayar.
- Total tagihan bulan berjalan.
- Total pembayaran masuk.
- Total tunggakan.
- Total pemasukan RT.
- Total pengeluaran RT.
- Saldo kas dan rekening.
- Grafik pemasukan dan pengeluaran bulanan.

Sediakan menu navigasi:

1. Dashboard.
2. Data Rumah.
3. Data Warga.
4. Tagihan IPL.
5. Pembayaran.
6. Keuangan RT.
7. Laporan.
8. Pengaturan.
9. Manajemen Akun.

C. DATA RUMAH DAN WARGA

Gunakan data 151 rumah dan pemilik yang sudah tersedia di Supabase.

Jangan membuat ulang, menghapus, atau mengganti data yang sudah ada.

Fitur:

- Nomor rumah dan blok.
- Nama pemilik.
- Nama penghuni.
- Nomor WhatsApp.
- Status rumah.
- Riwayat pergantian pemilik.
- Riwayat penghuni.

Semua rumah aktif tetap dikenakan IPL, termasuk rumah kosong, tersegel, disewakan, maupun milik developer.

Jika terjadi pergantian pemilik:

- Data pemilik lama tetap tersimpan.
- Pemilik baru menjadi pemilik aktif.
- Tanggal pergantian dicatat.
- Tunggakan tetap melekat pada rumah dan menjadi tanggung jawab pemilik baru sesuai kebijakan RT.
- Riwayat tagihan dan pembayaran tidak boleh terhapus.

D. SISTEM TAGIHAN IPL OTOMATIS

Ketentuan:

- Tagihan pertama dimulai Januari 2027.
- Tagihan dibuat otomatis setiap tanggal 1.
- Jatuh tempo setiap tanggal 5.
- Tarif IPL harus dapat diatur admin.
- Jangan menetapkan nominal tarif secara permanen sebelum admin mengisinya.
- Semua rumah aktif mendapatkan tagihan bulanan.

Fitur:

- Pembuatan tagihan otomatis.
- Nomor invoice unik.
- Status belum dibayar, menunggu pembayaran, sebagian dibayar, lunas, dan terlambat.
- Perhitungan tunggakan otomatis.
- Riwayat tagihan per rumah.
- Pembayaran beberapa bulan sekaligus.
- Tidak boleh membuat tagihan ganda untuk rumah dan periode yang sama.

E. SISTEM PEMBAYARAN

Siapkan integrasi QRIS melalui payment gateway.

Fitur:

- Warga dapat membayar melalui QRIS.
- Pembayaran dapat mencakup satu bulan atau beberapa bulan sekaligus.
- Pembayaran dialokasikan ke tunggakan paling lama terlebih dahulu.
- Status pembayaran hanya menjadi lunas setelah transaksi terverifikasi.
- Siapkan integrasi webhook payment gateway.
- Simpan nomor transaksi, waktu pembayaran, nominal, dan bukti pembayaran.
- Hindari pencatatan pembayaran ganda.

Jangan mengaktifkan transaksi sungguhan sebelum payment gateway dikonfigurasi dan diuji.

F. DASHBOARD WARGA

Setiap warga dapat:

- Melihat profil rumah.
- Melihat tagihan bulan berjalan.
- Melihat seluruh tunggakan.
- Melihat total tagihan yang harus dibayar.
- Melakukan pembayaran QRIS.
- Membayar beberapa bulan sekaligus.
- Melihat riwayat pembayaran.
- Mengunduh bukti pembayaran.
- Melihat status pembayaran.

G. PEMBUKUAN DAN LAPORAN KEUANGAN RT

Buat modul pembukuan keuangan yang terpisah dari sistem tagihan IPL, tetapi terhubung otomatis dengan transaksi pembayaran IPL.

1. Dashboard Keuangan

Tampilkan:

- Saldo awal.
- Total pemasukan.
- Total pengeluaran.
- Saldo akhir.
- Saldo rekening Bank Mandiri.
- Saldo kas tunai.

Rumus:
Saldo akhir = saldo awal + total pemasukan - total pengeluaran.

2. Pencatatan Pemasukan

Kategori pemasukan:

- Pembayaran IPL.
- Pembayaran tunggakan IPL.
- Iuran kegiatan warga.
- Sumbangan.
- Pendapatan lainnya.

Pembayaran IPL yang sudah terverifikasi otomatis masuk ke pembukuan sebagai pemasukan, tanpa pencatatan ganda.

3. Pencatatan Pengeluaran

Kategori pengeluaran:

- Kebersihan dan sampah.
- Honor petugas.
- Perawatan lingkungan.
- Peralatan RT.
- Kegiatan warga.
- Operasional RT.
- Pengeluaran lainnya.

Setiap transaksi mencatat:

- Tanggal.
- Nomor transaksi.
- Kategori.
- Keterangan.
- Nominal.
- Metode pembayaran.
- Sumber dana.
- Bukti transaksi.
- Nama petugas yang mencatat.

4. Pengelolaan Saldo

Pisahkan:

- Uang tunai.
- Rekening Bank Mandiri.

Setiap transaksi harus memperbarui saldo secara otomatis.

Perpindahan dana antara kas tunai dan rekening merupakan transfer internal, bukan pemasukan atau pengeluaran baru.

5. Pengendalian Keuangan

- Hanya admin dan bendahara yang dapat mencatat transaksi.
- Setiap transaksi memiliki identitas pencatat.
- Simpan waktu pencatatan dan perubahan.
- Koreksi transaksi dilakukan melalui pembatalan atau transaksi pembalik.
- Jangan menghapus riwayat transaksi keuangan.
- Simpan bukti pemasukan dan pengeluaran.

6. Laporan Keuangan

Buat laporan:

- Harian.
- Bulanan.
- Tahunan.
- Pemasukan berdasarkan kategori.
- Pengeluaran berdasarkan kategori.
- Saldo kas.
- Saldo rekening.
- Rekap pembayaran IPL.
- Rekap tunggakan warga.

Sediakan ekspor Excel dan PDF.

7. Laporan Pertanggungjawaban untuk Warga

Buat fitur khusus laporan transparansi keuangan bulanan yang dapat dibagikan kepada warga.

Isi laporan:

- Saldo awal bulan.
- Total pemasukan.
- Total pengeluaran.
- Rincian pemasukan.
- Rincian pengeluaran.
- Saldo akhir bulan.
- Saldo kas dan rekening.
- Ringkasan kegiatan dan penggunaan dana.

Sediakan tombol unduh PDF dan fitur berbagi laporan melalui WhatsApp.

Warga hanya dapat melihat laporan keuangan bersama yang sudah dipublikasikan oleh admin, bukan data transaksi pribadi warga lain.

H. NOTIFIKASI WHATSAPP

Siapkan struktur untuk integrasi WhatsApp otomatis.

Notifikasi yang dibutuhkan:

- Tagihan baru.
- Pengingat menjelang jatuh tempo.
- Pemberitahuan tagihan terlambat.
- Konfirmasi pembayaran berhasil.
- Informasi kegiatan warga.
- Publikasi laporan keuangan bulanan.

Sediakan pengaturan agar admin dapat mengaktifkan atau menonaktifkan notifikasi.

I. KEAMANAN DAN DATABASE

Gunakan proyek Supabase yang sudah dibuat sebelumnya.

PENTING:

- Jangan membuat proyek Supabase baru.
- Jangan menghapus tabel yang sudah tersedia.
- Jangan menghapus data 151 rumah dan 151 pemilik.
- Gunakan tabel dan relasi database yang sudah tersedia.
- Periksa struktur tabel sebelum membuat perubahan.
- Terapkan Row Level Security (RLS).
- Warga hanya dapat mengakses data rumahnya sendiri.
- Admin dan bendahara memiliki hak akses sesuai peran.
- Jangan pernah menaruh Supabase service role key di frontend.
- Gunakan server-side logic untuk proses sensitif.
- Simpan audit log untuk transaksi dan perubahan data penting.

Tabel Supabase yang sudah tersedia antara lain:
homes, residents, profiles, tariffs, invoices, payments, payment_allocations, activity_logs, dan notification_logs.

Tambahkan tabel baru hanya jika memang diperlukan dan tidak menduplikasi fungsi tabel yang sudah ada.

J. DESAIN APLIKASI

Gunakan:

- Tampilan profesional dan modern.
- Warna dominan biru tua, putih, dan aksen hijau.
- Mobile-first dan responsif.
- Navigasi sederhana.
- Dashboard berbentuk kartu ringkasan.
- Tabel mudah dibaca di HP.
- Tombol yang jelas dan mudah digunakan.
- Bahasa Indonesia untuk seluruh menu.

K. TAHAP PENGERJAAN

Kerjakan secara bertahap dengan urutan:

1. Struktur tampilan dan navigasi aplikasi.
2. Integrasi Supabase yang sudah ada.
3. Login dan hak akses pengguna.
4. Dashboard admin, bendahara, dan warga.
5. Data rumah dan warga.
6. Tagihan IPL otomatis.
7. Pembayaran dan QRIS.
8. Pembukuan keuangan.
9. Laporan pertanggungjawaban warga.
10. Notifikasi WhatsApp.

Jangan mengaktifkan fitur pembayaran atau mengubah data produksi sebelum pengujian selesai.

Target akhir adalah aplikasi administrasi dan keuangan RT 007 RW 015 Klaster Diaffen BSI yang dapat digunakan oleh Ketua RT, bendahara, dan seluruh 151 rumah.