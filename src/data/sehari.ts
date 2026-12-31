// Copy for the home page story "Sehari di komunitas". Griya Asri is a sample
// community, not a customer. Claims must match what is live in the app:
// payment is Virtual Account only, no store links yet.
export interface Momen {
  jam: string;
  ikon: string;
  judul: string;
  isi: string;
  dulu: string;
  butir: string[];
  layar?: { nama: string; alt: string };
  kartu?: { ikon: string; judul: string; isi: string }[];
  darurat?: boolean;
  paket?: string;
  nada: 'krem' | 'putih' | 'tinta' | 'gelap';
}

export const obrolan = [
  { nama: 'Bu Rina', jam: '06.12', isi: 'Pak, iuran saya sudah transfer ya. Tolong dicek.' },
  { nama: 'Pak Hadi', jam: '06.40', isi: 'Yang belum bayar bulan ini siapa saja?' },
  { nama: 'Bu Tini', jam: '07.05', isi: 'Kas kita sisa berapa, ya?' },
  { nama: 'Pak Ketua', jam: '07.31', isi: 'Sebentar, saya tanya bendahara dulu.', saya: true },
];

export const familiar = [
  { kutipan: '“Yang belum bayar siapa saja?”', jam: '06.00', ikon: 'receipt' },
  { kutipan: '“Saya sudah transfer, tolong dicek.”', jam: '07.30', ikon: 'wallet' },
  { kutipan: '“Lampu gang mati sudah seminggu.”', jam: '10.15', ikon: 'msgs' },
  { kutipan: '“Itu siapa yang masuk tadi malam?”', jam: '13.40', ikon: 'qr' },
];

