# TontonAman

Ekstensi Manifest V3 untuk YouTube biasa di Brave desktop. Data setiap instalasi tersimpan di perangkat. Tidak perlu server lokal.

## Instalasi

1. Ekstrak `TontonAman.zip` ke folder tetap. Jika menggunakan proyek ini langsung, gunakan folder `dist`.
2. Buka `brave://extensions`, aktifkan **Developer mode**, lalu pilih **Load unpacked**.
3. Pilih folder yang berisi `manifest.json`. Sematkan ikon TontonAman di bilah Brave.
4. Buka ikon ekstensi, buat profil anak dengan usia 1–17 tahun dan PIN orang tua 4–12 angka. Gunakan PIN yang unik dan simpan dengan aman. Aplikasi tidak menyediakan pemulihan PIN.
5. Buka **Dashboard orang tua**. Sesuaikan **Filter tontonan** dan daftar aturan. Muat ulang tab YouTube yang sudah terbuka.
6. Pilih **Kunci sekarang** sebelum anak memakai perangkat. PIN membuka dashboard dan kontrol pengaturan. Setelah 10 menit tanpa aktivitas pengelolaan atau saat sesi browser berakhir, akses pengaturan terkunci. Membuka atau mengunci dashboard tidak mengubah filter profil, menjeda tontonan yang diizinkan, atau membatalkan izin sekali menonton.

## Konfigurasi JEV

