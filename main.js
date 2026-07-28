// ============================================================
//  MAIN.JS
//   - background audio only plays once the user presses "Audio"
//     on the menu screen (no autoplay, no "unlock on any click")
//   - "Auto-Scroll" on/off toggle (only settable before Start)
//   - "Start" swaps the menu for the black/white story screen
//   - pressing the browser Back button returns to the p5 menu
//   - slow, soft white flash overlay, spread out across the story
// ============================================================

const audioEl = document.getElementById("bgAudio");
if (!audioEl) console.warn("bgAudio element not found — check audio element id and path");
const storyEl = document.getElementById("story");
const menuEl = document.getElementById("menu");
const flashOverlay = document.getElementById("flashOverlay");
const radioEl = document.getElementById("radio");
const radioVideo = document.getElementById("radioVideo");
const radioCloseBtn = document.getElementById("radioCloseBtn");
const startMenuBtn = document.getElementById("startMenuBtn");
const autoScrollMenuBtn = document.getElementById("autoScrollMenuBtn");
const audioMenuBtn = document.getElementById("audioMenuBtn");
const radioMenuBtn = document.getElementById("radioMenuBtn");

let autoScrollEnabled = false;

// ---------- Auto-Scroll speed ----------
// This is how many pixels the story screen scrolls on every animation frame
// (about 60 frames per second). LOWER = slower scroll, HIGHER = faster scroll.
// A few reference points: 0.25 is very slow/contemplative, 0.5 is a gentle
// reading pace, 1.5 was the old (fast) speed. Change just this one number to
// retune it.
const AUTO_SCROLL_SPEED = 0.25;

// ---------- Audio: only starts when the menu's "Audio" button is pressed ----------
// sketch.js calls window.toggleAudioPlayback(isGray) whenever the Audio
// button in the p5 menu is clicked. isGray === true means "turn audio on".
function playMedia(el, label) {
	if (!el) return;
	el.muted = false;
	el.volume = 1;
	const playPromise = el.play();
	if (playPromise !== undefined) {
		playPromise.catch((error) => {
			console.warn(`${label} playback failed:`, error);
		});
	}
}

function setMenuButtonActive(button, isActive) {
	if (!button) return;
	button.classList.toggle("is-active", isActive);
}

window.toggleAudioPlayback = function (shouldPlay) {
	if (!audioEl) return;
	if (shouldPlay) {
		playMedia(audioEl, "Audio");
	} else {
		audioEl.pause();
	}
};

// ---------- Auto-Scroll on/off toggle (menu-only control) ----------
window.toggleAutoScroll = function (isEnabled) {
	autoScrollEnabled = isEnabled;
};

let scrollRAF = null;
function startAutoScroll() {
	if (scrollRAF || !autoScrollEnabled) return;
	const step = () => {
		const atBottom =
			storyEl.scrollTop + storyEl.clientHeight >= storyEl.scrollHeight - 1;
		if (atBottom) {
			scrollRAF = null;
			return;
		}
		storyEl.scrollTop += AUTO_SCROLL_SPEED;
		scrollRAF = requestAnimationFrame(step);
	};
	scrollRAF = requestAnimationFrame(step);
}

function pauseAutoScroll() {
	if (scrollRAF) cancelAnimationFrame(scrollRAF);
	scrollRAF = null;
}

function stopAutoScroll() {
	pauseAutoScroll();
	if (resumeAutoScrollTimer) clearTimeout(resumeAutoScrollTimer);
	resumeAutoScrollTimer = null;
}

// how long (ms) to wait after the user stops manually scrolling before
// auto-scroll picks back up again
const AUTO_SCROLL_RESUME_DELAY = 100;
let resumeAutoScrollTimer = null;

// manual scrolling pauses the auto-scroll so it doesn't fight the user, then
// resumes it a little while after the user stops scrolling by hand
function handleManualScroll() {
	if (!autoScrollEnabled) return;
	pauseAutoScroll();
	if (resumeAutoScrollTimer) clearTimeout(resumeAutoScrollTimer);
	resumeAutoScrollTimer = setTimeout(() => {
		resumeAutoScrollTimer = null;
		startAutoScroll();
	}, AUTO_SCROLL_RESUME_DELAY);
}

storyEl.addEventListener("wheel", handleManualScroll, { passive: true });
storyEl.addEventListener("touchmove", handleManualScroll, { passive: true });

// ---------- Transition: menu -> story screen ----------
function showStory() {
	hideRadio();
	menuEl.style.display = "none";
	storyEl.classList.add("visible");
	storyEl.scrollTop = 0;
	scheduleFlash();
	if (autoScrollEnabled) startAutoScroll();
}

