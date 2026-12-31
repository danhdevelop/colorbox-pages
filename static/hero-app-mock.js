/* The mock of the application on the hero of the landing page.
 *
 * The picture of the hero is a real picture of the window of the
 * application. This file gives it the two things a picture of a
 * product cannot have on its own:
 *
 *   - it grows. While the reader scrolls, the picture leaves the small
 *     place it starts in, beside the copy, and grows until it fills
 *     the width of the page. The movement is a transform (nothing in
 *     the page is measured again on every frame) and a reader who
 *     asked for less motion gets the page without it.
 *   - it answers. The parts of the picture that answer the mouse are
 *     transparent buttons written by the template; hovering one shows
 *     the sentence that explains the feature, clicking it opens the
 *     view of the application the feature belongs to.
 *
 * The page must work without this file: the picture is the picture,
 * the parts are hidden and nothing is opened. Nothing here writes a
 * text into the page that was not written there already.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  var section = document.querySelector("[data-hero]");
  var frame = document.querySelector("[data-hero-window]");
  if (!section || !frame) {
    return;
  }

  var screen = document.querySelector("[data-hero-screen]");
  var copy = section.querySelector(".hero-copy");
  var tip = section.querySelector("[data-hero-tip]");
  var views = section.querySelectorAll("[data-hero-view]");
  var hotspots = section.querySelectorAll("[data-hero-hotspot]");

  var open = null;
  var opener = null;
  var plan = null;
  var waiting = false;

  /* ---------------------------------------------------------------- */
  /* The growth of the picture.                                        */
  /* ---------------------------------------------------------------- */

  /* The two places of the picture: the small one beside the copy, and
     the one that fills the width of the page. They are measured once
     (and again when the window of the reader changes), never on every
     frame of the scroll. */
  function measure() {
    if (!screen || !copy) {
      return;
    }

    /* The truth is the place of the picture before it is moved. */
    frame.style.transform = "";

    var final = screen.getBoundingClientRect();
    var words = copy.getBoundingClientRect();
    var area = section.getBoundingClientRect();
    if (!final.width || !area.width) {
      return;
    }

    /* Where the picture starts, before the reader scrolls.
       It stands beside the copy when there is room for it there, and
       under the copy when there is not: a picture that stands on the
       words of the page is a picture that hides them. */
    var gap = 32;
    var room = area.right - gap - words.right;
    var beside = room >= 320;
    var width;
    var height;
    var left;
    var top;

    if (beside) {
      /* The room beside the copy is the width of the picture. */
      width = Math.min(room, 560);
      height = width * (final.height / final.width);
      left = words.right + gap;
      top = words.top + (words.height - height) / 2;
    } else {
      /* The page is too narrow for two columns: the picture keeps the
         place it has in the page, under the copy, and it grows from
         there to the width of the page. */
      width = final.width * 0.72;
      height = width * (final.height / final.width);
      left = area.left + (area.width - width) / 2;
      top = final.top + (final.height - height) / 2;
    }

    plan = {
      scale: width / final.width,
      dx: left - final.left,
      dy: top - final.top,
      range: Math.max(240, words.height + 48)
    };
  }

  function paint() {
    if (!plan) {
      return;
    }

    var scrolled = window.scrollY || window.pageYOffset || 0;
    var raw = scrolled / plan.range;
    var passed = raw < 0 ? 0 : raw > 1 ? 1 : raw;
    var eased = passed * passed * (3 - 2 * passed);

    if (passed >= 0.999) {
      /* The picture is in its place: the transform is removed, so the
         picture is drawn as it is and not as a picture of a picture. */
      frame.style.transform = "";
      frame.style.setProperty("--hero-scale", "1");
      return;
    }

    var scale = plan.scale + (1 - plan.scale) * eased;
    var dx = plan.dx * (1 - eased);
    var dy = plan.dy * (1 - eased);

    frame.style.setProperty("--hero-scale", scale.toFixed(4));
    frame.style.transform =
      "translate(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px) " +
      "scale(" + scale.toFixed(4) + ")";
  }

  function grow() {
    if (calm.matches) {
      return;
    }
    paint();
  }

  function onScroll() {
    if (waiting) {
      return;
    }
    waiting = true;
    requestAnimationFrame(function () {
      waiting = false;
      grow();
      placeViews();
    });
  }

  /* ---------------------------------------------------------------- */
  /* The sentence that explains a part.                                */
  /* ---------------------------------------------------------------- */

  function showTip(element) {
    if (!tip) {
      return;
    }
    var text = element.getAttribute("data-tip-text");
    if (!text) {
      return;
    }
    var heading = document.createElement("span");
    heading.className = "hero-tip-title";
    var name = element.querySelector("[data-tip-title]");
    heading.textContent = name ? name.textContent.trim() : "";

    var body = document.createElement("span");
    body.textContent = text;

    tip.replaceChildren(heading, body);
    tip.hidden = false;
    placeTip(element);
  }

  function hideTip() {
    if (tip) {
      tip.hidden = true;
    }
  }

  function placeTip(element) {
    if (!tip) {
      return;
    }
    var box = element.getBoundingClientRect();
    var area = section.getBoundingClientRect();
    var width = tip.offsetWidth;
    var height = tip.offsetHeight;

    var left = box.left - area.left + box.width / 2 - width / 2;
    if (left < 8) {
      left = 8;
    }
    if (left + width > area.width - 8) {
      left = area.width - width - 8;
    }
    if (left < 8) {
      left = 8;
    }

    var top = box.bottom - area.top + 8;
    if (top + height > area.height - 8) {
      top = box.top - area.top - height - 8;
    }
    if (top < 8) {
      top = 8;
    }

    tip.style.left = left.toFixed(0) + "px";
    tip.style.top = top.toFixed(0) + "px";
  }

  /* ---------------------------------------------------------------- */
  /* The views the parts open.                                         */
  /* ---------------------------------------------------------------- */

  function placeViews() {
    if (!open || !screen) {
      return;
    }
    var box = screen.getBoundingClientRect();
    var area = section.getBoundingClientRect();
    open.style.left = (box.left - area.left).toFixed(0) + "px";
    open.style.top = (box.top - area.top).toFixed(0) + "px";
    open.style.width = box.width.toFixed(0) + "px";
    open.style.height = box.height.toFixed(0) + "px";
  }

  function openView(name, from) {
    var wanted = null;
    views.forEach(function (view) {
      if (view.getAttribute("data-hero-view") === name) {
        wanted = view;
      }
    });
    if (!wanted) {
      return;
    }

    views.forEach(function (view) {
      view.hidden = view !== wanted;
    });

    open = wanted;
    opener = from || null;
    placeViews();
    open.hidden = false;

    var close = open.querySelector("[data-close-view]");
    if (close) {
      close.focus();
    }
  }

  function closeView() {
    if (!open) {
      return;
    }
    var back = opener;
    open.hidden = true;
    open = null;
    opener = null;
    if (back && back.focus) {
      back.focus();
    }
  }

  /* ---------------------------------------------------------------- */
  /* The wiring.                                                       */
  /* ---------------------------------------------------------------- */

  function wireParts(element) {
    element.addEventListener("mouseenter", function () {
      showTip(element);
    });
    element.addEventListener("mouseleave", hideTip);
    element.addEventListener("focus", function () {
      showTip(element);
    });
    element.addEventListener("blur", hideTip);
  }

  hotspots.forEach(function (hotspot) {
    wireParts(hotspot);

    hotspot.addEventListener("click", function (event) {
      event.stopPropagation();
      hideTip();
      openView(hotspot.getAttribute("data-target"), hotspot);
    });
  });

  views.forEach(function (view) {
    view.querySelectorAll(".hero-view-part").forEach(function (part) {
      wireParts(part);
    });

    var close = view.querySelector("[data-close-view]");
    if (close) {
      close.addEventListener("click", function (event) {
        event.stopPropagation();
        closeView();
      });
    }

    /* A click that is not on the card is a click outside of it. */
    view.addEventListener("click", function (event) {
      if (event.target === view) {
        closeView();
      }
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && open) {
      closeView();
    }
  });

  document.addEventListener("click", function (event) {
    if (open && !open.contains(event.target)) {
      closeView();
    }
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () {
    measure();
    grow();
    placeViews();
  });

  /* ---------------------------------------------------------------- */
  /* The start.                                                        */
  /* ---------------------------------------------------------------- */

  function start() {
    measure();
    grow();
    placeViews();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
