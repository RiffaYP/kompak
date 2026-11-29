// Seluruh materi KOMPAK, definisi formulir, dan data persona. Ubah teks di sini tanpa menyentuh logika aplikasi.
const SCALE = ['Sangat Tidak Setuju', 'Tidak Setuju', 'Setuju', 'Sangat Setuju'];
const li = a => '<ul>' + a.map(x => `<li>${x}</li>`).join('') + '</ul>';

const INTRO = {
  tagline: 'Kenali dirimu, temukan potensimu, dan rencanakan masa depanmu.',
  welcome: 'KOMPAK merupakan media bimbingan karier yang membantu kamu mengenali diri sendiri, mengetahui kemampuan yang dimiliki, mengenal berbagai pilihan karier, dan merencanakan masa depan.',
  start: 'Mari mulai perjalanan mengenal diri dan menemukan arah kariermu!',
  chips: ['Kenali diri', 'Jelajah karier', 'Susun rencana'],
  goals: ['Mengenali minat, bakat, dan kemampuan diri.', 'Mengetahui berbagai pilihan pekerjaan dan pendidikan lanjutan.', 'Memahami pengaruh lingkungan terhadap pilihan karier.', 'Mempertimbangkan pilihan karier sesuai kemampuan diri.', 'Menyusun langkah sederhana untuk mencapai cita-cita.'],
  steps: ['Bacalah setiap materi yang tersedia.', 'Pelajari setiap unit secara berurutan.', 'Kerjakan aktivitas yang disediakan.', 'Isi kuesioner sesuai keadaan dirimu.', 'Kerjakan refleksi setelah menyelesaikan materi.'],
  disclaimer: 'Jawabanmu adalah gambaran dirimu saat ini untuk membantumu berpikir. Ini bukan tes, bukan diagnosis, dan bukan keputusan akhir tentang kariermu.'
};

const personaIcon = body => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const PERSONAS = {
  a: {
    code: 'a',
    name: 'Si Praktis',
    color: '#1556c0',
    desc: 'Kamu suka bekerja dengan tangan, alat, atau benda nyata. Kamu hebat dalam menyelesaikan masalah praktis.',
    advice: 'Coba eksplorasi bidang teknik, otomotif, atau keterampilan vokasi.',
    ico: personaIcon('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-5.6 5.6a1.5 1.5 0 0 0 2.1 2.1l5.6-5.6a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.1-2.1z"/>')
  },
  b: {
    code: 'b',
    name: 'Si Peneliti',
    color: '#0e7490',
    desc: 'Kamu punya rasa ingin tahu yang tinggi dan suka menganalisis.',
    advice: 'Coba eksplorasi bidang sains, kesehatan, riset, atau IT.',
    ico: personaIcon('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.4-4.4"/>')
  },
  c: {
    code: 'c',
    name: 'Sang Pencipta',
    color: '#7c3aed',
    desc: 'Kamu penuh imajinasi dan senang mengekspresikan diri.',
    advice: 'Coba eksplorasi bidang seni, desain, media, atau periklanan.',
    ico: personaIcon('<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.6 7.6"/><circle cx="11" cy="11" r="1.5"/>')
  },
  d: {
    code: 'd',
    name: 'Si Penolong',
    color: '#15803d',
    desc: 'Kamu pandai bergaul dan peduli dengan orang lain.',
    advice: 'Coba eksplorasi bidang pendidikan, psikologi, kesehatan, atau pekerja sosial.',
    ico: personaIcon('<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16 14.5c2.6.3 4.5 1.9 4.5 4.5"/>')
  },
  e: {
    code: 'e',
    name: 'Si Pemimpin',
    color: '#b45309',
    desc: 'Kamu berani mengambil risiko dan suka memimpin.',
    advice: 'Coba eksplorasi bidang bisnis, manajemen, hukum, atau wirausaha.',
    ico: personaIcon('<path d="M3 17l6-6 4 4 8-8"/><path d="M16 7h5v5"/>')
  },
  f: {
    code: 'f',
    name: 'Si Teratur',
    color: '#1d4ed8',
    desc: 'Kamu teliti, rapi, dan suka data.',
    advice: 'Coba eksplorasi bidang akuntansi, administrasi, keuangan, atau data analis.',
    ico: personaIcon('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 11h6M9 15h4"/>')
  }
};

