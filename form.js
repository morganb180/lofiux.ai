// Sign-up form, copy chip, contact address. Plain JS, no dependencies.
(function () {
  var C = window.LOFI_CONFIG || {};
  var mock = !C.SUPABASE_KEY || /[?&]mock=1\b/.test(location.search);
  var RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  document.querySelectorAll("[data-contact]").forEach(function (a) {
    if (!C.CONTACT_EMAIL) return;
    a.textContent = C.CONTACT_EMAIL;
    if (a.tagName === "A") a.href = "mailto:" + C.CONTACT_EMAIL;
  });

  function submit(email, source) {
    if (mock) return new Promise(function (r) { setTimeout(function () { r({ ok: true }); }, 400); });
    return fetch(C.SUPABASE_URL + "/rest/v1/rpc/" + C.RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: C.SUPABASE_KEY, Authorization: "Bearer " + C.SUPABASE_KEY },
      body: JSON.stringify({ p_email: email, p_source: source })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (res.ok && j && j.ok) return { ok: true };
        return { ok: false, error: (j && j.error) || "failed" };
      });
    });
  }

  document.querySelectorAll("form[data-signup]").forEach(function (form) {
    var input = form.querySelector("input[type=email]");
    var btn = form.querySelector("button[type=submit]");
    var msg = form.querySelector(".msg");
    var trap = form.querySelector("input[name=website]");
    var source = form.getAttribute("data-signup") || "site";
    var busy = false;
    function say(text, bad) {
      msg.textContent = text;
      msg.classList.toggle("bad", !!bad);
      input.setAttribute("aria-invalid", bad ? "true" : "false");
    }
    function done() {
      form.classList.add("is-done");
      form.innerHTML = '<p class="thanks" tabindex="-1" role="status">You’re on the list. We’ll send a TestFlight invite.</p>';
      var t = form.querySelector(".thanks");
      t.focus({ preventScroll: true });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var email = input.value.trim();
      if (!RE.test(email) || email.length > 254) {
        say("That email doesn’t look right. Check it and try again.", true);
        input.focus();
        return;
      }
      if (trap && trap.value) { done(); return; }
      busy = true; btn.disabled = true; form.classList.add("is-busy"); say("");
      submit(email, source).then(function (r) {
        if (r.ok) { done(); return; }
        busy = false; btn.disabled = false; form.classList.remove("is-busy");
        say(r.error === "invalid_email" ? "That email doesn’t look right. Check it and try again."
          : r.error === "busy" ? "A lot of people are signing up right now. Try again in a few minutes."
          : "Couldn’t save your email. Try again in a moment.", true);
      }, function () {
        busy = false; btn.disabled = false; form.classList.remove("is-busy");
        say("Couldn’t reach the list. Check your connection and try again.", true);
      });
    });
    input.addEventListener("input", function () { if (msg.classList.contains("bad")) say(""); });
  });

  document.querySelectorAll("[data-copy]").forEach(function (b) {
    var label = b.querySelector(".copy-label");
    b.addEventListener("click", function () {
      var text = b.getAttribute("data-copy");
      var ok = function () { if (label) { label.textContent = "Copied"; setTimeout(function () { label.textContent = "Copy"; }, 1600); } };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () {});
      else {
        var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) {} ta.remove();
      }
    });
  });
})();
