/* BusKita Bandung - Interaktif & Peta  
===============================================*/

// Ubah angka polosan (misal 4000) jadi format Rupiah ("Rp 4.000") buat di kartu rute & kalkulator
const formatRp = (angka) => "Rp " + angka.toLocaleString("id-ID");

// Terjemahin kode singkat halte (misal "H-PSB") jadi nama lokasinya ("Pasar Baru")
const getStopName = (id) => {
  // Cari data halte di data.js yang ID-nya cocok
  const stop = BUS_STOPS.find((s) => s.id === id);
  // Kalau ketemu, buang kata "Halte " biar teks di kartu lebih ringkas
  return stop ? stop.name.replace("Halte ", "") : id;
};

// Wadah global buat nyimpen objek peta utama, lapisan pin halte, dan lapisan garis rute
let map, markersLayer, polylineLayer;
// Nyatet tombol operator mana yang lagi dipilih user (pas awal dibuka: tampil semua)
let activeOperator = "ALL";

// Tunggu semua elemen HTML beres dimuat dulu, baru jalankan semua fitur JS di bawah
document.addEventListener("DOMContentLoaded", () => {
  initNavbarAndSearch();
  renderPopularRoutes();
  initRouteFilters();
  initMap();
  initFareSection();
  initFAQAndFeedback();
  initScrollAnimation();
});

// =========================================================
// 1. NAVBAR HP & KOTAK CARI RUTE CEPAT (DI BERANDA)
// =========================================================
function initNavbarAndSearch() {
  // Buka atau tutup menu navigasi pas tombol garis tiga (☰) diklik di layar HP
  document.getElementById("mobile-menu-btn").onclick = () =>
    document.getElementById("mobile-menu").classList.toggle("hidden");

  // Otomatis tutup lagi menu HP-nya kalau user udah klik salah satu link menu
  document.getElementById("mobile-menu").querySelectorAll("a").forEach((link) => {
    link.onclick = () => document.getElementById("mobile-menu").classList.add("hidden");
  });

  // Masukin semua daftar halte dari data.js ke dropdown Halte Asal & Tujuan di Beranda
  BUS_STOPS.forEach((s) => {
    // Kasih label tambahan kalau haltenya masih tahap pembangunan
    const labelStatus = s.status === "pembangunan" ? " [Dalam Pembangunan]" : "";
    document.getElementById("origin-select").add(new Option(`${s.name}${labelStatus} (${s.area})`, s.id));
    document.getElementById("destination-select").add(new Option(`${s.name}${labelStatus} (${s.area})`, s.id));
  });

  // Tukar isi pilihan Halte Asal dan Halte Tujuan pas tombol panah (⇅) diklik
  document.getElementById("swap-btn").onclick = () => {
    const asalSelect = document.getElementById("origin-select");
    const tujuanSelect = document.getElementById("destination-select");
    const sementara = asalSelect.value;
    asalSelect.value = tujuanSelect.value;
    tujuanSelect.value = sementara;
  };

  // Jalan pas tombol "Temukan Koridor Bus" diklik
  document.getElementById("quick-search-form").onsubmit = (e) => {
    // Tahan halaman biar nggak reload/refresh pas form dikirim
    e.preventDefault();
    const asal = document.getElementById("origin-select").value;
    const tujuan = document.getElementById("destination-select").value;

    // Saring koridor bus yang ngelewatin halte asal dan/atau halte tujuan pilihan user
    const hasil = BUS_CORRIDORS.filter((c) => {
      if (asal && tujuan) return c.stops.includes(asal) && c.stops.includes(tujuan);
      if (asal) return c.stops.includes(asal);
      if (tujuan) return c.stops.includes(tujuan);
      return true;
    });

    // Cetak kartu hasil pencariannya, lalu geser layar halus ke bagian Rute & Jadwal
    renderCorridorCards(hasil);
    document.getElementById("rute").scrollIntoView({ behavior: "smooth" });
  };
}

// =========================================================
// 2. KARTU RUTE POPULER, FILTER OPERATOR & DAFTAR KORIDOR
// =========================================================
function renderPopularRoutes() {
  // Ambil maksimal 3 koridor yang punya tanda popular: true di data.js
  const populer = BUS_CORRIDORS.filter((c) => c.popular).slice(0, 3);
  // Cetak jadi 3 kartu rekomendasi di bawah Beranda
  document.getElementById("popular-routes-grid").innerHTML = populer.map((c) => `
    <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between mb-3">
          <span class="px-2.5 py-1 rounded-md text-xs font-mono font-bold text-white" style="background:${c.color}">${c.operator} • ${c.code}</span>
          <span class="text-xs text-brand-slate">${c.audienceTag}</span>
        </div>
        <h3 class="font-heading font-bold text-lg text-brand-navy">${c.name}</h3>
        <p class="text-xs text-brand-slate mt-1 font-mono">Operasional: ${c.hours}</p>
      </div>
      <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
        <span class="font-mono font-semibold text-sm text-brand-blue tabular-nums">${formatRp(c.fareUmum)}</span>
        <button onclick="focusCorridorOnMap('${c.id}')" class="text-xs font-semibold text-brand-orange hover:underline">Lihat di Peta →</button>
      </div>
    </div>
  `).join("");
}