const QUESTIONNAIRE = {
  title: 'Kuesioner Awal (Peta Diriku)',
  head: 'Peta Diriku',
  html: '<p>Sebelum masuk ke Unit 1, mari memetakan kondisi awal dirimu.</p><p>Jawablah setiap pertanyaan berikut dengan jujur sesuai keadaanmu saat ini agar kamu lebih mudah memahami gaya dirimu.</p>',
  fields: [
    {
      k: 'pg1',
      sec: 'pg',
      t: 'radio',
      l: '1. Kalau kamu punya waktu luang satu hari penuh tanpa tugas sekolah, kegiatan apa yang paling bikin kamu semangat?',
      o: [
        { v: 'a', l: 'Membongkar, memperbaiki, atau merakit sesuatu (sepeda, komputer, alat).' },
        { v: 'b', l: 'Membaca artikel unik, menonton video sains, atau mencari tahu "mengapa" sesuatu terjadi.' },
        { v: 'c', l: 'Menggambar, mendesain, menulis cerita, atau bikin konten video.' },
        { v: 'd', l: 'Mengobrol seru, menghibur teman, atau ikut kegiatan sosial/relawan.' },
        { v: 'e', l: 'Jualan online kecil-kecilan, atau memimpin rapat di kelas/organisasi.' },
        { v: 'f', l: 'Merapikan catatan, menyusun jadwal mingguan, atau mengatur uang tabungan.' }
      ]
    },
    {
      k: 'pg2',
      sec: 'pg',
      t: 'radio',
      l: '2. Saat ini, seberapa yakin kamu dengan arah masa depanmu?',
      o: [
        { v: 'a', l: 'Masih bingung banget, belum ada bayangan.' },
        { v: 'b', l: 'Punya beberapa ide, tapi masih suka berubah-ubah.' },
        { v: 'c', l: 'Cukup yakin, tapi masih bingung cara mulainya.' },
        { v: 'd', l: 'Sudah yakin dan sudah mulai menyusun rencana.' }
      ]
    },
    {
      k: 'kelebihan',
      sec: 'esai',
      t: 'area',
      l: 'Kelebihanku: Sebutkan 1 hal yang paling kamu banggakan dari dirimu!',
      p: 'Misal: "Aku gampang bergaul", "Aku teliti"'
    },
    {
      k: 'orang_terdekat',
      sec: 'esai',
      t: 'area',
      l: 'Orang Terdekatku: Siapa orang yang paling sering kamu ajak diskusi tentang masa depan? Mengapa kamu nyaman bercerita dengan dia?'
    }
  ]
};

const REFLECTION = {
  title: 'Refleksi Akhir',
  head: 'Refleksi Akhir Perjalananmu',
  html: '<p><b>Selamat! Kamu sudah mempelajari lima unit dalam KOMPAK.</b> Sekarang, mari lihat kembali hal-hal yang sudah kamu pelajari.</p><p>Jawablah pernyataan dan pertanyaan berikut dengan jujur. Setelah kamu menekan tombol <b>Kirim refleksi</b>, halaman hasil otomatis akan menampilkan persona gaya dirimu dan peta mimpimu.</p>',
  fields: [
    { k: 's1', sec: 'scale', t: 'scale', l: '1. Setelah membaca materi, aku jadi tahu apa saja minat dan bakatku.' },
    { k: 's2', sec: 'scale', t: 'scale', l: '2. Aku paham bedanya kuliah di Universitas dan Politeknik.' },
    { k: 's3', sec: 'scale', t: 'scale', l: '3. Aku sadar memilih karier tidak boleh ikut-ikutan teman.' },
    { k: 's4', sec: 'scale', t: 'scale', l: '4. Aku sudah mulai berdiskusi dengan orang tua/guru tentang masa depanku.' },
    { k: 'hal_baru', sec: 'esai', t: 'area', l: 'Hal Baru: Apa hal paling berkesan atau membuka matamu tentang dirimu sendiri setelah membaca semua materi ini?' },
    { k: 'komitmen', sec: 'esai', t: 'area', l: 'Komitmenku: Apakah pilihan kariermu berubah, atau justru semakin mantap? Jelaskan alasannya!' }
  ],
  closingNote: 'Ingat, pilihan karier itu bukan garis lurus. Kamu boleh berubah pikiran nanti, dan itu tidak apa-apa. Jika kamu butuh teman diskusi, jangan ragu untuk menemui Guru BK di sekolah. Kamu tidak sendirian!'
};

