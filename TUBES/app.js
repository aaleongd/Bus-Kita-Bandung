// @ts-nocheck
/* global L, BUS_CORRIDORS, BUS_STOPS, FARE_TABLE, FAQ_ITEMS */
/* =========================================================
   BusKita Bandung - Logika Interaktif & Peta (Standar JS)
   ========================================================= */

// Fungsi bantu (Helper) format Rupiah dan penerjemah kode halte
const formatRp = (angka) => "Rp " + angka.toLocaleString("id-ID");
const getStopName = (id) => {
  const stop = BUS_STOPS.find((s) => s.id === id);
  return stop ? stop.name.replace("Halte ", "") : id;
};

// Variabel global untuk peta Leaflet dan filter aktif
let map, markersLayer, polylineLayer;
let activeOperator = "ALL";

// Jalankan semua fitur setelah halaman HTML selesai dimuat
document.addEventListener("DOMContentLoaded", () => {
  initNavbarAndSearch();
  renderPopularRoutes();
  initRouteFilters();
  initMap();
  initFareSection();
  initFAQAndFeedback();
  initScrollAnimation();
  makeMascotsTransparent();
});

/* ---------------------------------------------------------
   1. NAVBAR MOBILE & PENCARIAN RUTE CEPAT (HERO)
   --------------------------------------------------------- */
function initNavbarAndSearch() {
  // Buka/tutup menu hamburger di layar HP
  document.getElementById("mobile-menu-btn").onclick = () =>
    document.getElementById("mobile-menu").classList.toggle("hidden");

  document.getElementById("mobile-menu").querySelectorAll("a").forEach((link) => {
    link.onclick = () => document.getElementById("mobile-menu").classList.add("hidden");
  });

  // Isi pilihan dropdown Halte Asal & Tujuan dari data BUS_STOPS
  BUS_STOPS.forEach((s) => {
    const labelStatus = s.status === "pembangunan" ? " [Dalam Pembangunan]" : "";
    document.getElementById("origin-select").add(new Option(`${s.name}${labelStatus} (${s.area})`, s.id));
    document.getElementById("destination-select").add(new Option(`${s.name}${labelStatus} (${s.area})`, s.id));
  });

  // Tombol tukar lokasi asal & tujuan
  document.getElementById("swap-btn").onclick = () => {
    const asalSelect = document.getElementById("origin-select");
    const tujuanSelect = document.getElementById("destination-select");
    const sementara = asalSelect.value;
    asalSelect.value = tujuanSelect.value;
    tujuanSelect.value = sementara;
  };

  // Proses pencarian rute saat form dikirim
  document.getElementById("quick-search-form").onsubmit = (e) => {
    e.preventDefault();
    const asal = document.getElementById("origin-select").value;
    const tujuan = document.getElementById("destination-select").value;

    const hasil = BUS_CORRIDORS.filter((c) => {
      if (asal && tujuan) return c.stops.includes(asal) && c.stops.includes(tujuan);
      if (asal) return c.stops.includes(asal);
      if (tujuan) return c.stops.includes(tujuan);
      return true;
    });

    renderCorridorCards(hasil);
    document.getElementById("rute").scrollIntoView({ behavior: "smooth" });
  };
}

/* ---------------------------------------------------------
   2. RUTE POPULER, FILTER OPERATOR & DAFTAR KORIDOR
   --------------------------------------------------------- */
function renderPopularRoutes() {
  const populer = BUS_CORRIDORS.filter((c) => c.popular).slice(0, 3);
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
  // Tombol filter operator (Semua, TMB, TMP, Damri)
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".filter-btn").forEach((b) => {
        b.className = "filter-btn px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 transition";
      });
      btn.className = "filter-btn px-4 py-2 rounded-lg text-xs font-semibold bg-brand-blue text-white transition";
      activeOperator = btn.dataset.operator;
      filterAndRenderCorridors();
    };
  });

  // Pencarian real-time saat mengetik nama rute/halte
  document.getElementById("route-search-input").oninput = filterAndRenderCorridors;
  filterAndRenderCorridors();
}

function filterAndRenderCorridors() {
  const kataKunci = document.getElementById("route-search-input").value.trim().toLowerCase();
  const hasil = BUS_CORRIDORS.filter((c) => {
    const cocokOperator = activeOperator === "ALL" || c.operator === activeOperator;
    const daftarHalte = c.stops.map(getStopName).join(" ").toLowerCase();
    const cocokTeks = !kataKunci || c.name.toLowerCase().includes(kataKunci) || c.code.toLowerCase().includes(kataKunci) || daftarHalte.includes(kataKunci);
    return cocokOperator && cocokTeks;
  });

  renderCorridorCards(hasil);
}