function initRouteFilters() {
  // Atur tombol filter operator (Semua, TMB, TMP, Damri) pas diklik
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.onclick = () => {
      // Balikin warna semua tombol jadi abu-abu dulu
      document.querySelectorAll(".filter-btn").forEach((b) => {
        b.className = "filter-btn px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 transition";
      });
      // Kasih warna biru aktif ke tombol yang barusan diklik
      btn.className = "filter-btn px-4 py-2 rounded-lg text-xs font-semibold bg-brand-blue text-white transition";
      activeOperator = btn.dataset.operator;
      filterAndRenderCorridors();
    };
  });

  // Langsung saring rute tiap kali user ngetik 1 huruf di kotak cari (tanpa perlu tekan Enter)
  document.getElementById("route-search-input").oninput = filterAndRenderCorridors;
  filterAndRenderCorridors();
}

function filterAndRenderCorridors() {
  // Ambil kata kunci ketikan user dan ubah ke huruf kecil semua biar pencarian nggak sensitif huruf besar/kecil
  const kataKunci = document.getElementById("route-search-input").value.trim().toLowerCase();
  // Gabungin saringan dari tombol operator aktif + kata kunci ketikan user
  const hasil = BUS_CORRIDORS.filter((c) => {
    const cocokOperator = activeOperator === "ALL" || c.operator === activeOperator;
    const daftarHalte = c.stops.map(getStopName).join(" ").toLowerCase();
    const cocokTeks = !kataKunci || c.name.toLowerCase().includes(kataKunci) || c.code.toLowerCase().includes(kataKunci) || daftarHalte.includes(kataKunci);
    return cocokOperator && cocokTeks;
  });

  renderCorridorCards(hasil);
}

function renderCorridorCards(list) {
  // Update angka jumlah rute di pojok kotak cari (misal: "6 Rute")
  document.getElementById("route-count-badge").textContent = `${list.length} Rute`;

  // Kalau nggak ada rute yang cocok, munculin kotak pesan "Rute tidak ditemukan"
  if (!list.length) {
    document.getElementById("corridors-grid").innerHTML = `
      <div class="col-span-full text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
        <p class="font-heading font-semibold text-brand-navy">Rute tidak ditemukan</p>
        <p class="text-xs text-brand-slate mt-1">Coba kata kunci halte lain atau klik "Semua Layanan".</p>
      </div>`;
    return;
  }

  // Cetak setiap data koridor jadi tampilan kartu lengkap sama daftar kotak halte & tombol Peta Halte
  document.getElementById("corridors-grid").innerHTML = list.map((c) => `
    <div class="bg-slate-50 rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:border-brand-sky transition">
      <div>
        <div class="flex items-center justify-between mb-3">
          <span class="px-2.5 py-1 rounded-lg text-xs font-mono font-bold text-white" style="background:${c.color}">${c.operator} ${c.code}</span>
          <span class="font-mono text-xs font-semibold tabular-nums">Umum ${formatRp(c.fareUmum)}</span>
        </div>
        <h3 class="font-heading font-bold text-lg text-brand-navy">${c.name}</h3>
        <p class="text-xs text-brand-slate mt-0.5">${c.operatorName}</p>
        <div class="mt-3 flex flex-wrap gap-1.5">
          ${c.stops.map((id) => `<span class="text-[11px] bg-white border border-slate-200 px-2 py-0.5 rounded-md">${getStopName(id)}</span>`).join("")}
        </div>
      </div>
      <div class="mt-5 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
        <span class="font-mono text-brand-slate">${c.hours}</span>
        <button onclick="focusCorridorOnMap('${c.id}')" class="px-3 py-1.5 rounded-lg bg-brand-blue hover:bg-brand-sky text-white font-semibold transition">Peta Halte</button>
      </div>
    </div>
  `).join("");
}

