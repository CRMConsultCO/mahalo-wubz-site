// Mahalo Wubz v4 — claw machine, pass-me-a-note widget, mobile nav toggle.

(function () {

  // ============================================================
  // CLAW MACHINE
  // ============================================================
  // Add/remove prizes here. "weight" controls pull odds — higher weight
  // = more common. The logo sticker is intentionally weighted low (rare).
  var STICKERS = [
    { id: "heart",      name: "Heart sticker",      file: "assets/stickers/heart.svg",      weight: 18 },
    { id: "star",       name: "Star sticker",       file: "assets/stickers/star.svg",       weight: 18 },
    { id: "mushroom",   name: "Mushroom sticker",   file: "assets/stickers/mushroom.svg",   weight: 18 },
    { id: "bow",        name: "Bow sticker",        file: "assets/stickers/bow.svg",        weight: 18 },
    { id: "strawberry", name: "Strawberry sticker", file: "assets/stickers/strawberry.svg", weight: 18 },
    { id: "cloud",      name: "Cloud sticker",      file: "assets/stickers/cloud.svg",      weight: 18 },
    { id: "logo",       name: "RARE: Mahalo Wubz logo sticker", file: "assets/logo-wordmark.png", weight: 3 }
  ];

  function weightedPick(pool) {
    var total = pool.reduce(function (sum, p) { return sum + p.weight; }, 0);
    var roll = Math.random() * total;
    for (var i = 0; i < pool.length; i++) {
      roll -= pool[i].weight;
      if (roll <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  var clawPrizesEl = document.getElementById("clawPrizes");
  var clawArm = document.getElementById("clawArm");
  var dropBtn = document.getElementById("dropBtn");
  var resultBox = document.getElementById("clawResult");
  var resultImg = document.getElementById("clawResultImg");
  var resultLabel = document.getElementById("clawResultLabel");
  var resultDownload = document.getElementById("clawDownload");

  if (clawPrizesEl) {
    // Scatter a few non-rare stickers behind the glass as decoration
    // (the actual pull is independent of what's shown here).
    var decorative = STICKERS.filter(function (s) { return s.id !== "logo"; });
    for (var i = 0; i < 6; i++) {
      var s = decorative[i % decorative.length];
      var img = document.createElement("img");
      img.src = s.file;
      img.alt = "";
      clawPrizesEl.appendChild(img);
    }
  }

  if (dropBtn) {
    dropBtn.addEventListener("click", function () {
      dropBtn.disabled = true;
      clawArm.classList.add("is-dropping");

      setTimeout(function () {
        var prize = weightedPick(STICKERS);
        clawArm.classList.remove("is-dropping");

        resultImg.src = prize.file;
        resultImg.alt = prize.name;
        resultLabel.textContent = prize.id === "logo" ? "✨ RARE PULL: " + prize.name + " ✨" : prize.name + "!";
        resultDownload.href = prize.file;
        resultDownload.setAttribute("download", prize.id + "-sticker");
        resultBox.hidden = false;

        dropBtn.disabled = false;
      }, 900);
    });
  }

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
