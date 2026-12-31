/**
 * The amount the reader gives.
 *
 * The tier the reader fills himself has no amount of its own: the
 * reader writes it in the box of the card, and the script writes it
 * into the button. The page of the payment then opens with the amount
 * filled in, and the measurement counts the gift with its amount.
 *
 * A reader whose browser cannot run the script keeps the button of the
 * page: the address of the account alone, and the page of the payment
 * asks him for the amount himself.
 */
(function () {
  "use strict";

  /**
   * Return the amount of the reader, as it is written in an address.
   *
   * The amount is a number and not a word: the address of the payment
   * carries it, and the measurement adds the gifts up.
   *
   * @param {string} value The text of the box.
   * @returns {string} The amount, or an empty string when the box
   *   holds no amount.
   */
  function amountOf(value) {
    var amount = Number(value);
    if (!isFinite(amount) || amount <= 0) {
      return "";
    }
    return String(Math.round(amount * 100) / 100);
  }

  var input = document.querySelector("[data-donation-amount-input]");
  if (!input) {
    return;
  }

  var card = input.closest("[data-tier]");
  if (!card) {
    return;
  }

  var button = card.querySelector('a[data-donation-method="paypal"]');
  if (!button) {
    return;
  }

  // The address of the account of the payment, before the reader
  // writes anything: the amount of the reader is added to it.
  var base = button.getAttribute("href") || "";

  /**
   * Write the amount of the reader into the button of the card.
   *
   * @returns {void}
   */
  function writeAmount() {
    var amount = amountOf(input.value);
    if (!amount) {
      // A box that holds no amount: the button keeps the address of
      // the account alone, and the page of the payment asks the reader
      // for the amount himself.
      button.setAttribute("data-donation-amount", "");
      button.setAttribute("href", base);
      return;
    }
    // The amount is written on the button as well: the measurement
    // counts the gift with the amount the reader chose.
    button.setAttribute("data-donation-amount", amount);
    button.setAttribute("href", base + "/" + amount);
  }

  input.addEventListener("input", writeAmount);
  writeAmount();
})();
