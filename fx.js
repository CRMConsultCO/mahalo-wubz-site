// Slow drifting shapes behind the page for each season. None on the everyday look.
(function () {
  var S = {
    valentine: { cls: "up", d: "M12 21C3 14 1 9 4 5c3-3 7-1 8 2 1-3 5-5 8-2 3 4 1 9-8 16z" },
    spring: { cls: "", d: "M12 2c6 5 8 12 0 20C4 14 6 7 12 2z" },
    summer: { cls: "up", d: "M12 1l2 9 9 2-9 2-2 9-2-9-9-2 9-2z" },
    halloween: { cls: "fly", d: "M12 8l1.500-2 .8 2.500C16 6 19 5 23 6c-2 1-3 3-3 5-2-1-4 0-5 2l-3 4-3-4c-1-2-3-3-5-2 0-2-1-4-3-5 4-1 7 0 8.700 2.500L10.500 6z" },
    winter: { cls: "", d: "M11 1h2v7l5-5 1.400 1.400L15 9.600V11h8v2h-8v1.400l4.400 5.200L18 21l-5-5v7h-2v-7l-5 5-1.400-1.400L9 14.400V13H1v-2h8V9.600L4.600 4.400 6 3l5 5z" }
  }[document.documentElement.dataset.theme];
  if (!S || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var box = document.createElement("div"), r = function (a, b) { return a + Math.random() * (b - a); };
  box.className = "fx " + S.cls; box.setAttribute("aria-hidden", "true");
  for (var i = 0, n = S.cls === "fly" ? 8 : 18; i < n; i++) {
    var t = r(14, 30), z = r(10, 26);
    box.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" width="' + z + '" height="' + z + '" style="left:' + r(0, 100) + "%;opacity:" + r(.35, .85) + ";--y:" + r(8, 85) + "%;--dx:" + r(-80, 80) + "px;--turn:" + r(-360, 360) + "deg;animation-duration:" + t + "s;animation-delay:-" + r(0, t) + 's"><path d="' + S.d + '"/></svg>');
  }
  document.body.prepend(box);
})();
