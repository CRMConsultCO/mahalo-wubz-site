// Mahalo Wubz — pass-me-a-note widget and mobile nav toggle.
// (The claw machine game lives in claw-game.js.)

(function () {

  // ============================================================
  // PASS ME A NOTE
  // ============================================================
  // NOTE_ENDPOINT needs to be a deployed Google Apps Script web app URL
  // (see backend/note-backend.gs for the script + deploy steps).
  // Until it's filled in, the form still unfolds and animates, but tells
  // the visitor the mailbox isn't connected yet instead of silently
  // failing.
  var NOTE_ENDPOINT = ""; // <-- paste the deployed Apps Script /exec URL here

  var foldedNote = document.getElementById("foldedNote");
  var noteForm = document.getElementById("noteForm");
  var noteStatus = document.getElementById("noteStatus");

  function openNote() {
    foldedNote.classList.add("is-open");
    foldedNote.setAttribute("aria-expanded", "true");
    setTimeout(function () {
      foldedNote.hidden = true;
      noteForm.hidden = false;
      noteForm.querySelector("textarea").focus();
    }, 350);
  }

  if (foldedNote) {
    foldedNote.addEventListener("click", openNote);
    foldedNote.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openNote(); }
    });
  }

  if (noteForm) {
    noteForm.addEventListener("submit", function (e) {
      e.preventDefault();

      // Honeypot: if this hidden field got filled in, it's a bot — drop it quietly.
      var hp = noteForm.querySelector('[name="hp"]').value;
      if (hp) { noteStatus.textContent = "sent ♡"; noteForm.reset(); return; }

      if (!NOTE_ENDPOINT) {
        noteStatus.textContent = "the mailbox isn't connected yet — ask COCO Systems to finish the backend deploy.";
        return;
      }

      var submitBtn = noteForm.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      noteStatus.textContent = "sending...";

      var data = {
        name: noteForm.querySelector('[name="name"]').value,
        message: noteForm.querySelector('[name="message"]').value
      };

      fetch(NOTE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // avoids a CORS preflight to Apps Script
        body: JSON.stringify(data)
      })
        .then(function (res) { return res.json(); })
        .then(function (res) {
          if (res && res.ok) {
            noteStatus.textContent = "sent ♡ thank you";
            noteForm.reset();
          } else {
            noteStatus.textContent = "something went wrong — try again?";
          }
        })
        .catch(function () {
          noteStatus.textContent = "something went wrong — try again?";
        })
        .finally(function () {
          submitBtn.disabled = false;
        });
    });
  }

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