const UNITS = [
  {
    n: 1,
    t: 'Kenali Potensi Diriku',
    d: 'Mengenal minat, bakat, kemampuan, dan kelebihan diri.',
    html: `<p>Setiap orang punya keunikan. Ada yang pandai berbicara, menggambar, berhitung, atau membantu orang lain. Ini disebut <b>potensi diri</b>.</p>
<p>Ada 4 hal penting yang perlu kamu kenali:</p>
${li(['<b>Minat:</b> Hal yang disukai.', '<b>Bakat:</b> Kemampuan bawaan yang bisa dilatih.', '<b>Kemampuan:</b> Hal yang bisa dilakukan dengan baik.', '<b>Kelebihan:</b> Sisi positif dalam dirimu.'])}
<p>Mengenali potensi membantumu memilih masa depan yang tidak membosankan.</p>`,
    act: {
      intro: 'Jawab dua pertanyaan pemahaman berikut, lalu lengkapi refleksi singkat tentang dirimu.',
      fields: [
        {
          k: 'pg1',
          sec: 'pg',
          t: 'radio',
          ans: 'b',
          exp: 'Suka memecahkan teka-teki dan menganalisis data cocok dengan profesi peneliti, dokter, atau programmer.',
          l: '1. Jika kamu sangat suka memecahkan teka-teki, menganalisis data, dan mencari tahu "mengapa" sesuatu terjadi, profesi apa yang paling cocok?',
          o: [
            { v: 'a', l: 'Teknisi mesin atau atlet.' },
            { v: 'b', l: 'Peneliti, dokter, atau programmer.' },
            { v: 'c', l: 'Desainer, penulis, atau seniman.' },
            { v: 'd', l: 'Guru atau pekerja sosial.' }
          ]
        },
        {
          k: 'pg2',
          sec: 'pg',
          t: 'radio',
          ans: 'a',
          exp: 'Minat adalah hal yang disukai, sedangkan bakat adalah kemampuan yang bisa terus dikembangkan.',
          l: '2. Berdasarkan materi, apa perbedaan "Minat" dan "Bakat"?',
          o: [
            { v: 'a', l: 'Minat itu hal yang disukai, bakat itu kemampuan yang bisa dikembangkan.' },
            { v: 'b', l: 'Minat bawaan lahir, bakat harus dipelajari.' },
            { v: 'c', l: 'Minat hanya hobi, bakat selalu soal pelajaran sekolah.' },
            { v: 'd', l: 'Tidak ada bedanya.' }
          ]
        },
        {
          k: 'sisi_terbaik',
          sec: 'esai',
          t: 'area',
          l: 'Sisi Terbaikku: Tuliskan 3 hal yang paling kamu sukai, dan 3 kemampuan/kelebihan yang paling menonjol dari dirimu!'
        },
        {
          k: 'rencana_kembang',
          sec: 'esai',
          t: 'area',
          l: 'Rencana Pengembangan: Bagaimana caramu melatih kemampuan tersebut agar makin jago dan berguna untuk masa depanmu?'
        }
      ]
    }
  },
  {
    n: 2,
    t: 'Jelajah Dunia Kerja dan Studi',
    d: 'Mengenal jalur pendidikan lanjutan dan berbagai bidang pekerjaan.',
    html: `<p>Setelah lulus SMA, kamu punya banyak pilihan jalur masa depan:</p>
${li(['<b>Perguruan Tinggi:</b> Banyak teori dan riset (gelar S1).', '<b>Politeknik / Vokasi:</b> Banyak praktik langsung (gelar D3/D4).', '<b>Langsung kerja atau kursus keterampilan.</b>'])}
<p>Setiap bidang pekerjaan (Kesehatan, Teknologi, Bisnis, Seni, dan lainnya) butuh keahlian khusus. Kuncinya: jangan malas mencari informasi, jangan cuma ikut-ikutan teman.</p>`,
    act: {
      intro: 'Jawab dua pertanyaan pemahaman berikut, lalu lakukan riset mini tentang jurusan atau pekerjaan pilihanmu.',
      fields: [
        {
          k: 'pg1',
          sec: 'pg',
          t: 'radio',
          ans: 'b',
          exp: 'Universitas (S1) lebih menekankan teori dan riset, sedangkan Politeknik (Vokasi/D4) lebih banyak praktik langsung.',
          l: '1. Apa perbedaan utama antara kuliah di Universitas (S1) dan Politeknik (Vokasi/D4)?',
          o: [
            { v: 'a', l: 'Universitas lebih gampang, Politeknik lebih susah.' },
            { v: 'b', l: 'Universitas banyak teori/riset, Politeknik banyak praktik langsung.' },
            { v: 'c', l: 'Universitas hanya untuk orang kaya.' },
            { v: 'd', l: 'Tidak ada bedanya sama sekali.' }
          ]
        },
        {
          k: 'pg2',
          sec: 'pg',
          t: 'radio',
          ans: 'c',
          exp: 'Sumber paling akurat adalah artikel resmi atau bertanya langsung kepada praktisi profesi tersebut.',
          l: '2. Kamu penasaran dengan profesi "Arsitek". Cara paling tepat mencari tahu seluk-beluknya adalah...',
          o: [
            { v: 'a', l: 'Menebak-nebak dari Instagram.' },
            { v: 'b', l: 'Bertanya ke teman sekelas.' },
            { v: 'c', l: 'Mencari artikel resmi atau mewawancarai arsitek sungguhan.' },
            { v: 'd', l: 'Menunggu sampai lulus.' }
          ]
        },
        {
          k: 'riset_mini',
          sec: 'esai',
          t: 'area',
          l: 'Riset Mini: Pilih 1 pekerjaan atau jurusan yang bikin kamu penasaran. Kemampuan atau mata pelajaran apa yang harus kamu kuasai untuk masuk ke sana?'
        },
        {
          k: 'pilihan_jalur',
          sec: 'esai',
          t: 'area',
          l: 'Pilihan Jalur: Kamu lebih tertarik kuliah (S1), vokasi, atau langsung kerja? Kenapa?'
        }
      ]
    }
  },
  {
    n: 3,
    t: 'Aku, Harapan, dan Lingkunganku',
    d: 'Memahami peran dukungan lingkungan sambil tetap menghargai minat sendiri.',
    html: `<p>Cita-cita kita sering dipengaruhi lingkungan. <b>Keluarga</b> memberi saran dan dukungan, <b>teman</b> memberi pengalaman, <b>guru</b> memberi arahan, dan <b>masyarakat</b> memperkenalkan berbagai profesi.</p>
<p>Dukungan orang sekitar sangat penting saat kita menghadapi kesulitan. Namun, pilihan karier tetap harus disesuaikan dengan minat dan kemampuan diri sendiri, bukan hanya menuruti orang lain.</p>`,
    act: {
      intro: 'Jawab dua pertanyaan pemahaman berikut, lalu ceritakan dukungan lingkungan dan alasan cita-citamu.',
      fields: [
        {
          k: 'pg1',
          sec: 'pg',
          t: 'radio',
          ans: 'c',
          exp: 'Berdiskusi baik-baik dengan menunjukkan karya dan prospek kerja membantu orang tua memahami pilihanmu.',
          l: '1. Kamu ingin jadi Desainer Grafis, tapi orang tuamu bersikeras kamu harus jadi Dokter. Sikap terbaikmu adalah...',
          o: [
            { v: 'a', l: 'Menuruti saja agar tidak dimarahi, padahal tidak suka.' },
            { v: 'b', l: 'Melawan orang tua dan mendaftar desain diam-diam.' },
            { v: 'c', l: 'Berdiskusi baik-baik, menunjukkan hasil karyamu, dan menjelaskan prospek kerjanya.' },
            { v: 'd', l: 'Menyerah dan tidak kuliah.' }
          ]
        },
        {
          k: 'pg2',
          sec: 'pg',
          t: 'radio',
          ans: 'b',
          exp: 'Dukungan orang terdekat memberi semangat dan bantuan ketika kamu menghadapi kesulitan.',
          l: '2. Apa pengaruh positif kalau orang terdekat mendukung pilihan kariermu?',
          o: [
            { v: 'a', l: 'Bikin malas belajar.' },
            { v: 'b', l: 'Memberi semangat dan bantuan saat kesulitan.' },
            { v: 'c', l: 'Bikin nggak perlu mikir.' },
            { v: 'd', l: 'Nggak ada pengaruhnya.' }
          ]
        },
        {
          k: 'peta_dukungan',
          sec: 'esai',
          t: 'area',
          l: 'Peta Dukungan: Ceritakan satu orang yang paling mendukung impianmu. Bagaimana bentuk dukungannya?'
        },
        {
          k: 'cita_citaku',
          sec: 'esai',
          t: 'area',
          l: 'Cita-Citaku: Apa alasan utamamu memilih cita-cita atau jurusan yang sedang kamu pikirkan saat ini?'
        }
      ]
    }
  },
  {
    n: 4,
    t: 'Pilih dengan Pertimbangan',
    d: 'Menimbang minat, kemampuan, peluang, dan kondisi diri secara realistis.',
    html: `<p>Memilih karier tidak boleh asal-asalan atau hanya karena gengsi. Kamu harus mempertimbangkan 4 hal:</p>
${li(['<b>Minat:</b> Apa yang disukai.', '<b>Kemampuan:</b> Apakah kamu bisa.', '<b>Peluang:</b> Apakah lapangan kerjanya luas.', '<b>Kondisi Diri:</b> Apakah biaya dan keadaannya memungkinkan.'])}
<p>Jangan memilih hanya karena ikut-ikutan teman!</p>`,
    act: {
      intro: 'Jawab dua pertanyaan pemahaman berikut, lalu timbang tantangan dan strategi pilihanmu.',
      fields: [
        {
          k: 'pg1',
          sec: 'pg',
          t: 'radio',
          ans: 'b',
          exp: 'Mencari alternatif realistis di bidang yang sama sambil memperbaiki nilai adalah langkah paling masuk akal.',
          l: '1. Kamu ingin masuk Kedokteran, tapi nilai Biologi/Kimia pas-pasan dan biayanya sangat mahal. Langkah paling masuk akal adalah...',
          o: [
            { v: 'a', l: 'Tetap memaksa masuk karena gengsi.' },
            { v: 'b', l: 'Mencari alternatif lain di bidang kesehatan yang lebih terjangkau (misal: Politeknik Keperawatan), sambil memperbaiki nilai.' },
            { v: 'c', l: 'Menyalahkan keadaan.' },
            { v: 'd', l: 'Ikut-ikutan teman mendaftar jurusan lain.' }
          ]
        },
        {
          k: 'pg2',
          sec: 'pg',
          t: 'radio',
          ans: 'b',
          exp: 'Setiap orang punya minat, kemampuan, dan jalan hidup yang berbeda sehingga pilihan jurusan harus sesuai diri sendiri.',
          l: '2. Kenapa kita tidak disarankan memilih jurusan hanya karena "ikut-ikutan teman"?',
          o: [
            { v: 'a', l: 'Karena teman bisa berubah pikiran.' },
            { v: 'b', l: 'Karena setiap orang punya minat, kemampuan, dan jalan hidup yang berbeda.' },
            { v: 'c', l: 'Karena jurusan teman pasti salah.' },
            { v: 'd', l: 'Karena nanti dijauhi teman.' }
          ]
        },
        {
          k: 'timbang_pilihan',
          sec: 'esai',
          t: 'area',
          l: 'Timbang Pilihan: Tuliskan 1 karier/jurusan yang sedang kamu pertimbangkan. Sebutkan tantangan terbesarnya (misal: biaya, persaingan), lalu tuliskan strategimu untuk mengatasinya!'
        }
      ]
    }
  },
  {
    n: 5,
    t: 'Peta Langkahku',
    d: 'Menyusun target utama dan langkah nyata 30 hari menuju cita-cita.',
    html: `<p>Cita-cita tanpa rencana hanyalah mimpi. Langkah menyusun rencana karier:</p>
<ol>
<li><b>Tentukan Tujuan:</b> Tetapkan karier atau pendidikan yang ingin dicapai.</li>
<li><b>Kenali Persiapan:</b> Ketahui kemampuan dan pendidikan yang dibutuhkan.</li>
<li><b>Mulai Bertindak:</b> Belajar tekun dan lakukan aksi nyata.</li>
<li><b>Evaluasi Diri:</b> Periksa perkembangan secara berkala.</li>
</ol>
<p>Tidak perlu takut bercita-cita besar, mulailah dari langkah kecil secara konsisten.</p>`,
    act: {
      intro: 'Jawab dua pertanyaan pemahaman berikut, lalu tetapkan target utama dan 3 langkah nyata untuk 30 hari ke depan.',
      fields: [
        {
          k: 'pg1',
          sec: 'pg',
          t: 'radio',
          ans: 'a',
          exp: 'Langkah paling awal dalam menyusun rencana karier adalah menentukan tujuan akhir yang jelas.',
          l: '1. Langkah paling awal dalam menyusun rencana karier adalah...',
          o: [
            { v: 'a', l: 'Menentukan tujuan akhir yang jelas.' },
            { v: 'b', l: 'Membeli buku persiapan ujian.' },
            { v: 'c', l: 'Menunggu waktu yang tepat.' },
            { v: 'd', l: 'Meniru jalan teman.' }
          ]
        },
        {
          k: 'pg2',
          sec: 'pg',
          t: 'radio',
          ans: 'b',
          exp: 'Mulai rajin belajar dan mencoba mengajari teman adalah aksi nyata yang langsung melatih kemampuan mengajar.',
          l: '2. Contoh tindakan nyata untuk mendukung cita-cita jadi guru adalah...',
          o: [
            { v: 'a', l: 'Membeli seragam guru.' },
            { v: 'b', l: 'Mulai rajin belajar dan mencoba mengajari teman yang kesulitan.' },
            { v: 'c', l: 'Menonton film tentang guru.' },
            { v: 'd', l: 'Menunggu sampai lulus.' }
          ]
        },
        {
          k: 'target_utama',
          sec: 'esai',
          t: 'text',
          l: 'Target Utamamu: Tuliskan 1 cita-cita, pekerjaan, atau jurusan utama yang ingin kamu capai',
          p: 'Misal: Perawat di Politeknik Kesehatan, Desainer Grafis, atau Teknik Informatika'
        },
        {
          k: 'langkah1',
          sec: 'esai',
          t: 'text',
          l: 'Rencana 30 Hari - Langkah 1 (aksi nyata pertama dalam 1 bulan ke depan)',
          p: 'Misal: Merangkum materi pelajaran inti 30 menit setiap hari'
        },
        {
          k: 'langkah2',
          sec: 'esai',
          t: 'text',
          l: 'Rencana 30 Hari - Langkah 2 (aksi nyata kedua)',
          p: 'Misal: Mencari informasi syarat masuk jurusan/kampus incaran'
        },
        {
          k: 'langkah3',
          sec: 'esai',
          t: 'text',
          l: 'Rencana 30 Hari - Langkah 3 (aksi nyata ketiga)',
          p: 'Misal: Berdiskusi dengan orang tua atau Guru BK tentang rencanaku'
        }
      ]
    }
  }
];

