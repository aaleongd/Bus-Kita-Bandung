/* =========================================================
   BusKita Bandung - Dataset Koridor, Halte, Tarif & FAQ
   ========================================================= */

const BUS_CORRIDORS = [
  {
    id: "TMB-K1",
    operator: "TMB",
    operatorName: "Trans Metro Bandung",
    code: "K1",
    name: "Cibeureum – Cibiru",
    hours: "05:30 – 19:00 WIB",
    headway: "15 – 20 menit",
    fareUmum: 4000,
    farePelajar: 2000,
    popular: true,
    audienceTag: "Komuter & Pelajar",
    color: "#1E3A8A",
    stops: ["H-CBR", "H-ALU", "H-KBP", "H-BSM", "H-CBU"]
  },
  {
    id: "TMB-K2",
    operator: "TMB",
    operatorName: "Trans Metro Bandung",
    code: "K2",
    name: "Cibeureum – Cicaheum",
    hours: "05:30 – 19:00 WIB",
    headway: "15 menit",
    fareUmum: 4000,
    farePelajar: 2000,
    popular: false,
    audienceTag: "Pusat Kota",
    color: "#3B82F6",
    stops: ["H-CBR", "H-STA", "H-BIP", "H-KSM", "H-CCH"]
  },
  {
    id: "TMP-K2",
    operator: "TMP",
    operatorName: "Trans Metro Pasundan",
    code: "2D",
    name: "Kota Baru Parahyangan – Alun-alun Bandung",
    hours: "05:00 – 20:30 WIB",
    headway: "10 – 15 menit",
    fareUmum: 4900,
    farePelajar: 2000,
    popular: true,
    audienceTag: "Wisatawan & Komuter",
    color: "#F97316",
    stops: ["H-KBP-PAD", "H-CMH", "H-CBR", "H-STA", "H-ALU"]
  },
  {
    id: "TMP-K3",
    operator: "TMP",
    operatorName: "Trans Metro Pasundan",
    code: "3D",
    name: "Baleendah – BEC (Bandung Electronic Center)",
    hours: "05:00 – 20:30 WIB",
    headway: "12 – 15 menit",
    fareUmum: 4900,
    farePelajar: 2000,
    popular: false,
    audienceTag: "Bandung Selatan",
    color: "#16A34A",
    stops: ["H-BLE", "H-DYH", "H-BKR", "H-ALU", "H-BIP"]
  },
  {
    id: "TMP-K4",
    operator: "TMP",
    operatorName: "Trans Metro Pasundan",
    code: "4D",
    name: "Leuwipanjang – Dago (via Merdeka)",
    hours: "05:00 – 20:30 WIB",
    headway: "10 – 15 menit",
    fareUmum: 4900,
    farePelajar: 2000,
    popular: true,
    audienceTag: "Mahasiswa ITB/Unpad",
    color: "#1E3A8A",
    stops: ["H-LWP", "H-ALU", "H-BIP", "H-ITB", "H-DGO"]
  },
  {
    id: "DAMRI-01",
    operator: "DAMRI",
    operatorName: "Damri Reguler Bandung",
    code: "D11",
    name: "Terminal Ledeng (UPI) – Leuwipanjang",
    hours: "05:30 – 19:30 WIB",
    headway: "20 menit",
    fareUmum: 5000,
    farePelajar: 3000,
    popular: true,
    audienceTag: "Mahasiswa UPI & Setiabudi",
    color: "#0F172A",
    stops: ["H-UPI", "H-CIH", "H-BIP", "H-ALU", "H-LWP"]
  }
];

