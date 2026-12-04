(() => {
  "use strict";
  const cfg = window.BYTE_COACH_CONFIG || {};
  const $ = id => document.getElementById(id);
  const form = $("coach-form"), box = $("coach-messages"), input = $("coach-input");
  const status = $("coach-status"), send = $("coach-send");
  const setup = $("coach-setup");
  const conversation = [];
  let widget = null, busy = false;
  const configured = Boolean(/^https:\/\//.test(cfg.apiUrl || "") && cfg.turnstileSiteKey);
  function addMessage(role, text) {
    const div = document.createElement("div");
    div.className = "coach-message " + (role === "assistant" ? "coach-assistant" : "coach-user");
    div.textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }
  function setStatus(message) { status.textContent = message; }
  function setBusy(value) { busy=value; send.disabled = value || !configured; input.disabled = value || !configured; }
  function initTurnstile() {
    if (!configured || widget !== null || !window.turnstile) return;
    try {
      widget = window.turnstile.render("#coach-turnstile", {
        sitekey: cfg.turnstileSiteKey,
        theme: "auto",
        appearance: "always",
        "error-callback": code => {
          setStatus("Cloudflare security check error (" + String(code || "unknown") + "). Check that the widget allows mrpmckenzie-cs.github.io, or try another browser.");
        },
        "expired-callback": () => {
          setStatus("The security verification expired. Please complete the check again.");
        }
      });
      if (widget === null || widget === undefined) {
        widget = null;
        setStatus("Cloudflare security verification could not start. Please refresh the page.");
      } else {
        setStatus("Security check ready. Complete the verification if prompted, then ask your question.");
      }
    } catch {
      setStatus("Cloudflare security verification could not start. Try refreshing the page or disabling script-blocking extensions.");
    }
  }
  // Cloudflare explicitly calls this when its security script has loaded.
  // Define it before the deferred Turnstile script is executed.
  window.byteCoachTurnstileLoaded = () => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initTurnstile, { once: true });
    } else {
      initTurnstile();
    }
  };
  if (!configured) {
    setup.hidden = false;
    setup.textContent = "Byte Coach is not connected yet. The site owner must configure the AI service and Turnstile keys.";
    setBusy(false);
  } else {
    setBusy(false);
    // Covers a cached script that became ready before our callback.
    if (window.turnstile) initTurnstile();
    window.setTimeout(() => {
      if (widget === null) {
        setStatus("Cloudflare security check did not load. Allow challenges.cloudflare.com, try without ad-blocking extensions, or test another network.");
      }
    }, 8000);
  }
  for (const btn of document.querySelectorAll("[data-coach-prompt]")) {
    btn.addEventListener("click", () => { input.value = btn.dataset.coachPrompt; input.focus(); });
  }
  $("coach-clear").addEventListener("click", () => {
    conversation.length = 0; box.replaceChildren();
    addMessage("assistant", "New chat started. What would you like to revise?");
    if (widget !== null) window.turnstile.reset(widget);
    setStatus("Chat cleared on this device.");
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || !configured) return;
    const message = input.value.trim();
    if (!message) return;
    if (widget === null) { setStatus("Security check is still loading. Please try again."); return; }
    const turnstileToken = window.turnstile.getResponse(widget);
    if (!turnstileToken) { setStatus("Please complete the security check first."); return; }
    const previous = conversation.slice(-6);
    setBusy(true); setStatus("Byte Coach is thinking…");
    try {
      const response = await fetch(cfg.apiUrl, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message, history: previous, course: $("coach-course").value,
          mode: $("coach-mode").value, turnstileToken
        })
      });
      const payload = await response.json();
      if (!response.ok || typeof payload.reply !== "string") throw Error(payload.error || "The tutor is unavailable.");
      addMessage("user", message); addMessage("assistant", payload.reply);
      conversation.push({role:"user",content:message}, {role:"assistant",content:payload.reply});
      input.value = ""; setStatus("Always check important facts against your revision resources.");
    } catch (err) {
      setStatus(err.message || "Sorry, Byte Coach could not respond.");
    } finally {
      window.turnstile.reset(widget);
      setBusy(false);
    }
  });
})();
