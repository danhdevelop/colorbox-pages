/**
 * The machine of the reader, and the platform he picks.
 *
 * The page carries the files of the release and the platform each of
 * them runs on. The browser reads the platform of the reader on its
 * own, and the guide of the installation shows him the guide of his
 * own platform: one button, the file of the machine of the reader.
 *
 * A reader whose platform the browser cannot name - or whose platform
 * has no file of its own - gets the first platform of the page, and
 * the box of the platform lets him pick another one.
 */
(function () {
  "use strict";

  // The name of the place where the browser keeps the platform of the
  // reader, so that the choice follows him from one page to the next.
  var STORAGE_KEY = "colorbox.platform";

  /**
   * Apply the choice of the reader: show the parts of the page that
   * belong to his platform, and hide the parts of the others.
   *
   * @param {string} key The platform of the reader.
   * @returns {void}
   */
  function applySelection(key) {
    var panels = document.querySelectorAll("[data-platform-panel]");
    for (var index = 0; index < panels.length; index += 1) {
      var panel = panels[index];
      var isTheOne = panel.getAttribute("data-platform-panel") === key;
      panel.classList.toggle("is-selected", isTheOne);
    }
    var choices = document.querySelectorAll("[data-platform-choice]");
    for (var other = 0; other < choices.length; other += 1) {
      var choice = choices[other];
      choice.classList.toggle(
        "is-selected",
        choice.getAttribute("data-platform-choice") === key
      );
    }
  }

  /**
   * Say that the platform of the reader is the one of the browser, and
   * show its part of the page.
   *
   * @param {Object} target The file of the platform of the reader.
   * @returns {void}
   */
  function choosePlatform(target) {
    var choice = document.querySelector(
      '[data-platform-choice="' + target.key + '"]'
    );
    if (!choice) {
      return;
    }
    var input = choice.querySelector('input[name="install-platform"]');
    if (input) {
      input.checked = true;
    }
    applySelection(target.key);
    choice.classList.add("is-detected");
    var badge = choice.querySelector("[data-detected-badge]");
    if (badge) {
      badge.hidden = false;
    }
    var hint = document.querySelector("[data-platform-hint]");
    if (hint) {
      hint.hidden = false;
    }
    // The file of the machine of the reader is taken in one click: the
    // browser chose the platform, the reader did not pick it.
    var button = document.querySelector(
      '[data-platform-panel="' + target.key + '"] a[data-download-platform]'
    );
    if (button) {
      button.setAttribute("data-download-method", "one-click");
    }
  }

  /**
   * The platform of the reader, kept between the pages.
   *
   * The reader picks his platform once, in the guide of the
   * installation, and the page of the files follows the choice. The
   * browser keeps it for him.
   *
   * @returns {string} The platform of the reader, or an empty string.
   */
  function readChoice() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) || "";
    } catch (error) {
      return "";
    }
  }

  /**
   * Keep the platform of the reader, for the pages that come after.
   *
   * @param {string} key The platform of the reader.
   * @returns {void}
   */
  function rememberChoice(key) {
    try {
      window.localStorage.setItem(STORAGE_KEY, key);
    } catch (error) {
      /* the browser refuses to keep it: the page still works */
    }
  }

  /**
   * Listen to the box of the platform: the reader picks another one.
   *
   * @returns {void}
   */
  function watchPicker() {
    var picker = document.querySelector("[data-platform-picker]");
    if (!picker) {
      return;
    }
    picker.addEventListener("change", function (event) {
      var input = event.target;
      if (input && input.name === "install-platform") {
        applySelection(input.value);
        rememberChoice(input.value);
      }
    });
    // The platform the reader picked before wins over the one the
    // browser guesses: the guess is only a first guess.
    var chosen = readChoice();
    var input = picker.querySelector(
      'input[name="install-platform"][value="' + chosen + '"]'
    );
    if (!input) {
      input = picker.querySelector('input[name="install-platform"]:checked');
    }
    if (input) {
      input.checked = true;
      applySelection(input.value);
    }
  }

  watchPicker();

  var holder = document.querySelector("[data-download-targets]");
  if (!holder) {
    return;
  }

  var payloadNode = holder.querySelector('script[type="application/json"]');
  if (!payloadNode) {
    return;
  }

  var payload;
  try {
    payload = JSON.parse(payloadNode.textContent);
  } catch (error) {
    return;
  }
  if (!payload || !payload.targets || !payload.targets.length) {
    return;
  }

  /**
   * Return the system of the reader: "macos", "linux", "windows" or "".
   *
   * @returns {string} The system of the reader.
   */
  function systemOfReader() {
    var data = navigator.userAgentData || {};
    var platform = data.platform || navigator.platform || "";
    var agent = navigator.userAgent || "";

    if (/win/i.test(platform) || /Windows/i.test(agent)) {
      return "windows";
    }
    if (/mac|iphone|ipad|ipod/i.test(platform) || /Macintosh|Mac OS X/i.test(agent)) {
      return "macos";
    }
    if (/linux|android|x11/i.test(platform) || /Linux|X11|Android/i.test(agent)) {
      return "linux";
    }
    return "";
  }

  /**
   * Return the machine of the reader: "arm", "x86" or "".
   *
   * The browser that tells is asked first, because it is the only one
   * that knows the machine of a Windows on ARM or of a Mac on Intel.
   *
   * @returns {Promise<string>} The machine of the reader.
   */
  function machineOfReader() {
    var data = navigator.userAgentData;
    if (data && typeof data.getHighEntropyValues === "function") {
      return data
        .getHighEntropyValues(["architecture", "bitness"])
        .then(function (values) {
          return (values.architecture || "").toLowerCase();
        })
        .catch(function () {
          return machineFromAgent();
        });
    }
    return Promise.resolve(machineFromAgent());
  }

  /**
   * Return the machine of the reader, read in the name of the browser.
   *
   * @returns {string} The machine of the reader.
   */
  function machineFromAgent() {
    var agent = navigator.userAgent || "";
    if (/arm64|aarch64|armv8/i.test(agent)) {
      return "arm";
    }
    if (/x86_64|x64|amd64|wow64|win64/i.test(agent)) {
      return "x86";
    }
    return "";
  }

  /**
   * Return the file of the platform of the reader.
   *
   * A machine that is not named is the most common one of the system:
   * a reader with an unknown machine gets the x86_64 file, except on a
   * system that has one file only, where there is nothing to choose.
   *
   * @param {string} system The system of the reader.
   * @param {string} machine The machine of the reader.
   * @returns {Object|null} The file of the platform, or null.
   */
  function targetFor(system, machine) {
    var candidates = payload.targets.filter(function (target) {
      return target.system === system;
    });
    if (!candidates.length) {
      return null;
    }
    if (machine === "arm") {
      return (
        candidates.filter(function (target) {
          return target.machine === "arm64";
        })[0] || null
      );
    }
    if (machine === "x86") {
      return (
        candidates.filter(function (target) {
          return target.machine === "x86_64";
        })[0] || null
      );
    }
    if (candidates.length === 1) {
      return candidates[0];
    }
    return (
      candidates.filter(function (target) {
        return target.machine === "x86_64";
      })[0] || candidates[0]
    );
  }

  /**
   * Point the buttons of the page at the file of the platform.
   *
   * The platform and the name of the file are written on the button as
   * well: the measurement of the visits counts the click on a file, and
   * a click that does not say which file was taken is a number nobody
   * can use.
   *
   * @param {Object} target The file of the platform of the reader.
   * @returns {void}
   */
  function pointButtons(target) {
    var buttons = document.querySelectorAll("[data-download-button]");
    for (var index = 0; index < buttons.length; index += 1) {
      var button = buttons[index];
      button.setAttribute("href", target.url);
      button.setAttribute("data-detected", target.key);
      button.setAttribute("data-download-platform", target.key);
      button.setAttribute("data-download-file", target.file_name || "");
      var label = button.querySelector("[data-download-label]");
      if (label) {
        label.textContent = target.label;
      }
    }
  }

  /**
   * Say on the page of the downloads which file is the one of the reader.
   *
   * @param {Object} target The file of the platform of the reader.
   * @returns {void}
   */
  function markCard(target) {
    var card = document.querySelector('[data-platform="' + target.key + '"]');
    if (!card) {
      return;
    }
    card.classList.add("is-detected");
    var badge = card.querySelector("[data-detected-badge]");
    if (badge) {
      badge.textContent = payload.detected || "";
      badge.hidden = false;
    }
  }

  var system = systemOfReader();
  if (!system) {
    return;
  }

  machineOfReader()
    .then(function (machine) {
      var target = targetFor(system, machine);
      if (!target) {
        return;
      }
      pointButtons(target);
      markCard(target);
      // The guess of the browser is only the first guess: a platform
      // the reader picked before wins over it.
      if (!readChoice()) {
        choosePlatform(target);
        rememberChoice(target.key);
      }
    })
    .catch(function () {
      /* the reader keeps the platform of the page */
    });
})();
