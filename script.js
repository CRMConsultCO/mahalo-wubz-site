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

  // Scattered resting spots for the decorative stickers inside the glass
  // (percentages within the glass box). Kept clear of the very top, where
  // the arm travels, and the very bottom, where the chute sits.
  var PRIZE_SLOTS = [
    { left: 16, top: 34, rot: -10 },
    { left: 40, top: 24, rot: 9 },
    { left: 66, top: 38, rot: -14 },
    { left: 24, top: 58, rot: 7 },
    { left: 50, top: 64, rot: -5 },
    { left: 76, top: 54, rot: 13 },
    { left: 36, top: 76, rot: -9 }
  ];

  var clawPrizesEl = document.getElementById("clawPrizes");
  var clawArm = document.getElementById("clawArm");
  var clawGlass = document.querySelector(".claw-glass");
  var heldPrizeImg = document.getElementById("clawHeldPrize");
  var dropBtn = document.getElementById("dropBtn");
  var resultBox = document.getElementById("clawResult");
  var resultImg = document.getElementById("clawResultImg");
  var resultLabel = document.getElementById("clawResultLabel");
  var resultDownload = document.getElementById("clawDownload");

  function fillPrizeCase() {
    // Re-scatters the non-rare stickers behind the glass as decoration
    // (the actual pull odds below are independent of what's shown here).
    if (!clawPrizesEl) return;
    clawPrizesEl.innerHTML = "";
    var decorative = STICKERS.filter(function (s) { return s.id !== "logo"; });
    PRIZE_SLOTS.forEach(function (slot) {
      var s = decorative[Math.floor(Math.random() * decorative.length)];
      var img = document.createElement("img");
      img.src = s.file;
      img.alt = "";
      img.style.left = slot.left + "%";
      img.style.top = slot.top + "%";
      img.style.setProperty("--rot", slot.rot + "deg");
      clawPrizesEl.appendChild(img);
    });
  }

  fillPrizeCase();

  // Runs a list of (next)=>{} steps one after another — each step calls
  // next() itself (usually from a setTimeout) when it's done, so the claw's
  // travel/descend/grab/rise/carry/release motion reads top to bottom
  // instead of nesting seven callbacks deep.
  function runSequence(steps) {
    var i = 0;
    (function next() {
      if (i < steps.length) steps[i++](next);
    })();
  }

  if (dropBtn && clawArm) {
    dropBtn.addEventListener("click", function () {
      dropBtn.disabled = true;

      var slotEls = clawPrizesEl ? Array.prototype.slice.call(clawPrizesEl.children) : [];
      var targetEl = slotEls.length ? slotEls[Math.floor(Math.random() * slotEls.length)] : null;
      var targetLeft = targetEl ? parseFloat(targetEl.style.left) : 50;
      var targetTop = targetEl ? parseFloat(targetEl.style.top) : 55;
      var prize = weightedPick(STICKERS);

      runSequence([
        // 1. the case rattles like something's about to happen
        function (next) {
          if (clawGlass) clawGlass.classList.add("is-shaking");
          setTimeout(function () {
            if (clawGlass) clawGlass.classList.remove("is-shaking");
            next();
          }, 400);
        },
        // 2. arm travels sideways to hover over the target sticker
        function (next) {
          clawArm.style.setProperty("--arm-x", targetLeft + "%");
          setTimeout(next, 450);
        },
        // 3. arm descends, pincer open
        function (next) {
          clawArm.style.setProperty("--drop-depth", (targetTop - 4) + "%");
          clawArm.classList.add("is-dropping");
          setTimeout(next, 480);
        },
        // 4. pincer squeezes shut on the sticker
        function (next) {
          clawArm.classList.add("is-grabbing");
          if (targetEl) targetEl.classList.add("is-grabbed");
          if (heldPrizeImg) { heldPrizeImg.src = prize.file; heldPrizeImg.alt = prize.name; }
          setTimeout(next, 320);
        },
        // 5. arm rises, now holding the prize
        function (next) {
          clawArm.classList.remove("is-dropping");
          clawArm.classList.add("is-holding");
          setTimeout(next, 480);
        },
        // 6. arm carries it over to the chute
        function (next) {
          clawArm.style.setProperty("--arm-x", "50%");
          setTimeout(next, 450);
        },
        // 7. drops it down the chute and reveals the result
        function (next) {
          clawArm.classList.add("is-releasing");
          setTimeout(function () {
            clawArm.classList.remove("is-grabbing", "is-holding", "is-releasing");
            if (targetEl) targetEl.classList.remove("is-grabbed");
            fillPrizeCase();

            resultImg.src = prize.file;
            resultImg.alt = prize.name;
            resultLabel.textContent = prize.id === "logo" ? "✨ RARE PULL: " + prize.name + " ✨" : prize.name + "!";
            resultDownload.href = prize.file;
            resultDownload.setAttribute("download", prize.id + "-sticker");
            resultBox.hidden = false;
            resultBox.classList.remove("pop-in");
            void resultBox.offsetWidth; // restart the animation on repeat pulls
            resultBox.classList.add("pop-in");
            if (prize.id === "logo") spawnConfetti(resultBox);

            dropBtn.disabled = false;
            next();
          }, 320);
        }
      ]);
    });
  }

  function spawnConfetti(container) {
    var colors = ["var(--pink)", "var(--lilac)", "var(--mint)", "var(--yellow)"];
    for (var i = 0; i < 16; i++) {
      var bit = document.createElement("span");
      bit.className = "confetti-bit";
      bit.style.background = colors[i % colors.length];
      bit.style.setProperty("--dx", Math.round(Math.random() * 180 - 90) + "px");
      bit.style.setProperty("--dy", Math.round(Math.random() * -90 - 30) + "px");
      bit.style.setProperty("--rot", Math.round(Math.random() * 360) + "deg");
      container.appendChild(bit);
      (function (el) { setTimeout(function () { el.remove(); }, 900); })(bit);
    }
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
