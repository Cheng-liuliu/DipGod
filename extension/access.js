/* The "all sites" switch, on the welcome page and in the settings. Chrome asks
   the user itself; background.js then does the rest. */
(function () {
  "use strict";
  const ALL = { origins: ["https://*/*", "http://*/*"] };
  const box = document.getElementById("access"), button = box.querySelector("button"), state = box.querySelector(".state");

  async function show() {
    const on = await chrome.permissions.contains(ALL);
    state.classList.toggle("done", on);
    state.lastElementChild.textContent = on ? "On for all sites" : "Off";
    button.textContent = on ? "Turn off" : "Turn on for all sites";
    button.classList.toggle("quiet", on);
    button.onclick = () => (on ? chrome.permissions.remove(ALL) : chrome.permissions.request(ALL)).then(show, show);
  }
  chrome.permissions.onAdded.addListener(show);
  chrome.permissions.onRemoved.addListener(show);
  show();
})();
