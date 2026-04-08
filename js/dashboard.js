// js/dashboard.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getStorage, ref as storageRef, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

// =========================
// FIREBASE CONFIG
// =========================
const firebaseConfig = {
  apiKey: "AIzaSyB0s1kwfptmHUwT6psW7aJmrZJmaUTb_7s",
  authDomain: "hama-99a97.firebaseapp.com",
  databaseURL: "https://hama-99a97-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "hama-99a97",
  storageBucket: "hama-99a97.firebasestorage.app",
  messagingSenderId: "1075972185544",
  appId: "1:1075972185544:web:55786ef9865d18b55174fd"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
// Tambahkan nama bucket GCP Anda secara eksplisit
const storage = getStorage(app, "gs://camerahama-test");
// =========================
// STATIC DATA
// =========================
const cameraShots = [
  {
    id: 1,
    title: "Camera 1",
    time: "Mar 11, 2026 - 10:20 AM",
    image: "https://via.placeholder.com/1280x720.png?text=Memuat+Kamera+CCTV..."
  },
  {
    id: 2,
    title: "Camera 2",
    time: "Mar 11, 2026 - 9:45 AM",
    image: "https://images.unsplash.com/photo-1512428813834-c702c7702b78?auto=format&fit=crop&w=1200&q=80"
  },
  {
    id: 3,
    title: "Camera 3",
    time: "Mar 11, 2026 - 9:10 AM",
    image: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=1200&q=80"
  }
];

const diseaseItems = [
  {
    id: 1,
    title: "Powdery Mildew",
    type: "Disease",
    severity: "Medium",
    confidence: 92,
    garden: "Garden 1 – Spinach",
    camera: "Camera 2",
    time: "Mar 11, 2026 - 9:45 AM",
    image: "https://images.unsplash.com/photo-1461354464878-ad92f492a5a0?auto=format&fit=crop&w=1200&q=80"
  },
  {
    id: 2,
    title: "Root Rot",
    type: "Disease",
    severity: "High",
    confidence: 84,
    garden: "Garden 2 – Lettuce",
    camera: "Camera 1",
    time: "Mar 9, 2026 - 11:00 AM",
    image: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1200&q=80"
  }
];

let activeDiseaseAlert = {
  title: "Powdery Mildew",
  time: "March 11, 2026 at 9:45 AM",
  description: "White powdery spots detected on leaf surfaces. This fungal infection can spread quickly in humid conditions.",
  solution: "Remove affected leaves, increase air circulation, and apply organic fungicide. Monitor humidity levels closely.",
  confidence: 92,
  image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=1200&q=80",
  handled: false
};

let notifications = [
  {
    id: 1,
    title: "Powdery Mildew Detected",
    message: "White powdery spots found on Garden 1 – Spinach",
    time: "9:45 AM",
    level: "medium",
    icon: "leaf",
    iconColor: "#fb8c00",
    unread: true
  },
  {
    id: 2,
    title: "High Temperature Alert",
    message: "Temperature exceeded threshold: 32°C (Max: 30°C)",
    time: "8:20 AM",
    level: "high",
    icon: "thermometer",
    iconColor: "#66bb6a",
    unread: true
  },
  {
    id: 3,
    title: "Aphids Detected",
    message: "Small insects found on Garden 2 – Lettuce",
    time: "Yesterday, 2:15 PM",
    level: "low",
    icon: "bug",
    iconColor: "#ef6c00",
    unread: false
  },
  {
    id: 4,
    title: "Low Temperature Warning",
    message: "Temperature below threshold: 18°C (Min: 20°C)",
    time: "Yesterday, 6:30 AM",
    level: "medium",
    icon: "thermometer",
    iconColor: "#66bb6a",
    unread: false
  },
  {
    id: 5,
    title: "Leaf Spot Identified",
    message: "Spots detected on leaves in Garden 3 – Basil",
    time: "Yesterday, 5:10 AM",
    level: "low",
    icon: "leaf",
    iconColor: "#fb8c00",
    unread: false
  }
];

// =========================
// TEMPERATURE STATE
// =========================
let currentTemperature = NaN;
let currentHumidity = NaN;
let firebaseStatus = "offline";

let realtimeTempPoints = [];
const MAX_POINTS = 10;

// =========================
// FIREBASE TEMPERATURE
// =========================
function updateMainTemperatureCard(data) {
  const tempEl = document.getElementById("tempValue");
  const updatedEl = document.getElementById("tempLastUpdated");

  if (!tempEl || !updatedEl) return;

  const rawTemp = data?.temperature;
  const rawHumidity = data?.humidity;
  const status = (data?.status || "offline").toLowerCase();

  const parsedTemp = Number(rawTemp);
  const parsedHumidity = Number(rawHumidity);

  currentTemperature = Number.isFinite(parsedTemp) ? parsedTemp : NaN;
  currentHumidity = Number.isFinite(parsedHumidity) ? parsedHumidity : NaN;
  firebaseStatus = status;

  if (Number.isFinite(currentTemperature)) {
    tempEl.textContent = `${currentTemperature.toFixed(1)}°C`;
  } else {
    tempEl.textContent = "--°C";
  }

  updatedEl.textContent = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit"
  });

  updateSystemStatus(status);
}

