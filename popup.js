// Popup script — sync settings with content script via localStorage
(function () {
  const volSlider = document.getElementById("volume");
  const speedSelect = document.getElementById("speed");

  // Load saved
  try {
    const saved = localStorage.getItem("ig-controls-settings");
    if (saved) {
      const s = JSON.parse(saved);
      volSlider.value = Math.round((s.volume ?? 0.5) * 100);
      speedSelect.value = String(s.speed ?? 1);
    }
  } catch (_) {}

  function save() {
    const settings = {
      volume: parseInt(volSlider.value) / 100,
      muted: false,
      speed: parseFloat(speedSelect.value),
    };
    localStorage.setItem("ig-controls-settings", JSON.stringify(settings));
  }

  volSlider.addEventListener("input", save);
  speedSelect.addEventListener("change", save);
})();