const BUS_STOPS = [
  { id: "H-UPI", name: "Halte UPI / Terminal Ledeng", area: "Jl. Dr. Setiabudi", lat: -6.8596, lng: 107.5944, isNew: true },
  { id: "H-CIH", name: "Halte Cihampelas Walk", area: "Jl. Cihampelas", lat: -6.8935, lng: 107.6052, isNew: false },
  { id: "H-DGO", name: "Halte Simpang Dago", area: "Jl. Ir. H. Juanda", lat: -6.8848, lng: 107.6135, isNew: true },
  { id: "H-ITB", name: "Halte Ganesha / ITB", area: "Jl. Ganesa", lat: -6.8915, lng: 107.6107, isNew: false },
  { id: "H-BIP", name: "Halte Merdeka / BIP", area: "Jl. Merdeka", lat: -6.9086, lng: 107.6109, isNew: false },
  { id: "H-STA", name: "Halte Stasiun Bandung", area: "Jl. Kebon Kawung", lat: -6.9126, lng: 107.6024, isNew: true },
  { id: "H-ALU", name: "Halte Alun-alun Bandung", area: "Jl. Asia Afrika", lat: -6.9218, lng: 107.6071, isNew: false },
  { id: "H-CBR", name: "Halte Elang / Cibeureum", area: "Jl. Jend. Sudirman", lat: -6.9154, lng: 107.5736, isNew: false },
  { id: "H-CMH", name: "Halte Alun-alun Cimahi", area: "Jl. Gandawijaya", lat: -6.8722, lng: 107.5425, isNew: false },
  { id: "H-KBP-PAD", name: "Halte Kota Baru Parahyangan", area: "Padalarang", lat: -6.8553, lng: 107.4728, isNew: true },
  { id: "H-LWP", name: "Halte Terminal Leuwipanjang", area: "Jl. Soekarno-Hatta", lat: -6.9463, lng: 107.5936, isNew: false },
  { id: "H-BKR", name: "Halte Taman Tegalega", area: "Jl. BKR", lat: -6.9369, lng: 107.6048, isNew: false },
  { id: "H-DYH", name: "Halte Dayeuhkolot", area: "Kab. Bandung", lat: -6.9882, lng: 107.6281, isNew: true },
  { id: "H-BLE", name: "Halte Baleendah", area: "Kab. Bandung", lat: -7.0046, lng: 107.6315, isNew: false },
  { id: "H-KBP", name: "Halte Buah Batu", area: "Jl. Soekarno-Hatta", lat: -6.9477, lng: 107.6416, isNew: false },
  { id: "H-BSM", name: "Halte Trans Studio / Gatot Subroto", area: "Jl. Gatot Subroto", lat: -6.9259, lng: 107.6364, isNew: false },
  { id: "H-KSM", name: "Halte Kosambi", area: "Jl. Ahmad Yani", lat: -6.9196, lng: 107.6219, isNew: false },
  { id: "H-CCH", name: "Halte Terminal Cicaheum", area: "Jl. A.H. Nasution", lat: -6.9022, lng: 107.6561, isNew: false },
  { id: "H-CBU", name: "Halte Bundaran Cibiru", area: "Jl. Soekarno-Hatta", lat: -6.9329, lng: 107.7175, isNew: true }
];

const FARE_TABLE = [
  { service: "Trans Metro Bandung (TMB)", umum: "Rp 4.000", pelajar: "Rp 2.000", payment: "QRIS & Kartu Uang Elektronik" },
  { service: "Trans Metro Pasundan (TMP)", umum: "Rp 4.900", pelajar: "Rp 2.000", payment: "QRIS & Kartu Uang Elektronik" },
  { service: "Damri Reguler Bandung", umum: "Rp 5.000", pelajar: "Rp 3.000", payment: "QRIS & Kartu Uang Elektronik" }
];

const FAQ_ITEMS = [
  {
    q: "Apakah BusKita Bandung bisa digunakan untuk membeli tiket bus?",
    a: "Tidak. BusKita Bandung adalah portal informasi rute, jadwal, lokasi halte, dan panduan tarif. Pembayaran tiket dilakukan langsung di dalam bus menggunakan QRIS atau kartu uang elektronik."
  },
  {
    q: "Kartu uang elektronik apa saja yang diterima di bus kota Bandung?",
    a: "Anda dapat menggunakan Mandiri E-Money, BCA Flazz, BNI TapCash, BRI Brizzi, maupun pembayaran digital berbasis QRIS."
  },
  {
    q: "Bagaimana cara mendapatkan tarif khusus pelajar atau mahasiswa?",
    a: "Pastikan Anda mendaftarkan kartu uang elektronik khusus pelajar/mahasiswa sesuai ketentuan operator layanan (seperti registrasi kartu khusus Trans Metro Pasundan / TMB) dengan menunjukkan KTM atau kartu pelajar."
  },
  {
    q: "Apa arti label 'Halte Baru' pada peta BusKita Bandung?",
    a: "Label hijau 'Halte Baru' menandai titik pemberhentian baru atau halte hasil revitalisasi Pemerintah Kota Bandung agar penumpang mudah mengenali lokasi naik-turun yang baru beroperasi."
  }
];