// ---------- Transition: menu -> radio (fullscreen YouTube video) screen ----------
function showRadio() {
	if (!radioEl || !radioVideo) return;
	stopAutoScroll();
	stopFlashing = true;
	storyEl.classList.remove("visible");
	menuEl.style.display = "none";
	radioEl.classList.add("visible");
	if (audioEl && !audioEl.paused) audioEl.pause(); // don't fight the YouTube video's own sound
	if (!radioVideo.getAttribute("src")) {
		radioVideo.setAttribute("src", radioVideo.dataset.src);
	}
}

function hideRadio() {
	if (!radioEl || !radioVideo) return;
	radioEl.classList.remove("visible");
	radioVideo.removeAttribute("src");
}

// ---------- Transition: story/radio screen -> menu (browser Back button) ----------
function showMenu() {
	stopAutoScroll();
	stopFlashing = true;
	storyEl.classList.remove("visible");
	hideRadio();
	menuEl.style.display = "block";
	setMenuButtonActive(startMenuBtn, false);
	setMenuButtonActive(radioMenuBtn, false);
	// leaving the narrative always resets every photo back to its original
	// image/spot, so returning to Start shows the story fresh again
	if (window.resetStoryImages) window.resetStoryImages();
	if (window.resumeMenuSketch) window.resumeMenuSketch();
}

window.goToStoryScreen = function () {
	history.pushState({ view: "story" }, "", "#story");
	stopFlashing = false;
	setMenuButtonActive(startMenuBtn, true);
	if (window.pauseMenuSketch) window.pauseMenuSketch();
	showStory();
};

window.goToRadioScreen = function () {
	history.pushState({ view: "radio" }, "", "#radio");
	setMenuButtonActive(radioMenuBtn, true);
	if (window.pauseMenuSketch) window.pauseMenuSketch();
	showRadio();
};

if (startMenuBtn) {
	startMenuBtn.addEventListener("click", (event) => {
		event.stopPropagation();
		window.goToStoryScreen();
	});
}

if (radioMenuBtn) {
	radioMenuBtn.addEventListener("click", (event) => {
		event.stopPropagation();
		window.goToRadioScreen();
	});
}

if (autoScrollMenuBtn) {
	autoScrollMenuBtn.addEventListener("click", (event) => {
		event.stopPropagation();
		autoScrollEnabled = !autoScrollEnabled;
		setMenuButtonActive(autoScrollMenuBtn, autoScrollEnabled);
	});
}

if (audioMenuBtn) {
	audioMenuBtn.addEventListener("click", (event) => {
		event.stopPropagation();
		const shouldPlay = audioEl ? audioEl.paused : false;
		setMenuButtonActive(audioMenuBtn, shouldPlay);
		window.toggleAudioPlayback(shouldPlay);
	});
}

if (radioCloseBtn) {
	radioCloseBtn.addEventListener("click", () => {
		showMenu();
		history.replaceState({}, "", location.pathname);
	});
}

// respond to the browser's Back/Forward buttons
window.addEventListener("popstate", () => {
	if (location.hash === "#story") {
		showStory();
	} else if (location.hash === "#radio") {
		showRadio();
	} else {
		showMenu();
	}
});

// return to the p5 menu when the back arrow key, Escape, or browser Back key is pressed
window.addEventListener("keydown", (event) => {
	const onStory = storyEl.classList.contains("visible");
	const onRadio = radioEl && radioEl.classList.contains("visible");
	if (!onStory && !onRadio) return;
	if (event.key === "ArrowLeft" || event.key === "BrowserBack" || (onRadio && event.key === "Escape")) {
		event.preventDefault();
		showMenu();
		history.replaceState({}, "", location.pathname);
	}
});

// ---------- Slow, soft white flash — spread out across the whole story ----------
// Instead of an abrupt black<->white background swap, a translucent overlay
// fades gently in and back out over the entire screen, with long, randomized
// gaps between flashes so they feel occasional rather than jarring.
let stopFlashing = false;

function scheduleFlash() {
	if (!flashOverlay) return;
	const gap = randomBetween(14000, 32000); // long, spread-out gaps between flashes
	setTimeout(() => {
		if (stopFlashing || !storyEl.classList.contains("visible")) return;

		const fadeInMs = randomBetween(1400, 2600);
		const holdMs = randomBetween(150, 500);
		const fadeOutMs = randomBetween(1800, 3200);
		const peakOpacity = randomBetween(0.28, 0.55);

		flashOverlay.style.transition = `opacity ${fadeInMs}ms ease-in-out`;
		flashOverlay.style.opacity = peakOpacity.toFixed(2);

		setTimeout(() => {
			if (stopFlashing) return;
			flashOverlay.style.transition = `opacity ${fadeOutMs}ms ease-in-out`;
			flashOverlay.style.opacity = "0";
			setTimeout(scheduleFlash, fadeOutMs);
		}, fadeInMs + holdMs);
	}, gap);
}

function randomBetween(min, max) {
	return Math.random() * (max - min) + min;
}
