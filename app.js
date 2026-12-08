/* ==========================================================================
   PACEFORGE — Polarized Running Coach Engine (80/20 + Individualized Zones)
   ========================================================================== */

const STORAGE_KEY = 'paceforge_polarized_v1';

// Data awal (Demo) agar aplikasi langsung siap diuji begitu di-deploy ke GitHub Pages
const DEFAULT_DATA = {
  coachPin: '1234',
  athletes: [
    {
      id: 'ath_1',
      name: 'Raka Pratama',
      event: '5K Road',
      pb5kSec: 1120, // 18:40
      weeklyTargetKm: 55,
      injuryNote: 'Sehat, target sub-18:00 dalam 12 minggu'
    },
    {
      id: 'ath_2',
      name: 'Nadia Putri',
      event: '1500m',
      pb5kSec: 1290, // 21:30
      weeklyTargetKm: 40,
      injuryNote: 'Fokus kapasitas VO2max & efisiensi langkah'
    }
  ],
  workouts: [
    {
      id: 'wrk_1',
      athleteId: 'ath_1',
      date: '2026-12-09',
      title: 'Easy Aerobic Base Run',
      zone: 'Z1',
      focus: 'Aerobic Base & Efisiensi Kapiler (Z1)',
      warmupKm: 0,
      reps: 1,
      workDistM: 10000,
      workSecOverride: 0,
      restSec: 0,
      restType: 'static',
      cooldownKm: 0,
      targetRpe: 3,
      notes: 'Jaga detak jantung rendah dan percakapan tetap nyaman.',
      completed: true,
      actualKm: 10.0,
      actualMin: 47,
      actualRpe: 3,
      readiness: 5,
      athleteNote: 'Kaki terasa sangat ringan dan napas stabil.'
    },
    {
      id: 'wrk_2',
      athleteId: 'ath_1',
      date: '2026-12-10',
      title: '5 x 1000m VO2max Track Interval',
      zone: 'Z3',
      focus: 'VO2max & Kapasitas Pompa Jantung (Z3)',
      warmupKm: 2,
      reps: 5,
      workDistM: 1000,
      workSecOverride: 0,
      restSec: 120,
      restType: 'jog',
      cooldownKm: 1.5,
      targetRpe: 8.5,
      notes: 'Jaga konsistensi tiap 1000m, jangan terlalu cepat di repetisi pertama.',
      completed: false,
      actualKm: null,
      actualMin: null,
      actualRpe: null,
      readiness: null,
      athleteNote: ''
    },
    {
      id: 'wrk_3',
      athleteId: 'ath_1',
      date: '2026-12-12',
      title: 'Long Aerobic Endurance Run',
      zone: 'Z1',
      focus: 'Aerobic Base & Efisiensi Kapiler (Z1)',
      warmupKm: 0,
      reps: 1,
      workDistM: 14000,
      workSecOverride: 0,
      restSec: 0,
      restType: 'static',
      cooldownKm: 0,
      targetRpe: 3.5,
      notes: 'Fokus durasi di Zona 1 tanpa lonjakan pace di akhir.',
      completed: false,
      actualKm: null,
      actualMin: null,
      actualRpe: null,
      readiness: null,
      athleteNote: ''
    },
    {
      id: 'wrk_4',
      athleteId: 'ath_2',
      date: '2026-12-10',
      title: '6 x 400m Race Pace 1500m',
      zone: 'Z3',
      focus: 'Race Pace Specific & Toleransi Glikolitik (Z3)',
      warmupKm: 2,
      reps: 6,
      workDistM: 400,
      workSecOverride: 0,
      restSec: 90,
      restType: 'static',
      cooldownKm: 1.5,
      targetRpe: 8.5,
      notes: 'Fokus postur tegak dan dorongan engkel saat 100m terakhir.',
      completed: false,
      actualKm: null,
      actualMin: null,
      actualRpe: null,
      readiness: null,
      athleteNote: ''
    }
  ]
};

let appState = loadState();
let currentAthleteId = null;

