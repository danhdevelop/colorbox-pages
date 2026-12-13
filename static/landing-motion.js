/* The motion of the landing page.
 *
 * The stylesheet landing-motion.css holds the movement; this file
 * holds the observation that starts it. The rules are:
 *
 *   - The page must be readable without this file. Everything it
 *     starts is additive, and the stylesheet only hides anything once
 *     the class "motion-ready" is on <html>.
 *   - A visitor who asked for less motion gets nothing. The script
 *     reads the same preference the stylesheet reads and stops.
 *   - Nothing here writes into the text of the page. The counter is
 *     the one exception, and it only ever writes the number that was
 *     already written there.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* The page may be asked to calm down while it is open. */
  function wantsMotion() {
    return !calm.matches;
  }

  /* Marking the page is what allows the stylesheet to hide the
     elements that are about to be revealed. */
  root.classList.add("motion-ready");

  /* ---------------------------------------------------------------- */
  /* The elements that arrive when the reader reaches them.             */
  /* ---------------------------------------------------------------- */

  var REVEAL_SELECTOR = [
    ".section-head",
    ".card",
    ".cap-item",
    ".compare-col",
    ".role-maker",
    ".matrix-item",
    ".shot",
    ".guide-item",
    ".steps li",
    ".faq-item",
    ".figure",
    ".cta",
    ".hero-stats li"
  ].join(", ");

  function markRevealTargets() {
    var targets = document.querySelectorAll(REVEAL_SELECTOR);

    /* The delay of a card follows its place in its own row, so a row
       of cards arrives one after the other instead of all at once. */
    var groups = new Map();
    targets.forEach(function (element) {
      var parent = element.parentElement;
      if (!groups.has(parent)) {
        groups.set(parent, 0);
      }
      var place = groups.get(parent);
      groups.set(parent, place + 1);
      var delay = Math.min(place * 0.07, 0.35);
      element.classList.add("reveal");
      element.style.setProperty("--reveal-delay", delay.toFixed(2) + "s");
    });

    return targets;
  }

  function startReveal() {
    var targets = markRevealTargets();

    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (element) {
        element.classList.add("is-visible");
      });
      return;
    }

    var pending = new Set();

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
            pending.delete(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    targets.forEach(function (element) {
      pending.add(element);
      observer.observe(element);
    });

    /* A jump that skips the places between - the key End, an address in
       the bar, a link to a section - leaves the elements it passed
       behind, invisible. They are above the reader now, so they are
       shown. */
    function showWhatIsAbove() {
      var height = window.innerHeight;
      pending.forEach(function (element) {
        if (element.getBoundingClientRect().top < height) {
          element.classList.add("is-visible");
          observer.unobserve(element);
          pending.delete(element);
        }
      });
    }

    window.addEventListener("scroll", showWhatIsAbove, { passive: true });
    window.addEventListener("resize", showWhatIsAbove, { passive: true });
  }

  /* ---------------------------------------------------------------- */
  /* The number that counts itself up.                                 */
  /* ---------------------------------------------------------------- */

  function startCounters() {
    var counters = document.querySelectorAll("[data-count]");

    counters.forEach(function (element) {
      var target = parseFloat(element.getAttribute("data-count"));
      var suffix = element.getAttribute("data-count-suffix") || "";
      if (!isFinite(target)) {
        return;
      }

      function count() {
        var start = performance.now();
        var duration = 1200;

        function tick(now) {
          var passed = Math.min(1, (now - start) / duration);
          var eased = 1 - Math.pow(1 - passed, 3);
          element.textContent = Math.round(target * eased) + suffix;
          if (passed < 1) {
            requestAnimationFrame(tick);
          }
        }

        requestAnimationFrame(tick);
      }

      if (!("IntersectionObserver" in window)) {
        return;
      }

      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              count();
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.6 }
      );

      observer.observe(element);
    });
  }

  /* ---------------------------------------------------------------- */
  /* The progress bar, the pictures and the light under the mouse.      */
  /* ---------------------------------------------------------------- */

  function startScroll() {
    var figures = document.querySelectorAll(".figure");
    var waiting = false;

    function paint() {
      var height = window.innerHeight;

      figures.forEach(function (figure) {
        var box = figure.getBoundingClientRect();
        var middle = (box.top + box.height / 2 - height / 2) / height;
        /* The picture may only travel a little: a large offset would
           look like the page is broken rather than alive. */
        var travel = Math.max(-26, Math.min(26, middle * -26));
        figure.style.setProperty("--parallax", travel.toFixed(1) + "px");
      });

      var page = document.documentElement;
      var scrollable = page.scrollHeight - height;
      var done = scrollable > 0 ? window.scrollY / scrollable : 0;
      page.style.setProperty("--progress", Math.min(1, Math.max(0, done)).toFixed(4));

      waiting = false;
    }

    function onScroll() {
      if (!waiting) {
        waiting = true;
        requestAnimationFrame(paint);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    paint();
  }

  function startPointerLight() {
    if (!window.matchMedia("(pointer: fine)").matches) {
      return;
    }

    root.classList.add("pointer-fine");

    var targetX = window.innerWidth / 2;
    var targetY = window.innerHeight / 2;
    var lightX = targetX;
    var lightY = targetY;

    window.addEventListener(
      "pointermove",
      function (event) {
        targetX = event.clientX;
        targetY = event.clientY;
      },
      { passive: true }
    );

    /* The light follows the mouse with a delay, so it glides instead
       of sticking to the pointer. */
    (function glide() {
      lightX += (targetX - lightX) * 0.08;
      lightY += (targetY - lightY) * 0.08;
      root.style.setProperty("--mx", lightX.toFixed(1) + "px");
      root.style.setProperty("--my", lightY.toFixed(1) + "px");
      requestAnimationFrame(glide);
    })();
  }

  /* ---------------------------------------------------------------- */
  /* The light that follows the mouse over a card.                      */
  /* ---------------------------------------------------------------- */

  function startCardLight() {
    document.querySelectorAll(".card").forEach(function (card) {
      card.addEventListener(
        "pointermove",
        function (event) {
          var box = card.getBoundingClientRect();
          card.style.setProperty(
            "--px",
            (((event.clientX - box.left) / box.width) * 100).toFixed(1) + "%"
          );
          card.style.setProperty(
            "--py",
            (((event.clientY - box.top) / box.height) * 100).toFixed(1) + "%"
          );
        },
        { passive: true }
      );
    });
  }

  /* ---------------------------------------------------------------- */
  /* The navigation says where the reader is.                           */
  /* ---------------------------------------------------------------- */

  function startScrollSpy() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll('.landing-links a[href^="#"]')
    );
    if (!links.length || !("IntersectionObserver" in window)) {
      return;
    }

    var sections = links
      .map(function (link) {
        return document.querySelector(link.getAttribute("href"));
      })
      .filter(Boolean);

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            return;
          }
          links.forEach(function (link) {
            var isHere = link.getAttribute("href") === "#" + entry.target.id;
            link.classList.toggle("is-active", isHere);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );

    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  /* ---------------------------------------------------------------- */
  /* The start.                                                        */
  /* ---------------------------------------------------------------- */

  function start() {
    if (!wantsMotion()) {
      return;
    }
    startReveal();
    startCounters();
    startScroll();
    startPointerLight();
    startCardLight();
    startScrollSpy();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
