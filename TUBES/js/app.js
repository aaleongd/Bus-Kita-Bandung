/* =========================================================
   BusKita Bandung - Logika Interaktif & Pemetaan Leaflet
   ========================================================= */

const $ = (id) => document.getElementById(id);
const formatRp = (angka) => "Rp " + angka.toLocaleString("id-ID");
const getStopName = (id) => {
  const stop = BUS_STOPS.find((s) => s.id === id);
  return stop ? stop.name.replace("Halte ", "") : id;
};

let map, markersLayer, polylineLayer;
let activeOperator = "ALL";

document.addEventListener("DOMContentLoaded", () => {
  initNavbarAndSearch();
  renderPopularRoutes();
  initRouteFilters();
  initMap();
  initFareSection();
  initFAQAndFeedback();
});

/* 1. NAVBAR MOBILE & PENCARIAN RUTE CEPAT (HERO) */
function initNavbarAndSearch() {
  $("mobile-menu-btn").onclick = () => $("mobile-menu").classList.toggle("hidden");
  $("mobile-menu").querySelectorAll("a").forEach((link) => {
    link.onclick = () => $("mobile-menu").classList.add("hidden");
  });

  BUS_STOPS.forEach((s) => {
    $("origin-select").add(new Option(`${s.name} (${s.area})`, s.id));
    $("destination-select").add(new Option(`${s.name} (${s.area})`, s.id));
  });

  $("swap-btn").onclick = () => {
    [$("origin-select").value, $("destination-select").value] = [
      $("destination-select").value,
      $("origin-select").value,
    ];
  };

  $("quick-search-form").onsubmit = (e) => {
    e.preventDefault();
    const asal = $("origin-select").value;
    const tujuan = $("destination-select").value;

    const hasil = BUS_CORRIDORS.filter((c) => {
      if (asal && tujuan) return c.stops.includes(asal) && c.stops.includes(tujuan);
      if (asal) return c.stops.includes(asal);
      if (tujuan) return c.stops.includes(tujuan);
      return true;
    });

    renderCorridorCards(hasil);
    $("rute").scrollIntoView({ behavior: "smooth" });
  };
}

