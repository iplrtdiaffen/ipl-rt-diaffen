# Roadmap IPL RT 007 Diaffen BSI

Spesifikasi lengkap: docs/SPESIFIKASI.md

- [ ] 11. Pendaftaran mandiri warga: 302 slot pemilik/penghuni, persetujuan Ketua RT, sinkronisasi WhatsApp, hapus login tanpa menghapus data rumah/keuangan; akun pengurus dibuat admin.
- [x] 12. Halaman warga tersambung data asli: Beranda, Tagihan Saya, Riwayat Bayar + kuitansi, Laporan RT (ringkasan kas). Nomor rekening Mandiri RT belum dicantumkan.

- [x] 1. Struktur tampilan dan navigasi aplikasi
- [x] 2. Integrasi Supabase yang sudah ada (terhubung)
- [x] 3. Login dan hak akses (email + kata sandi, peran dari profiles)
- [x] 4. Dashboard: rumah aktif, penghuni, tagihan bulan berjalan dari database
- [x] 5. Data rumah dan warga: tambah/edit rumah, pemilik, penghuni, ganti pemilik (change_home_owner), riwayat, audit log
- [x] 6. Tagihan IPL disimpan di database (admin 'Siapkan tagihan', tanpa duplikat; terbit otomatis per bulan) (tgl 1, jatuh tempo tgl 5, mulai Jan 2027)
- [ ] 6a. Ubah nominal tagihan per rumah (admin, alasan, konfirmasi, riwayat, laporan)
  - [x] Fitur lengkap dengan data contoh di perangkat
  - [x] Simpan ke Supabase (invoices + riwayat di activity_logs)
- [ ] 7. Pembayaran QRIS via Midtrans + webhook — menunggu tahap 2 dan kunci Midtrans (sandbox dulu)
- [ ] 7a. Catat pembayaran manual + kuitansi digital — berikutnya
- [ ] 8. Pembukuan keuangan — [x] pemasukan IPL otomatis (tunai → kas, transfer → Mandiri); [ ] pengeluaran, saldo awal, transfer internal (butuh tabel kas baru, persetujuan)
- [x] 9. Rekap kas bulanan (cetak PDF, salin WhatsApp) — publikasi ke warga belum
- [ ] 10. Notifikasi WhatsApp Cloud API (Meta) — menunggu tahap 2 dan kredensial Meta
  - [x] Halaman Pengaturan WhatsApp khusus admin (status, nomor RT, uji koneksi, riwayat) — tampilan
  - [ ] Pengiriman di server aplikasi; token Meta disimpan sebagai rahasia server
  - [ ] Jadwal: tgl 1 tagihan terbit, sebelum tgl 5 pengingat, setelah verifikasi konfirmasi, pengingat tunggakan
  - [ ] Catat ke notification_logs yang sudah ada (nomor, jenis, waktu, status, ID pesan Meta); cegah kirim ganda
  - [ ] Kirim ulang manual oleh admin/bendahara; hanya ke nomor valid yang sudah setuju; template disetujui Meta
  - [ ] Tidak kirim pesan sungguhan sebelum admin memasukkan kredensial dan mengaktifkan
- [x] 13. Rekening Bank RT di Pengaturan (admin) + tampil di akun warga dengan tombol salin
- [ ] 14. Upload bukti transfer warga + ACC bendahara/Ketua RT (berikutnya)
- [ ] 15. Pilih bulan yang dibayar (centang/paket) — ditunda atas permintaan pengguna
- [x] Warga unggah bukti transfer; Bendahara/Ketua RT setujui (tagihan lunas + kuitansi) atau tolak dengan alasan
- [ ] 16. Pengingat Dashboard pengurus untuk bukti transfer warga dan pendaftar baru yang menunggu ACC
- [ ] 17. Pemasukan non-IPL: kuitansi otomatis untuk tunai dan foto bukti wajib untuk transfer
- [ ] 18. Transfer internal: bukti wajib untuk kas ke bank; pengajuan dan ACC Ketua RT untuk bank ke kas sebelum saldo berubah