function updateRealtimeHistory(newTemp) {
  if (!Number.isFinite(newTemp)) return;

  const now = new Date();
  const timeLabel = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit"
  });

  if (realtimeTempPoints.length >= MAX_POINTS) {
    realtimeTempPoints.shift();
  }

  realtimeTempPoints.push({
    time: timeLabel,
    temp: Number(newTemp)
  });
}

function listenFirebaseTemperature() {
  const sensorRef = ref(db, "sensor/dht22");

  onValue(
    sensorRef,
    (snapshot) => {
      const data = snapshot.val();

      if (!data) {
        updateSystemStatus("offline");
        return;
      }

      updateMainTemperatureCard(data);
    },
    (error) => {
      console.error("Gagal membaca Firebase:", error);
      updateSystemStatus("offline");
    }
  );
}

// =========================
// NOTIFICATIONS
// =========================
function getUnreadCount() {
  return notifications.filter((item) => item.unread).length;
}

function getLevelBadgeClass(level) {
  if (level === "high") {
    return "border border-[#ff8a80] bg-[#fdeaea] text-[#e53935]";
  }
  if (level === "medium") {
    return "border border-[#ffb74d] bg-[#fff1e0] text-[#ef6c00]";
  }
  return "border border-[#f4d03f] bg-[#fff9db] text-[#c49000]";
}

function renderNotifications() {
  const notifList = document.getElementById("notifList");
  const notifBadge = document.getElementById("notifBadge");
  const notifCountPill = document.getElementById("notifCountPill");

  if (!notifList || !notifBadge || !notifCountPill) return;

  const unreadCount = getUnreadCount();

  notifBadge.textContent = unreadCount;
  notifCountPill.textContent = unreadCount;

  if (unreadCount === 0) {
    notifBadge.classList.add("hidden");
  } else {
    notifBadge.classList.remove("hidden");
  }

  let html = "";

  notifications.forEach((item) => {
    const unreadDot = item.unread
      ? `<span class="absolute right-5 top-6 h-3 w-3 rounded-full bg-[#4caf50]"></span>`
      : "";

    html += `
      <div class="relative border-b border-[#d9e5d7] px-5 py-2">
        ${unreadDot}
        <div class="flex gap-4 pr-10">
          <div class="pt-1">
            <i data-lucide="${item.icon}" style="color:${item.iconColor}" class="h-6 w-6"></i>
          </div>

          <div class="min-w-0 flex-1">
            <div class="mb-1 text-[16px] font-semibold text-[#2e7d32]">${item.title}</div>
            <div class="mb-3 text-[15px] leading-relaxed text-[#2f6f33]">${item.message}</div>

            <div class="flex items-center justify-between gap-4">
              <div class="text-[14px] text-[#5dbb63]">${item.time}</div>
              <span class="rounded-full px-4 py-1 text-[14px] capitalize ${getLevelBadgeClass(item.level)}">
                ${item.level}
              </span>
            </div>
          </div>
        </div>
      </div>
    `;
  });

  notifList.innerHTML = html;

  if (window.lucide) window.lucide.createIcons();
}

