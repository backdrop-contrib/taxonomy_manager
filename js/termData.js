/**
 * @file JS support for term editing form for Ajax saving and tree updating.
 */


(function ($) {

// Global var that holds the current term link object.
  var active_term = new Object();

  /**
   * Attaches term data form, used after 'Saves changes' submit.
   */
  Backdrop.behaviors.TaxonomyManagerTermData = {
    attach: function (context) {
      if (!$('#taxonomy-term-data-replace').hasClass('processed')) {
        $('#taxonomy-term-data-replace').addClass('processed');
        Backdrop.attachTermDataForm();
      }
    }
  }

  /**
   * Attaches Term Data functionality, called by tree.js.
   */
  Backdrop.attachTermData = function (ul) {
    Backdrop.attachTermDataLinks(ul);
  }

  /**
   * Adds click events to the term links in the tree structure.
   */
  Backdrop.attachTermDataLinks = function (ul) {
    $(ul).find('a.tm--term-data-link').on('click', function (e) {
      e.preventDefault();
      Backdrop.activeTermSwapHighlight(this);
      var li = $(this).parents("li:first");
      Backdrop.loadTermDataForm(Backdrop.getTermId(li), false);
      return false;
    });
  }

  /**
   * Attaches click events to next siblings.
   */
  Backdrop.attachTermDataToSiblings = function (all, currentIndex) {
    var nextSiblings = $(all).slice(currentIndex);
    $(nextSiblings).find('a.tm--term-data-link').on('click', function (e) {
      e.preventDefault();
      var li = $(this).parents("li:first");
      Backdrop.loadTermDataForm(Backdrop.getTermId(li), false);
      return false;
    });
  }

  /**
   * Adds click events to term data form, which is already open, when page gets
   * loaded.
   */
  Backdrop.attachTermDataForm = function () {
    active_term = $('div.highlightActiveTerm').find('a');
    var tid = $('#taxonomy-term-data').find('input:hidden[name="tid"]').val();
    if (tid) {
      new Backdrop.TermData(tid).form();
    }
  }

  /**
   * Loads term data form.
   */
  Backdrop.loadTermDataForm = function (tid, refreshTree) {
    // Triggers an AJAX button
    var $checked = "";
    $checked = refreshTree ? "checked" : "";
    $('#edit-load-tid').val(tid);
    try {
      $('#edit-load-tid-refresh-tree').prop("checked", refreshTree);
    }
    catch (err) {
      $('#edit-load-tid-refresh-tree').attr("checked", $checked);
    }

    $('#edit-load-tid-submit').trigger('click');
  }

  /**
   * TermData Object.
   */
  Backdrop.TermData = function (tid) {
    this.tid = tid;
    this.div = $('#taxonomy-term-data');
  }

  /**
   * Adds events to possible operations.
   */
  Backdrop.TermData.prototype.form = function () {
    var termdata = this;

    $(this.div).find('.tm--dismiss').on('click', function (e) {
      e.preventDefault();
      termdata.div.children().hide();
    });

    $(this.div).find('a.tm--term-data-name-link').on('click', function (e) {
      e.preventDefault();
      var tid = this.href.split("/").pop();
      Backdrop.loadTermDataForm(tid, true);
      return false;
    });
  }

  /**
   * Hightlights current term.
   */
  Backdrop.activeTermSwapHighlight = function (link) {
    try {
      $(active_term).parents('div.term-line').removeClass('highlightActiveTerm');
    }
    catch (e) {
    }
    active_term = link;
    $(active_term).parents('div.term-line:first').addClass('highlightActiveTerm');
  }

})(jQuery);
