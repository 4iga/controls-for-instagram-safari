// Controls for Instagram — Safari Extension
// Vanilla JS content script. No React, no dependencies.

(function () {
  "use strict";

  // ── State ───────────────────────────────────────────────────
  const STATE = {
    volume: 0.5,
    muted: false,
    playbackSpeed: 1,
    injectedVideos: new WeakSet(),
    controllerMap: new WeakMap(), // video → controller DOM
    activeReelVideo: null,
  };

  // Load persisted settings
  try {
    const saved = localStorage.getItem("ig-controls-settings");
    if (saved) {
      const s = JSON.parse(saved);
      STATE.volume = s.volume ?? 0.5;
      STATE.muted = s.muted ?? false;
      STATE.playbackSpeed = s.speed ?? 1;
    }
  } catch (_) {}

  function saveSettings() {
    localStorage.setItem(
      "ig-controls-settings",
      JSON.stringify({
        volume: STATE.volume,
        muted: STATE.muted,
        speed: STATE.playbackSpeed,
      })
    );
  }

  // ── DOM helpers ─────────────────────────────────────────────
  function createEl(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") el.className = v;
      else if (k === "style" && typeof v === "object")
        Object.assign(el.style, v);
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const c of children) {
      if (typeof c === "string") el.appendChild(document.createTextNode(c));
      else if (c) el.appendChild(c);
    }
    return el;
  }

  // ── Video scoring (which reel is active) ────────────────────
  function videoScore(video) {
    const rect = video.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return -Infinity;

    const vw = Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0);
    const vh =
      Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
    if (vw <= 0 || vh <= 0) return -Infinity;

    const visibleRatio = (vw * vh) / (rect.width * rect.height);
    const videoCenter = rect.top + rect.height / 2;
    const viewportCenter = window.innerHeight / 2;
    const centerPenalty =
      Math.abs(videoCenter - viewportCenter) / window.innerHeight;

    return visibleRatio - centerPenalty;
  }

  function getActiveReelVideo() {
    const videos = Array.from(
      document.querySelectorAll("video")
    ).filter((v) => v.src && v.src.startsWith("blob:"));
    if (videos.length === 0) return null;
    if (videos.length === 1) return videos[0];

    let best = videos[0];
    let bestScore = videoScore(best);
    for (let i = 1; i < videos.length; i++) {
      const score = videoScore(videos[i]);
      if (score > bestScore) {
        best = videos[i];
        bestScore = score;
      }
    }
    return best;
  }

  function muteInactiveReels() {
    if (!location.pathname.startsWith("/reels")) return;
    const active = getActiveReelVideo();
    STATE.activeReelVideo = active;
    document.querySelectorAll("video").forEach((v) => {
      if (!v.src.startsWith("blob:") || v === active) return;
      if (!v.paused) {
        v.muted = true;
        v.volume = 0;
      }
    });
  }

  // ── Controller UI (injected per video) ──────────────────────
  function createController(video) {
    const isStory = location.pathname.startsWith("/stories");
    const isFeed = !location.pathname.startsWith("/reels") && !isStory;
    const wrapper = createEl("div", {
      class: [
        "ig-ctrl-wrapper",
        isStory ? "ig-ctrl-wrapper--stories" : "",
        isFeed ? "ig-ctrl-wrapper--feed" : "",
      ]
        .filter(Boolean)
        .join(" "),
      style: {
        position: "absolute",
        bottom: "0",
        left: "0",
        right: "0",
        zIndex: "99",
        pointerEvents: "none",
        padding: "0 12px 8px",
        boxSizing: "border-box",
      },
    });

    // Progress bar container
    const barTrack = createEl("div", {
      class: "ig-ctrl-track",
      style: {
        width: "100%",
        height: "4px",
        background: "rgba(255,255,255,0.2)",
        borderRadius: "2px",
        cursor: "pointer",
        pointerEvents: "auto",
        position: "relative",
        marginBottom: "8px",
      },
    });
    const barFill = createEl("div", {
      class: "ig-ctrl-fill",
      style: {
        height: "100%",
        width: "0%",
        background: "white",
        borderRadius: "2px",
        transition: "width 0.1s linear",
      },
    });
    const barThumb = createEl("div", {
      class: "ig-ctrl-thumb",
      style: {
        position: "absolute",
        top: "-4px",
        width: "12px",
        height: "12px",
        borderRadius: "50%",
        background: "white",
        transform: "translateX(-50%)",
        left: "0%",
        display: "none",
      },
    });
    barTrack.appendChild(barFill);
    barTrack.appendChild(barThumb);

    // Controls row
    const row = createEl("div", {
      class: "ig-ctrl-row",
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        pointerEvents: "auto",
        height: "28px",
      },
    });

    // Play/pause button
    const btnPlay = createEl("button", {
      class: "ig-ctrl-btn",
      style: {
        background: "none",
        border: "none",
        color: "white",
        cursor: "pointer",
        fontSize: "16px",
        padding: "2px 8px",
        lineHeight: "1",
        fontFamily: "system-ui",
      },
    });
    btnPlay.textContent = "▶";
    btnPlay.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (video.paused) {
        video.play().catch(() => {});
        btnPlay.textContent = "⏸";
      } else {
        video.pause();
        btnPlay.textContent = "▶";
      }
    });

    // Volume button
    const btnMute = createEl("button", {
      class: "ig-ctrl-btn",
      style: {
        background: "none",
        border: "none",
        color: "white",
        cursor: "pointer",
        fontSize: "14px",
        padding: "2px 4px",
        lineHeight: "1",
        fontFamily: "system-ui",
      },
    });
    btnMute.textContent = STATE.muted ? "🔇" : "🔊";
    btnMute.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      STATE.muted = !STATE.muted;
      btnMute.textContent = STATE.muted ? "🔇" : "🔊";
      updateVolume(video);
      saveSettings();
    });

    // Volume slider
    const volSlider = createEl("input", {
      type: "range",
      min: "0",
      max: "100",
      value: String(Math.round(STATE.volume * 100)),
      class: "ig-ctrl-volume",
      style: {
        width: "60px",
        accentColor: "white",
        cursor: "pointer",
        height: "4px",
      },
    });
    volSlider.addEventListener("input", (e) => {
      e.stopPropagation();
      STATE.volume = parseInt(volSlider.value) / 100;
      STATE.muted = false;
      btnMute.textContent = "🔊";
      updateVolume(video);
      removeIgOverlays();
      saveSettings();
    });

    // Speed button
    const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
    const speedMenuOrder = [2, 1.5, 1.25, 1, 0.75, 0.5, 0.25];

    const btnSpeed = createEl("button", {
      class: "ig-ctrl-btn",
      style: {
        background: "none",
        border: "none",
        color: "white",
        cursor: "pointer",
        fontSize: "12px",
        padding: "2px 6px",
        lineHeight: "1",
        fontFamily: "system-ui",
        minWidth: "36px",
        textAlign: "center",
      },
    });

    function syncSpeedButton() {
      btnSpeed.textContent = STATE.playbackSpeed + "×";
    }

    syncSpeedButton();
    btnSpeed.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      toggleSpeedMenu();
    });

    const speedMenu = createEl("div", {
      class: "ig-ctrl-speed-menu",
      style: {
        position: "absolute",
        display: "none",
        flexDirection: "column",
        alignItems: "stretch",
        gap: "2px",
        zIndex: "100",
        pointerEvents: "auto",
        background: "rgba(0,0,0,0.72)",
        border: "1px solid rgba(255,255,255,0.24)",
        borderRadius: "8px",
        padding: "4px",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      },
    });

    function setSpeed(speed) {
      STATE.playbackSpeed = speed;
      video.playbackRate = STATE.playbackSpeed;
      syncSpeedButton();
      removeIgOverlays();
      saveSettings();
    }

    function syncSpeedMenu() {
      speedMenu.querySelectorAll("button").forEach((button) => {
        const isActive = Number(button.dataset.speed) === STATE.playbackSpeed;
        button.style.background = isActive
          ? "rgba(255,255,255,0.24)"
          : "transparent";
        button.style.fontWeight = isActive ? "700" : "500";
      });
    }

    function closeSpeedMenu() {
      speedMenu.style.display = "none";
    }

    function toggleSpeedMenu() {
      if (speedMenu.style.display === "flex") {
        closeSpeedMenu();
        return;
      }

      syncSpeedMenu();
      speedMenu.style.display = "flex";
      const buttonRect = btnSpeed.getBoundingClientRect();
      const wrapperRect = wrapper.getBoundingClientRect();
      speedMenu.style.left =
        buttonRect.left - wrapperRect.left + buttonRect.width / 2 + "px";
      speedMenu.style.bottom = "42px";
      speedMenu.style.transform = "translateX(-50%)";
    }

    speedMenuOrder.forEach((speed) => {
      const option = createEl("button", {
        class: "ig-ctrl-speed-option",
        "data-speed": String(speed),
        style: {
          background: "transparent",
          border: "none",
          color: "white",
          cursor: "pointer",
          fontSize: "12px",
          lineHeight: "1",
          minWidth: "44px",
          padding: "5px 8px",
          borderRadius: "5px",
          fontFamily: "system-ui",
          textAlign: "center",
        },
      });
      option.textContent = speed + "×";
      option.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        setSpeed(speed);
        closeSpeedMenu();
      });
      speedMenu.appendChild(option);
    });

    // Fullscreen button
    const btnFullscreen = createEl("button", {
      class: "ig-ctrl-btn",
      title: "Fullscreen",
      style: {
        background: "none",
        border: "none",
        color: "white",
        cursor: "pointer",
        fontSize: "14px",
        padding: "2px 4px",
        lineHeight: "1",
        fontFamily: "system-ui",
      },
    });
    btnFullscreen.textContent = "⛶";
    btnFullscreen.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();

      if (document.fullscreenElement) {
        document.exitFullscreen?.();
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      } else if (video.requestFullscreen) {
        video.requestFullscreen().catch(() => {
          if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
        });
      } else if (video.webkitRequestFullscreen) {
        video.webkitRequestFullscreen();
      }
    });

    // Picture-in-Picture button
    const btnPip = createEl("button", {
      class: "ig-ctrl-btn",
      title: "Picture in Picture",
      style: {
        background: "none",
        border: "none",
        color: "white",
        cursor: "pointer",
        fontSize: "13px",
        padding: "2px 4px",
        lineHeight: "1",
        fontFamily: "system-ui",
      },
    });
    btnPip.textContent = "PiP";

    const supportsPip =
      "pictureInPictureEnabled" in document ||
      typeof video.webkitSetPresentationMode === "function";
    if (!supportsPip) {
      btnPip.style.display = "none";
    }

    btnPip.addEventListener("click", async (e) => {
      e.stopPropagation();
      e.preventDefault();

      try {
        if (document.pictureInPictureElement === video) {
          await document.exitPictureInPicture();
        } else if (
          document.pictureInPictureEnabled &&
          typeof video.requestPictureInPicture === "function"
        ) {
          await video.requestPictureInPicture();
        } else if (typeof video.webkitSetPresentationMode === "function") {
          const mode =
            video.webkitPresentationMode === "picture-in-picture"
              ? "inline"
              : "picture-in-picture";
          video.webkitSetPresentationMode(mode);
        }
      } catch (_) {}
    });

    row.appendChild(btnPlay);
    row.appendChild(btnMute);
    row.appendChild(volSlider);
    row.appendChild(btnSpeed);
    row.appendChild(btnFullscreen);
    row.appendChild(btnPip);

    wrapper.appendChild(barTrack);
    wrapper.appendChild(row);
    wrapper.appendChild(speedMenu);

    [barTrack, row, btnPlay, btnMute, volSlider, btnSpeed, btnFullscreen, btnPip, speedMenu].forEach((el) => {
      ["pointerdown", "mousedown", "touchstart", "click", "dblclick"].forEach(
        (eventName) => {
          el.addEventListener(eventName, (e) => {
            e.stopPropagation();
          });
        }
      );
    });

    // ── Progress bar interaction ───────────────────────────────
    let dragging = false;

    function updateProgress() {
      if (dragging) return;
      if (!isFinite(video.duration) || video.duration <= 0) {
        barFill.style.width = "0%";
        barThumb.style.left = "0%";
        return;
      }
      const pct = (video.currentTime / video.duration) * 100;
      barFill.style.width = pct + "%";
      barThumb.style.left = pct + "%";
    }

    function seekFromEvent(e) {
      if (!isFinite(video.duration) || video.duration <= 0) return;
      const rect = barTrack.getBoundingClientRect();
      const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const pct = x / rect.width;
      video.currentTime = pct * video.duration;
      barFill.style.width = pct * 100 + "%";
      barThumb.style.left = pct * 100 + "%";
    }

    barTrack.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      e.preventDefault();
      dragging = true;
      barThumb.style.display = "block";
      seekFromEvent(e);
    });

    document.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      seekFromEvent(e);
    });

    document.addEventListener("mouseup", () => {
      if (!dragging) return;
      dragging = false;
      barThumb.style.display = "none";
      if (wasPlayingBeforeDrag) {
        video.play().catch(() => {});
        wasPlayingBeforeDrag = false;
      }
    });

    // Touch support
    barTrack.addEventListener("touchstart", (e) => {
      e.stopPropagation();
      e.preventDefault();
      dragging = true;
      barThumb.style.display = "block";
      seekFromEvent(e.touches[0]);
    });

    document.addEventListener("touchmove", (e) => {
      if (!dragging) return;
      seekFromEvent(e.touches[0]);
    });

    document.addEventListener("touchend", () => {
      if (!dragging) return;
      dragging = false;
      barThumb.style.display = "none";
      if (wasPlayingBeforeDrag) {
        video.play().catch(() => {});
        wasPlayingBeforeDrag = false;
      }
    });

    let wasPlayingBeforeDrag = false;
    barTrack.addEventListener("pointerdown", () => {
      wasPlayingBeforeDrag = !video.paused;
      video.pause();
    });

    // Keyboard shortcuts
    function onKeydown(e) {
      // Ignore if typing in input
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")
        return;
      // Only respond when page is visible
      if (document.hidden) return;
      // For reels, only active video responds
      if (location.pathname.startsWith("/reels") && video !== getActiveReelVideo())
        return;

      switch (e.key) {
        case "ArrowLeft":
          if (e.shiftKey) {
            e.preventDefault();
            video.currentTime = Math.max(0, video.currentTime - 10);
          } else {
            e.preventDefault();
            video.currentTime = Math.max(0, video.currentTime - 5);
          }
          break;
        case "ArrowRight":
          if (e.shiftKey) {
            e.preventDefault();
            video.currentTime = Math.min(
              video.duration,
              video.currentTime + 10
            );
          } else {
            e.preventDefault();
            video.currentTime = Math.min(
              video.duration,
              video.currentTime + 5
            );
          }
          break;
        case " ":
          e.preventDefault();
          if (video.paused) {
            video.play().catch(() => {});
            btnPlay.textContent = "⏸";
          } else {
            video.pause();
            btnPlay.textContent = "▶";
          }
          break;
        case "ArrowUp":
          e.preventDefault();
          STATE.volume = Math.min(1, STATE.volume + 0.05);
          STATE.muted = false;
          btnMute.textContent = "🔊";
          volSlider.value = Math.round(STATE.volume * 100);
          updateVolume(video);
          saveSettings();
          break;
        case "ArrowDown":
          e.preventDefault();
          STATE.volume = Math.max(0, STATE.volume - 0.05);
          STATE.muted = false;
          btnMute.textContent = "🔊";
          volSlider.value = Math.round(STATE.volume * 100);
          updateVolume(video);
          saveSettings();
          break;
        case "m":
          e.preventDefault();
          STATE.muted = !STATE.muted;
          btnMute.textContent = STATE.muted ? "🔇" : "🔊";
          updateVolume(video);
          saveSettings();
          break;
      }
    }
    document.addEventListener("keydown", onKeydown);

    // ── Video event listeners ──────────────────────────────────
    video.addEventListener("timeupdate", updateProgress);
    video.addEventListener(
      "loadedmetadata",
      () => {
        updateProgress();
        video.volume = STATE.volume;
        video.playbackRate = STATE.playbackSpeed;
        syncSpeedButton();
      }
    );
    video.addEventListener("play", () => {
      btnPlay.textContent = "⏸";
      video.volume = STATE.volume;
      video.muted = STATE.muted;
      video.playbackRate = STATE.playbackSpeed;
      syncSpeedButton();
    });
    video.addEventListener("pause", () => {
      btnPlay.textContent = "▶";
    });
    video.addEventListener("ended", () => {
      btnPlay.textContent = "▶";
    });

    // Cleanup
    const cleanup = () => {
      document.removeEventListener("keydown", onKeydown);
      document.removeEventListener("click", closeSpeedMenu);
      video.removeEventListener("timeupdate", updateProgress);
    };

    document.addEventListener("click", closeSpeedMenu);

    return { wrapper, cleanup, updateProgress };
  }

  function updateVolume(video) {
    video.volume = STATE.volume;
    video.muted = STATE.muted;
  }

  // ── Click protection (prevent redirect to post) ─────────────
  function protectVideoClick(video) {
    const anchor = video.closest("a");
    if (!anchor || anchor.dataset.igctrlFixed) return;

    anchor.dataset.igctrlFixed = "1";
    anchor.addEventListener(
      "click",
      (e) => {
        if (
          e.target instanceof HTMLElement &&
          !e.target.closest(".ig-ctrl-wrapper") &&
          !e.target.closest(".ig-ctrl-btn") &&
          !e.target.closest(".ig-ctrl-track") &&
          !e.target.closest(".ig-ctrl-volume")
        ) {
          e.preventDefault();
          e.stopPropagation();
          if (video.paused) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        }
      },
      true
    );

    anchor.removeAttribute("href");
    anchor.style.cursor = "default";
    anchor.draggable = false;
  }

  // ── Injection logic ─────────────────────────────────────────
  function injectIntoVideo(video) {
    if (STATE.injectedVideos.has(video)) return;
    if (!video.src || !video.src.startsWith("blob:")) return;

    // Find parent to attach controller
    let parent = video.closest("div");
    while (parent && getComputedStyle(parent).position === "static") {
      parent = parent.parentElement;
    }

    const target = parent || video.parentElement;
    if (!target) return;

    // Make sure target has relative positioning
    const computedPos = getComputedStyle(target).position;
    if (computedPos === "static") {
      target.style.position = "relative";
    }

    const { wrapper, cleanup, updateProgress } = createController(video);
    target.appendChild(wrapper);
    STATE.injectedVideos.add(video);
    STATE.controllerMap.set(video, { wrapper, cleanup, updateProgress });

    // Initial update
    video.volume = STATE.volume;
    video.muted = STATE.muted;
    video.playbackRate = STATE.playbackSpeed;
  }

  function removeController(video) {
    const ctrl = STATE.controllerMap.get(video);
    if (!ctrl) return;
    ctrl.cleanup();
    ctrl.wrapper.remove();
    STATE.controllerMap.delete(video);
    STATE.injectedVideos.delete(video);
  }

  // ── Route-specific injection ─────────────────────────────────
  const REEL_REGEX = /\/reels?\//;
  const STORY_REGEX = /\/stories\//;

  function injectForRoute() {
    const path = location.pathname;

    if (path.startsWith("/reels")) {
      // Reels: only inject into active visible video
      const active = getActiveReelVideo();
      if (active) injectIntoVideo(active);

      // Remove controllers from inactive videos
      if (active) {
        const activeScore = videoScore(active);
        document.querySelectorAll("video").forEach((v) => {
          if (
            STATE.injectedVideos.has(v) &&
            v !== active &&
            videoScore(v) < activeScore - 0.3
          ) {
            removeController(v);
          }
        });
      }
    } else if (path.startsWith("/stories")) {
      // Stories
      document.querySelectorAll("video").forEach((v) => injectIntoVideo(v));
    } else {
      // Feed / explore
      document.querySelectorAll("video").forEach((v) => injectIntoVideo(v));
    }
  }

  // Click protection on feed videos
  function applyClickProtection() {
    document.querySelectorAll("video").forEach((v) => protectVideoClick(v));
  }

  // ── Instagram overlay cleanup (remove their mute indicator) ──
  function removeIgOverlays() {
    // Remove Instagram's own mute/unmute indicators
    const selectors = [
      'div[role="button"][aria-label*="mute" i]',
      'div[role="button"][aria-label*="audio" i]',
      'div[role="button"][aria-label*="sound" i]',
      'button[aria-label*="mute" i]',
      'button[aria-label*="audio" i]',
      'button[aria-label*="sound" i]',
      'svg[aria-label="Audio" i]',
      'svg[aria-label="Toggle audio" i]',
      'svg[aria-label*="mute" i]',
      'svg[aria-label*="sound" i]',
    ];
    selectors.forEach((sel) => {
      try {
        document.querySelectorAll(sel).forEach((el) => {
          el.style.display = "none";
          const overlay = el.closest('div[role="button"], button');
          if (overlay && !overlay.closest(".ig-ctrl-wrapper")) {
            overlay.style.display = "none";
          }
        });
      } catch (_) {}
    });
  }

  // ── Main scan loop ───────────────────────────────────────────
  let previousPath = location.pathname;

  function mainLoop() {
    // Detect navigation within SPA
    if (location.pathname !== previousPath) {
      previousPath = location.pathname;
      // Clear all controllers on navigation
      STATE.controllerMap.forEach((ctrl, video) => removeController(video));
    }

    muteInactiveReels();
    removeIgOverlays();
    injectForRoute();
    applyClickProtection();
  }

  // Start
  mainLoop();
  document.addEventListener("DOMContentLoaded", mainLoop);
  // Poll for SPA navigation and new videos
  setInterval(mainLoop, 500);

  // Also observe DOM for new video elements
  const observer = new MutationObserver(() => {
    mainLoop();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
})();
