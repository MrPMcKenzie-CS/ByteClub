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
    widget = window.turnstile.render("#coach-turnstile", {
      sitekey: cfg.turnstileSiteKey,
      theme: "auto",
      appearance: "always"
    });
  }
  if (!configured) {
    setup.hidden = false;
    setup.textContent = "Byte Coach is not connected yet. The site owner must configure the AI service and Turnstile keys.";
    setBusy(false);
  } else {
    setBusy(false);
    // Turnstile loads asynchronously; initialize on its supported ready callback.
    if (window.turnstile) window.turnstile.ready(initTurnstile);
    else window.addEventListener("load", () => {
      if (window.turnstile) window.turnstile.ready(initTurnstile);
      else setStatus("Security verification did not load. Check your network settings.");
    });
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
