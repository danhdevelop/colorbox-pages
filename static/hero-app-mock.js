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
 *   - it takes the room it needs. The picture is out of the flow of
 *     the page while this file lives, and the page gives it the room
 *     it needs while the reader scrolls - step by step, and no more
 *     than the room the picture takes. The page never shows an empty
 *     place where the picture will be, and the picture is never drawn
 *     over the words of the page.
 *   - it answers. The parts of the picture that answer the mouse are
 *     transparent buttons written by the template; hovering one shows
 *     the sentence that explains the feature, clicking it opens the
 *     view of the application the feature belongs to. A reader
 *     without a mouse touches the part: the first touch shows the
 *     sentence, the second one opens the view.
 *
 * The page must work without this file: the picture is the picture,
 * the parts are hidden and nothing is opened. Nothing here writes a
 * text into the page that was not written there already.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* A reader without a mouse.  The browser says it with the media
     query of the pointer: the parts of the picture then answer the
     finger and not the mouse, the sentence that explains a part
     appears on the first touch, and the window of the feature opens
     on the second one. */
  var coarse = window.matchMedia("(hover: none), (pointer: coarse)");

  var section = document.querySelector("[data-hero]");
  var stage = section ? section.querySelector("[data-hero-stage]") : null;
  if (!section || !stage) {
    return;
  }

  var shot = section.querySelector(".hero-shot");
  var screen = section.querySelector("[data-hero-screen]");
  var copy = section.querySelector(".hero-copy");
  var tip = section.querySelector("[data-hero-tip]");
  var views = section.querySelectorAll("[data-hero-view]");
  var hotspots = section.querySelectorAll("[data-hero-hotspot]");

  var open = null;
  var opener = null;
  /* The part the finger has touched once: the next touch on it opens
     the window of the feature it belongs to. */
  var armed = null;
  var plan = null;
  var waiting = false;
  var basePadding = 0;
  var room = -1;

  /* ---------------------------------------------------------------- */
  /* The growth of the picture.                                        */
  /* ---------------------------------------------------------------- */

  /* The room the page gives to the picture under the copy. The room is
     handed out while the reader scrolls and it is never more than the
     room the picture takes: the picture is drawn over it, so the page
     never shows an empty place where the picture will be. */
  function paddingOfThePage() {
    var previous = section.style.paddingBottom;
    section.style.paddingBottom = "";
    var value = parseFloat(getComputedStyle(section).paddingBottom) || 0;
    section.style.paddingBottom = previous;
    return value;
  }

  function giveRoom(value) {
    var wanted = value > 0 ? value : 0;
    if (room >= 0 && Math.abs(wanted - room) < 0.5) {
      return;
    }
    room = wanted;
    section.style.paddingBottom = (basePadding + wanted).toFixed(1) + "px";
  }

  /* The two places of the picture: the small one beside the copy, and
     the one that fills the width of the page. They are measured once
     (and again when the window of the reader changes), never on every
     frame of the scroll. */
  function measure() {
    if (!copy || !shot || !screen) {
      return;
    }

    /* The truth is the place of the picture before it is moved. */
    stage.style.transform = "";

    var words = copy.getBoundingClientRect();
    var area = section.getBoundingClientRect();
    if (!area.width) {
      return;
    }

    basePadding = paddingOfThePage();
    room = -1;

    /* The place the picture ends in: the width of the page, under the
       copy. The picture is out of the flow of the page, so the script
       puts it there. The place is not measured, because the picture
       arrives with a small movement and a measured place would be the
       place of the movement. */
    var gap = 32;
    var finalLeft = words.left;
    var finalTop = words.bottom + gap;
    shot.style.top = (finalTop - area.top).toFixed(1) + "px";

    /* The size of the picture is measured. The scale of the picture
       does not change the size of the drawing itself, but the words of
       the caption and of the sentence under the picture keep their size
       on the screen - so the height of the picture is the height of the
       drawing times the scale, plus the words, which are always the
       same size. */
    stage.style.setProperty("--hero-scale", "1");
    var final = stage.getBoundingClientRect();
    var finalWidth = final.width;
    var finalHeight = final.height;
    var screenHeight = screen.getBoundingClientRect().height;
    var constant = finalHeight - screenHeight;
    if (!finalWidth) {
      return;
    }

    /* Where the picture starts, before the reader scrolls.
       It stands beside the copy when there is room for it there, and
       under the copy when there is not: a picture that stands on the
       words of the page is a picture that hides them. */
    var free = area.right - gap - words.right;
    var beside = free >= 320;
    var width;
    var height;
    var left;
    var top;

    if (beside) {
      /* The room beside the copy is the width of the picture. */
      width = Math.min(free, 560);
      height = screenHeight * (width / finalWidth) + constant;
      left = words.right + gap;
      top = words.top + (words.height - height) / 2;
    } else {
      /* The page is too narrow for two columns: the picture keeps the
         place it has in the page, under the copy, and it grows from
         there to the width of the page. */
      width = finalWidth * 0.72;
      height = screenHeight * (width / finalWidth) + constant;
      left = finalLeft + (finalWidth - width) / 2;
      top = finalTop;
    }

    plan = {
      scale: width / finalWidth,
      dx: left - finalLeft,
      dy: top - finalTop,
      range: Math.max(240, words.height + 48),
      finalTop: finalTop,
      screenHeight: screenHeight,
      constant: constant,
      copyBottom: words.bottom
    };

    /* A reader who asked for less motion gets the picture as it is:
       the page gives it the room it needs, once and for good. */
    if (calm.matches) {
      stage.style.setProperty("--hero-scale", "1");
      giveRoom(plan.finalTop + plan.screenHeight + plan.constant - plan.copyBottom);
    }
  }

  function paint() {
    if (!plan) {
      return;
    }

    var scrolled = window.scrollY || window.pageYOffset || 0;
    var raw = scrolled / plan.range;
    var passed = raw < 0 ? 0 : raw > 1 ? 1 : raw;
    var eased = passed * passed * (3 - 2 * passed);

    var scale = plan.scale + (1 - plan.scale) * eased;
    var dx = plan.dx * (1 - eased);
    var dy = plan.dy * (1 - eased);

    /* The room the picture takes under the copy, and no more. */
    giveRoom(
      plan.finalTop + dy + plan.screenHeight * scale + plan.constant - plan.copyBottom
    );

    if (passed >= 0.999) {
      /* The picture is in its place: the transform is removed, so the
         picture is drawn as it is and not as a picture of a picture. */
      stage.style.transform = "";
      stage.style.setProperty("--hero-scale", "1");
      return;
    }

    stage.style.setProperty("--hero-scale", scale.toFixed(4));
    stage.style.transform =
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
    });
  }

  /* ---------------------------------------------------------------- */
  /* The sentence that explains a part.                                */
  /* ---------------------------------------------------------------- */

  /* A reader without a mouse.  The class on the root of the page is
     set by the browser's answer about the pointer, and it is read
     again here, so the parts of the picture change their behaviour
     when the reader touches them. */
  function touchMode() {
    return coarse.matches || root.classList.contains("hero-touch");
  }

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
    /* The card of a reader without a mouse is bigger: the picture is
       small on a phone, the words are not. */
    tip.classList.toggle("hero-tip--touch", touchMode());
    tip.hidden = false;
    placeTip(element);
  }

  function hideTip() {
    if (tip) {
      tip.hidden = true;
    }
  }

  /* The part forgets that it was touched, and the ring around it
     goes away.  The mark of a part that was touched stays until
     another part is touched: the reader must be able to find it
     again. */
  function disarm() {
    if (armed) {
      armed.classList.remove("app-hotspot--armed");
      armed = null;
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
  /* The windows the parts open.                                         */
  /* ---------------------------------------------------------------- */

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
      /* A finger has no hover: the mouse events a touch leaves behind
         must not open a card the reader did not ask for. */
      if (touchMode()) {
        return;
      }
      showTip(element);
    });
    element.addEventListener("mouseleave", function () {
      if (touchMode()) {
        return;
      }
      hideTip();
    });
    element.addEventListener("focus", function () {
      showTip(element);
    });
    element.addEventListener("blur", hideTip);
    /* The parts inside a window of the application: the first touch on
       one of them explains it. */
    element.addEventListener("click", function () {
      if (touchMode() && !element.hasAttribute("data-hero-hotspot")) {
        showTip(element);
      }
    });
  }

  hotspots.forEach(function (hotspot) {
    wireParts(hotspot);

    hotspot.addEventListener("click", function (event) {
      event.stopPropagation();
      if (touchMode() && armed !== hotspot) {
        /* The first touch on a part explains it; the second one opens
           the window of the feature it belongs to.  The mark of the
           part that was touched stays: the reader must be able to
           find it again. */
        disarm();
        armed = hotspot;
        armed.classList.add("app-hotspot--armed");
        showTip(hotspot);
        return;
      }
      hideTip();
      openView(hotspot.getAttribute("data-target"), hotspot);
    });
  });

  views.forEach(function (view) {
    view.querySelectorAll("[data-tip-text]").forEach(function (part) {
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
    /* A touch outside the part that was touched takes the card away.
       The mark of the part stays: the reader must be able to find it
       again. */
    if (armed && !armed.contains(event.target)) {
      hideTip();
    }
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () {
    measure();
    grow();
  });

  /* ---------------------------------------------------------------- */
  /* The start.                                                        */
  /* ---------------------------------------------------------------- */

  function start() {
    /* The page knows the reader has no mouse: from now on the parts
       of the picture answer the finger. */
    if (coarse.matches) {
      root.classList.add("hero-touch");
    }
    /* The picture leaves the flow of the page: the page gives it the
       room it needs while the reader scrolls. */
    section.classList.add("hero-live");
    measure();
    grow();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
