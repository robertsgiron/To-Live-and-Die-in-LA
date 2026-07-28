// ============================================================
//  STORY INTERACTIONS
//  Double-clicking any numbered photo turns it into the shared
//  plasticobject.png. While an image is showing the plastic
//  object it can be:
//    - dragged anywhere on the page (it scrolls along with the
//      rest of the content, since it's positioned inside the
//      scrolling story column rather than pinned to the viewport)
//    - resized by dragging the small handle at its bottom-right
//      corner -- dragging non-uniformly (more in one direction
//      than the other) also changes its shape, not just its size
//  Double-clicking again returns the photo to its original spot.
// ============================================================

(function () {
  const PLASTIC_SRC = "plasticobject.png";
  const MIN_SIZE = 60; // px, smallest the plastic object can be resized to
  const storyEl = document.getElementById("story");

  // every image's reset function gets collected here so the whole story can
  // be restored to its original photos in one call (used when the user
  // leaves the narrative back to the main menu, so it's fresh again next time)
  const resetFns = [];
  // every plastic-mode image's rescale function gets collected here so the
  // whole story can be kept in sync with the window's size/shape in one pass
  const rescaleFns = [];

  // how close to the top/bottom edge of the screen (in px) the object needs
  // to get before the page starts auto-scrolling to follow it
  const EDGE_ZONE = 100;
  // fastest the page will auto-scroll when the object is right at the edge
  const EDGE_SCROLL_MAX_SPEED = 22;

  function initStoryImage(img) {
    const storyContent = document.querySelector(".story-content");
    const ogSrc = img.dataset.og || img.getAttribute("src");

    let isPlastic = false;

    // move-drag state
    let isDragging = false;
    let dragMoved = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let lastClientX = 0;
    let lastClientY = 0;
    let edgeScrollRAF = null;

    // resize-drag state
    let isResizing = false;
    let resizeStartX = 0;
    let resizeStartY = 0;
    let resizeStartW = 0;
    let resizeStartH = 0;

    // the resize handle lives alongside the image inside .story-content so it
    // shares the same positioning context (an <img> can't have children)
    const handle = document.createElement("div");
    handle.className = "plastic-resize-handle";
    if (storyContent) storyContent.appendChild(handle);

    function render() {
      img.src = isPlastic ? PLASTIC_SRC : ogSrc;
    }

    function positionHandleToImage() {
      if (!storyContent) return;
      const contentRect = storyContent.getBoundingClientRect();
      const imgRect = img.getBoundingClientRect();
      const handleSize = 18;
      handle.style.left = imgRect.right - contentRect.left - handleSize / 2 + "px";
      handle.style.top = imgRect.bottom - contentRect.top - handleSize / 2 + "px";
    }

    // re-anchors the object to a given viewport point (used by both normal
    // drag moves and by the edge-auto-scroll loop below, since scrolling the
    // page shifts .story-content under a pointer that hasn't itself moved)
    function updateImagePosition(clientX, clientY) {
      if (!storyContent) return;
      const contentRect = storyContent.getBoundingClientRect();
      img.style.left = clientX - dragOffsetX - contentRect.left + "px";
      img.style.top = clientY - dragOffsetY - contentRect.top + "px";
      positionHandleToImage();
    }

    // while dragging near the top or bottom of the screen, scroll the page
    // so the object can be carried further up/down the long story
    function edgeScrollStep() {
      if (!isDragging || !storyEl) {
        edgeScrollRAF = null;
        return;
      }
      const vh = window.innerHeight;
      let delta = 0;
      if (lastClientY < EDGE_ZONE) {
        delta = -EDGE_SCROLL_MAX_SPEED * (1 - lastClientY / EDGE_ZONE);
      } else if (lastClientY > vh - EDGE_ZONE) {
        delta = EDGE_SCROLL_MAX_SPEED * (1 - (vh - lastClientY) / EDGE_ZONE);
      }
      if (delta !== 0) {
        storyEl.scrollTop += delta;
        updateImagePosition(lastClientX, lastClientY);
      }
      edgeScrollRAF = requestAnimationFrame(edgeScrollStep);
    }

    // ---- keep the plastic object's size/position scaling with the window ----
    // (window size AND shape -- i.e. aspect ratio -- both matter, e.g. rotating
    // a phone). We remember the object's box as a fraction of .story-content's
    // width/height at the moment it was last placed, then re-derive real px
    // from those fractions whenever the window is resized, so it always
    // occupies the same relative spot/size/shape instead of staying pinned to
    // whatever pixel values it had at the old window size.
    let relLeft = 0, relTop = 0, relWidth = 0, relHeight = 0;
    let hasRelBox = false;

    function captureRelativeBox() {
      if (!storyContent) return;
      const contentRect = storyContent.getBoundingClientRect();
      if (!contentRect.width || !contentRect.height) return;
      relLeft = (parseFloat(img.style.left) || 0) / contentRect.width;
      relTop = (parseFloat(img.style.top) || 0) / contentRect.height;
      relWidth = (parseFloat(img.style.width) || 0) / contentRect.width;
      relHeight = (parseFloat(img.style.height) || 0) / contentRect.height;
      hasRelBox = true;
    }

    function rescaleToWindow() {
      if (!isPlastic || !storyContent || !hasRelBox) return;
      const contentRect = storyContent.getBoundingClientRect();
      if (!contentRect.width || !contentRect.height) return;
      img.style.left = relLeft * contentRect.width + "px";
      img.style.top = relTop * contentRect.height + "px";
      img.style.width = Math.max(MIN_SIZE, relWidth * contentRect.width) + "px";
      img.style.height = Math.max(MIN_SIZE, relHeight * contentRect.height) + "px";
      positionHandleToImage();
    }

    function enterPlasticMode() {
      if (!storyContent) return;
      const contentRect = storyContent.getBoundingClientRect();
      const imgRect = img.getBoundingClientRect();
      const parent = img.parentElement;

      // reserve the space the image used to occupy so the row/text
      // around it doesn't collapse once the image is pulled out of flow
      if (parent) parent.style.minHeight = imgRect.height + "px";

      // switch from normal flow to absolute positioning anchored inside
      // .story-content, using coordinates relative to that container so
      // the object scrolls naturally along with the page
      img.style.width = imgRect.width + "px";
      img.style.height = imgRect.height + "px";
      img.style.left = imgRect.left - contentRect.left + "px";
      img.style.top = imgRect.top - contentRect.top + "px";
      img.style.margin = "0";
      img.classList.add("is-plastic");

      handle.classList.add("visible");
      positionHandleToImage();
      captureRelativeBox();
    }

    function exitPlasticMode() {
      img.classList.remove("is-plastic", "is-dragging");
      img.style.position = "";
      img.style.left = "";
      img.style.top = "";
      img.style.width = "";
      img.style.height = "";
      img.style.margin = "";

      const parent = img.parentElement;
      if (parent) parent.style.minHeight = "";

      handle.classList.remove("visible");
      hasRelBox = false;
    }

    // restores this photo to its original image and normal (non-plastic)
    // spot in the page, whatever state it was left in
    function resetImage() {
      if (isPlastic) {
        isPlastic = false;
        exitPlasticMode();
      }
      render();
    }
    resetFns.push(resetImage);

    img.addEventListener("dblclick", function (event) {
      event.preventDefault();
      isPlastic = !isPlastic;
      if (isPlastic) {
        enterPlasticMode();
      } else {
        exitPlasticMode();
      }
      render();
    });

    // ---- move: drag the plastic object anywhere, it scrolls with the page ----
    img.addEventListener("pointerdown", function (event) {
      if (!isPlastic) return;
      isDragging = true;
      dragMoved = false;
      const rect = img.getBoundingClientRect();
      dragOffsetX = event.clientX - rect.left;
      dragOffsetY = event.clientY - rect.top;
      lastClientX = event.clientX;
      lastClientY = event.clientY;
      img.classList.add("is-dragging");
      if (img.setPointerCapture) {
        try {
          img.setPointerCapture(event.pointerId);
        } catch (e) {
          /* ignore */
        }
      }
      if (!edgeScrollRAF) edgeScrollRAF = requestAnimationFrame(edgeScrollStep);
    });

    img.addEventListener("pointermove", function (event) {
      if (!isDragging) return;
      dragMoved = true;
      lastClientX = event.clientX;
      lastClientY = event.clientY;
      updateImagePosition(event.clientX, event.clientY);
    });

    function endDrag(event) {
      if (!isDragging) return;
      isDragging = false;
      if (edgeScrollRAF) {
        cancelAnimationFrame(edgeScrollRAF);
        edgeScrollRAF = null;
      }
      img.classList.remove("is-dragging");
      if (img.releasePointerCapture && event && event.pointerId != null) {
        try {
          img.releasePointerCapture(event.pointerId);
        } catch (e) {
          /* ignore */
        }
      }
      captureRelativeBox();
    }

    img.addEventListener("pointerup", endDrag);
    img.addEventListener("pointercancel", endDrag);
    img.addEventListener("click", function () {
      // swallow the click that follows a drag so it doesn't do anything unexpected
      if (dragMoved) dragMoved = false;
    });

    // avoid the browser's native image drag/ghost interfering with our own drag
    img.addEventListener("dragstart", function (event) {
      event.preventDefault();
    });

    // ---- resize: drag the corner handle to stretch/squash (size + shape) ----
    handle.addEventListener("pointerdown", function (event) {
      if (!isPlastic) return;
      event.stopPropagation();
      isResizing = true;
      resizeStartX = event.clientX;
      resizeStartY = event.clientY;
      resizeStartW = img.getBoundingClientRect().width;
      resizeStartH = img.getBoundingClientRect().height;
      if (handle.setPointerCapture) {
        try {
          handle.setPointerCapture(event.pointerId);
        } catch (e) {
          /* ignore */
        }
      }
    });

    handle.addEventListener("pointermove", function (event) {
      if (!isResizing) return;
      const deltaX = event.clientX - resizeStartX;
      const deltaY = event.clientY - resizeStartY;
      const newWidth = Math.max(MIN_SIZE, resizeStartW + deltaX);
      const newHeight = Math.max(MIN_SIZE, resizeStartH + deltaY);
      img.style.width = newWidth + "px";
      img.style.height = newHeight + "px";
      positionHandleToImage();
    });

    function endResize(event) {
      if (!isResizing) return;
      isResizing = false;
      if (handle.releasePointerCapture && event && event.pointerId != null) {
        try {
          handle.releasePointerCapture(event.pointerId);
        } catch (e) {
          /* ignore */
        }
      }
      captureRelativeBox();
    }

    handle.addEventListener("pointerup", endResize);
    handle.addEventListener("pointercancel", endResize);

    rescaleFns.push(rescaleToWindow);
  }

  function init() {
    const images = document.querySelectorAll(".story-img");
    images.forEach(initStoryImage);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // ---- restore every photo to its original image/spot (used when leaving
  // the narrative back to the main menu, so it's fresh again next visit) ----
  window.resetStoryImages = function () {
    resetFns.forEach(function (fn) {
      fn();
    });
  };

  // ---- keep dragged/resized plastic objects scaled to the window's current
  // size and shape (e.g. resizing the browser, or rotating a phone). One
  // shared, rAF-debounced listener for all photos avoids piling up dozens of
  // separate resize handlers, which matters most on mobile where "resize" can
  // fire repeatedly as the address bar shows/hides. ----
  let resizeRAF = null;
  function handleWindowResize() {
    if (resizeRAF) return;
    resizeRAF = requestAnimationFrame(function () {
      resizeRAF = null;
      rescaleFns.forEach(function (fn) {
        fn();
      });
    });
  }
  window.addEventListener("resize", handleWindowResize);
  window.addEventListener("orientationchange", handleWindowResize);
})();
