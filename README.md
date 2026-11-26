# KOMPAK – Kenali Potensi dan Arah Karier

Aplikasi web bimbingan karier interaktif berbasis static web (HTML, CSS, Vanilla JS) dan Supabase untuk autentikasi serta database. Tidak memerlukan proses build.

---

## Struktur Berkas
| Berkas | Deskripsi |
|---|---|
| `index.html` | Struktur halaman utama dan pemanggilan aset |
| `style.css` | Tampilan responsif (tema biru-putih, adaptif desktop & mobile) |
| `content.js` | Seluruh materi 5 unit pembelajaran, kuesioner, dan refleksi |
| `app.js` | Logika autentikasi, dashboard Siswa, Guru BK, Administrator, dan feedback |
| `config.js` | URL proyek dan anon key Supabase |
| `schema.sql` | Skema database, fungsi PostgreSQL, RLS, dan seeding akun Admin |

---

## Pengaturan Supabase
1. Buka dashboard proyek di [supabase.com](https://supabase.com).
2. Masuk ke **SQL Editor** → buat query baru → tempel seluruh kode dari `schema.sql` → klik **Run**.
   - Skema ini membuat seluruh tabel, trigger keamanan (mencegah eskalasi role), fungsi pembuatan akun guru oleh admin, dan akun default Administrator **Fahri Arifin** (`fahri.arifin@kompak.online` / kata sandi: `Fahri-123`).
3. Masuk ke **Project Settings → API**. Pastikan nilai **Project URL** dan **anon public key** sesuai dengan yang tercantum di `config.js`.
4. Masuk ke **Authentication → Providers → Email**. Nonaktifkan opsi **Confirm email** agar akun pengguna dapat langsung masuk setelah pendaftaran.
5. Masuk ke **Authentication → URL Configuration**. Pada kolom **Site URL**, masukkan alamat website produksi: `https://kompak.online`.

---

## Peran & Hak Akses Pengguna

### 1. Administrator
- **Akses**: Masuk melalui tautan **Login Administrator** pada footer paling bawah halaman.
- **Akun Bawaan**: `fahri.arifin@kompak.online` | Kata Sandi: `Fahri-123`.
- **Fitur**:
  - Ringkasan statistik (jumlah Guru BK, Siswa, dan Kelas).
  - Pendaftaran akun Guru BK baru (Guru BK tidak dapat mendaftar mandiri).
  - Manajemen dan penghapusan akun Guru BK.
  - Pemantauan seluruh kelas dan siswa terdaftar.

### 2. Guru BK
- **Akses**: Masuk melalui tombol **Masuk sebagai Guru BK** (akun didaftarkan oleh Administrator).
- **Fitur**:
  - Pembuatan kelas bimbingan dan penerbitan kode kelas unik.
  - Pemantauan progres pembelajaran siswa, hasil kuesioner awal, dan evaluasi refleksi akhir.
  - Grafik perbandingan pemahaman awal dan akhir siswa per aspek.
  - Pengiriman dan penghapusan catatan/feedback bimbingan langsung ke halaman profil siswa.
  - Ekspor rekapitulasi data kelas ke format CSV (kompatibel Excel & Google Sheets).

### 3. Siswa
- **Akses**: Pendaftaran dan login mandiri menggunakan NIS (angka) dan kata sandi.
- **Fitur**:
  - **Sistem Kunci Kelas**: Siswa yang belum bergabung ke kelas terkunci di tab Profil. Materi unit dan kuesioner terbuka setelah memasukkan kode kelas dari Guru BK.
  - **Kuesioner Pengenalan Diri**: Menghasilkan skor otomatis (rentang 5–20 poin) dengan 4 kategori kesiapan (*Tahap Awal*, *Perlu Pendalaman*, *Cukup Siap*, *Sangat Siap*).
  - **5 Unit Pembelajaran**: Pembelajaran bertahap disertai aktivitas reflektif.
  - **Refleksi & Evaluasi**: Menghasilkan feedback otomatis berbasis evaluasi diri dan perbandingan peningkatan skor dari kuesioner awal.
  - **Catatan Bimbingan**: Menampilkan pesan/feedback yang dikirimkan oleh Guru BK.

---

## Catatan Keamanan
- File skrip dan pendaftaran umum (`handle_new_user`) secara ketat membatasi pendaftaran publik hanya dengan role `siswa`.
- Anon key aman diakses secara publik karena seluruh operasi data dilindungi oleh Supabase Row Level Security (RLS).
- Kredensial service role key tidak boleh dimasukkan ke dalam kode aplikasi frontend.
