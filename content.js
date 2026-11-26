// Seluruh materi KOMPAK (dari PPT) dan definisi formulir. Ubah teks di sini tanpa menyentuh logika aplikasi.
const SCALE = ['Sangat tidak sesuai', 'Tidak sesuai', 'Sesuai', 'Sangat sesuai'];
const li = a => '<ul>' + a.map(x => `<li>${x}</li>`).join('') + '</ul>';
const tip = (h, t) => `<div class="note"><b>${h}</b> ${t}</div>`;

const INTRO = {
  tagline: 'Kenali dirimu, temukan potensimu, dan rencanakan masa depanmu.',
  welcome: 'KOMPAK merupakan media bimbingan karier yang membantu kamu mengenali diri sendiri, mengetahui kemampuan yang dimiliki, mengenal berbagai pilihan karier, dan merencanakan masa depan.',
  start: 'Mari mulai perjalanan mengenal diri dan menemukan arah kariermu!',
  chips: ['Kenali diri', 'Jelajah karier', 'Susun rencana'],
  goals: ['Mengenali minat, bakat, dan kemampuan diri.', 'Mengetahui berbagai pilihan pekerjaan dan pendidikan lanjutan.', 'Memahami pengaruh lingkungan terhadap pilihan karier.', 'Mempertimbangkan pilihan karier sesuai kemampuan diri.', 'Menyusun langkah sederhana untuk mencapai cita-cita.'],
  steps: ['Bacalah setiap materi yang tersedia.', 'Pelajari setiap unit secara berurutan.', 'Kerjakan aktivitas yang disediakan.', 'Isi kuesioner sesuai keadaan dirimu.', 'Kerjakan refleksi setelah menyelesaikan materi.'],
  disclaimer: 'Jawabanmu adalah gambaran dirimu saat ini untuk membantumu berpikir. Ini bukan tes, bukan diagnosis, dan bukan keputusan akhir tentang kariermu.'
};

const QUESTIONNAIRE = {
  title: 'Kuesioner Pengenalan Diri',
  head: 'Kenali Dirimu Terlebih Dahulu',
  html: '<p>Sebelum menentukan pilihan karier, penting bagi kamu untuk mengenali diri sendiri.</p><p>Setiap orang memiliki minat, kemampuan, dan kelebihan yang berbeda. Dengan mengenali hal tersebut, kamu akan lebih mudah memahami bidang yang sesuai dengan dirimu.</p><p>Melalui kuesioner ini, kamu akan diajak untuk mengenali beberapa hal tentang dirimu sendiri. <b>Silakan isi kuesioner dengan jujur sesuai keadaanmu.</b></p>',
  fields: [
    { k: 'minat', l: 'Minat: tiga hal yang paling kamu sukai', t: 'area' },
    { k: 'bakat', l: 'Bakat: kemampuan yang kamu miliki dan ingin terus kamu kembangkan', t: 'area' },
    { k: 'kemampuan', l: 'Kemampuan: hal-hal yang dapat kamu lakukan dengan baik', t: 'area' },
    { k: 'kelebihan', l: 'Kelebihan: sisi positif yang menjadi kekuatan dalam dirimu', t: 'area' },
    { k: 'cita', l: 'Cita-cita atau pekerjaan yang saat ini kamu pikirkan (boleh tulis "belum tahu")', t: 'text' },
    { k: 'lanjut', l: 'Setelah sekolah, kamu cenderung memilih', t: 'select', o: ['Perguruan tinggi', 'Pendidikan vokasi atau politeknik', 'Pendidikan dan pelatihan keterampilan', 'Langsung bekerja', 'Belum tahu'] },
    { k: 'dukung', l: 'Orang yang paling mendukung cita-citamu', t: 'text' },
    { k: 's1', l: 'Aku tahu hal-hal yang aku sukai.', t: 'scale' },
    { k: 's2', l: 'Aku tahu kemampuan yang aku miliki.', t: 'scale' },
    { k: 's3', l: 'Aku mengenal berbagai pilihan pekerjaan.', t: 'scale' },
    { k: 's4', l: 'Aku tahu pendidikan yang bisa ditempuh setelah sekolah.', t: 'scale' },
    { k: 's5', l: 'Aku sudah punya rencana langkah menuju cita-citaku.', t: 'scale' }
  ]
};

