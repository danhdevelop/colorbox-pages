/**
 * The measurement of the visits.
 *
 * The page counts what the reader does with the files of the release:
 * the click on a file of the download is the number that matters, so
 * every click on a file is sent as an event, with the name of the file,
 * the platform it runs on and the way the reader came to it.
 *
 * The page counts the donations too: the click on a button of the
 * page of the donation is sent as one event, with the tier, the
 * amount and the way of paying. A tier the reader fills himself
 * carries no amount of its own: the event carries the tier and the
 * way of paying, and no amount. The address of the payment is never
 * sent: it is the business of the reader.
 *
 * The page counts the failures of the installer too: the installer
 * opens the page of the installation by itself when the installation
 * fails, with the name of the failure in the address. The event is
 * sent when the page is opened, once per session and per set of
 * names, and the reader is shown nothing about it: the address of the
 * report is not his business.
 *
 * The page is only counted when the deployment gives it the identifier
 * of a measurement. Without one there is no gtag and no data layer on
 * the page, and this script finds nothing to send to: it returns at
 * once.
 */
(function () {
  "use strict";

  // The place where the session remembers the sets of names of the
  // failures that were already sent.
  var SENT_REPORTS = "colorbox_install_errors_sent";

  /**
   * Return the function that sends an event, or null when the page is
   * not measured.
   *
   * Two ways to count, and the page is written for both:
   *
   * - the measurement of Google Analytics itself: the event is sent
   *   with gtag, and GA4 receives it as it is.
   * - the container of Google Tag Manager: the event is pushed on the
   *   data layer, in the shape the container reads, and the container
   *   passes it on.
   *
   * @returns {Function|null} The function that sends the event.
   */
  function senderOfPage() {
    if (typeof window.gtag === "function") {
      return function (name, event, parameters) {
        window.gtag(name, event, parameters);
      };
    }
    if (window.dataLayer) {
      return function (name, event, parameters) {
        var payload = {};
        for (var key in parameters) {
          if (Object.prototype.hasOwnProperty.call(parameters, key)) {
            payload[key] = parameters[key];
          }
        }
        payload.event = event;
        window.dataLayer.push(payload);
      };
    }
    return null;
  }

  /**
   * Return the element of the click that carries a file.
   *
   * The button of the landing page and the cards of the page of the
   * downloads are marked with the platform of the file, so the reader's
   * click is found by walking up from the element that was clicked.
   *
   * @param {Event} event The click of the reader.
   * @returns {Element|null} The link of the file, or null.
   */
  function linkOfFile(event) {
    var element = event.target;
    while (element && element !== document) {
      if (
        element.tagName === "A" &&
        (element.hasAttribute("data-download-platform") ||
          element.hasAttribute("data-download-button"))
      ) {
        return element;
      }
      element = element.parentNode;
    }
    return null;
  }

  /**
   * Return the name of the file the reader clicked on.
   *
   * The button of the landing page does not know the file before the
   * browser has read the machine of the reader: the file is written on
   * the button then, and the name of the platform with it.
   *
   * @param {Element} link The link of the file.
   * @returns {string} The name of the file, or an empty string.
   */
  function fileOfLink(link) {
    return link.getAttribute("data-download-file") || "";
  }

  /**
   * Return the platform of the file the reader clicked on.
   *
   * @param {Element} link The link of the file.
   * @returns {string} The key of the platform, or an empty string.
   */
  function platformOfLink(link) {
    return link.getAttribute("data-download-platform") || "";
  }

  /**
   * Return the way the reader came to the file.
   *
   * The button of the landing page is the one click: the browser knows
   * the machine of the reader and points the button at its file. The
   * cards of the page of the downloads are the picker: the reader chose
   * the file there.
   *
   * @param {Element} link The link of the file.
   * @returns {string} The way of the click.
   */
  function methodOfLink(link) {
    if (link.hasAttribute("data-download-method")) {
      return link.getAttribute("data-download-method");
    }
    if (link.hasAttribute("data-download-button")) {
      return "one-click";
    }
    return "picker";
  }

  /**
   * Return the element of the click that carries a donation.
   *
   * The buttons of the page of the donation are marked with the tier
   * they give, so the reader's click is found by walking up from the
   * element that was clicked.
   *
   * @param {Event} event The click of the reader.
   * @returns {Element|null} The button of the donation, or null.
   */
  function linkOfDonation(event) {
    var element = event.target;
    while (element && element !== document) {
      if (
        element.tagName === "A" &&
        element.hasAttribute("data-donation-tier")
      ) {
        return element;
      }
      element = element.parentNode;
    }
    return null;
  }

  /**
   * Return the amount of the donation as a number.
   *
   * The amount is a number and not a word: the measurement has to be
   * able to add up the donations and to cut them by tier.
   *
   * @param {Element} link The button of the donation.
   * @returns {number|null} The amount, or null when it is not a number.
   */
  function amountOfLink(link) {
    var raw = link.getAttribute("data-donation-amount");
    if (raw === null || raw === "") {
      return null;
    }
    var amount = Number(raw);
    return isFinite(amount) ? amount : null;
  }

  /**
   * Return the element of the click that opens the report of a failure.
   *
   * The button of the block of the failure is marked, so the click of
   * the reader is found by walking up from the element that was
   * clicked.
   *
   * @param {Event} event The click of the reader.
   * @returns {Element|null} The button of the report, or null.
   */
  function linkOfReport(event) {
    var element = event.target;
    while (element && element !== document) {
      if (
        element.tagName === "A" &&
        element.hasAttribute("data-install-failure-report")
      ) {
        return element;
      }
      element = element.parentNode;
    }
    return null;
  }

  var sender = senderOfPage();
  if (!sender) {
    return;
  }

  /**
   * Return the value of a parameter of the address of the page.
   *
   * The names of the failures of the installer travel in the query of
   * the address, joined with a "+". The "+" is a part of the value and
   * not a space, so the query is read by hand: a reader that decodes
   * the query the usual way turns "wsl_not_ready+install_failed" into
   * two names with a space between them.
   *
   * @param {string} name The name of the parameter.
   * @returns {string} The value of the parameter, or an empty string.
   */
  function parameterOfPage(name) {
    var search = window.location.search || "";
    if (search.charAt(0) === "?") {
      search = search.slice(1);
    }
    var parts = search.split("&");
    for (var index = 0; index < parts.length; index++) {
      var part = parts[index];
      if (!part) {
        continue;
      }
      var equal = part.indexOf("=");
      var key = equal === -1 ? part : part.slice(0, equal);
      if (key !== name) {
        continue;
      }
      var value = equal === -1 ? "" : part.slice(equal + 1);
      try {
        return decodeURIComponent(value);
      } catch (error) {
        // The value is not a proper escape: the raw value is the name.
        return value;
      }
    }
    return "";
  }

  /**
   * Return the sets of names that were already sent in this session.
   *
   * The installer opens the page by itself, and the box of the failure
   * carries a button that opens the same address again: the same
   * failure must not be counted twice in the same session. The session
   * remembers the set of names it already sent.
   *
   * @returns {Array} The sets of names already sent.
   */
  function reportsAlreadySent() {
    try {
      var raw = window.sessionStorage.getItem(SENT_REPORTS);
      if (!raw) {
        return [];
      }
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      // The session cannot be read: nothing is known to be sent yet.
      return [];
    }
  }

  /**
   * Remember that a set of names was sent in this session.
   *
   * @param {string} code The set of names that was sent.
   * @returns {void}
   */
  function rememberReportSent(code) {
    try {
      var sent = reportsAlreadySent();
      sent.push(code);
      window.sessionStorage.setItem(SENT_REPORTS, JSON.stringify(sent));
    } catch (error) {
      // The session cannot be written: the event is sent all the same.
    }
  }

  /**
   * Send the event of a failed installation.
   *
   * The installer opens the page of the installation by itself when the
   * installation fails, with the name of the failure in the address.
   * The measurement of the project has to know which failure happened
   * and on which version of the installer, so the names and the version
   * are sent as they stand in the address.
   *
   * The event is sent once per session and per set of names: the same
   * address opened again in the same session counts the same failure
   * once. Another set of names is another failure, and is sent.
   *
   * @returns {void}
   */
  function sendInstallError() {
    var code = parameterOfPage("report");
    if (!code) {
      // The page was not opened by a failed installation.
      return;
    }
    if (reportsAlreadySent().indexOf(code) !== -1) {
      // The same set of names was already sent in this session.
      return;
    }
    rememberReportSent(code);
    sender("event", "install_error", {
      install_error_code: code,
      install_version: parameterOfPage("v"),
    });
  }

  document.addEventListener("click", function (event) {
    var link = linkOfFile(event);
    if (!link) {
      return;
    }
    var platform = platformOfLink(link);
    if (!platform) {
      // A button that the browser could not point at a file: the
      // reader stays on the page, so nothing was downloaded.
      return;
    }
    sender("event", "download_click", {
      download_platform: platform,
      download_file: fileOfLink(link),
      download_method: methodOfLink(link),
      link_url: link.getAttribute("href") || "",
    });
  });

  document.addEventListener("click", function (event) {
    var link = linkOfDonation(event);
    if (!link) {
      return;
    }
    var amount = amountOfLink(link);
    // The event of a donation never carries the address of the
    // payment. The address of the crypto payment is a hosted invoice,
    // and it can carry a token of the invoice: the payment is the
    // reader's business, not the measurement's.
    //
    // The amount of a tier the reader fills himself is not known: the
    // click is a gift and is counted all the same, and the amount of
    // it is left out - the measurement cannot add up what it does not
    // know.
    sender("event", "donation_click", {
      donation_tier: link.getAttribute("data-donation-tier") || "",
      donation_amount: amount,
      donation_currency: link.getAttribute("data-donation-currency") || "",
      donation_method: link.getAttribute("data-donation-method") || "",
    });
  });

  // The failure of the installation is counted with the opening of the
  // page: the installer opens the page by itself, nobody clicks
  // anything.
  sendInstallError();

  document.addEventListener("click", function (event) {
    var link = linkOfReport(event);
    if (!link) {
      return;
    }
    // The reader who presses the button of the report tells us that
    // the failure is worth a mail: the number of these clicks says how
    // many failures the readers care about.
    sender("event", "install_report_click", {
      install_error_code: parameterOfPage("report"),
      install_version: parameterOfPage("v"),
    });
  });
})();
