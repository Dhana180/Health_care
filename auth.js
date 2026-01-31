// =====================
// DASHBOARD AUTH CHECK
// =====================
document.addEventListener("DOMContentLoaded", () => {
  const role = localStorage.getItem("userRole");

  // ❌ If not logged in → go home
  if (!role) {
    window.location.href = "index.html";
  }
});

// =====================
// LOGOUT FUNCTION
// =====================
function logoutUser() {
  localStorage.removeItem("userRole");
  window.location.href = "index.html";
}

function logoutUser(){
  // Clear session / auth data
  localStorage.removeItem("user");
  localStorage.removeItem("token");
  sessionStorage.clear();

  // Redirect to login page
  window.location.href = "index.html";
}
