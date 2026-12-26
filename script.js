// Mahalo Wubz — mobile nav toggle.
// (The claw machine game lives in claw-game.js.)

(function () {

  // ============================================================
  // MOBILE NAV TOGGLE
  // ============================================================
  var toggle = document.getElementById("navToggle");
  var header = document.querySelector(".site-header");
  if (toggle && header) {
    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.querySelector(".toggle-label").textContent = open ? "Close" : "Menu";
    });
    header.querySelectorAll(".site-nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        header.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.querySelector(".toggle-label").textContent = "Menu";
      });
    });
  }
})();