function closeNotifPanel() {
  const panel = document.getElementById("notifPanel");
  if (!panel) return;
  panel.classList.add("hidden");
}

function toggleNotifPanel() {
  const panel = document.getElementById("notifPanel");
  if (!panel) return;
  panel.classList.toggle("hidden");
}

function markAllNotificationsRead() {
  notifications = notifications.map((item) => ({
    ...item,
    unread: false
  }));
  renderNotifications();
}

// =========================
// CHART
// =========================
function renderChart() {
  const chartSvgEl = document.getElementById("chart-svg");
  if (!chartSvgEl) return;

  if (realtimeTempPoints.length === 0) {
    chartSvgEl.innerHTML = "";
    return;
  }

  const labels = realtimeTempPoints.map((item) => item.time);
  const temps = realtimeTempPoints.map((item) => Number(item.temp));

  const minTemp = Math.min(...temps, 20);
  const maxTemp = Math.max(...temps, 32);

  const yVals = [];
  const steps = 4;

  for (let i = 0; i <= steps; i++) {
    const value = minTemp + ((maxTemp - minTemp) / steps) * i;
    yVals.push(Number(value.toFixed(1)));
  }

  const leftX = 65;
  const rightX = 566;
  const chartTop = 5;
  const chartBottom = 165;
  const chartHeight = chartBottom - chartTop;
  const stepX = temps.length > 1 ? (rightX - leftX) / (temps.length - 1) : 0;

  function mapY(temp) {
    if (maxTemp === minTemp) return chartBottom - chartHeight / 2;
    return chartBottom - ((temp - minTemp) / (maxTemp - minTemp)) * chartHeight;
  }

  const dataPoints = temps.map((temp, i) => ({
    temp,
    x: temps.length === 1 ? (leftX + rightX) / 2 : leftX + stepX * i,
    y: mapY(temp)
  }));

  let svgHTML = "";

  yVals.forEach((v) => {
    const y = mapY(v);
    svgHTML += `<line x1="${leftX}" y1="${y}" x2="${rightX}" y2="${y}" stroke="#DDE7DB" stroke-dasharray="4 4" />`;
    svgHTML += `<text x="55" y="${y + 5}" fill="#58B95D" font-size="11px" font-weight="500" text-anchor="end">${v}</text>`;
  });

  dataPoints.forEach((p, i) => {
    svgHTML += `<line x1="${p.x}" y1="${chartTop}" x2="${p.x}" y2="${chartBottom}" stroke="#E2E7E1" stroke-dasharray="4 4" />`;
    svgHTML += `<text x="${p.x}" y="185" fill="#58B95D" font-size="11px" font-weight="500" text-anchor="middle">${labels[i]}</text>`;
  });

  svgHTML += `<line x1="${leftX}" y1="${chartTop}" x2="${leftX}" y2="${chartBottom}" stroke="#7BC67E" stroke-width="1.2" />`;
  svgHTML += `<line x1="${leftX}" y1="${chartBottom}" x2="${rightX}" y2="${chartBottom}" stroke="#7BC67E" stroke-width="1.2" />`;
  svgHTML += `<line id="hover-line" y1="${chartTop}" y2="${chartBottom}" stroke="#CFCFCF" stroke-width="1.2" style="display:none;" class="pointer-events-none" />`;

  const pathD = dataPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  svgHTML += `<path fill="none" stroke="#48A84D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="${pathD}" class="pointer-events-none" />`;

  dataPoints.forEach((p, i) => {
    svgHTML += `<circle id="dot-${i}" cx="${p.x}" cy="${p.y}" r="5" fill="#48A84D" stroke="#48A84D" stroke-width="2" style="transition: all 0.2s;" class="pointer-events-none" />`;
  });

  svgHTML += `
    <g id="svg-tooltip" style="display:none; pointer-events:none;">
      <rect id="tt-bg" width="108" height="76" rx="10" fill="#F6F7F4" stroke="#A7CFA6" stroke-width="1.2" />
      <text id="tt-time-txt" font-family="sans-serif" fill="#1F7A35" font-size="13px" font-weight="500"></text>
      <text id="tt-temp-label" font-family="sans-serif" fill="#5FB964" font-size="12px">temp :</text>
      <text id="tt-temp-value" font-family="sans-serif" fill="#48A84D" font-size="13px" font-weight="500"></text>
    </g>
  `;

  dataPoints.forEach((p, i) => {
    const width = temps.length === 1 ? rightX - leftX : (i === 0 || i === dataPoints.length - 1 ? 40 : stepX);
    const x = temps.length === 1 ? leftX : (i === 0 ? leftX : p.x - stepX / 2);

    svgHTML += `<rect
      x="${x}"
      y="${chartTop}"
      width="${width}"
      height="${chartBottom - chartTop}"
      fill="transparent"
      class="cursor-pointer hover-zone"
      data-index="${i}"
      data-x="${p.x}"
      data-y="${p.y}"
      data-time="${labels[i]}"
      data-temp="${p.temp}"
    />`;
  });

  chartSvgEl.setAttribute("viewBox", "0 0 571 200");
  chartSvgEl.innerHTML = svgHTML;

  document.querySelectorAll(".hover-zone").forEach((zone) => {
    zone.addEventListener("mouseenter", (e) => {
      const i = e.target.getAttribute("data-index");
      const x = parseFloat(e.target.getAttribute("data-x"));
      const y = parseFloat(e.target.getAttribute("data-y"));
      const time = e.target.getAttribute("data-time");
      const temp = e.target.getAttribute("data-temp");
      showTooltip(i, x, y, time, temp);
    });

    zone.addEventListener("mouseleave", (e) => {
      const i = e.target.getAttribute("data-index");
      hideTooltip(i);
    });
  });

  const lastIndex = dataPoints.length - 1;
  showTooltip(lastIndex, dataPoints[lastIndex].x, dataPoints[lastIndex].y, labels[lastIndex], dataPoints[lastIndex].temp);
}