function renderCorridorCards(list) {
  document.getElementById("route-count-badge").textContent = `${list.length} Rute`;

  if (!list.length) {
    document.getElementById("corridors-grid").innerHTML = `
      <div class="col-span-full text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
        <p class="font-heading font-semibold text-brand-navy">Rute tidak ditemukan</p>
        <p class="text-xs text-brand-slate mt-1">Coba kata kunci halte lain atau klik "Semua Layanan".</p>
      </div>`;
    return;
  }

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

/* ---------------------------------------------------------
   3. PETA INTERAKTIF LEAFLET (3 WARNA STATUS HALTE)
   --------------------------------------------------------- */
function initMap() {
  // Titik tengah peta di Kota Bandung
  map = L.map("bandung-map").setView([-6.922, 107.625], 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);
  polylineLayer = L.layerGroup().addTo(map);

  // Isi dropdown filter koridor pada peta
  BUS_CORRIDORS.forEach((c) => {
    document.getElementById("map-corridor-select").add(new Option(`${c.operator} ${c.code} — ${c.name}`, c.id));
  });

  document.getElementById("map-corridor-select").onchange = (e) => updateMapByCorridor(e.target.value);
  updateMapByCorridor("ALL");
}

function updateMapByCorridor(corridorId) {
  markersLayer.clearLayers();
  polylineLayer.clearLayers();
  document.getElementById("halte-list-container").innerHTML = "";

  let stops = BUS_STOPS;

  // Jika memilih koridor tertentu, gambar garis rute (polyline)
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

  // Tampilkan pin halte sesuai status (Oranye = Pembangunan, Hijau = Baru, Biru = Eksisting)
  stops.forEach((stop) => {
    const rawStatus = String(stop.status || (stop.isNew ? "baru" : "eksisting")).toLowerCase();
    const linkGmaps = `https://www.google.com/maps/search/?api=1&query=${stop.lat},${stop.lng}`;

    let warnaPin = "#3B82F6";
    let labelStatus = "HALTE EKSISTING";
    let badgeSidebar = "";
    let catatanPopup = "";

    if (rawStatus.includes("pembangunan") || rawStatus.includes("proyek")) {
      warnaPin = "#F97316";
      labelStatus = "HALTE DALAM PEMBANGUNAN";
      badgeSidebar = '<span class="shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-orange-100 text-brand-orange">PROYEK</span>';
      catatanPopup = '<p style="font-size:11px;color:#C2410C;background:#FFF7ED;padding:5px 7px;border-radius:6px;margin:0 0 8px 0;">Titik pembangunan halte baru (belum terdaftar resmi di Google Maps).</p>';
    } else if (rawStatus.includes("baru")) {
      warnaPin = "#16A34A";
      labelStatus = "HALTE BARU BEROPERASI";
      badgeSidebar = '<span class="shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-green-100 text-brand-green">BARU</span>';
    }

    const pin = L.circleMarker([stop.lat, stop.lng], {
      radius: rawStatus === "eksisting" ? 8 : 9,
      fillColor: warnaPin,
      color: "#ffffff",
      weight: 2,
      fillOpacity: 0.95,
    }).addTo(markersLayer);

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

    // Buat tombol item di daftar sidebar
    const btn = document.createElement("button");
    btn.className = "w-full text-left p-3 rounded-xl border border-slate-200 hover:border-brand-blue hover:bg-slate-50 transition flex items-start justify-between gap-2";
    btn.innerHTML = `
      <div>
        <p class="font-semibold text-xs text-brand-navy">${stop.name}</p>
        <p class="text-[11px] text-brand-slate">${stop.area}</p>
      </div>
      ${badgeSidebar}
    `;
    btn.onclick = () => {
      map.setView([stop.lat, stop.lng], 15);
      pin.openPopup();
    };
    document.getElementById("halte-list-container").appendChild(btn);
  });
}

// Dipanggil saat tombol "Peta Halte" pada kartu koridor diklik
function focusCorridorOnMap(corridorId) {
  document.getElementById("map-corridor-select").value = corridorId;
  updateMapByCorridor(corridorId);
  document.getElementById("halte").scrollIntoView({ behavior: "smooth" });
}

/* ---------------------------------------------------------
   4. TABEL TARIF & KALKULATOR ESTIMASI BIAYA
   --------------------------------------------------------- */
function initFareSection() {
  // Isi tabel tarif
  document.getElementById("fare-table-body").innerHTML = FARE_TABLE.map((row) => `
    <tr class="hover:bg-white transition">
      <td class="py-3.5 px-4 font-semibold">${row.service}</td>
      <td class="py-3.5 px-4 font-mono font-semibold text-brand-blue tabular-nums">${row.umum}</td>
      <td class="py-3.5 px-4 font-mono font-semibold text-brand-green tabular-nums">${row.pelajar}</td>
      <td class="py-3.5 px-4 text-xs text-brand-slate">${row.payment}</td>
    </tr>
  `).join("");

  // Logika kalkulator tarif otomatis
  const tarifDasar = {
    TMB: { umum: 4000, pelajar: 2000 },
    TMP: { umum: 4900, pelajar: 2000 },
    DAMRI: { umum: 5000, pelajar: 3000 },
  };

  const hitungTarif = () => {
    const layanan = document.getElementById("calc-service").value;
    const kategori = document.getElementById("calc-category").value;
    const kaliJalan = parseInt(document.getElementById("calc-trip").value, 10) || 1;
    const penumpang = Math.max(1, parseInt(document.getElementById("calc-passengers").value, 10) || 1);

    const total = tarifDasar[layanan][kategori] * kaliJalan * penumpang;
    document.getElementById("calc-total-display").textContent = formatRp(total);
    document.getElementById("calc-breakdown-display").textContent = `${penumpang} penumpang × ${kaliJalan === 2 ? "PP (2x)" : "1x jalan"}`;
  };

  ["calc-service", "calc-category", "calc-trip", "calc-passengers"].forEach((id) => {
    document.getElementById(id).oninput = hitungTarif;
  });
  hitungTarif();
}

/* ---------------------------------------------------------
   5. FAQ ACCORDION, FORM SARAN & ANIMASI SCROLL
   --------------------------------------------------------- */
function initFAQAndFeedback() {
  document.getElementById("faq-container").innerHTML = FAQ_ITEMS.map((item, i) => `
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <button type="button" onclick="toggleFAQ(${i})" class="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 font-heading font-semibold text-sm hover:bg-slate-50">
        <span>${item.q}</span>
        <span id="faq-icon-${i}" class="font-mono text-brand-blue text-lg">+</span>
      </button>
      <div id="faq-ans-${i}" class="hidden px-4 pb-4 text-xs text-brand-slate leading-relaxed border-t border-slate-100 pt-2.5">${item.a}</div>
    </div>
  `).join("");

  document.getElementById("feedback-form").onsubmit = (e) => {
    e.preventDefault();
    document.getElementById("feedback-success").classList.remove("hidden");
    e.target.reset();
    setTimeout(() => document.getElementById("feedback-success").classList.add("hidden"), 5000);
  };
}

function toggleFAQ(i) {
  const tertutup = document.getElementById("faq-ans-" + i).classList.toggle("hidden");
  document.getElementById("faq-icon-" + i).textContent = tertutup ? "+" : "−";
}

function initScrollAnimation() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add("active");
    });
  }, { threshold: 0.1 });

  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}

