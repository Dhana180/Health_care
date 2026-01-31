/* ================= GLOBAL ================= */
let charts = {};
const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const loadJSON = p => fetch(p).then(r => r.json());

/* ================= GET DOCTOR ID (FIXED) ================= */
function getDoctorId() {
  let id =
    new URLSearchParams(window.location.search).get("doctorId") ||
    sessionStorage.getItem("selectedDoctorId") ||
    localStorage.getItem("loggedDoctorId");

  if (!id) return null;

  if (/^\d+$/.test(id)) {
    return "DOC_" + id.padStart(3, "0");
  }

  if (/^doc_\d+$/i.test(id)) {
    const num = id.split("_")[1];
    return "DOC_" + num.padStart(3, "0");
  }

  return id;
}

const DOCTOR_ID = getDoctorId();
if (!DOCTOR_ID) {
  alert("Doctor not logged in");
  window.location.href = "login.html";
}

/* ================= LOAD ALL DATA ================= */
Promise.all([
  loadJSON("doctors_Data.json"),
  loadJSON("Patient_data.json"),
  loadJSON("patients_visiting_Data.json"),
  loadJSON("Revenue_data (1).json")
]).then(([doctors, patients, visits, revenue]) => {

  const localPatients = JSON.parse(localStorage.getItem("newPatients")) || [];
  if (localPatients.length > 0) {
    patients = [...patients, ...localPatients];
  }

  /* ================= BASIC INFO ================= */
  document.getElementById("doctorIdCard").textContent = DOCTOR_ID;

  const doctor = doctors.find(d => d.doctor_id === DOCTOR_ID);
  if (!doctor) {
    alert("Doctor not found");
    return;
  }

  document.getElementById("doctorName").textContent = doctor.Name;
  sessionStorage.setItem("doctorName", doctor.Name);
  loadNotifications();

  document.getElementById("specialization").textContent = doctor.specialization;
  document.getElementById("totalCases").textContent = doctor.total_cases;

  /* ================= YEAR FILTER ================= */
  const yearSelect = document.getElementById("yearSelect");
  yearSelect.innerHTML = "";
  yearSelect.add(new Option("All", "ALL"));

  [...new Set(patients.map(p => p.admission_year))]
    .sort()
    .forEach(y => yearSelect.add(new Option(y, y)));

  yearSelect.onchange = render;
  render();

  /* ================= RENDER ================= */
  function render() {
    Object.values(charts).forEach(c => c.destroy());

    const selectedYear = yearSelect.value;
    const isAllYears = selectedYear === "ALL";

    /* ================= FILTER PATIENTS ================= */
    const pFiltered = patients.filter(p =>
      p.Assigned_doctor_id === DOCTOR_ID &&
      (isAllYears || p.admission_year == selectedYear)
    );

    /* ================= FILTER REVENUE ================= */
    const rDoctor = revenue.filter(r => r.Doctor_id === DOCTOR_ID);
    const vFiltered = visits.filter(v => v.Doctor_id === DOCTOR_ID);

    /* ================= PAYOUT BY YEAR (MERGED FIX) ================= */
    const payoutByYearMap = {};

    rDoctor.forEach(r => {
      const y = new Date(r.date).getFullYear();
      payoutByYearMap[y] = (payoutByYearMap[y] || 0) + r.payout_to_doctor;
    });

    /* 🔥 Always include 2026 */
    const CURRENT_YEAR = 2026;
    payoutByYearMap[CURRENT_YEAR] = payoutByYearMap[CURRENT_YEAR] || 0;

    let payoutYears;
    if (isAllYears) {
      payoutYears = Object.keys(payoutByYearMap).sort();
    } else {
      payoutYears = [String(selectedYear)];
      payoutByYearMap[selectedYear] = payoutByYearMap[selectedYear] || 0;
    }

    /* KPI: Total Payout (respects year filter) */
    const totalPayout = payoutYears.reduce(
      (sum, y) => sum + (payoutByYearMap[y] || 0),
      0
    );
    document.getElementById("totalPayout").textContent = totalPayout.toFixed(2);

    /* ================= MONTHLY AGGREGATION ================= */
    const monthToIndex = months.reduce((a, m, i) => ({ ...a, [m]: i }), {});
    const patientsByMonthData = new Array(12).fill(0);
    const majorByMonthData = new Array(12).fill(0);
    const minorByMonthData = new Array(12).fill(0);
    const feedbackCounts = {};

    pFiltered.forEach(p => {
      const mIndex = monthToIndex[p.admission_month_name];
      if (mIndex !== undefined) {
        patientsByMonthData[mIndex]++;
        if (p.operation_type === "Major") majorByMonthData[mIndex]++;
        else if (p.operation_type === "Minor") minorByMonthData[mIndex]++;
      }
      if (p.patient_rating) {
        feedbackCounts[p.patient_rating] =
          (feedbackCounts[p.patient_rating] || 0) + 1;
      }
    });

    renderTable(pFiltered);

    /* ================= CHARTS ================= */

  charts.patientsByMonth = new Chart(patientsByMonth, {
  type: "line",
  data: {
    labels: months,
    datasets: [{
      label: "Patients",
      data: patientsByMonthData,
      borderColor: "#2563eb",
      tension: 0.4,
      pointRadius: 4,
      pointHoverRadius: 7
    }]
  },
  options: {
    interaction: {
      mode: "nearest",
      intersect: false
    },
    plugins: {
      tooltip: {
        enabled: true,
        callbacks: {
          label: ctx => `Patients: ${ctx.parsed.y}`
        }
      }
    },
    scales: {
      y: { beginAtZero: true }
    }
  }
});


 charts.patientTypeByMonth = new Chart(patientTypeByMonth, {
  type: "line",
  data: {
    labels: months,
    datasets: [
      {
        label: "Major",
        data: majorByMonthData,
        borderColor: "#dc2626",
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 7
      },
      {
        label: "Minor",
        data: minorByMonthData,
        borderColor: "#16a34a",
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 7
      }
    ]
  },
  options: {
    interaction: {
      mode: "index",
      intersect: false
    },
    plugins: {
      tooltip: {
        callbacks: {
          label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y}`
        }
      }
    },
    scales: {
      y: { beginAtZero: true }
    }
  }
});


    /* ✅ YEAR WISE PAYOUT – FINAL MERGED VERSION */
    charts.payoutByYear = new Chart(payoutByYear, {
  type: "line",
  data: {
    labels: payoutYears,
    datasets: [{
      label: "Year Wise Payout",
      data: payoutYears.map(y => payoutByYearMap[y]),
      borderColor: "#3b82f6",
      backgroundColor: "rgba(59,130,246,0.15)",
      tension: 0.4,
      fill: true,
      pointRadius: 4,
      pointHoverRadius: 7
    }]
  },
  options: {
    interaction: {
      mode: "nearest",
      intersect: false
    },
    plugins: {
      tooltip: {
        callbacks: {
          label: ctx => `₹ ${ctx.parsed.y.toFixed(2)}`
        }
      }
    },
    scales: {
      y: { beginAtZero: true }
    }
  }
});


    /* ================= OTHER CHARTS (UNCHANGED) ================= */

    const serviceCounts = {};
    vFiltered.forEach(v => {
      if (v.category)
        serviceCounts[v.category] = (serviceCounts[v.category] || 0) + 1;
    });

    charts.serviceCategory = new Chart(serviceCategory, {
      type: "bar",
      data: {
        labels: Object.keys(serviceCounts),
        datasets: [{
          label: "Service Category",
          data: Object.values(serviceCounts),
          backgroundColor: ["#6366f1", "#22c55e", "#f97316"]
        }]
      }
    });

    const shareCounts = {};
    rDoctor.forEach(r => {
      if (r.category)
        shareCounts[r.category] = (shareCounts[r.category] || 0) + r.payout_to_doctor;
    });

    charts.serviceShare = new Chart(serviceShare, {
      type: "bar",
      data: {
        labels: Object.keys(shareCounts),
        datasets: [{
          label: "Service Share",
          data: Object.values(shareCounts),
          backgroundColor: ["#16a34a", "#dc2626", "#7c3aed"]
        }]
      }
    });

    charts.feedbackChart = new Chart(feedbackChart, {
      type: "bar",
      data: {
        labels: Object.keys(feedbackCounts).sort(),
        datasets: [{
          label: "Feedback",
          data: Object.values(feedbackCounts),
          backgroundColor: "#0ea5e9"
        }]
      }
    });
  }

  /* ================= TABLE ================= */
  function renderTable(list) {
    const tbody = document.querySelector("#patientTable tbody");
    const MAX_ROWS = 100;
    const viewList = list.slice(0, MAX_ROWS);

    tbody.innerHTML = viewList.map(p => `
      <tr>
        <td>${p.patient_id}</td>
        <td>${p.patient_name || "-"}</td>
        <td>${p.age || "-"}</td>
        <td>${p.gender || "-"}</td>
        <td>${p.Heart_Disease_Type || "-"}</td>
        <td>${p.Risk_Severity_Level || "-"}</td>
        <td>${p.room_ward || "-"}</td>
      </tr>
    `).join("");
  }
});

/* ================= NOTIFICATIONS ================= */
function toggleNotifications() {
  const box = document.getElementById("notificationBox");
  if (box) box.style.display = box.style.display === "block" ? "none" : "block";
}

function loadNotifications() {
  const notifications = JSON.parse(localStorage.getItem("doctorNotifications")) || [];
  const list = document.getElementById("notificationList");
  const count = document.getElementById("notifyCount");

  list.innerHTML = "";
  const name = sessionStorage.getItem("doctorName") || "";

  const myNotes = notifications.filter(n => n.doctor.trim() === name.trim());

  count.style.display = myNotes.length ? "inline" : "none";
  count.textContent = myNotes.length;

  myNotes.forEach(n => {
    list.innerHTML += `
      <div style="padding:10px;border-bottom:1px solid #e5e7eb">
        <b>${n.message}</b><br>
        <small style="color:#6b7280">${n.time}</small>
      </div>`;
  });
}