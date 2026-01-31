/* ================= FILE PATHS ================= */
const PATIENT_FILE = 'patient_data.json';
const REVENUE_FILE = 'Revenue_data (1).json';

/* ================= GLOBAL FLAGS ================= */
let dashboardLoaded = false;

/* ================= CHART REFERENCES ================= */
let cholChart, bpChart, bmiChart;
let visitChart = null;
/* ================= CENTER TEXT PLUGIN ================= */
const centerTextPlugin = {
  id: 'centerText',
  afterDraw(chart) {
    const { ctx, chartArea } = chart;
    const value = chart.config.data.datasets[0].centerValue;
    if (value === undefined) return;

    ctx.save();
    ctx.font = 'bold 26px Arial';
    ctx.fillStyle = '#444';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      Number(value).toFixed(1),
      (chartArea.left + chartArea.right) / 2,
      chartArea.bottom - 28
    );
    ctx.restore();
  }
};

/* ================= MIN / MAX LABELS ================= */
const minMaxLabelPlugin = {
  id: 'minMaxLabel',
  afterDraw(chart) {
    const { ctx, chartArea, canvas } = chart;
    ctx.save();
    ctx.font = '14px Arial';
    ctx.fillStyle = '#000';
    const y = chartArea.bottom - 12;

    const maxMap = { cholChart: 180, bpChart: 500, bmiChart: 40 };
    if (maxMap[canvas.id]) {
      ctx.textAlign = 'left';
      ctx.fillText('0', chartArea.left + 6, y);
      ctx.textAlign = 'right';
      ctx.fillText(maxMap[canvas.id], chartArea.right - 6, y);
    }
    ctx.restore();
  }
};

/* ================= COLOR LOGIC ================= */
function getColor(value, max) {
  const ratio = value / max;
  if (ratio >= 0.7) return '#dc3545';
  if (ratio >= 0.4) return '#ffc107';
  return '#198754';
}

/* ================= GAUGE FACTORY ================= */
function createGauge(id, max) {
  const canvas = document.getElementById(id);
  if (!canvas) return null;

  return new Chart(canvas, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [0, max],
        backgroundColor: ['#198754', '#e0e0e0'],
        borderWidth: 0,
        centerValue: 0
      }]
    },
    options: {
      cutout: '75%',
      rotation: -90,
      circumference: 180,
      plugins: { legend: { display: false }, tooltip: { enabled: false } }
    },
    plugins: [centerTextPlugin, minMaxLabelPlugin]
  });
}

/* ================= INIT HEALTH CHARTS ================= */
function initCharts() {
  cholChart = createGauge('cholChart', 180);
  bpChart   = createGauge('bpChart', 500);
  bmiChart  = createGauge('bmiChart', 40);
}

/* ================= VISIT BAR CHART ================= */
function initVisitChart(consultationCount, followupCount) {
  const canvas = document.getElementById('visitChart');
  if (!canvas) return;

  if (visitChart) visitChart.destroy();

  visitChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: ['Consultation', 'Follow-up'],
      datasets: [{
        data: [consultationCount, followupCount],
        backgroundColor: ['rgba(13,110,253,0.7)','rgba(111,66,193,0.7)'],
        borderWidth: 0,
        barThickness: 24
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, ticks: { stepSize: 1 } }
      }
    }
  });
}

/* ================= UPDATE DASHBOARD ================= */
function updateDashboard(row) {

  const map = {
    patientId: row.patient_id,
    patientName: row.patient_name,
    gender: row.gender,
    age: row.age,
    email: row.email || '-',
    phno: row.phone || row.mobile_no || '-',
    assignedDoctor: row.assigned_doctor_name || '-',
    admissionDate: row.admission_date || '-',
    dischargeDate: row.discharge_date || '-',
    bmi: row.Diabetic,
    bmiCategory: row.BMI_Category,
    asthma: row.Asthma,
    stroke: row.Stroke,
    bpType: row.BP_Category,
    recovery: row.Expected_Curing_Days,
    Medication: row.prescription || '-',
    disease: row.Heart_Disease_Type,
    risk: row.Risk_Severity_Level,
    patientSuggestion: row.doctor_suggestion || '-'
  };

  Object.keys(map).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = map[id] ?? '-';
  });

  applyGenderStyle(row.gender);
  applyRiskStyle(row.Risk_Severity_Level);

  if (cholChart) updateGauge(cholChart, row.Systolic_BP || 0, 180);
  if (bpChart)   updateGauge(bpChart, row.Cholesterol_mg_dL || 0, 500);
  if (bmiChart)  updateGauge(bmiChart, row.BMI || 0, 40);
}