function showTooltip(index, x, y, time, temp) {
  const hoverLine = document.getElementById("hover-line");
  const tooltip = document.getElementById("svg-tooltip");

  if (!hoverLine || !tooltip) return;

  hoverLine.setAttribute("x1", x);
  hoverLine.setAttribute("x2", x);
  hoverLine.style.display = "block";

  document.querySelectorAll("[id^='dot-']").forEach((dot) => {
    dot.setAttribute("r", "5");
  });

  const activeDot = document.getElementById(`dot-${index}`);
  if (activeDot) activeDot.setAttribute("r", "6.5");

  tooltip.style.display = "block";

  let ttX = x + 12;
  if (Number(index) >= 4) ttX = x - 118;

  let ttY = y - 78;
  if (ttY < 8) ttY = 8;

  document.getElementById("tt-bg").setAttribute("x", ttX);
  document.getElementById("tt-bg").setAttribute("y", ttY);

  const timeTxt = document.getElementById("tt-time-txt");
  timeTxt.setAttribute("x", ttX + 14);
  timeTxt.setAttribute("y", ttY + 24);
  timeTxt.textContent = time;

  const tempLabel = document.getElementById("tt-temp-label");
  tempLabel.setAttribute("x", ttX + 14);
  tempLabel.setAttribute("y", ttY + 50);

  const tempValue = document.getElementById("tt-temp-value");
  tempValue.setAttribute("x", ttX + 58);
  tempValue.setAttribute("y", ttY + 50);
  tempValue.textContent = `${temp}°`;
}

function hideTooltip(index) {
  const hoverLine = document.getElementById("hover-line");
  const tooltip = document.getElementById("svg-tooltip");

  if (hoverLine) hoverLine.style.display = "none";
  if (tooltip) tooltip.style.display = "none";

  const dot = document.getElementById(`dot-${index}`);
  if (dot) dot.setAttribute("r", "5");
}

// =========================
// CAMERA
// =========================
let camIndex = 0;

