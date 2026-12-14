/**
 * The measurement of the visits.
 *
 * The page counts what the reader does with the files of the release:
 * the click on a file of the download is the number that matters, so
 * every click on a file is sent as an event, with the name of the file,
 * the platform it runs on and the way the reader came to it.
 *
 * The page is only counted when the deployment gives it the identifier
 * of a measurement. Without one there is no gtag and no data layer on
 * the page, and this script finds nothing to send to: it returns at
 * once.
 */
(function () {
  "use strict";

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

  var sender = senderOfPage();
  if (!sender) {
    return;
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
})();
