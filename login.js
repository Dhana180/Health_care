//DASHBOARD ELEMENTS
const patientRegister = document.getElementById("patientRegister");
const doctorLogin = document.getElementById("doctorLogin");

const pageBody = document.getElementById("pageBody");
const pageContents = document.querySelectorAll(".pageContent");

// =====================
// HIDE PAGE CONTENT ONLY
// =====================
function hidePageContent() {
  if (pageBody) pageBody.classList.add("d-none");

  pageContents.forEach(section => {
    section.classList.add("d-none");
  });
}

// =====================
// SHOW PAGE CONTENT
// =====================
function showPageContent() {
  if (pageBody) pageBody.classList.remove("d-none");

  pageContents.forEach(section => {
    section.classList.remove("d-none");
  });
}

// =====================
// HIDE ALL DASHBOARDS
// =====================
function hideDashboards() {
  patientRegister?.classList.add("d-none");
  doctorLogin?.classList.add("d-none");
}

// =====================
// DASHBOARD OPEN FUNCTIONS
// =====================
function openPatientRegister() {
  hidePageContent();
  hideDashboards();
  patientRegister?.classList.remove("d-none");
}

function openDoctorLogin() {
  hidePageContent();
  hideDashboards();
  doctorLogin?.classList.remove("d-none");
}

// =====================
// LOGIN BUTTON CLICK
// =====================
function handleLoginClick() {
  openDoctorLogin();
}
// DOCTOR / USER LOGIN
function handleDoctorLogin(event) {
  event.preventDefault();

  const id = document.getElementById("doctorId")?.value.trim();
  const pass = document.getElementById("doctorPassword")?.value.trim();
  const error = document.getElementById("loginError");

  if (error) error.textContent = "";

 if (id === "admin" && pass === "admin123") {
    localStorage.setItem("userRole", "admin");
    window.location.href = "doctordashboard1.html";
    return;
  }   
  
  if (!isNaN(id) && Number(id) >= 1 && Number(id) <= 200000 && pass === `${id}@health`) {
    localStorage.setItem("userRole", "user");
    localStorage.setItem("patientId", id); // 🔥 SAVE PATIENT ID
    window.location.href = "userdashboard.html";
    return;
  }
  // ✅ DOCTOR LOGIN (doc_1 – doc_50)
if (
  id.startsWith("doc_") &&
  Number(id.replace("doc_", "")) >= 1 &&
  Number(id.replace("doc_", "")) <= 50 &&
  pass === `${id}@123`
) {
  localStorage.setItem("userRole", "doctor");
  localStorage.setItem("loggedDoctorId", id); // 🔥 SAVE DOCTOR ID
  window.location.href = "admindashboard.html";
  return;
}


  // ❌ INVALID
  if (error) {
    error.textContent = "Invalid ID or Password";
  }
}
// ON LOAD
document.addEventListener("DOMContentLoaded", () => {
  hideDashboards();
  showPageContent();
});