const REFLECTION = {
  title: 'Refleksi dan Evaluasi',
  head: 'Seberapa Jauh Aku Mengenal Diriku?',
  html: '<p><b>Selamat! Kamu sudah mempelajari lima unit dalam KOMPAK.</b> Sekarang, mari lihat kembali hal-hal yang sudah kamu pelajari.</p><p>Melalui refleksi ini, kamu dapat mengetahui pemahamanmu tentang potensi diri, pilihan karier, dan rencana masa depan. Jawablah pertanyaan yang tersedia dengan jujur sesuai pemahaman dan pengalamanmu.</p>',
  fields: [
    { k: 's1', l: 'Aku lebih mengenal minat, bakat, dan kemampuanku.', t: 'scale' },
    { k: 's2', l: 'Aku lebih mengenal pilihan pekerjaan dan pendidikan lanjutan.', t: 'scale' },
    { k: 's3', l: 'Aku memahami pengaruh lingkungan terhadap pilihan karier.', t: 'scale' },
    { k: 's4', l: 'Aku bisa mempertimbangkan pilihan karier sesuai kemampuanku.', t: 'scale' },
    { k: 's5', l: 'Aku mampu menyusun langkah sederhana menuju cita-citaku.', t: 'scale' },
    { k: 'baru', l: 'Hal baru apa yang kamu pelajari tentang dirimu?', t: 'area' },
    { k: 'pilihan', l: 'Pilihan karier atau pendidikan apa yang kini kamu pertimbangkan, dan mengapa?', t: 'area' },
    { k: 'langkah', l: 'Langkah kecil apa yang akan kamu lakukan dalam waktu dekat?', t: 'area' }
  ],
  closing: '<h3>Masa Depan Dimulai dari Dirimu</h3><p>Setiap orang memiliki potensi, kemampuan, dan kesempatan untuk meraih masa depan yang diinginkan.</p><p>Kamu tidak harus langsung mengetahui semua jawaban tentang masa depanmu. Hal terpenting adalah terus belajar, mengenali diri, dan berani mencoba hal-hal baru.</p><p>Ingatlah bahwa setiap langkah kecil yang kamu lakukan hari ini dapat menjadi bagian dari perjalanan menuju cita-citamu.</p><p><b>Kenali dirimu, tentukan tujuanmu, dan mulailah melangkah!</b> Terima kasih telah menggunakan KOMPAK.</p>'
};