Buka **Koneksi JEV**, pilih **jev-1.13-free** dan biarkan kolom API key kosong, klik **Simpan koneksi** lalu **Tes koneksi tersimpan**. Pada versi Free, menyimpan kolom kosong menghapus key khusus Free dan mengaktifkan akses anonim. Jika tes menunjukkan HTTP 401, verifikasi model tersimpan dan versi ekstensi. Anda dapat memasukkan API key OpenCode secara opsional untuk model Free, simpan dan ulangi tes. Key model berbayar disimpan terpisah. Tes hanya mengirim data contoh. Model berbayar memerlukan API key OpenCode. Model awal `jev-1.13-free` bergantung pada ketersediaan penyedia. Pemilihan model berbayar harus dilakukan secara manual. Tes koneksi juga mengirim permintaan. Lihat [dokumentasi OpenCode](https://opencode.ai/docs/console/models/).

Service worker mengirim judul, nama channel, cuplikan deskripsi yang tersedia, usia dan aturan AI ke `https://opencode.ai/inference/systemone/v1/systemone`. Jangan isi instruksi dengan informasi pribadi. API key disimpan lokal di profil Brave, tanpa enkripsi tambahan. PIN disimpan sebagai hasil PBKDF2 dengan salt acak. Jangan bagikan profil Brave atau file cadangan secara publik.

Sebelum koneksi diaktifkan, hanya izin manual dan hasil aman yang masih cocok dapat membuka video. Jika JEV mengembalikan HTTP 402/429, semua permintaan dijeda sesuai pengaturan, dengan nilai awal lima menit. Gangguan lain memicu jeda 30 detik. Klik **Tes koneksi tersimpan** untuk mencoba kembali. Hasil aman dengan confidence di bawah 0,75 dianggap meragukan. Nilai tersebut merupakan ambang aplikasi dan bukan jaminan keamanan.

## Anggaran JEV

Pilih **Ringkasan → Atur batas** atau **Koneksi JEV**, ubah angka lalu klik **Simpan batas**. Batas ini berlaku untuk semua profil dan tab dalam satu instalasi ekstensi. Batas resmi penyedia bisa berbeda.

| Pengaturan | Nilai awal |
| --- | ---: |
| Permintaan bersamaan | 2 |
| Permintaan dalam 60 detik terakhir | 10 |
| Permintaan per hari | 500 |
| Token masuk dan keluar per hari | 250.000 |
| Jeda setelah HTTP 402 atau 429 | 5 menit |

Penghitung bersama mulai mencatat sejak versi 1.0.6. Setiap permintaan keluar termasuk tes koneksi dan percobaan yang gagal memakai satu jatah. Cache dan aturan lokal tetap berjalan tanpa mengurangi jatah. Saat batas tercapai, pemeriksaan baru ditahan sampai tersedia jatah. Dashboard menampilkan waktu pemeriksaan berikutnya. Batas harian direset tengah malam waktu lokal, sementara batas 60 detik tetap bergulir. Mengganti profil atau memulai ulang Brave tidak menghapus pemakaian.

Hanya token yang dilaporkan JEV yang terhitung. Permintaan yang sudah dikirim bisa membuat pemakaian melewati batas sebelum respons diterima. Anggaran lokal tidak menjamin batas biaya. Pengaturan dan hitungan perangkat tidak disertakan dalam ekspor JSON.

## Pemakaian

- Ganti profil di dashboard atau popup setelah memasukkan PIN. Setiap profil memiliki aturan sendiri. Pengaturan tema berada di bagian bawah menu dashboard.
- Dalam mode orang tua, gunakan tombol di YouTube atau **Daftar aturan**. Gunakan @handle yang sama dengan tautan channel di YouTube. ID channel UC dan @handle merupakan kunci berbeda jika YouTube tidak menyediakan keduanya. Periksa aturan ketika nama handle berubah.
- Urutan prioritas dimulai dengan izin sekali menonton, blokir manual video/channel, izin channel, blokir otomatis, kata kunci, cache dan penilaian JEV. Mengizinkan channel secara manual mengganti blokir channel sebelumnya. Blokir video manual tetap berlaku.
- Di **Filter tontonan → Blokir channel otomatis**, batas awalnya tiga pelanggaran dari lima video berbeda terakhir. Blokir dari kata kunci lokal dan JEV masuk hitungan yang sama. Kata kunci tetap bekerja saat JEV tidak terhubung. Hasil meragukan dan gangguan API tidak dihitung. Channel yang terkena blokir otomatis muncul di **Daftar aturan**.
- TontonAman memeriksa video tanpa meminta PIN di layar YouTube. Video yang diblokir atau belum bisa dinilai tetap tertahan. Anak bisa kembali ke beranda untuk memilih video lain. Orang tua bisa melihat alasan lewat ikon TontonAman. **Izinkan sekali** tetap memerlukan PIN dan hanya berlaku di tab itu sampai video selesai, halaman dimuat ulang, navigasi berubah, atau profil diganti.
- **Token JEV hari ini** menjumlahkan token masuk dan keluar yang dilaporkan OpenCode sejak versi 1.0.5, termasuk tes koneksi. Hitungan berlaku per profil dan perangkat, kembali ke nol saat tanggal lokal berganti, dan tidak ikut dicadangkan. Pembacaan cache tidak memakai token.
- Pemeriksaan diprioritaskan untuk kartu dekat layar. Hasil disimpan berdasarkan profil, aturan, model dan metadata sehingga judul atau deskripsi yang berubah dapat memicu pemeriksaan baru. Riwayat lokal memuat hingga 2.000 aktivitas terbaru dari seluruh profil. Statistik merupakan catatan lokal, bukan laporan tagihan OpenCode.
- Di **Cadangan JSON**, ekspor sebelum mengganti perangkat. Mode gabung menambahkan profil baru dan menggabungkan daftar untuk ID profil yang sama, dengan prioritas blokir. Mode ganti memerlukan konfirmasi dan menghapus riwayat lokal. PIN, kunci, cache dan sampel pelanggaran tidak ikut diekspor. Jangan menghapus ekstensi sebelum mencadangkan data.

## Batas perlindungan

Cakupan versi ini adalah www.youtube.com di Brave desktop. Aplikasi YouTube, embed situs lain, komentar dan live chat berada di luar cakupan. JEV menilai teks yang tersedia. Audio, gambar, dan isi video tidak dianalisis. Perubahan tata letak YouTube dapat menyebabkan konten terlewat atau tertahan, terutama Shorts dengan metadata terbatas. Pemeriksaan ekstensi bekerja di halaman, sehingga tidak menjamin pemblokiran sebelum setiap frame atau suara pertama. PIN tidak mengunci pengaturan browser. Gunakan pengawasan orang tua tambahan sesuai kebutuhan.

## Pengembangan

Gunakan Node.js 26, npm, dan Python 3 untuk pengemasan.

```sh
npm ci
npm test
npm run build
npm run smoke
npm run package
```

Tes Brave memakai Playwright Core dengan Brave di /usr/bin/brave dan profil sementara. Halaman YouTube dan respons JEV menggunakan data simulasi. Tidak perlu API key asli. Untuk pemeriksaan manual, coba setiap permukaan YouTube dengan profil uji, satu channel yang diizinkan, satu yang diblokir, navigasi berikutnya, Shorts dan tautan langsung. Periksa kembali dalam mode terkunci sebelum digunakan.