// =========================================================
// 3. PETA INTERAKTIF LEAFLET & STATUS 3 WARNA HALTE
// =========================================================
function initMap() {
  // Bikin kanvas peta di <div id="bandung-map"> dan arahin kamera awal ke tengah Kota Bandung
  map = L.map("bandung-map").setView([-6.922, 107.625], 12);
  // Ambil gambar peta jalanan dari OpenStreetMap
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);

  // Siapin lapisan kosong buat nampung pin halte & garis rute
  markersLayer = L.layerGroup().addTo(map);
  polylineLayer = L.layerGroup().addTo(map);

  // Isi pilihan dropdown filter koridor di sebelah kiri peta
  BUS_CORRIDORS.forEach((c) => {
    document.getElementById("map-corridor-select").add(new Option(`${c.operator} ${c.code} — ${c.name}`, c.id));
  });

  document.getElementById("map-corridor-select").onchange = (e) => updateMapByCorridor(e.target.value);
  updateMapByCorridor("ALL");
}

function updateMapByCorridor(corridorId) {
  // Bersihin pin lama, garis lama, dan daftar halte di panel kiri sebelum gambar ulang
  markersLayer.clearLayers();
  polylineLayer.clearLayers();
  document.getElementById("halte-list-container").innerHTML = "";

  let stops = BUS_STOPS;

  // Kalau user milih koridor tertentu, gambar garis rutenya (polyline) & auto-zoom ke jalur itu
  if (corridorId !== "ALL") {
    const koridor = BUS_CORRIDORS.find((c) => c.id === corridorId);
    if (koridor) {
      stops = koridor.stops.map((id) => BUS_STOPS.find((s) => s.id === id)).filter(Boolean);
      const garis = L.polyline(stops.map((s) => [s.lat, s.lng]), { color: koridor.color, weight: 4 }).addTo(polylineLayer);
      map.fitBounds(garis.getBounds(), { padding: [35, 35] });
    }
  } else {
    map.setView([-6.922, 107.625], 12);
  }

  // Pasang pin bulat di peta & bikin tombol daftar halte di kiri untuk tiap halte
  stops.forEach((stop) => {
    const rawStatus = String(stop.status || (stop.isNew ? "baru" : "eksisting")).toLowerCase();
    // Bikin link langsung ke Google Maps berdasarkan titik koordinat lat & lng halte
    const linkGmaps = `https://www.google.com/maps/search/?api=1&query=${stop.lat},${stop.lng}`;

    // Warna default pin: Biru (Halte Eksisting / lama)
    let warnaPin = "#3B82F6";
    let labelStatus = "HALTE EKSISTING";
    let badgeSidebar = "";
    let catatanPopup = "";

    // Kalau status halte "pembangunan" -> ganti pin jadi Oranye + kasih lencana PROYEK
    if (rawStatus.includes("pembangunan") || rawStatus.includes("proyek")) {
      warnaPin = "#F97316";
      labelStatus = "HALTE DALAM PEMBANGUNAN";
      badgeSidebar = '<span class="shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-orange-100 text-brand-orange">PROYEK</span>';
      catatanPopup = '<p style="font-size:11px;color:#C2410C;background:#FFF7ED;padding:5px 7px;border-radius:6px;margin:0 0 8px 0;">Titik pembangunan halte baru (belum terdaftar resmi di Google Maps).</p>';
    // Kalau status halte "baru" -> ganti pin jadi Hijau + kasih lencana BARU
    } else if (rawStatus.includes("baru")) {
      warnaPin = "#16A34A";
      labelStatus = "HALTE BARU BEROPERASI";
      badgeSidebar = '<span class="shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-green-100 text-brand-green">BARU</span>';
    }

    // Gambar titik pin bulat berwarna di atas peta
    const pin = L.circleMarker([stop.lat, stop.lng], {
      radius: rawStatus === "eksisting" ? 8 : 9,
      fillColor: warnaPin,
      color: "#ffffff",
      weight: 2,
      fillOpacity: 0.95,
    }).addTo(markersLayer);

    // Bikin kotak info pop-up (status, nama halte, tombol ke Google Maps) pas pin diklik
    pin.bindPopup(`
      <div style="min-width:195px">
        <span style="padding:2px 8px;border-radius:99px;font-size:10px;font-weight:700;color:#fff;background:${warnaPin}">
          ${labelStatus}
        </span>
        <h4 style="font-weight:700;font-size:13px;margin:6px 0 2px">${stop.name}</h4>
        <p style="font-size:11px;color:#64748B;margin:0 0 8px">${stop.area}</p>
        ${catatanPopup}
        <a href="${linkGmaps}" target="_blank" style="display:inline-block;padding:5px 10px;background:#1E3A8A;color:#fff;font-size:11px;font-weight:600;border-radius:6px;text-decoration:none">
          Buka di Google Maps ↗
        </a>
      </div>
    `);

    // Bikin tombol daftar halte di panel sebelah kiri peta
    const btn = document.createElement("button");
    btn.className = "w-full text-left p-3 rounded-xl border border-slate-200 hover:border-brand-blue hover:bg-slate-50 transition flex items-start justify-between gap-2";
    btn.innerHTML = `
      <div>
        <p class="font-semibold text-xs text-brand-navy">${stop.name}</p>
        <p class="text-[11px] text-brand-slate">${stop.area}</p>
      </div>
      ${badgeSidebar}
    `;
    // Kalau tombol halte di kiri diklik, kamera peta langsung zoom ke halte itu & buka popup-nya
    btn.onclick = () => {
      map.setView([stop.lat, stop.lng], 15);
      pin.openPopup();
    };
    document.getElementById("halte-list-container").appendChild(btn);
  });
}

