document.addEventListener("DOMContentLoaded", () => {
  loadLayout("navbar", "navbar.html");
  loadLayout("footer", "footer.html");
});

function loadLayout(id, file) {
  fetch(file)
    .then(res => res.text())
    .then(data => {
      document.getElementById(id).innerHTML = data;
    })
    .catch(err => console.error("Layout load error:", err));
}
