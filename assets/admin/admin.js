(function () {
  var THEMES = [["everyday", "Everyday", "Pastel barbed wire"], ["valentine", "Valentine", "Feb 1 to 14"], ["spring", "Spring", "Mar 20 to May 31"], ["summer", "Summer", "Jun 1 to Aug 31"], ["halloween", "Halloween", "All of October"], ["winter", "Winter", "Dec 1 to Jan 1"]];
  var ICONS = [["book", "Booking"], ["instagram", "Instagram"], ["broadcast", "Broadcast"], ["soundcloud", "SoundCloud"], ["snapchat", "Snapchat"], ["link", "Star (anything else)"]];
  var $ = function (id) { return document.getElementById(id); }, c, id, history = [], dirty = false, busy = false;
  var app = $("app"), msg = $("msg"), save = $("save"), copy = function (x) { return JSON.parse(JSON.stringify(x)); };

  function el(tag, props, kids) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) { k.indexOf("aria-") === 0 || k === "for" ? e.setAttribute(k, props[k]) : (e[k] = props[k]); });
    (kids || []).forEach(function (k) { if (k) e.append(k); });
    return e;
  }
  function say(t, bad) { msg.textContent = t; msg.className = bad ? "bad" : ""; }
  function touch() { dirty = true; save.disabled = busy; say("You have changes to save."); }
  function field(label, obj, key, type, ph) {
    var i = el(type === "area" ? "textarea" : "input", { value: obj[key], placeholder: ph || "" });
    if (type !== "area") i.type = type || "text";
    i.addEventListener("input", function () { obj[key] = i.value; touch(); });
    return el("label", { className: "f" }, [label, i]);
  }
  function check(label, obj, key, then) {
    var i = el("input", { type: "checkbox", checked: obj[key] });
    i.addEventListener("change", function () { obj[key] = i.checked; touch(); if (then) then(); });
    return el("label", { className: "check" }, [i, label]);
  }
  function box(title, hint, kids) { return el("section", {}, [el("h2", { textContent: title }), hint && el("p", { className: "hint", textContent: hint })].concat(kids)); }
  function btn(text, fn, off, name) { var b = el("button", { type: "button", className: "b", textContent: text, disabled: !!off }); if (name) b.setAttribute("aria-label", name); b.onclick = fn; return b; }
  function redraw() { var y = scrollY; draw(); scrollTo(0, y); }

  function draw() {
    app.replaceChildren(
      box("Season", "Tap a look, then save. It changes every page.", [
        el("div", { className: "themes" + (c.theme.auto ? " dim" : "") }, THEMES.map(function (t) {
          var b = el("button", { type: "button", className: "swatch", "aria-pressed": String(!c.theme.auto && c.theme.pick === t[0]) }, [t[1], el("small", { textContent: t[2] }), el("i")]);
          b.dataset.theme = t[0];
          b.onclick = function () { c.theme.pick = t[0]; c.theme.auto = false; touch(); redraw(); };
          return b;
        })),
        check("Change with the seasons by itself", c.theme, "auto", redraw)
      ]),
      box("Next show", "Comes down by itself the morning after. Leave it blank to say \"Announcing soon.\"", [
        field("Show name", c.show, "name"), field("Date", c.show, "date", "date"), field("Place", c.show, "place", "text", "Venue, city"),
        field("Ticket or flyer link (optional)", c.show, "url", "url", "https://"),
        el("div", { className: "row" }, [btn("Clear show", function () { c.show = { name: "", date: "", place: "", url: "" }; touch(); redraw(); })])
      ]),
      box("Latest drop", "The first banner on your home page.", [field("Title", c.drop, "title"), field("Link", c.drop, "url", "url", "https://")]),
      box("Mix page", "Paste a full SoundCloud or Spotify link and the player updates.", [field("Heading", c.mix, "title"), field("Link", c.mix, "url", "url", "https://")]),
      box("Feature banner", "Press, interviews, or anything you want to show off.", [check("Show this banner", c.feature, "on"), field("Title", c.feature, "title"), field("Link", c.feature, "url", "url", "https://")]),
      box("Links page", "Top to bottom, in the order people see them.", c.links.map(function (l, i) {
        var n = l.label || "this link", move = function (d) { c.links.splice(i + d, 0, c.links.splice(i, 1)[0]); touch(); redraw(); };
        var pick = el("select", {}, ICONS.map(function (o) { return el("option", { value: o[0], textContent: o[1], selected: o[0] === l.icon }); }));
        pick.onchange = function () { l.icon = pick.value; touch(); };
        return el("div", { className: "link" }, [
          check("Show on my page", l, "on"), field("Name", l, "label"), field("Small text (optional)", l, "sub"), field("Link", l, "url", "url", "https://"),
          el("label", { className: "f" }, ["Icon", pick]),
          el("div", { className: "row" }, [btn("Move up", function () { move(-1); }, i === 0, "Move " + n + " up"), btn("Move down", function () { move(1); }, i === c.links.length - 1, "Move " + n + " down"), btn("Remove", function () { c.links.splice(i, 1); touch(); redraw(); }, false, "Remove " + n)])
        ]);
      }).concat([btn("Add a link", function () { c.links.push({ label: "", sub: "", url: "", icon: "link", on: true }); touch(); redraw(); }, c.links.length >= 20)])),
      box("Tagline", "The line under your logo.", [field("Tagline", c, "tagline", "area")]),
      box("Go back", "Bring back an earlier save. Nothing goes live until you press save.", history.length > 1 ? history.slice(1).map(function (h) {
        var when = new Date(h.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
        return el("div", { className: "past" }, [when, btn("Bring back", function () { c = copy(h.content); touch(); redraw(); say("Earlier version loaded. Press save to put it live."); }, false, "Bring back the save from " + when)]);
      }) : [el("p", { className: "hint", textContent: "Your earlier saves will show up here." })])
    );
  }
  function take(s) { c = copy(s.content); id = s.id; history = s.history; dirty = false; save.disabled = true; draw(); }

  var api = window.ADMIN_DEMO || function (body) {
    return fetch("/api/admin/site", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), redirect: "manual" } : { redirect: "manual" })
      .then(function (r) {
        if (r.type === "opaqueredirect" || r.status === 403) throw new Error("You've been signed out. Copy anything you typed, then reload to sign back in.");
        return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); return j; }, function () { throw new Error("The site had a problem. Try again in a minute."); });
      }, function () { throw new Error("No connection. Your changes are still here, so try again."); });
  };
  save.onclick = function () {
    busy = true; save.disabled = true; say("Saving...");
    app.inert = true;
    api({ base: id, content: c }).then(function (s) { var y = scrollY; take(s); scrollTo(0, y); say("Saved. It's live on your site."); }, function (e) { save.disabled = false; say(e.message, true); })
      .finally(function () { busy = false; app.inert = false; });
  };
  addEventListener("beforeunload", function (e) { if (dirty) e.preventDefault(); });
  api().then(function (s) { take(s); $("load").hidden = true; app.hidden = false; $("bar").hidden = false; }, function (e) { $("load").textContent = e.message; });
})();