async function loadCameraStatic() {
  try {
    // Sesuaikan dengan struktur GCP Anda. Jika file langsung ada di bucket (tidak di dalam folder), gunakan 'cctv_terbaru.jpg'
    const latestRef = storageRef(storage, 'cctv_terbaru.jpg'); 
    
    // Tarik URL dari Storage
    const url = await getDownloadURL(latestRef);
    
    // Tambahkan timestamp anti-cache agar browser mengambil gambar terbaru
    const urlAntiCache = url + "&t=" + new Date().getTime();
    
    // Timpa data pada Kamera 1
    cameraShots[0].image = urlAntiCache;
    
    // Format waktu saat ini untuk ditampilkan
    const now = new Date();
    cameraShots[0].time = now.toLocaleDateString("id-ID", { month: "short", day: "numeric", year: "numeric" }) + 
                          " - " + 
                          now.toLocaleTimeString("id-ID", { hour: '2-digit', minute:'2-digit' });

    // Jika user sedang di slide Kamera 1, langsung refresh tampilannya
    if (camIndex === 0) {
      renderCam();
    }
  } catch (error) {
    console.error("Gagal menarik cctv_terbaru:", error);
  }
}

function renderCam() {
  document.getElementById("cam-title").innerText = cameraShots[camIndex].title;
  document.getElementById("cam-img").src = cameraShots[camIndex].image;
  document.getElementById("cam-time").innerText = cameraShots[camIndex].time;
}

function nextCamera() {
  camIndex = (camIndex + 1) % cameraShots.length;
  renderCam();
}

function prevCamera() {
  camIndex = (camIndex - 1 + cameraShots.length) % cameraShots.length;
  renderCam();
}

// =========================
// MODAL
// =========================
function openModal(type) {
  document.getElementById("modal-overlay").classList.remove("hidden");

  if (type === "camera") {
    document.getElementById("modal-camera").classList.remove("hidden");
    document.getElementById("modal-disease").classList.add("hidden");

    let html = "";
    cameraShots.forEach((item) => {
      html += `
        <div class="rounded-[16px] border border-[#e2ece0] bg-[#f1f8e9] overflow-hidden">
          <img src="${item.image}" class="h-40 w-full object-cover" alt="${item.title}">
          <div class="p-4">
            <div class="font-semibold text-[#2e7d32] mb-1">${item.title}</div>
            <div class="text-[13px] text-[#66bb6a]">${item.time}</div>
          </div>
        </div>
      `;
    });
    document.getElementById("cam-history-grid").innerHTML = html;
  } else {
    document.getElementById("modal-disease").classList.remove("hidden");
    document.getElementById("modal-camera").classList.add("hidden");

    let html = "";
    diseaseItems.forEach((item) => {
      html += `
        <div class="rounded-[16px] border border-[#ffe0b2] bg-white overflow-hidden shadow-sm">
          <img src="${item.image}" class="h-40 w-full object-cover" alt="${item.title}">
          <div class="p-4">
            <div class="font-bold text-[#e65100] mb-2">${item.title}</div>
            <div class="text-[13px] text-[#fb8c00] mb-1">${item.time}</div>
            <div class="text-[13px] text-[#757575]">${item.garden}</div>
          </div>
        </div>
      `;
    });
    document.getElementById("disease-history-grid").innerHTML = html;
  }

  if (window.lucide) window.lucide.createIcons();
}

function closeModal() {
  document.getElementById("modal-overlay").classList.add("hidden");
  document.getElementById("modal-camera").classList.add("hidden");
  document.getElementById("modal-disease").classList.add("hidden");
}

