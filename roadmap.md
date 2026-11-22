# Roadmap IPL RT 007 Diaffen BSI

Spesifikasi lengkap: docs/SPESIFIKASI.md

- [x] 1. Struktur tampilan dan navigasi aplikasi
- [ ] 2. Integrasi Supabase yang sudah ada — menunggu user menghubungkan External Supabase (Settings → General)
- [ ] 3. Login dan hak akses (admin, bendahara, warga) — menunggu tahap 2
- [ ] 4. Dashboard admin, bendahara, warga dengan data asli — menunggu tahap 2
- [ ] 5. Data rumah dan warga (riwayat pemilik/penghuni) — menunggu tahap 2
- [ ] 6. Tagihan IPL otomatis (tgl 1, jatuh tempo tgl 5, mulai Jan 2027)
- [ ] 6a. Ubah nominal tagihan per rumah (admin, alasan, konfirmasi, riwayat, laporan)
  - [x] Fitur lengkap dengan data contoh di perangkat
  - [ ] Simpan ke Supabase (periksa tabel invoices/tariffs/activity_logs dulu; riwayat tak bisa dihapus lewat RLS) — menunggu tahap 2
- [ ] 7. Pembayaran QRIS via Midtrans + webhook — menunggu tahap 2 dan kunci Midtrans (sandbox dulu)
- [ ] 8. Pembukuan keuangan (kas tunai & Bank Mandiri)
- [ ] 9. Laporan pertanggungjawaban warga (PDF, WhatsApp)
- [ ] 10. Notifikasi WhatsApp Cloud API (Meta) — menunggu tahap 2 dan kredensial Meta
  - [x] Halaman Pengaturan WhatsApp khusus admin (status, nomor RT, uji koneksi, riwayat) — tampilan
  - [ ] Pengiriman di server aplikasi; token Meta disimpan sebagai rahasia server
  - [ ] Jadwal: tgl 1 tagihan terbit, sebelum tgl 5 pengingat, setelah verifikasi konfirmasi, pengingat tunggakan
  - [ ] Catat ke notification_logs yang sudah ada (nomor, jenis, waktu, status, ID pesan Meta); cegah kirim ganda
  - [ ] Kirim ulang manual oleh admin/bendahara; hanya ke nomor valid yang sudah setuju; template disetujui Meta
  - [ ] Tidak kirim pesan sungguhan sebelum admin memasukkan kredensial dan mengaktifkan
