# KOMPAK - Kenali Potensi dan Arah Karier

Aplikasi web bimbingan karier interaktif berbasis static web (HTML, CSS, Vanilla JS) dan Supabase untuk autentikasi serta database. Tidak memerlukan proses build.

---

## Struktur Berkas
| Berkas | Deskripsi |
|---|---|
| `index.html` | Struktur halaman utama dan pemanggilan aset |
| `style.css` | Tampilan responsif (tema biru-putih, adaptif desktop dan mobile) |
| `content.js` | Seluruh materi 5 unit pembelajaran, kuesioner, dan refleksi |
| `app.js` | Logika autentikasi, dashboard Siswa, Guru BK, Administrator, dan feedback |
| `config.js` | URL proyek dan anon key Supabase |
| `schema.sql` | Skema database, fungsi PostgreSQL, dan RLS |
| `.gitignore` | Mengabaikan arsip build (mis. `KOMPAK.zip`) agar tidak masuk repo |

---

## Halaman Beranda
- **Hero biru**: logo, slogan, paragraf pengantar, chips, ilustrasi, dan dua tombol masuk (Siswa, Guru BK). Di layar HP (≤600px) tata letaknya disesuaikan: logo & tipografi diperkecil, tombol masuk bertumpuk dengan lebar mengikuti isi (tidak full-width), dan baris ajakan "Mari mulai…" disembunyikan agar lebih ringkas; ilustrasi tetap ditampilkan di dasar hero.
- **Tujuan & Petunjuk**: dua tombol accordion terpisah (*Tujuan Penggunaan*, *Petunjuk Penggunaan*) dengan indikator chevron. Isi muncul ke bawah saat diklik; kedua panel dapat dibuka bersamaan.
- **Lima Unit Pembelajaran**: disusun sebagai kartu dua kolom; Unit 5 menempati satu baris penuh. Deskripsi unit tampil penuh di desktop dan diperkecil di HP.
- **Footer biru tua**: teks "Developed Based on the ADDIE Model", identitas (Concept & Design: Fahri Arifin; Technical Development: Riffa Yudika & Rifki Yudika), dan hak cipta. Tautan **System Portal** kecil di pojok kanan bawah (hanya di beranda) menuju halaman login Administrator.

---