/* ================= STATE & TIME HELPERS ================= */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
      return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
    return JSON.parse(raw);
  } catch (e) {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

function parseTimeToSec(mmss) {
  const parts = String(mmss).trim().split(':');
  if (parts.length !== 2) return 1200;
  const m = parseInt(parts[0], 10) || 0;
  const s = parseInt(parts[1], 10) || 0;
  return m * 60 + s;
}

function formatSecToMmSs(totalSec) {
  const sec = Math.max(0, Math.round(totalSec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/* ================= SPORTS SCIENCE CALCULATORS ================= */
// 1. Menghitung Zona Pace Individual (Model Terpolarisasi 3-Zona) dari PB 5K Atlet
function calculateAthleteZones(pb5kSec) {
  const base5kPace = pb5kSec / 5; // detik per km

  return {
    Z1: {
      name: 'Zone 1 (Low / Easy)',
      minPaceSec: Math.round(base5kPace * 1.22),
      maxPaceSec: Math.round(base5kPace * 1.38),
      targetPaceSec: Math.round(base5kPace * 1.28),
      desc: 'Di bawah LT1 · Aerobik dasar & pemulihan'
    },
    Z2: {
      name: 'Zone 2 (Moderate / Threshold)',
      minPaceSec: Math.round(base5kPace * 1.05),
      maxPaceSec: Math.round(base5kPace * 1.14),
      targetPaceSec: Math.round(base5kPace * 1.09),
      desc: 'Antara LT1–LT2 · Ambang laktat (dibatasi <5%)'
    },
    Z3: {
      name: 'Zone 3 (High / VO2max & Speed)',
      minPaceSec: Math.round(base5kPace * 0.90),
      maxPaceSec: Math.round(base5kPace * 1.01),
      targetPaceSec: Math.round(base5kPace * 0.96),
      desc: 'Di atas LT2 / Critical Speed · Kapasitas puncak'
    }
  };
}

// 2. Menghitung Metrik Lengkap per Sesi Latihan (Recovery Ratio, Mileage, Training Load)
function computeWorkoutMetrics(w, athlete) {
  const zones = calculateAthleteZones(athlete ? athlete.pb5kSec : 1200);
  const zoneInfo = zones[w.zone] || zones.Z1;
  const targetPaceSec = zoneInfo.targetPaceSec;

  // Durasi kerja per repetisi (detik)
  const autoWorkSec = (w.workDistM / 1000) * targetPaceSec;
  const workSec = w.workSecOverride > 0 ? Number(w.workSecOverride) : Math.round(autoWorkSec);
  const restSec = Number(w.restSec) || 0;
  const reps = Math.max(1, Number(w.reps) || 1);

  // Recovery Ratio (Work : Rest)
  let ratioText = 'Continuous (Tanpa Jeda)';
  let recoveryCategory = 'Endurance Berkelanjutan';
  let numericRestToWork = null;

  if (reps > 1 && restSec > 0 && workSec > 0) {
    const restPerWork = restSec / workSec;
    numericRestToWork = restPerWork;
    ratioText = `1 : ${restPerWork.toFixed(2)}`;

    if (restPerWork >= 2.0) {
      recoveryCategory = 'Pemulihan Penuh ATP-PCr (Speed / Neuromuskular)';
    } else if (restPerWork >= 0.7) {
      recoveryCategory = 'Pemulihan Parsial Optimal (Adaptasi VO2max)';
    } else {
      recoveryCategory = 'Pemulihan Singkat (Kepadatan Aerobik & Klirens Laktat)';
    }
  }

  // Perhitungan Mileage (km)
  const warmupKm = Number(w.warmupKm) || 0;
  const cooldownKm = Number(w.cooldownKm) || 0;
  const mainDistKm = (reps * (Number(w.workDistM) || 0)) / 1000;
  // Jika istirahat berupa jogging ringan (~pace 6:30/km -> ~2.56 m/detik), tambahkan ke mileage
  const jogRestKm = (w.restType === 'jog' && reps > 1 && restSec > 0)
    ? ((reps - 1) * restSec * 2.5) / 1000
    : 0;

  const plannedMileageKm = +(warmupKm + mainDistKm + jogRestKm + cooldownKm).toFixed(2);
  const effectiveMileageKm = w.completed && w.actualKm ? Number(w.actualKm) : plannedMileageKm;

  // Estimasi Durasi Total (menit)
  const warmupMin = (warmupKm * zones.Z1.targetPaceSec) / 60;
  const cooldownMin = (cooldownKm * zones.Z1.targetPaceSec) / 60;
  const mainWorkMin = (reps * workSec) / 60;
  const totalRestMin = reps > 1 ? ((reps - 1) * restSec) / 60 : 0;
  const plannedDurationMin = Math.max(5, Math.round(warmupMin + mainWorkMin + totalRestMin + cooldownMin));

  const effectiveDurationMin = w.completed && w.actualMin ? Number(w.actualMin) : plannedDurationMin;
  const effectiveRpe = w.completed && w.actualRpe ? Number(w.actualRpe) : Number(w.targetRpe);
  const trainingLoad = Math.round(effectiveDurationMin * effectiveRpe);

  return {
    targetPaceStr: `${formatSecToMmSs(zoneInfo.minPaceSec)} – ${formatSecToMmSs(zoneInfo.maxPaceSec)} /km`,
    singleTargetPace: `${formatSecToMmSs(targetPaceSec)} /km`,
    workSec,
    restSec,
    ratioText,
    recoveryCategory,
    numericRestToWork,
    plannedMileageKm,
    effectiveMileageKm,
    plannedDurationMin,
    effectiveDurationMin,
    trainingLoad
  };
}

/* ================= LOGIN & NAVIGATION ================= */
function initLoginScreen() {
  const select = document.getElementById('athleteSelectLogin');
  select.innerHTML = appState.athletes
    .map(a => `<option value="${a.id}">${a.name} (${a.event} — PB 5K: ${formatSecToMmSs(a.pb5kSec)})</option>`)
    .join('');
}

document.getElementById('btnLoginCoach').addEventListener('click', () => {
  const pin = document.getElementById('coachPinInput').value.trim();
  if (pin !== appState.coachPin) {
    alert('PIN Coach salah. Gunakan PIN default: 1234');
    return;
  }
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('coachApp').classList.remove('hidden');
  renderCoachDashboard();
});

document.getElementById('btnLoginAthlete').addEventListener('click', () => {
  const selectedId = document.getElementById('athleteSelectLogin').value;
  if (!selectedId) return;
  currentAthleteId = selectedId;
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('athleteApp').classList.remove('hidden');
  renderAthleteDashboard();
});

document.getElementById('btnLogoutCoach').addEventListener('click', () => {
  document.getElementById('coachApp').classList.add('hidden');
  document.getElementById('loginScreen').classList.remove('hidden');
  initLoginScreen();
});

document.getElementById('btnLogoutAthlete').addEventListener('click', () => {
  currentAthleteId = null;
  document.getElementById('athleteApp').classList.add('hidden');
  document.getElementById('loginScreen').classList.remove('hidden');
  initLoginScreen();
});

document.getElementById('btnResetDemo').addEventListener('click', () => {
  if (confirm('Kembalikan seluruh data ke contoh awal?')) {
    localStorage.removeItem(STORAGE_KEY);
    appState = loadState();
    initLoginScreen();
    alert('Data demo berhasil dipulihkan.');
  }
});

/* ================= COACH DASHBOARD RENDER ================= */
function renderCoachDashboard() {
  const filterSelect = document.getElementById('coachAthleteFilter');
  const prevVal = filterSelect.value || 'ALL';

  filterSelect.innerHTML = `<option value="ALL">Semua Atlet (${appState.athletes.length})</option>` +
    appState.athletes.map(a => `<option value="${a.id}">${a.name} — ${a.event}</option>`).join('');

  if ([...filterSelect.options].some(o => o.value === prevVal)) {
    filterSelect.value = prevVal;
  }

  const selectedFilter = filterSelect.value;
  const filteredWorkouts = selectedFilter === 'ALL'
    ? appState.workouts
    : appState.workouts.filter(w => w.athleteId === selectedFilter);

  // Hitung KPI & Distribusi Terpolarisasi
  let totalMileage = 0;
  let totalLoad = 0;
  let z1Km = 0, z2Km = 0, z3Km = 0;
  let ratios = [];
  let completedCount = 0;
  let readinessList = [];

  filteredWorkouts.forEach(w => {
    const ath = appState.athletes.find(a => a.id === w.athleteId);
    const m = computeWorkoutMetrics(w, ath);

    totalMileage += m.effectiveMileageKm;
    totalLoad += m.trainingLoad;

    if (w.zone === 'Z1') z1Km += m.effectiveMileageKm;
    else if (w.zone === 'Z2') z2Km += m.effectiveMileageKm;
    else if (w.zone === 'Z3') z3Km += m.effectiveMileageKm;

    if (m.numericRestToWork !== null) ratios.push(m.numericRestToWork);
    if (w.completed) {
      completedCount++;
      if (w.readiness) readinessList.push(Number(w.readiness));
    }
  });

  document.getElementById('kpiMileage').textContent = `${totalMileage.toFixed(1)} km`;
  document.getElementById('kpiLoad').textContent = `${totalLoad} AU`;

  if (ratios.length > 0) {
    const avgRatio = ratios.reduce((a, b) => a + b, 0) / ratios.length;
    document.getElementById('kpiRecoveryRatio').textContent = `1 : ${avgRatio.toFixed(2)}`;
  } else {
    document.getElementById('kpiRecoveryRatio').textContent = 'N/A';
  }

  document.getElementById('kpiCompletion').textContent = `${completedCount} / ${filteredWorkouts.length}`;
  const avgReady = readinessList.length
    ? (readinessList.reduce((a, b) => a + b, 0) / readinessList.length).toFixed(1) + ' / 5'
    : 'Belum ada check-in';
  document.getElementById('kpiReadiness').textContent = `Kesiapan rata-rata: ${avgReady}`;

  // Update Polarized 80/20 Bar
  updatePolarizedBar(z1Km, z2Km, z3Km, 'barZ1', 'barZ2', 'barZ3', 'polarizedStatusBadge');

  // Banner Profil & Zona Atlet Terpilih
  const banner = document.getElementById('athleteProfileBanner');
  if (selectedFilter === 'ALL') {
    banner.innerHTML = `
      <div class="panel-header" style="margin-bottom:0">
        <div>
          <h3>Ringkasan Seluruh Roster (${appState.athletes.length} Atlet Aktif)</h3>
          <p class="panel-desc">Pilih salah satu atlet pada filter di atas untuk melihat zona pace individual (Z1, Z2, Z3) hasil kalkulasi PB mereka.</p>
        </div>
      </div>
    `;
  } else {
    const ath = appState.athletes.find(a => a.id === selectedFilter);
    banner.innerHTML = renderAthleteZonesHTML(ath);
  }

  // Daftar Program Latihan
  const listEl = document.getElementById('coachWorkoutList');
  if (filteredWorkouts.length === 0) {
    listEl.innerHTML = `<p class="panel-desc">Belum ada sesi latihan untuk filter ini. Klik "+ Tambah Program Latihan" untuk membuat sesi baru.</p>`;
    return;
  }

  listEl.innerHTML = filteredWorkouts
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(w => {
      const ath = appState.athletes.find(a => a.id === w.athleteId);
      const m = computeWorkoutMetrics(w, ath);
      const structureStr = w.reps > 1
        ? `${w.reps} × ${w.workDistM}m @ ${m.singleTargetPace} (Rest ${w.restSec}d ${w.restType === 'jog' ? 'Jog' : 'Static'})`
        : `${(w.workDistM / 1000).toFixed(1)} km Continuous @ ${m.targetPaceStr}`;

      return `
        <div class="workout-item">
          <div class="w-top">
            <div>
              <div class="w-meta">
                <span class="zone-tag tag-${w.zone}">${w.zone}</span>
                <span class="focus-tag">Fokus: ${w.focus}</span>
                <span class="panel-desc">📅 ${w.date} · 🏃 <strong>${ath ? ath.name : 'Atlet'}</strong></span>
              </div>
              <div class="w-title">${w.title} — <span style="color:var(--primary);font-family:var(--font-mono);font-size:0.9rem;">${structureStr}</span></div>
            </div>
            <div class="w-actions">
              <button class="btn btn-secondary btn-sm" onclick="openEditWorkout('${w.id}')">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="deleteWorkout('${w.id}')">Hapus</button>
            </div>
          </div>

          <div class="w-metrics">
            <div class="w-metric">
              <span>RECOVERY RATIO</span>
              <strong>${m.ratioText}</strong>
            </div>
            <div class="w-metric">
              <span>MILEAGE SESI</span>
              <strong>${m.effectiveMileageKm} km ${w.completed ? '(Aktual)' : '(Target)'}</strong>
            </div>
            <div class="w-metric">
              <span>TRAINING LOAD</span>
              <strong>${m.trainingLoad} AU</strong>
            </div>
            <div class="w-metric">
              <span>STATUS</span>
              <strong style="color:${w.completed ? '#34d399' : '#fbbf24'}">${w.completed ? '✓ Selesai' : '⏳ Dijadwalkan'}</strong>
            </div>
          </div>

          ${w.notes ? `<div class="w-notes"><strong>Instruksi Coach:</strong> ${w.notes}</div>` : ''}
          ${w.completed ? `
            <div class="w-feedback">
              <strong>Laporan Atlet:</strong> Jarak ${w.actualKm} km · Durasi ${w.actualMin} mnt · RPE ${w.actualRpe}/10 · Kesiapan ${w.readiness}/5
              ${w.athleteNote ? `<br/><em>"${w.athleteNote}"</em>` : ''}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
}

function updatePolarizedBar(z1Km, z2Km, z3Km, id1, id2, id3, badgeId) {
  const total = z1Km + z2Km + z3Km;
  let p1 = 80, p2 = 5, p3 = 15;
  if (total > 0) {
    p1 = Math.round((z1Km / total) * 100);
    p2 = Math.round((z2Km / total) * 100);
    p3 = Math.max(0, 100 - p1 - p2);
  }

  const b1 = document.getElementById(id1);
  const b2 = document.getElementById(id2);
  const b3 = document.getElementById(id3);

  b1.style.width = `${Math.max(p1, 8)}%`;
  b1.textContent = `Z1: ${p1}%`;

  b2.style.width = `${Math.max(p2, 6)}%`;
  b2.textContent = `Z2: ${p2}%`;

  b3.style.width = `${Math.max(p3, 8)}%`;
  b3.textContent = `Z3: ${p3}%`;

  if (badgeId) {
    const badge = document.getElementById(badgeId);
    if (total === 0) {
      badge.textContent = 'BELUM ADA VOLUME';
      badge.className = 'status-pill status-warn';
    } else if (p2 > 15) {
      badge.textContent = 'PERINGATAN: ZONA ABU-ABU (Z2) TERLALU TINGGI';
      badge.className = 'status-pill status-warn';
    } else if (p3 > 25) {
      badge.textContent = 'PERINGATAN: INTENSITAS Z3 BERLEBIH (>25%)';
      badge.className = 'status-pill status-warn';
    } else {
      badge.textContent = 'TERPOLARISASI IDEAL (80/20)';
      badge.className = 'status-pill status-ok';
    }
  }
}

function renderAthleteZonesHTML(ath) {
  if (!ath) return '';
  const z = calculateAthleteZones(ath.pb5kSec);
  return `
    <div class="panel-header" style="margin-bottom:8px;">
      <div>
        <h3>${ath.name} — Spesialisasi ${ath.event} (PB 5K: ${formatSecToMmSs(ath.pb5kSec)})</h3>
        <p class="panel-desc">Target Mingguan: <strong>${ath.weeklyTargetKm} km</strong> · Catatan: ${ath.injuryNote || 'Kondisi prima'}</p>
      </div>
    </div>
    <div class="zones-grid">
      <div class="zone-box z1">
        <h4>${z.Z1.name}</h4>
        <div class="zone-pace">${formatSecToMmSs(z.Z1.minPaceSec)} – ${formatSecToMmSs(z.Z1.maxPaceSec)} /km</div>
        <small>${z.Z1.desc}</small>
      </div>
      <div class="zone-box z2">
        <h4>${z.Z2.name}</h4>
        <div class="zone-pace">${formatSecToMmSs(z.Z2.minPaceSec)} – ${formatSecToMmSs(z.Z2.maxPaceSec)} /km</div>
        <small>${z.Z2.desc}</small>
      </div>
      <div class="zone-box z3">
        <h4>${z.Z3.name}</h4>
        <div class="zone-pace">${formatSecToMmSs(z.Z3.minPaceSec)} – ${formatSecToMmSs(z.Z3.maxPaceSec)} /km</div>
        <small>${z.Z3.desc}</small>
      </div>
    </div>
  `;
}

document.getElementById('coachAthleteFilter').addEventListener('change', renderCoachDashboard);

/* ================= WORKOUT MODAL & LIVE PREVIEW (COACH) ================= */
const workoutModalInputs = [
  'wAthleteId', 'wZone', 'wWarmupKm', 'wReps', 'wWorkDistM',
  'wCooldownKm', 'wWorkSecOverride', 'wRestSec', 'wRestType', 'wTargetRpe'
];

workoutModalInputs.forEach(id => {
  document.getElementById(id).addEventListener('input', updateWorkoutLivePreview);
  document.getElementById(id).addEventListener('change', updateWorkoutLivePreview);
});

document.getElementById('wZone').addEventListener('change', (e) => {
  const z = e.target.value;
  const rpeInput = document.getElementById('wTargetRpe');
  if (z === 'Z1') rpeInput.value = '3';
  if (z === 'Z2') rpeInput.value = '6';
  if (z === 'Z3') rpeInput.value = '8.5';
  updateWorkoutLivePreview();
});

function updateWorkoutLivePreview() {
  const athId = document.getElementById('wAthleteId').value;
  const ath = appState.athletes.find(a => a.id === athId);

  const draftWorkout = {
    zone: document.getElementById('wZone').value,
    warmupKm: document.getElementById('wWarmupKm').value,
    reps: document.getElementById('wReps').value,
    workDistM: document.getElementById('wWorkDistM').value,
    cooldownKm: document.getElementById('wCooldownKm').value,
    workSecOverride: document.getElementById('wWorkSecOverride').value,
    restSec: document.getElementById('wRestSec').value,
    restType: document.getElementById('wRestType').value,
    targetRpe: document.getElementById('wTargetRpe').value,
    completed: false
  };

  const m = computeWorkoutMetrics(draftWorkout, ath);
  document.getElementById('prevTargetPace').textContent = `${m.singleTargetPace} (${m.targetPaceStr})`;
  document.getElementById('prevRecoveryRatio').textContent = m.ratioText;
  document.getElementById('prevRecoveryDesc').textContent = m.recoveryCategory;
  document.getElementById('prevMileage').textContent = `${m.plannedMileageKm} km`;
  document.getElementById('prevTrainingLoad').textContent = `${m.trainingLoad} AU (${m.plannedDurationMin} mnt)`;
}

document.getElementById('btnOpenWorkoutModal').addEventListener('click', () => {
  document.getElementById('workoutModalTitle').textContent = 'Tambah Program Latihan Terpolarisasi';
  document.getElementById('editWorkoutId').value = '';
  document.getElementById('workoutForm').reset();
  document.getElementById('wDate').value = new Date().toISOString().split('T')[0];

  const athSelect = document.getElementById('wAthleteId');
  athSelect.innerHTML = appState.athletes.map(a => `<option value="${a.id}">${a.name} (PB 5K: ${formatSecToMmSs(a.pb5kSec)})</option>`).join('');

  const currentFilter = document.getElementById('coachAthleteFilter').value;
  if (currentFilter !== 'ALL') athSelect.value = currentFilter;

  updateWorkoutLivePreview();
  document.getElementById('workoutModal').classList.remove('hidden');
});

window.openEditWorkout = function(workoutId) {
  const w = appState.workouts.find(item => item.id === workoutId);
  if (!w) return;

  document.getElementById('workoutModalTitle').textContent = 'Edit Program Latihan';
  document.getElementById('editWorkoutId').value = w.id;

  const athSelect = document.getElementById('wAthleteId');
  athSelect.innerHTML = appState.athletes.map(a => `<option value="${a.id}">${a.name} (PB 5K: ${formatSecToMmSs(a.pb5kSec)})</option>`).join('');
  athSelect.value = w.athleteId;

  document.getElementById('wDate').value = w.date;
  document.getElementById('wTitle').value = w.title;
  document.getElementById('wZone').value = w.zone;
  document.getElementById('wFocus').value = w.focus;
  document.getElementById('wWarmupKm').value = w.warmupKm;
  document.getElementById('wReps').value = w.reps;
  document.getElementById('wWorkDistM').value = w.workDistM;
  document.getElementById('wCooldownKm').value = w.cooldownKm;
  document.getElementById('wWorkSecOverride').value = w.workSecOverride;
  document.getElementById('wRestSec').value = w.restSec;
  document.getElementById('wRestType').value = w.restType;
  document.getElementById('wTargetRpe').value = w.targetRpe;
  document.getElementById('wNotes').value = w.notes || '';

  updateWorkoutLivePreview();
  document.getElementById('workoutModal').classList.remove('hidden');
};

window.deleteWorkout = function(workoutId) {
  if (!confirm('Hapus sesi latihan ini?')) return;
  appState.workouts = appState.workouts.filter(w => w.id !== workoutId);
  saveState();
  renderCoachDashboard();
};

document.getElementById('workoutForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const editId = document.getElementById('editWorkoutId').value;

  const payload = {
    id: editId || 'wrk_' + Date.now(),
    athleteId: document.getElementById('wAthleteId').value,
    date: document.getElementById('wDate').value,
    title: document.getElementById('wTitle').value.trim(),
    zone: document.getElementById('wZone').value,
    focus: document.getElementById('wFocus').value,
    warmupKm: parseFloat(document.getElementById('wWarmupKm').value) || 0,
    reps: parseInt(document.getElementById('wReps').value, 10) || 1,
    workDistM: parseInt(document.getElementById('wWorkDistM').value, 10) || 1000,
    cooldownKm: parseFloat(document.getElementById('wCooldownKm').value) || 0,
    workSecOverride: parseInt(document.getElementById('wWorkSecOverride').value, 10) || 0,
    restSec: parseInt(document.getElementById('wRestSec').value, 10) || 0,
    restType: document.getElementById('wRestType').value,
    targetRpe: parseFloat(document.getElementById('wTargetRpe').value) || 5,
    notes: document.getElementById('wNotes').value.trim()
  };

  if (editId) {
    const idx = appState.workouts.findIndex(w => w.id === editId);
    if (idx !== -1) {
      appState.workouts[idx] = { ...appState.workouts[idx], ...payload };
    }
  } else {
    appState.workouts.push({
      ...payload,
      completed: false,
      actualKm: null,
      actualMin: null,
      actualRpe: null,
      readiness: null,
      athleteNote: ''
    });
  }

  saveState();
  document.getElementById('workoutModal').classList.add('hidden');
  renderCoachDashboard();
});

/* ================= ATHLETE MANAGEMENT MODAL (COACH) ================= */
document.getElementById('btnOpenAthleteModal').addEventListener('click', () => {
  populateManageAthleteDropdown();
  resetAthleteForm();
  document.getElementById('athleteModal').classList.remove('hidden');
});

function populateManageAthleteDropdown() {
  const sel = document.getElementById('manageAthleteSelect');
  sel.innerHTML = `<option value="NEW">+ Tambah Atlet Baru</option>` +
    appState.athletes.map(a => `<option value="${a.id}">Edit: ${a.name} (${a.event})</option>`).join('');
}

function resetAthleteForm() {
  document.getElementById('editAthleteId').value = '';
  document.getElementById('athleteForm').reset();
  document.getElementById('btnDeleteAthlete').classList.add('hidden');
}

document.getElementById('manageAthleteSelect').addEventListener('change', (e) => {
  const val = e.target.value;
  if (val === 'NEW') {
    resetAthleteForm();
    return;
  }
  const ath = appState.athletes.find(a => a.id === val);
  if (!ath) return;
  document.getElementById('editAthleteId').value = ath.id;
  document.getElementById('aName').value = ath.name;
  document.getElementById('aEvent').value = ath.event;
  document.getElementById('aPb5k').value = formatSecToMmSs(ath.pb5kSec);
  document.getElementById('aWeeklyTarget').value = ath.weeklyTargetKm;
  document.getElementById('aInjuryNote').value = ath.injuryNote || '';
  document.getElementById('btnDeleteAthlete').classList.remove('hidden');
});

document.getElementById('athleteForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const editId = document.getElementById('editAthleteId').value;
  const athData = {
    id: editId || 'ath_' + Date.now(),
    name: document.getElementById('aName').value.trim(),
    event: document.getElementById('aEvent').value,
    pb5kSec: parseTimeToSec(document.getElementById('aPb5k').value),
    weeklyTargetKm: parseFloat(document.getElementById('aWeeklyTarget').value) || 40,
    injuryNote: document.getElementById('aInjuryNote').value.trim()
  };

  if (editId) {
    const idx = appState.athletes.findIndex(a => a.id === editId);
    if (idx !== -1) appState.athletes[idx] = athData;
  } else {
    appState.athletes.push(athData);
  }

  saveState();
  document.getElementById('athleteModal').classList.add('hidden');
  renderCoachDashboard();
});

document.getElementById('btnDeleteAthlete').addEventListener('click', () => {
  const id = document.getElementById('editAthleteId').value;
  if (!id) return;
  if (appState.athletes.length <= 1) {
    alert('Minimal harus ada 1 profil atlet di sistem.');
    return;
  }
  if (!confirm('Hapus atlet ini beserta seluruh jadwal latihannya?')) return;
  appState.athletes = appState.athletes.filter(a => a.id !== id);
  appState.workouts = appState.workouts.filter(w => w.athleteId !== id);
  saveState();
  document.getElementById('athleteModal').classList.add('hidden');
  renderCoachDashboard();
});

/* ================= ATHLETE PORTAL RENDER & CHECK-IN ================= */
function renderAthleteDashboard() {
  const ath = appState.athletes.find(a => a.id === currentAthleteId);
  if (!ath) return;

  document.getElementById('athleteHeaderName').textContent = ath.name;
  document.getElementById('athletePersonalZones').innerHTML = renderAthleteZonesHTML(ath);

  const myWorkouts = appState.workouts.filter(w => w.athleteId === ath.id);
  let mileage = 0, load = 0, z1 = 0, z2 = 0, z3 = 0, done = 0;

  myWorkouts.forEach(w => {
    const m = computeWorkoutMetrics(w, ath);
    mileage += m.effectiveMileageKm;
    load += m.trainingLoad;
    if (w.zone === 'Z1') z1 += m.effectiveMileageKm;
    if (w.zone === 'Z2') z2 += m.effectiveMileageKm;
    if (w.zone === 'Z3') z3 += m.effectiveMileageKm;
    if (w.completed) done++;
  });

  const tot = z1 + z2 + z3;
  const p1 = tot ? Math.round((z1 / tot) * 100) : 80;
  const p2 = tot ? Math.round((z2 / tot) * 100) : 5;
  const p3 = tot ? Math.max(0, 100 - p1 - p2) : 15;

  document.getElementById('athKpiMileage').textContent = `${mileage.toFixed(1)} km`;
  document.getElementById('athKpiLoad').textContent = `${load} AU`;
  document.getElementById('athKpiPolarized').textContent = `${p1} / ${p2} / ${p3}%`;
  document.getElementById('athKpiCompliance').textContent = myWorkouts.length
    ? `${Math.round((done / myWorkouts.length) * 100)}% (${done}/${myWorkouts.length})`
    : '0%';

  const listEl = document.getElementById('athleteWorkoutList');
  if (myWorkouts.length === 0) {
    listEl.innerHTML = `<p class="panel-desc">Belum ada program latihan yang ditugaskan oleh Coach.</p>`;
    return;
  }

  listEl.innerHTML = myWorkouts
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(w => {
      const m = computeWorkoutMetrics(w, ath);
      const structureStr = w.reps > 1
        ? `${w.reps} × ${w.workDistM}m @ ${m.singleTargetPace} (Rest ${w.restSec} detik)`
        : `${(w.workDistM / 1000).toFixed(1)} km @ ${m.targetPaceStr}`;

      return `
        <div class="workout-item">
          <div class="w-top">
            <div>
              <div class="w-meta">
                <span class="zone-tag tag-${w.zone}">${w.zone}</span>
                <span class="focus-tag">Fokus: ${w.focus}</span>
                <span class="panel-desc">📅 ${w.date}</span>
              </div>
              <div class="w-title">${w.title}</div>
              <div style="color:var(--accent);font-family:var(--font-mono);font-size:0.9rem;margin-top:4px;">Target Pace Anda: ${structureStr}</div>
            </div>
            <div>
              <button class="btn ${w.completed ? 'btn-secondary' : 'btn-accent'} btn-sm" onclick="openAthleteLogModal('${w.id}')">
                ${w.completed ? 'Edit Laporan' : '✓ Catat Hasil Latihan'}
              </button>
            </div>
          </div>

          <div class="w-metrics">
            <div class="w-metric">
              <span>RECOVERY RATIO</span>
              <strong>${m.ratioText}</strong>
            </div>
            <div class="w-metric">
              <span>TARGET MILEAGE</span>
              <strong>${m.plannedMileageKm} km</strong>
            </div>
            <div class="w-metric">
              <span>TRAINING LOAD</span>
              <strong>${m.trainingLoad} AU</strong>
            </div>
            <div class="w-metric">
              <span>STATUS</span>
              <strong style="color:${w.completed ? '#34d399' : '#fbbf24'}">${w.completed ? 'Tercatat' : 'Belum Selesai'}</strong>
            </div>
          </div>

          ${w.notes ? `<div class="w-notes"><strong>Catatan Coach:</strong> ${w.notes}</div>` : ''}
          ${w.completed ? `
            <div class="w-feedback">
              <strong>Hasil Anda:</strong> ${w.actualKm} km dalam ${w.actualMin} menit · RPE ${w.actualRpe}/10 · Kesiapan ${w.readiness}/5
              ${w.athleteNote ? `<br/><em>"${w.athleteNote}"</em>` : ''}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
}

window.openAthleteLogModal = function(workoutId) {
  const w = appState.workouts.find(item => item.id === workoutId);
  const ath = appState.athletes.find(a => a.id === currentAthleteId);
  if (!w || !ath) return;

  const m = computeWorkoutMetrics(w, ath);
  document.getElementById('logWorkoutId').value = w.id;
  document.getElementById('logWorkoutSummary').textContent = `${w.title} (${w.date}) — Fokus: ${w.focus}`;
  document.getElementById('lActualKm').value = w.actualKm || m.plannedMileageKm;
  document.getElementById('lActualMin').value = w.actualMin || m.plannedDurationMin;
  document.getElementById('lActualRpe').value = w.actualRpe || w.targetRpe;
  document.getElementById('lReadiness').value = w.readiness || 4;
  document.getElementById('lAthleteNote').value = w.athleteNote || '';

  document.getElementById('logModal').classList.remove('hidden');
};

document.getElementById('logForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('logWorkoutId').value;
  const idx = appState.workouts.findIndex(w => w.id === id);
  if (idx === -1) return;

  appState.workouts[idx].completed = true;
  appState.workouts[idx].actualKm = parseFloat(document.getElementById('lActualKm').value);
  appState.workouts[idx].actualMin = parseInt(document.getElementById('lActualMin').value, 10);
  appState.workouts[idx].actualRpe = parseFloat(document.getElementById('lActualRpe').value);
  appState.workouts[idx].readiness = parseInt(document.getElementById('lReadiness').value, 10);
  appState.workouts[idx].athleteNote = document.getElementById('lAthleteNote').value.trim();

  saveState();
  document.getElementById('logModal').classList.add('hidden');
  renderAthleteDashboard();
});

/* ================= EXPORT / IMPORT JSON & MODAL CLOSE ================= */
document.getElementById('btnExportData').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `paceforge-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('inputImportData').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const imported = JSON.parse(ev.target.result);
      if (imported.athletes && imported.workouts) {
        appState = imported;
        saveState();
        renderCoachDashboard();
        alert('Data berhasil dimuat.');
      } else {
        alert('Format file JSON tidak sesuai.');
      }
    } catch (err) {
      alert('Gagal membaca file JSON.');
    }
  };
  reader.readAsText(file);
});

document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => {
    const targetId = btn.getAttribute('data-close');
    document.getElementById(targetId).classList.add('hidden');
  });
});

// Inisialisasi awal
initLoginScreen();