export const momen: Momen[] = [
  { jam: '06.00', ikon: 'receipt', nada: 'krem', judul: 'Tidak ada yang menagih. Semua tetap bayar.',
    isi: 'Iuran Januari muncul di HP 48 warga. Tidak ada yang mengetik pengumuman, tidak ada yang merasa ditagih di depan umum.',
    dulu: 'Pengurus mengetik pengumuman, lalu menagih satu per satu.',
    butir: ['Tagihan berulang otomatis', 'Warga baru langsung ikut ditagih', 'Satu pengingat sopan untuk yang menunggak'],
    kartu: [
      { ikon: 'receipt', judul: 'Iuran Januari sudah terbit', isi: 'Rp150.000, jatuh tempo 10 Januari' },
      { ikon: 'bell', judul: 'Pengingat terkirim ke 6 warga', isi: 'Berisi total tunggakan masing-masing' },
      { ikon: 'chart', judul: '42 dari 48 sudah lunas', isi: 'Kas bertambah Rp6.300.000' },
    ] },
  { jam: '07.30', ikon: 'wallet', nada: 'krem', judul: 'Bu Rina bayar sambil menunggu tukang sayur.',
    isi: 'Dua tagihan dibayar sekaligus lewat Virtual Account. Kwitansi langsung masuk, bendahara tidak perlu mengecek apa pun.',
    dulu: 'Transfer, screenshot, kirim ke bendahara, tunggu dibalas.',
    butir: ['Bayar beberapa tagihan sekaligus', 'Kwitansi otomatis, bisa dibagikan', 'Tercatat di kas saat itu juga'],
    layar: { nama: 'tagihan', alt: 'Layar tagihan warga di aplikasi Sahabat Warga' } },
  { jam: '08.00', ikon: 'chart', nada: 'krem', judul: '“Kas sisa berapa?” Buka saja.',
    isi: 'Bu Tini tidak perlu bertanya di grup. Saldo, uang masuk, dan uang keluar ada di HP setiap warga.',
    dulu: 'Menunggu laporan di rapat bulanan.',
    butir: ['Kas lingkungan terlihat warga', 'Kas tunai dan digital satu buku', 'Laporan keuangan jadi sendiri'],
    layar: { nama: 'kas', alt: 'Layar kas lingkungan dengan saldo dan riwayat transaksi' } },
  { jam: '10.15', ikon: 'msgs', nada: 'putih', judul: 'Lampu gang mati. Dilaporkan, bukan digunjingkan.',
    isi: 'Pak Hadi melapor dari HP. Pengurus menindak, statusnya berubah, dan semua orang tahu sudah sampai mana.',
    dulu: 'Dikeluhkan di grup, tenggelam oleh ucapan selamat pagi.',
    butir: ['Lapor masalah dengan foto', 'Status sampai selesai', 'Balasan pengurus di satu tempat'],
    layar: { nama: 'pengaduan', alt: 'Layar status laporan warga' } },
  { jam: '13.40', ikon: 'qr', nada: 'putih', paket: 'Paket Pro', judul: 'Kurir datang. Gerbang sudah tahu.',
    isi: 'Warga mengundang tamu lewat tautan. Satpam memindai QR-nya, kedatangan tercatat di log gerbang.',
    dulu: 'Satpam menelepon ke rumah, tidak diangkat.',
    butir: ['QR akses warga', 'Undangan tamu lewat tautan', 'Log gerbang'],
    layar: { nama: 'tamu_kartu', alt: 'Kartu akses tamu dengan kode QR' } },
  { jam: '16.00', ikon: 'store', nada: 'putih', judul: 'Katering Bu Ani kebagian 12 pesanan.',
    isi: 'Tetangga pesan dari aplikasi, Bu Ani memperbarui status pesanannya. Uang warga berputar di lingkungan sendiri.',
    dulu: 'Promosi di grup, lalu ditegur admin.',
    butir: ['Toko UMKM warga', 'Pesanan dan status pesanan', 'Tampil ke seluruh lingkungan'],
    layar: { nama: 'umkm', alt: 'Layar toko UMKM warga' } },
  { jam: '19.30', ikon: 'poll', nada: 'tinta', judul: 'Perbaikan taman diputuskan sebelum sinetron mulai.',
    isi: '86 rumah memilih dari HP masing-masing. Hasilnya langsung jadi bahan pengurus, tanpa rapat sampai tengah malam.',
    dulu: 'Debat di grup sampai dua ratus pesan.',
    butir: ['Polling satu suara per rumah', 'Kabar dan kegiatan dengan konfirmasi hadir', 'Hasil terbuka untuk semua'],
    layar: { nama: 'polling', alt: 'Layar hasil polling warga' } },
  { jam: '20.15', ikon: 'sparkles', nada: 'tinta', judul: 'Warga bertanya, Sobi yang menjawab.',
    isi: 'Pertanyaan yang sama untuk kesekian kali, dijawab Sobi dari pengetahuan yang diisi pengurus. Pengurus bisa makan malam dengan tenang.',
    dulu: 'Pengurus menjawab hal yang sama berulang-ulang.',
    butir: ['Sobi, asisten AI 24 jam', 'Pengetahuan komunitas dari pengurus', 'Diteruskan ke pengurus kalau perlu'],
    layar: { nama: 'sobi', alt: 'Percakapan warga dengan asisten Sobi' } },
  { jam: '23.10', ikon: 'route', nada: 'gelap', paket: 'Paket Plus', judul: 'Pak Joko mulai patroli. Titik demi titik.',
    isi: 'Absen dengan foto di pos, lalu memindai delapan titik patroli. Rumah yang dititipkan ikut dicek.',
    dulu: 'Buku mutasi di pos, diisi kalau ingat.',
    butir: ['Absen shift dengan foto dan lokasi', 'Patroli scan titik dan laporan shift', 'Titip rumah'],
    kartu: [
      { ikon: 'pin', judul: 'Titik 6: Pos belakang', isi: 'Dipindai 23.48' },
      { ikon: 'home', judul: 'Titip rumah Blok A-3', isi: 'Aman, pagar terkunci' },
      { ikon: 'file', judul: 'Laporan shift siap', isi: 'Dikirim ke pengurus keamanan' },
    ] },
  { jam: '02.00', ikon: 'siren', nada: 'gelap', paket: 'Paket Plus', judul: 'Kalau ada apa-apa, satu tekan.',
    isi: 'Tombol darurat mengirim lokasi ke satpam dan pengurus saat itu juga. Menutupnya butuh PIN atau Face ID.',
    dulu: 'Menelepon satu per satu, berharap ada yang bangun.',
    butir: ['Tombol darurat', 'Lokasi langsung ke satpam', 'Semoga tidak pernah dipakai'],
    darurat: true },
];

export const rekap = [
  { angka: '0', isi: 'pesan menagih di grup' },
  { angka: '0', isi: 'bukti transfer dicek manual' },
  { angka: '1', isi: 'laporan warga ditindak sampai selesai' },
  { angka: '8', isi: 'titik patroli tercatat malam itu' },
];
