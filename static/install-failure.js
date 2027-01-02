/**
 * The failure of the installation, told to the reader.
 *
 * The installer opens the page of the installation by itself when the
 * installation fails, with the name of the failure in the address:
 *
 *     /en/install/?report=wsl_not_ready&v=0.4.0
 *
 * The block of the page stays hidden until the browser finds that
 * name: a reader who comes to install the agent sees nothing about a
 * failure that is not his.
 *
 * The reader who comes from a failed installation sees the name of
 * the failure, and a button: the button opens a message in his mail
 * app, with the failure written in it, addressed to the support of
 * the project. The page sends no mail by itself - the reader reads
 * the message and sends it when he wants to.
 */
(function () {
  "use strict";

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
   * Return the text of a label of the block, in the language of the
   * page.
   *
   * The labels are written by the page in its own language, and the
   * message of the report carries them: the reader reads the message
   * in his own language.
   *
   * @param {Element} block The block of the failure.
   * @param {string} name The name of the label.
   * @returns {string} The text of the label, or the name of it.
   */
  function labelOfBlock(block, name) {
    var element = block.querySelector(
      '[data-install-failure-label="' + name + '"]'
    );
    if (!element) {
      return name;
    }
    var text = (element.textContent || "").trim();
    return text || name;
  }

  /**
   * Return the address of the mail of the report.
   *
   * The address carries the name of the failure and the version of
   * the installer, and nothing else: the message is written by the
   * reader, and the page knows nothing about his machine.
   *
   * @param {Element} block The block of the failure.
   * @param {string} code The name of the failure.
   * @param {string} version The version of the installer.
   * @returns {string} The address of the mail.
   */
  function addressOfMail(block, code, version) {
    var link = block.querySelector("[data-install-failure-report]");
    if (!link) {
      return "";
    }
    var mail = link.getAttribute("data-install-failure-mail") || "";
    var subject = link.getAttribute("data-install-failure-subject") || "";
    var body = link.getAttribute("data-install-failure-body") || "";
    var lines = [];
    if (body) {
      lines.push(body);
    }
    lines.push(labelOfBlock(block, "code") + ": " + code);
    if (version) {
      lines.push(labelOfBlock(block, "version") + ": " + version);
    }
    return (
      "mailto:" +
      mail +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(lines.join("\n"))
    );
  }

  var block = document.querySelector("[data-install-failure]");
  if (!block) {
    return;
  }

  var code = parameterOfPage("report");
  if (!code) {
    // The page was not opened by a failed installation: the reader
    // sees nothing about a failure that is not his.
    return;
  }

  var version = parameterOfPage("v");

  var codeElement = block.querySelector("[data-install-failure-code]");
  if (codeElement) {
    codeElement.textContent = code;
  }
  var versionElement = block.querySelector("[data-install-failure-version]");
  if (versionElement) {
    versionElement.textContent = version;
  }

  var link = block.querySelector("[data-install-failure-report]");
  if (link) {
    link.setAttribute("href", addressOfMail(block, code, version));
  }

  block.removeAttribute("hidden");
})();