function updateGauge(chart, value, max) {
  chart.data.datasets[0].data = [value, Math.max(max - value, 0)];
  chart.data.datasets[0].backgroundColor = [getColor(value, max), '#e0e0e0'];
  chart.data.datasets[0].centerValue = value;
  chart.update();
}

/* ================= ENTRY POINT ================= */
document.addEventListener("DOMContentLoaded", () => {
  if (dashboardLoaded) return;
  dashboardLoaded = true;

  const patientId =
    new URLSearchParams(window.location.search).get("patientId") ||
    sessionStorage.getItem("selectedPatientId") ||
    localStorage.getItem("patientId");

  if (!patientId) return;
  loadPatientDashboard(patientId);
});

/* ================= LOAD DASHBOARD ================= */
function loadPatientDashboard(patientId) {
  Promise.all([
    fetch(PATIENT_FILE).then(r => r.json()),
    fetch("patients_visiting_Data.json").then(r => r.json()),
    fetch(REVENUE_FILE).then(r => r.json())
  ])
  .then(([patients, visits, revenue]) => {

    const p = patients.find(x =>
      String(x.patient_id).trim() === String(patientId).trim()
    );
    if (!p) return;

    initCharts();
    updateDashboard(p);

    const patientVisits = visits.filter(v =>
      String(v.patient_id).trim() === String(patientId).trim()
    );

    const visitCountEl = document.getElementById("visitCount");
    if (visitCountEl) visitCountEl.textContent = patientVisits.length;

    const validDates = patientVisits
      .map(v => new Date(v.visit_date || v.Visit_Date))
      .filter(d => !isNaN(d));

    const lastVisitEl = document.getElementById("lastvisitDate");
    if (lastVisitEl) {
      lastVisitEl.textContent =
        validDates.length ? validDates.sort((a,b)=>b-a)[0].toISOString().split("T")[0] : "-";
    }

    const patientRevenue = revenue.filter(r =>
      String(r.patient_id) === String(patientId)
    );

    initVisitChart(
  patientRevenue.filter(r => r.category === "Consultation").length,
  patientRevenue.filter(r => r.category === "Follow-up").length
);

  });
}

/* ================= VISITING REASON CHART ================= */
function renderVisitingReasonChart(visits) {
  const canvas = document.getElementById("visitChart");
  if (!canvas) return;

  const counts = {};
  visits.forEach(v => {
    const key = v.service_type || v.Service_Type || "Unknown";
    counts[key] = (counts[key] || 0) + 1;
  });

 if (visitChart) {
  visitChart.destroy();
  visitChart = null;
}

visitChart = new Chart(canvas, {
  type: "doughnut",
  data: {
    labels: Object.keys(counts),
    datasets: [{
      data: Object.values(counts),
      backgroundColor: [
        "#2563eb",
        "#22c55e",
        "#f97316",
        "#ef4444",
        "#a855f7"
      ]
    }]
  },
  options: {
    plugins: {
      legend: { position: "bottom" }
    }
  }
});
}

/* ================= STYLES ================= */
function applyGenderStyle(gender) {
  const card = document.getElementById("genderCard");
  if (!card) return;
  card.classList.toggle("male", gender === "Male");
  card.classList.toggle("female", gender === "Female");
}

function applyRiskStyle(risk) {
  const el = document.getElementById("risk");
  if (!el) return;
  el.style.color =
    risk === "High" ? "#b91c1c" :
    risk === "Medium" ? "#f97316" :
    "#059669";
}