## Pengaturan Supabase
1. Buka dashboard proyek di [supabase.com](https://supabase.com).
2. Masuk ke **SQL Editor**, buat query baru, tempel seluruh kode dari `schema.sql`, lalu klik **Run**.
   - Skema ini membuat seluruh tabel, trigger keamanan (mencegah eskalasi role ke admin dari pendaftaran publik), dan kebijakan RLS. Aman dijalankan berulang kali (idempoten).
3. Buat akun Administrator terlebih dahulu (daftar lewat form biasa atau Supabase Authentication > Users), lalu ubah perannya di SQL Editor:
   - `update public.profiles set role = 'admin', full_name = 'Fahri Arifin' where email = 'fahri.arifin@kompak.online';`
4. Masuk ke **Project Settings > API**. Pastikan nilai **Project URL** dan **anon public key** sesuai dengan yang tercantum di `config.js`.
5. Masuk ke **Authentication > Providers > Email**. Aktifkan **Enable Email provider** dan **Enable email signups**, serta nonaktifkan **Confirm email** agar akun pengguna dapat langsung masuk setelah pendaftaran.
6. Masuk ke **Authentication > URL Configuration**. Pada kolom **Site URL**, masukkan alamat website produksi: `https://kompak.online`.

---

## Peran & Hak Akses Pengguna

### 1. Administrator
- **Akses**: Masuk melalui tautan **System Portal** kecil di pojok kanan bawah footer beranda.
- **Fitur**:
  - Ringkasan statistik (jumlah Guru BK, Siswa, dan Kelas).
  - Pendaftaran akun Guru BK baru (Guru BK tidak dapat mendaftar mandiri). Akun dibuat aplikasi lewat signup native Supabase, lalu perannya diubah menjadi `guru` memakai fungsi `admin_set_role`.
  - Reset kata sandi akun seluruh Siswa (menggunakan NIS) dan Guru BK (menggunakan email) melalui fungsi `reset_user_password`.
  - Manajemen akun Guru BK: hapus akun.
  - Manajemen kelas & siswa: hapus kelas dan hapus akun siswa.
  - Pemantauan seluruh kelas dan siswa terdaftar.

### 2. Guru BK
- **Akses**: Masuk melalui tombol **Masuk sebagai Guru BK** pada hero beranda (akun didaftarkan oleh Administrator). Halaman login tiap peran tidak saling menautkan ke peran lain; navigasi kembali melalui "‹ Kembali ke Beranda".
- **Fitur**:
  - Pembuatan kelas bimbingan, penerbitan kode kelas unik, salin kode, dan hapus kelas.
  - Reset kata sandi Siswa yang berada di kelas bimbingannya (menggunakan NIS).
  - Pemantauan progres pembelajaran siswa, hasil kuesioner awal (*Peta Diriku*), ketepatan kuis unit, dan evaluasi refleksi akhir.
  - Grafik distribusi Persona *Gaya Dirimu*, tingkat keyakinan awal, rata-rata refleksi akhir, serta tampilan Kartu Feedback Otomatis dan Peta Mimpimu di detail setiap siswa.
  - Pengiriman dan penghapusan catatan/feedback bimbingan langsung ke halaman profil siswa.
  - Ekspor rekapitulasi data kelas (termasuk persona, target utama, skor kuis, dan jawaban lengkap) ke format CSV (kompatibel Excel & Google Sheets).

### 3. Siswa
- **Akses**: Pendaftaran dan login mandiri menggunakan NIS (angka) dan kata sandi. Tidak tersedia fitur ganti kata sandi mandiri; jika lupa atau ingin mengganti sandi, siswa menghubungi Guru BK yang mengelola kelasnya.
- **Fitur**:
  - **Sistem Kunci Kelas**: Siswa yang belum bergabung ke kelas terkunci di tab Profil. Materi unit dan kuesioner terbuka setelah memasukkan kode kelas dari Guru BK.
  - **Kuesioner Awal (*Peta Diriku*)**: Berisi Pilihan Ganda dan Esai untuk memetakan kecenderungan *Persona Gaya Dirimu* (*Si Praktis*, *Si Peneliti*, *Sang Pencipta*, *Si Penolong*, *Si Pemimpin*, atau *Si Teratur*) serta tingkat keyakinan awal.
  - **5 Unit Pembelajaran**: Materi ringkas per unit disertai Pilihan Ganda pemahaman materi (dengan ulasan ketepatan jawaban) dan Esai reflektif.
  - **Refleksi Akhir & Halaman Hasil Otomatis**: Terdiri dari 4 pernyataan skala (*Sangat Tidak Setuju* hingga *Sangat Setuju*) dan 2 pertanyaan esai. Setelah menekan tombol **Kirim refleksi**, siswa diarahkan ke Halaman Hasil Feedback Otomatis berisi sapaan personal, Persona *Gaya Dirimu*, kartu *Peta Mimpimu* (Target Utama, Rencana 30 Hari, Hal Baru, dan Komitmen), serta tombol **Cetak / Simpan hasil**.
  - **Catatan Bimbingan**: Menampilkan pesan/feedback yang dikirimkan oleh Guru BK.

---

## Catatan Keamanan
- File skrip dan pendaftaran umum (`handle_new_user`) secara ketat membatasi pendaftaran publik hanya dengan role `siswa`.
- Anon key aman diakses secara publik karena seluruh operasi data dilindungi oleh Supabase Row Level Security (RLS).
- Kredensial service role key tidak boleh dimasukkan ke dalam kode aplikasi frontend.
- Tidak ada fungsi SQL yang membuat user secara manual; pembuatan akun Guru BK memakai signup native Supabase + `admin_set_role` untuk menghindari error skema GoTrue.