// =========================
// DISEASE ALERT
// =========================
function renderDiseaseAlert() {
  const section = document.getElementById("diseaseAlertSection");
  if (!section) return;

  document.getElementById("disease-title").textContent = activeDiseaseAlert.title;
  document.getElementById("disease-time").textContent = activeDiseaseAlert.time;
  document.getElementById("disease-description").textContent = activeDiseaseAlert.description;
  document.getElementById("disease-solution").textContent = activeDiseaseAlert.solution;
  document.getElementById("disease-preview-img").src = activeDiseaseAlert.image;
  document.getElementById("disease-confidence-text").textContent = `${activeDiseaseAlert.confidence}%`;
  document.getElementById("disease-confidence-bar").style.width = `${activeDiseaseAlert.confidence}%`;

  const handledBtn = document.getElementById("markHandledBtn");

  if (activeDiseaseAlert.handled) {
    handledBtn.textContent = "Handled";
    handledBtn.className =
      "flex items-center gap-2 rounded-[16px] bg-[#81c784] px-8 py-4 text-[15px] font-semibold text-white shadow-md cursor-default";
  } else {
    handledBtn.innerHTML = `
      <i data-lucide="check-circle" class="h-5 w-5"></i>
      Mark as Handled
    `;
    handledBtn.className =
      "flex items-center gap-2 rounded-[16px] bg-[#4caf50] px-8 py-4 text-[15px] font-semibold text-white shadow-md hover:bg-[#43a047] transition";
  }

  if (window.lucide) window.lucide.createIcons();
}

function markDiseaseHandled() {
  activeDiseaseAlert.handled = true;
  renderDiseaseAlert();
}

function hideDiseaseAlert() {
  const section = document.getElementById("diseaseAlertSection");
  if (section) {
    section.classList.add("hidden");
  }
}

// =========================
// SYSTEM STATUS
// =========================
function updateSystemStatus(status) {
  const textEl = document.getElementById("systemStatusText");
  const dotEl = document.getElementById("systemStatusDot");

  if (!textEl || !dotEl) return;

  if (status === "online") {
    textEl.className = "flex items-center gap-1.5 font-medium text-[#4caf50]";
    dotEl.className = "h-2.5 w-2.5 rounded-full bg-[#4caf50]";
    textEl.lastChild.textContent = " Online";
  } else {
    textEl.className = "flex items-center gap-1.5 font-medium text-[#f44336]";
    dotEl.className = "h-2.5 w-2.5 rounded-full bg-[#f44336]";
    textEl.lastChild.textContent = " Offline";
  }
}

// =========================
// INIT
// =========================
document.addEventListener("DOMContentLoaded", () => {
  renderCam();
  renderNotifications();
  renderDiseaseAlert();
  renderChart();
  listenFirebaseTemperature();
  loadCameraStatic(); // Panggil saat web pertama kali dimuat
  setInterval(loadCameraStatic, 60000); // Lakukan pengecekan setiap 60 detik (60000ms)

  setTimeout(() => {
    if (Number.isFinite(currentTemperature)) {
      updateRealtimeHistory(currentTemperature);
      renderChart();
    }
  }, 1500);

  setInterval(() => {
    if (Number.isFinite(currentTemperature)) {
      updateRealtimeHistory(currentTemperature);
      renderChart();
    }
  }, 6000);

  document.getElementById("nextCamBtn").addEventListener("click", nextCamera);
  document.getElementById("prevCamBtn").addEventListener("click", prevCamera);

  document.getElementById("openCameraModal").addEventListener("click", () => openModal("camera"));
  document.getElementById("openDiseaseModal").addEventListener("click", () => openModal("disease"));

  document.getElementById("closeModal").addEventListener("click", closeModal);
  document.getElementById("closeDiseaseModal").addEventListener("click", closeModal);

  document.getElementById("markHandledBtn").addEventListener("click", markDiseaseHandled);
  document.getElementById("closeDiseaseBtn").addEventListener("click", hideDiseaseAlert);
  document.getElementById("closeDiseaseAlertBtn").addEventListener("click", hideDiseaseAlert);

  document.getElementById("modal-overlay").addEventListener("click", (e) => {
    if (e.target.id === "modal-overlay") closeModal();
  });

  document.getElementById("notifBellBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleNotifPanel();
  });

  document.getElementById("closeNotifPanel").addEventListener("click", closeNotifPanel);
  document.getElementById("markAllReadBtn").addEventListener("click", markAllNotificationsRead);

  document.getElementById("notifPanel").addEventListener("click", (e) => {
    e.stopPropagation();
  });

  document.addEventListener("click", closeNotifPanel);

  if (window.lucide) window.lucide.createIcons();
});