/* ================= ACTION BUTTONS ================= */
// ===== REPORT DATA COLLECTOR =====
function getPatientReportData() {
  return {
    patientId: document.getElementById("patientId").innerText,
    name: document.getElementById("patientName").innerText,
    gender: document.getElementById("gender").innerText,
    age: document.getElementById("age").innerText,
    email: document.getElementById("email").innerText,
    phone: document.getElementById("phno").innerText,
    doctor: document.getElementById("assignedDoctor").innerText,
    risk: document.getElementById("risk").innerText,
    disease: document.getElementById("disease").innerText,
    medication: document.getElementById("Medication").innerText,
    suggestion: document.getElementById("patientSuggestion").innerText,
    admission: document.getElementById("admissionDate").innerText,
    discharge: document.getElementById("dischargeDate").innerText,
    visits: document.getElementById("visitCount").innerText,
  };
}
function generateReportHTML(data) {
  return `
<!DOCTYPE html>
<html>
<head>
<title>HealthPlus – Patient Medical Report</title>
<style>
html,body{overflow-x:hidden;}
body{
  font-family:"Times New Roman", serif;
  background:#f4f8ff;
  padding:30px;
  color:#1f2937;
}
.report{
  max-width:900px;
  margin:auto;
  background:#ffffff;
  border-radius:16px;
  padding:30px;
  box-shadow:0 15px 40px rgba(0,0,0,.25);
}

/* HEADER */
.header{
  display:flex;
  align-items:center;
  justify-content:space-between;
  border-bottom:3px solid #2563eb;
  padding-bottom:14px;
}
.hospital-name{
  font-size:28px;
  font-weight:800;
  color:#2563eb;
}
.sub{
  font-size:14px;
  color:#6b7280;
}
.report-title{
  text-align:center;
  margin:24px 0;
  font-size:22px;
  font-weight:700;
  color:#1e40af;
}

/* TABLE */
table{
  width:100%;
  border-collapse:collapse;
  margin-top:16px;
}
th{
  background:#2563eb;
  color:#fff;
  padding:10px;
  font-size:15px;
  text-align:left;
}
td{
  padding:10px;
  border:1px solid #c7d2fe;
}
.section{
  background:#eef4ff;
  font-weight:700;
  color:#1e3a8a;
}

/* FOOTER */
.footer{
  margin-top:40px;
  display:flex;
  justify-content:space-between;
  align-items:flex-end;
}
.signature{
  text-align:right;
}
.sign-line{
  margin-top:40px;
  border-top:2px solid #111;
  width:220px;
  text-align:center;
  font-weight:700;
}
.note{
  font-size:13px;
  color:#6b7280;
  margin-top:20px;
  text-align:center;
}
</style>
</head>

<body>
<div class="report">

  <div class="header">
    <div>
      <div class="hospital-name">HealthPlus Heart Institute</div>
      <div class="sub">Advanced Cardiac Care & Diagnostics</div>
    </div>
    <div class="sub">Generated on: ${new Date().toLocaleDateString()}</div>
  </div>

  <div class="report-title">Patient Medical Report</div>

  <table>
    <tr><th colspan="2">Patient Information</th></tr>
    <tr><td class="section">Patient ID</td><td>${data.patientId}</td></tr>
    <tr><td class="section">Name</td><td>${data.name}</td></tr>
    <tr><td class="section">Gender</td><td>${data.gender}</td></tr>
    <tr><td class="section">Age</td><td>${data.age}</td></tr>
    <tr><td class="section">Email</td><td>${data.email}</td></tr>
    <tr><td class="section">Phone</td><td>${data.phone}</td></tr>

    <tr><th colspan="2">Medical Details</th></tr>
    <tr><td class="section">Assigned Doctor</td><td>${data.doctor}</td></tr>
    <tr><td class="section">Disease</td><td>${data.disease}</td></tr>
    <tr><td class="section">Risk Level</td><td>${data.risk}</td></tr>
    <tr><td class="section">Medication</td><td>${data.medication}</td></tr>
    <tr><td class="section">Doctor Suggestions</td><td>${data.suggestion}</td></tr>

    <tr><th colspan="2">Hospital Records</th></tr>
    <tr><td class="section">Admission Date</td><td>${data.admission}</td></tr>
    <tr><td class="section">Discharge Date</td><td>${data.discharge}</td></tr>
    <tr><td class="section">Total Visits</td><td>${data.visits}</td></tr>
  </table>

  <div class="footer">
    <div>
      <b>HealthPlus Heart Institute</b><br>
      This is a system-generated medical report.
    </div>

    <div class="signature">
      <div class="sign-line">Dr. ${data.doctor}</div>
      Consultant Cardiologist<br>
      HealthPlus
    </div>
  </div>

  <div class="note">
    ⚠ This report is confidential and intended only for the patient and authorized medical professionals.
  </div>

</div>
</body>
</html>`;
}


document.getElementById("viewReportBtn").addEventListener("click", () => {
  const data = getPatientReportData();
  const reportHTML = generateReportHTML(data);

  const win = window.open("", "_blank");
  win.document.write(reportHTML);
  win.document.close();
});

document.getElementById("downloadReportBtn").addEventListener("click", () => {
  const data = getPatientReportData();
  const reportHTML = generateReportHTML(data);

  const win = window.open("", "_blank");
  win.document.write(reportHTML);
  win.document.close();

  win.onload = () => {
    win.print();   // user can save as PDF
  };
});