const UNITS = [
  { n: 1, t: 'Kenali Potensi Diriku', d: 'Mengenal minat, bakat, kelebihan, dan kemampuan diri.',
    html: `<h3>Apa Itu Potensi Diri?</h3><p>Setiap orang memiliki kemampuan dan kelebihan yang berbeda-beda. Ada yang pandai berbicara, menggambar, berhitung, berolahraga, atau membantu orang lain.</p><p>Kemampuan dan kelebihan tersebut merupakan bagian dari potensi diri yang perlu kita kenali dan kembangkan.</p>
<h3>Mengapa Penting Mengenali Potensi Diri?</h3><p>Dengan mengenali potensi diri, kamu bisa mengetahui bidang yang sesuai dengan kemampuan dan kesukaanmu. Hal ini juga dapat membantumu menentukan pilihan pendidikan dan pekerjaan di masa depan.</p>
${tip('Contoh:', 'Jika kamu senang berbicara di depan banyak orang, kamu bisa mengembangkan kemampuan komunikasi. Kemampuan tersebut dapat berguna dalam berbagai bidang pekerjaan, seperti guru, presenter, atau pembawa acara.')}
<h3>Apa Saja yang Perlu Kita Kenali?</h3>${li(['<b>Minat:</b> Hal yang kamu sukai dan membuatmu tertarik untuk melakukannya.', '<b>Bakat:</b> Kemampuan yang kamu miliki dan dapat terus dikembangkan.', '<b>Kemampuan:</b> Hal-hal yang dapat kamu lakukan dengan baik.', '<b>Kelebihan:</b> Sisi positif yang menjadi kekuatan dalam dirimu.'])}`,
    act: { intro: 'Coba pikirkan tiga hal yang paling kamu sukai dan tiga kemampuan yang menurutmu menjadi kelebihanmu.', fields: [{ k: 'suka', l: 'Tiga hal yang paling aku sukai', t: 'area' }, { k: 'mampu', l: 'Tiga kemampuan yang menjadi kelebihanku', t: 'area' }] } },
  { n: 2, t: 'Jelajah Dunia Kerja dan Studi', d: 'Mengenal berbagai pekerjaan dan pilihan pendidikan lanjutan.',
    html: `<h3>Mengenal Dunia Kerja dan Pendidikan</h3><p>Setelah mengenali potensi diri, sekarang saatnya kamu mengenal berbagai pilihan pekerjaan dan pendidikan.</p><p>Ada banyak pekerjaan yang bisa kamu pilih. Setiap pekerjaan memiliki tugas, kemampuan, dan tanggung jawab yang berbeda.</p>
<h3>Contoh Bidang Pekerjaan</h3>${li(['<b>Pendidikan:</b> Guru dan dosen.', '<b>Kesehatan:</b> Dokter dan perawat.', '<b>Teknologi:</b> Programmer dan desainer.', '<b>Bisnis:</b> Pengusaha dan akuntan.', '<b>Sosial:</b> Konselor dan pekerja sosial.'])}
<h3>Mengenal Pilihan Pendidikan Lanjutan</h3><p>Setelah menyelesaikan sekolah, kamu memiliki beberapa pilihan untuk melanjutkan pendidikan, seperti:</p>${li(['Perguruan tinggi.', 'Pendidikan vokasi atau politeknik.', 'Pendidikan dan pelatihan keterampilan.'])}<p>Setiap pilihan memiliki keunggulan masing-masing. Kamu perlu mencari informasi agar bisa menentukan pilihan yang sesuai dengan tujuanmu.</p>
<h3>Hal yang Perlu Dipertimbangkan</h3><p>Ketika memilih pekerjaan atau pendidikan, perhatikan minat, kemampuan, peluang, dan tujuan masa depanmu.</p>`,
    act: { intro: 'Pilih satu bidang pekerjaan dan satu pilihan pendidikan lanjutan yang menarik bagimu.', fields: [{ k: 'kerja', l: 'Bidang pekerjaan yang ingin aku ketahui lebih jauh, dan alasannya', t: 'area' }, { k: 'studi', l: 'Pilihan pendidikan lanjutan yang menarik bagiku, dan alasannya', t: 'area' }] } },
  { n: 3, t: 'Aku, Harapan, dan Lingkunganku', d: 'Memahami cita-cita, harapan, serta dukungan lingkungan.',
    html: `<h3>Apa Hubungan Cita-Cita dan Lingkungan?</h3><p>Setiap orang memiliki harapan dan cita-cita yang berbeda. Ada yang ingin menjadi guru, dokter, pengusaha, polisi, atau memiliki pekerjaan lainnya.</p><p>Dalam menentukan cita-cita, lingkungan juga dapat memberikan pengaruh.</p>
<h3>Lingkungan yang Memengaruhi Pilihan Karier</h3>${li(['<b>Keluarga:</b> Orang tua dan anggota keluarga dapat memberikan dukungan serta saran.', '<b>Teman:</b> Teman dapat memberikan pengalaman dan informasi tentang berbagai pilihan karier.', '<b>Sekolah:</b> Guru dapat membantu memberikan arahan dan informasi mengenai pendidikan serta pekerjaan.', '<b>Masyarakat:</b> Lingkungan sekitar dapat memperkenalkan berbagai jenis pekerjaan.'])}
<h3>Mengapa Dukungan Lingkungan Penting?</h3><p>Dukungan dari orang sekitar dapat memberikan semangat dan membantu kita ketika menghadapi kesulitan. Namun, pilihan karier tetap perlu disesuaikan dengan minat dan kemampuan diri sendiri.</p>`,
    act: { intro: 'Coba pikirkan siapa orang yang paling mendukung cita-citamu dan apa alasan kamu memilih cita-cita tersebut.', fields: [{ k: 'dukung', l: 'Orang yang paling mendukung cita-citaku', t: 'area' }, { k: 'alasan', l: 'Alasanku memilih cita-cita tersebut', t: 'area' }] } },
  { n: 4, t: 'Pilih dengan Pertimbangan', d: 'Belajar menentukan pilihan karier berdasarkan kemampuan dan keadaan diri.',
    html: `<h3>Bagaimana Menentukan Pilihan Karier?</h3><p>Menentukan pilihan karier bukan hanya tentang memilih pekerjaan yang terlihat menarik. Kamu juga perlu mempertimbangkan apakah pekerjaan tersebut sesuai dengan minat, kemampuan, dan tujuanmu.</p><p>Setelah itu, pelajari pendidikan dan kemampuan yang dibutuhkan untuk menjalani pekerjaan tersebut.</p>
<h3>Hal yang Perlu Dipertimbangkan</h3>${li(['<b>Minat:</b> Apakah pekerjaan tersebut sesuai dengan hal yang kamu sukai?', '<b>Kemampuan:</b> Apakah kamu memiliki kemampuan yang dibutuhkan?', '<b>Peluang:</b> Apakah tersedia kesempatan untuk mengembangkan diri di bidang tersebut?', '<b>Kondisi diri:</b> Apakah pilihan tersebut sesuai dengan keadaan dan kemampuanmu?'])}
${tip('Contoh:', 'Kamu memiliki minat dalam bidang kesehatan dan senang membantu orang lain. Kamu bisa mencari informasi mengenai profesi perawat, dokter, atau tenaga kesehatan lainnya.')}
${tip('Ingat!', 'Jangan memilih karier hanya karena mengikuti pilihan teman. Kenali dirimu dan pertimbangkan pilihan yang paling sesuai dengan keadaanmu.')}`,
    act: { intro: 'Pilih satu karier yang sedang kamu pertimbangkan, lalu jawab empat pertanyaan pertimbangan.', fields: [{ k: 'karier', l: 'Karier yang aku pertimbangkan', t: 'text' }, { k: 'minat', l: 'Minat: apakah sesuai dengan hal yang aku sukai?', t: 'area' }, { k: 'kemampuan', l: 'Kemampuan: apakah aku memiliki kemampuan yang dibutuhkan?', t: 'area' }, { k: 'peluang', l: 'Peluang: apakah ada kesempatan untuk berkembang di bidang ini?', t: 'area' }, { k: 'kondisi', l: 'Kondisi diri: apakah sesuai dengan keadaan dan kemampuanku?', t: 'area' }] } },
  { n: 5, t: 'Peta Langkahku', d: 'Menyusun rencana sederhana untuk mencapai cita-cita.',
    html: `<h3>Menyusun Rencana Masa Depan</h3><p>Setelah mengenali diri dan mengetahui berbagai pilihan karier, sekarang saatnya kamu menyusun langkah untuk mencapai cita-cita.</p><p>Memiliki cita-cita saja belum cukup. Kamu juga perlu memiliki rencana dan berusaha mewujudkannya.</p>
<h3>Langkah Menyusun Rencana Karier</h3><ol><li><b>Tentukan Tujuan:</b> Tentukan pekerjaan atau pendidikan yang ingin kamu capai.</li><li><b>Kenali Persiapan:</b> Cari tahu kemampuan dan pendidikan yang dibutuhkan.</li><li><b>Mulai Bertindak:</b> Belajar dengan tekun dan mengikuti kegiatan yang dapat mengembangkan kemampuanmu.</li><li><b>Evaluasi Diri:</b> Periksa kembali perkembangan dan hal-hal yang masih perlu diperbaiki.</li></ol>
${tip('Contoh:', 'Jika kamu ingin menjadi seorang guru, kamu bisa mulai dengan meningkatkan kemampuan berkomunikasi, belajar dengan rajin, dan mencari informasi mengenai pendidikan yang perlu ditempuh.')}
${tip('Pesan untukmu:', 'Tidak perlu takut memiliki cita-cita yang besar. Mulailah dari langkah kecil dan lakukan secara konsisten.')}`,
    act: { intro: 'Susun rencana sederhanamu mengikuti empat langkah di atas.', fields: [{ k: 'tujuan', l: '1. Tujuanku (pekerjaan atau pendidikan yang ingin kucapai)', t: 'area' }, { k: 'persiapan', l: '2. Kemampuan dan pendidikan yang perlu kupersiapkan', t: 'area' }, { k: 'tindakan', l: '3. Hal yang akan mulai kulakukan', t: 'area' }, { k: 'evaluasi', l: '4. Cara aku memeriksa perkembanganku', t: 'area' }] } }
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