/* 2. RUTE POPULER, FILTER OPERATOR & DAFTAR KORIDOR */
function renderPopularRoutes() {
  const populer = BUS_CORRIDORS.filter((c) => c.popular).slice(0, 3);
  $("popular-routes-grid").innerHTML = populer.map((c) => `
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

  $("route-search-input").oninput = filterAndRenderCorridors;
  filterAndRenderCorridors();
}

function filterAndRenderCorridors() {
  const kataKunci = $("route-search-input").value.trim().toLowerCase();
  const hasil = BUS_CORRIDORS.filter((c) => {
    const cocokOperator = activeOperator === "ALL" || c.operator === activeOperator;
    const daftarHalte = c.stops.map(getStopName).join(" ").toLowerCase();
    const cocokTeks = !kataKunci || c.name.toLowerCase().includes(kataKunci) || c.code.toLowerCase().includes(kataKunci) || daftarHalte.includes(kataKunci);
    return cocokOperator && cocokTeks;
  });

  renderCorridorCards(hasil);
}

function renderCorridorCards(list) {
  $("route-count-badge").textContent = `${list.length} Rute`;

  if (!list.length) {
    $("corridors-grid").innerHTML = `
      <div class="col-span-full text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
        <p class="font-heading font-semibold text-brand-navy">Rute tidak ditemukan</p>
        <p class="text-xs text-brand-slate mt-1">Coba kata kunci halte lain atau klik "Semua Layanan".</p>
      </div>`;
    return;
  }

  $("corridors-grid").innerHTML = list.map((c) => `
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

/* 3. PETA INTERAKTIF LEAFLET (CARTO VOYAGER - BEBAS ERROR ACCESS BLOCKED) */
function initMap() {
  map = L.map("bandung-map").setView([-6.922, 107.625], 12);

  L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
    subdomains: "abcd",
    maxZoom: 19,
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);
  polylineLayer = L.layerGroup().addTo(map);

  BUS_CORRIDORS.forEach((c) => {
    $("map-corridor-select").add(new Option(`${c.operator} ${c.code} — ${c.name}`, c.id));
  });

  $("map-corridor-select").onchange = (e) => updateMapByCorridor(e.target.value);
  updateMapByCorridor("ALL");
}

function updateMapByCorridor(corridorId) {
  markersLayer.clearLayers();
  polylineLayer.clearLayers();
  $("halte-list-container").innerHTML = "";

  let stops = BUS_STOPS;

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

  stops.forEach((stop) => {
    const warnaPin = stop.isNew ? "#16A34A" : "#3B82F6";
    const linkGmaps = `https://www.google.com/maps/search/?api=1&query=${stop.lat},${stop.lng}`;
    let pin;

    if (stop.isNew) {
      const iconBaru = L.divIcon({
        className: "",
        html: `<div class="pin-baru-wrapper"><span class="pin-baru-ring"></span><span class="pin-baru-dot"></span></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      pin = L.marker([stop.lat, stop.lng], { icon: iconBaru }).addTo(markersLayer);

      if (stop.showLabel) {
        pin.bindTooltip(`BARU • ${stop.name.replace("Halte ", "")}`, {
          permanent: true,
          direction: "top",
          offset: [0, -10],
          className: "label-halte-baru",
        });
      }
    } else {
      pin = L.circleMarker([stop.lat, stop.lng], {
        radius: 8, fillColor: warnaPin, color: "#fff", weight: 2, fillOpacity: 0.95,
      }).addTo(markersLayer);
    }

    pin.bindPopup(`
      <div style="min-width:190px">
        <span style="padding:2px 8px;border-radius:99px;font-size:10px;font-weight:700;color:#fff;background:${warnaPin}">
          ${stop.isNew ? "HALTE BARU" : "HALTE EKSISTING"}
        </span>
        <h4 style="font-weight:700;font-size:13px;margin:6px 0 2px">${stop.name}</h4>
        <p style="font-size:11px;color:#64748B;margin:0 0 8px">${stop.area}</p>
        <a href="${linkGmaps}" target="_blank" style="display:inline-block;padding:5px 10px;background:#F97316;color:#fff;font-size:11px;font-weight:600;border-radius:6px;text-decoration:none">
          Buka di Google Maps ↗
        </a>
      </div>
    `);

    const btn = document.createElement("button");
    btn.className = "w-full text-left p-3 rounded-xl border border-slate-200 hover:border-brand-blue hover:bg-slate-50 transition flex items-start justify-between gap-2";
    btn.innerHTML = `
      <div>
        <p class="font-semibold text-xs text-brand-navy">${stop.name}</p>
        <p class="text-[11px] text-brand-slate">${stop.area}</p>
      </div>
      ${stop.isNew ? '<span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-green-100 text-brand-green">BARU</span>' : ""}
    `;
    btn.onclick = () => {
      map.setView([stop.lat, stop.lng], 15);
      pin.openPopup();
    };
    $("halte-list-container").appendChild(btn);
  });
}

function focusCorridorOnMap(corridorId) {
  $("map-corridor-select").value = corridorId;
  updateMapByCorridor(corridorId);
  $("halte").scrollIntoView({ behavior: "smooth" });
}

/* 4. TABEL TARIF & KALKULATOR */
function initFareSection() {
  $("fare-table-body").innerHTML = FARE_TABLE.map((row) => `
    <tr class="hover:bg-white transition">
      <td class="py-3.5 px-4 font-semibold">${row.service}</td>
      <td class="py-3.5 px-4 font-mono font-semibold text-brand-blue tabular-nums">${row.umum}</td>
      <td class="py-3.5 px-4 font-mono font-semibold text-brand-green tabular-nums">${row.pelajar}</td>
      <td class="py-3.5 px-4 text-xs text-brand-slate">${row.payment}</td>
    </tr>
  `).join("");

  const tarifDasar = {
    TMB: { umum: 4000, pelajar: 2000 },
    TMP: { umum: 4900, pelajar: 2000 },
    DAMRI: { umum: 5000, pelajar: 3000 },
  };

  const hitungTarif = () => {
    const layanan = $("calc-service").value;
    const kategori = $("calc-category").value;
    const kaliJalan = parseInt($("calc-trip").value, 10) || 1;
    const penumpang = Math.max(1, parseInt($("calc-passengers").value, 10) || 1);

    const total = tarifDasar[layanan][kategori] * kaliJalan * penumpang;
    $("calc-total-display").textContent = formatRp(total);
    $("calc-breakdown-display").textContent = `${penumpang} penumpang × ${kaliJalan === 2 ? "PP (2x)" : "1x jalan"}`;
  };

  ["calc-service", "calc-category", "calc-trip", "calc-passengers"].forEach((id) => {
    $(id).oninput = hitungTarif;
  });
  hitungTarif();
}

/* 5. FAQ ACCORDION & FORM SARAN */
function initFAQAndFeedback() {
  $("faq-container").innerHTML = FAQ_ITEMS.map((item, i) => `
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <button type="button" onclick="toggleFAQ(${i})" class="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 font-heading font-semibold text-sm hover:bg-slate-50">
        <span>${item.q}</span>
        <span id="faq-icon-${i}" class="font-mono text-brand-blue text-lg">+</span>
      </button>
      <div id="faq-ans-${i}" class="hidden px-4 pb-4 text-xs text-brand-slate leading-relaxed border-t border-slate-100 pt-2.5">${item.a}</div>
    </div>
  `).join("");

  $("feedback-form").onsubmit = (e) => {
    e.preventDefault();
    $("feedback-success").classList.remove("hidden");
    e.target.reset();
    setTimeout(() => $("feedback-success").classList.add("hidden"), 5000);
  };
}

function toggleFAQ(i) {
  const tertutup = $("faq-ans-" + i).classList.toggle("hidden");
  $("faq-icon-" + i).textContent = tertutup ? "+" : "−";
}