// Jembatan pas tombol "Peta Halte" atau "Lihat di Peta →" di kartu rute diklik
function focusCorridorOnMap(corridorId) {
  document.getElementById("map-corridor-select").value = corridorId;
  updateMapByCorridor(corridorId);
  document.getElementById("halte").scrollIntoView({ behavior: "smooth" });
}

// =========================================================
// 4. TABEL TARIF & KALKULATOR ONGKOS OTOMATIS
// =========================================================
function initFareSection() {
  // Isi baris-baris tabel tarif dari data FARE_TABLE di data.js
  document.getElementById("fare-table-body").innerHTML = FARE_TABLE.map((row) => `
    <tr class="hover:bg-white transition">
      <td class="py-3.5 px-4 font-semibold">${row.service}</td>
      <td class="py-3.5 px-4 font-mono font-semibold text-brand-blue tabular-nums">${row.umum}</td>
      <td class="py-3.5 px-4 font-mono font-semibold text-brand-green tabular-nums">${row.pelajar}</td>
      <td class="py-3.5 px-4 text-xs text-brand-slate">${row.payment}</td>
    </tr>
  `).join("");

  // Patokan harga dasar per sekali jalan buat dihitung di kalkulator
  const tarifDasar = {
    TMB: { umum: 4000, pelajar: 2000 },
    TMP: { umum: 4900, pelajar: 2000 },
    DAMRI: { umum: 5000, pelajar: 3000 },
  };

  // Kalikan tarif dasar × perjalanan (1x atau 2x PP) × jumlah penumpang, lalu tampilkan hasilnya
  const hitungTarif = () => {
    const layanan = document.getElementById("calc-service").value;
    const kategori = document.getElementById("calc-category").value;
    const kaliJalan = parseInt(document.getElementById("calc-trip").value, 10) || 1;
    const penumpang = Math.max(1, parseInt(document.getElementById("calc-passengers").value, 10) || 1);

    const total = tarifDasar[layanan][kategori] * kaliJalan * penumpang;
    document.getElementById("calc-total-display").textContent = formatRp(total);
    document.getElementById("calc-breakdown-display").textContent = `${penumpang} penumpang × ${kaliJalan === 2 ? "PP (2x)" : "1x jalan"}`;
  };

  // Hitung ulang otomatis tiap kali salah satu input kalkulator diubah user
  ["calc-service", "calc-category", "calc-trip", "calc-passengers"].forEach((id) => {
    document.getElementById(id).oninput = hitungTarif;
  });
  hitungTarif();
}

// =========================================================
// 5. FAQ BUKA-TUTUP (ACCORDION), FORM SARAN & ANIMASI SCROLL
// =========================================================
function initFAQAndFeedback() {
  // Cetak daftar pertanyaan & jawaban FAQ dari data FAQ_ITEMS
  document.getElementById("faq-container").innerHTML = FAQ_ITEMS.map((item, i) => `
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <button type="button" onclick="toggleFAQ(${i})" class="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 font-heading font-semibold text-sm hover:bg-slate-50">
        <span>${item.q}</span>
        <span id="faq-icon-${i}" class="font-mono text-brand-blue text-lg">+</span>
      </button>
      <div id="faq-ans-${i}" class="hidden px-4 pb-4 text-xs text-brand-slate leading-relaxed border-t border-slate-100 pt-2.5">${item.a}</div>
    </div>
  `).join("");

  // Munculin pesan hijau "Terima kasih!" selama 5 detik pas form saran dikirim (tanpa reload halaman)
  document.getElementById("feedback-form").onsubmit = (e) => {
    e.preventDefault();
    document.getElementById("feedback-success").classList.remove("hidden");
    e.target.reset();
    setTimeout(() => document.getElementById("feedback-success").classList.add("hidden"), 5000);
  };
}

// Buka atau tutup jawaban FAQ pas pertanyaannya diklik, sekaligus ganti ikon + jadi −
function toggleFAQ(i) {
  const tertutup = document.getElementById("faq-ans-" + i).classList.toggle("hidden");
  document.getElementById("faq-icon-" + i).textContent = tertutup ? "+" : "−";
}

// Pantau posisi scroll layar biar elemen ber-class .reveal muncul halus pas masuk layar
function initScrollAnimation() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add("active");
    });
  }, { threshold: 0.1 });

  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}