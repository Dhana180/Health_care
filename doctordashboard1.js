/***** GLOBAL DATA *****/
let doctors = [];
let patients = [];
let patientVisits = [];
let revenue = [];

let charts = {};

/***** DOM *****/
const yearFilter = document.getElementById("yearFilter");
const monthFilter = document.getElementById("monthFilter");
const dayFilter = document.getElementById("dayFilter");

/***** ORDERS *****/
const monthOrder = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const weekOrder = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
];

/***** FETCH ALL DATA *****/
async function loadAllData() {
  try {
    const responses = await Promise.all([
      fetch("doctors_Data.json"),
      fetch("Patient_data.json"),
      fetch("patients_visiting_Data.json"),
      fetch("Revenue_data (1).json")
    ]);

    doctors = await responses[0].json();
    patients = await responses[1].json();
    patientVisits = await responses[2].json();
    revenue = await responses[3].json();

    populateFilters();
    updateDashboard();
  } catch (err) {
    console.error("Dataset loading error:", err);
  }
}

/***** FILTERS *****/
function populateFilters() {

  [...new Set(patients.map(p => p.admission_year))]
    .sort((a, b) => a - b)
    .forEach(y => yearFilter.add(new Option(y, y)));

  monthOrder.forEach(m => {
    if (patients.some(p => p.admission_month_name === m)) {
      monthFilter.add(new Option(m, m));
    }
  });

  weekOrder.forEach(d => {
    if (patients.some(p => p.admission_day === d)) {
      dayFilter.add(new Option(d, d));
    }
  });
}

function getFilteredPatients() {
  return patients.filter(p =>
    (yearFilter.value === "All" || p.admission_year == yearFilter.value) &&
    (monthFilter.value === "All" || p.admission_month_name === monthFilter.value) &&
    (dayFilter.value === "All" || p.admission_day === dayFilter.value)
  );
}

/***** KPI *****/
function updateKPIs(data) {
  totalPatients.textContent = data.length;
  maleCount.textContent = data.filter(p => p.gender === "Male").length;
  femaleCount.textContent = data.filter(p => p.gender === "Female").length;
}

/***** UTIL *****/
function countBy(key, data) {
  return data.reduce((acc, item) => {
    if (!item[key]) return acc;
    acc[item[key]] = (acc[item[key]] || 0) + 1;
    return acc;
  }, {});
}

/***** CHART *****/
function renderChart(id, type, labels, values, isLine = false) {

  if (charts[id]) charts[id].destroy();

  charts[id] = new Chart(document.getElementById(id), {
    type,
    data: {
      labels,
      datasets: [{
        label: "Count",
        data: values,
        borderColor: isLine ? "#1976d2" : undefined,
        backgroundColor: isLine
          ? "rgba(25,118,210,0.25)"
          : ["#03a9f4", "#e91e63", "#4caf50", "#ff9800", "#9c27b0", "#009688"],
        fill: isLine,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: true }
      }
    }
  });
}

/***** DASHBOARD *****/
function updateDashboard() {
  const data = getFilteredPatients();
  updateKPIs(data);

  renderChart("serviceChart", "pie",
    Object.keys(countBy("service_type", data)),
    Object.values(countBy("service_type", data))
  );

  renderChart("riskChart", "doughnut",
    Object.keys(countBy("Risk_Severity_Level", data)),
    Object.values(countBy("Risk_Severity_Level", data))
  );

  renderChart("roomChart", "pie",
    Object.keys(countBy("room_ward", data)),
    Object.values(countBy("room_ward", data))
  );

  renderChart("surgeryChart", "bar",
    Object.keys(countBy("surgery_name", data)),
    Object.values(countBy("surgery_name", data))
  );

  renderChart("diseaseChart", "bar",
    Object.keys(countBy("Heart_Disease_Type", data)),
    Object.values(countBy("Heart_Disease_Type", data))
  );

  const weekCounts = countBy("admission_day", data);
  renderChart("weekChart", "line",
    weekOrder,
    weekOrder.map(d => weekCounts[d] || 0),
    true
  );

  const monthCounts = countBy("admission_month_name", data);
  renderChart("monthChart", "line",
    monthOrder,
    monthOrder.map(m => monthCounts[m] || 0),
    true
  );
}

/***** EVENTS *****/
[yearFilter, monthFilter, dayFilter].forEach(f =>
  f.addEventListener("change", updateDashboard)
);
loadAllData();
async function loadDoctors() {
  const res = await fetch("doctors_Data.json");
  doctors = await res.json();

  const select = document.getElementById("doctorSelect");
  select.innerHTML = '<option value="">Assign Doctor</option>';

  doctors.forEach(doc => {
    const opt = document.createElement("option");
    opt.value = doc.Name;        // ✅ FIXED
    opt.textContent = doc.Name;  // ✅ FIXED
    select.appendChild(opt);
  });
}
loadDoctors();

document.addEventListener("DOMContentLoaded", () => {
  const select = document.getElementById("doctorSelect");
  select.size = 1;
  select.multiple = false;
});
loadDoctors();