// Ilustrasi beranda (SVG buatan sendiri, warna mengikuti tema biru-putih)
const spark = (x, y, c = '#fff', s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-9 2.5-2.5 9 0 2.5 2.5 0 9-2.5 2.5-9 0-2.5-2.5z" fill="${c}"/>`;
const ROAD = 'M50 285C160 255 110 205 230 195S340 150 405 112 445 80 452 52';
const ART = {
  hero: `<svg class="art" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustrasi siswa SMA berjalan menuju cita-cita">
<circle cx="260" cy="175" r="130" fill="#fff" opacity=".08"/><circle cx="445" cy="95" r="55" fill="#fff" opacity=".1"/><circle cx="70" cy="60" r="38" fill="#fff" opacity=".1"/>
<path d="${ROAD}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="22" stroke-linecap="round"/>
<path d="${ROAD}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>
<line x1="452" y1="52" x2="452" y2="8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M452 8l42 12-42 14z" fill="#ffe08a"/>
<g class="fl"><circle cx="95" cy="95" r="36" fill="#fff"/><circle cx="95" cy="95" r="29" fill="none" stroke="#2f7bf5" stroke-width="3"/><path d="M95 72l9 23-9 23-9-23z" fill="#1556c0"/><path d="M95 72l9 23H86z" fill="#ffe08a"/><circle cx="95" cy="95" r="3.5" fill="#fff"/></g>
<g class="fl d2"><path d="M300 62l50 22-50 22-50-22z" fill="#fff"/><path d="M268 98v20c0 9 64 9 64 0V98l-32 14z" fill="#cfe0ff"/><path d="M350 84v28" stroke="#fff" stroke-width="3"/><circle cx="350" cy="116" r="4.5" fill="#ffe08a"/></g>
<g class="fl d3"><circle cx="195" cy="128" r="20" fill="#ffe08a"/><rect x="186" y="146" width="18" height="10" rx="3" fill="#fff"/><path d="M195 92v-8M168 100l-6-6M222 100l6-6M158 128h-8M232 128h8" stroke="#ffe08a" stroke-width="3" stroke-linecap="round"/></g>
<rect x="385" y="262" width="80" height="14" rx="3" fill="#fff"/><rect x="393" y="248" width="66" height="14" rx="3" fill="#cfe0ff"/><rect x="400" y="234" width="56" height="14" rx="3" fill="#fff" opacity=".9"/>
<g><rect x="76" y="222" width="8" height="30" rx="4" fill="#0b2e6b"/><rect x="88" y="222" width="8" height="30" rx="4" fill="#0b2e6b"/><rect x="72" y="188" width="28" height="42" rx="12" fill="#fff"/><rect x="98" y="196" width="10" height="26" rx="5" fill="#2f7bf5"/><circle cx="86" cy="174" r="12" fill="#f4c7a1"/><path d="M74 172a12 12 0 0 1 24 0c-6-5-16-5-24 0z" fill="#0b2e6b"/></g>
<g><rect x="122" y="228" width="8" height="26" rx="4" fill="#0b2e6b"/><rect x="133" y="228" width="8" height="26" rx="4" fill="#0b2e6b"/><rect x="118" y="196" width="28" height="38" rx="12" fill="#cfe0ff"/><circle cx="132" cy="183" r="12" fill="#e5b088"/><path d="M120 184a12 12 0 0 1 24 0c0-9-24-9-24 0z" fill="#0b2e6b"/></g>
${spark(40, 150)}${spark(255, 28, '#ffe08a', 1.2)}${spark(370, 40)}${spark(488, 150, '#ffe08a')}${spark(330, 215, '#fff', .8)}
</svg>`,
  // Ikon unit 1-5: potensi, dunia kerja, lingkungan, pertimbangan, peta langkah
  units: [
    '<path d="M24 6l5.2 11 12 1.5-8.8 8.3 2.3 12L24 33l-10.7 5.8 2.3-12L6.8 18.5l12-1.5z"/>',
    '<rect x="8" y="16" width="32" height="22" rx="4"/><path d="M18 16v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4M8 27h32"/>',
    '<circle cx="17" cy="18" r="6"/><path d="M6 38c0-7 5-11 11-11s11 4 11 11"/><circle cx="34" cy="20" r="5"/><path d="M32 28c6 0 10 3 10 10"/>',
    '<path d="M24 8v32M12 40h24M10 14h28M10 14l-6 12a6 6 0 0 0 12 0zM38 14l-6 12a6 6 0 0 0 12 0z"/>',
    '<path d="M12 42V8M12 10h24l-5 8 5 8H12"/>'
  ].map(p => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`)
};
