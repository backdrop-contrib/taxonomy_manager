/**
 * @file shows / hides form elements
 */

(function ($) {

  Backdrop.behaviors.TaxonomyManagerHideForm = {
    attach: function (context, settings) {
      $('#edit-tm-toolbar', context).once('hideForm', function () {
        for (var key in settings.hideForm) {
          Backdrop.attachHideForm(settings.hideForm[key].div, settings.hideForm[key].show_button, settings.hideForm[key].hide_button);
        }
      });
    }
  }

  /**
   * adds click events to show / hide button
   */
  Backdrop.attachHideForm = function (div, show_button, hide_button) {
    var hide = true;
    var div = $("#" + div);
    var show_button = $("#" + show_button);
    var hide_button = $("#" + hide_button);

    // don't hide if there is an error in the form
    $(div).find("input").each(function () {
      if ($(this).hasClass("error")) {
        hide = false;
      }
    });

    if (!hide) {
      $(div).show();
    }
    $(show_button).on('click', function () {
      Backdrop.hideOtherForms(div);
      $(div).toggle();
      return false;
    });

    $(hide_button).on('click', function () {
      $(div).hide();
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
        $('#' + div).hide();
      }
    }
  }

})(jQuery);