/* ---------------------------------------------------------
   6. HAPUS LATAR BELAKANG HITAM PADA MASKOT (.JPG)
   --------------------------------------------------------- */
function makeMascotsTransparent() {
  document.querySelectorAll("img.mascot-cutout").forEach((img) => {
    const hapusHitam = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const w = (canvas.width = img.naturalWidth);
        const h = (canvas.height = img.naturalHeight);
        if (!w || !h) return;

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const visited = new Uint8Array(w * h);
        const isBlack = (i) => d[i] < 30 && d[i + 1] < 30 && d[i + 2] < 30;

        // Mulai dari 4 sudut gambar agar baju hitam maskot di dalam tidak ikut terhapus
        const queue = [0, w - 1, (h - 1) * w, h * w - 1].filter((p) => isBlack(p * 4));
        queue.forEach((p) => (visited[p] = 1));

        for (let head = 0; head < queue.length; head++) {
          const p = queue[head];
          const x = p % w, y = (p - x) / w;
          d[p * 4 + 3] = 0; // Ubah alpha menjadi transparan

          [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(([nx, ny]) => {
            if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
              const np = ny * w + nx;
              if (!visited[np] && isBlack(np * 4)) {
                visited[np] = 1;
                queue.push(np);
              }
            }
          });
        }

        ctx.putImageData(imgData, 0, 0);
        img.src = canvas.toDataURL("image/png");
      } catch (e) {
        console.warn("Jalankan lewat Live Server agar transparansi maskot aktif.");
      }
    };

    if (img.complete && img.naturalWidth > 0) {
      hapusHitam();
    } else {
      img.onload = hapusHitam;
    }
  });
}