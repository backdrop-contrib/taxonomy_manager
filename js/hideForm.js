/**
 * @file shows / hides form elements
 */

(function ($) {

  Backdrop.behaviors.TaxonomyManagerHideForm = {
    attach: function (context, settings) {
      $('#edit-tm-toolbar', context).once('hideForm', function () {
        for (var key in settings.hideForm) {
          Backdrop.attachHideForm(settings.hideForm[key].div, settings.hideForm[key].button);
        }
      });
      $('.taxonomy-manager-buttons.cancel').on('click', function () {
        $(this).closest('fieldset.form-wrapper').addClass('tm--hidden');
      });
    }
  }

  /**
   * adds click events to show / hide button
   */
  Backdrop.attachHideForm = function (div, button) {
    var hide = true;
    var div = $("#" + div);
    var button = $("#" + button);

    // don't hide if there is an error in the form
    $(div).find("input").each(function () {
      if ($(this).hasClass("error")) {
        hide = false;
      }
    });

    if (!hide) {
      $(div).removeClass('tm--hidden');
    }
    $(button).on('click', function () {
      Backdrop.hideOtherForms(div);
      $(div).toggleClass('tm--hidden');
      return false;
    });
  }

  /**
   * Helper function that hides all forms, except the current one.
   */
  Backdrop.hideOtherForms = function (currentFormDiv) {
    var currentFormDivId = $(currentFormDiv).attr('id');
    var settings = Backdrop.settings.hideForm || [];
    for (var key in settings) {
      var div = settings[key].div;
      if (div != currentFormDivId) {
        $('#' + div).removeClass('tm--hidden').addClass('tm--hidden');
      }
    }
  }

})(jQuery);
