/**
 * @file js support for term editing form for ajax saving and tree updating
 */


(function ($) {

//global var that holds the current term link object
  var active_term = new Object();

  /**
   * attaches term data form, used after 'Saves changes' submit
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
   * attaches Term Data functionality, called by tree.js
   */
  Backdrop.attachTermData = function (ul) {
    Backdrop.attachTermDataLinks(ul);
  }

  /**
   * adds click events to the term links in the tree structure
   */
  Backdrop.attachTermDataLinks = function (ul) {
    $(ul).find('a.term-data-link').on('click', function () {
      Backdrop.activeTermSwapHighlight(this);
      var li = $(this).parents("li:first");
      Backdrop.loadTermDataForm(Backdrop.getTermId(li), false);
      return false;
    });
  }

  /**
   * attaches click events to next siblings
   */
  Backdrop.attachTermDataToSiblings = function (all, currentIndex) {
    var nextSiblings = $(all).slice(currentIndex);
    $(nextSiblings).find('a.term-data-link').on('click', function () {
      var li = $(this).parents("li:first");
      Backdrop.loadTermDataForm(Backdrop.getTermId(li), false);
      return false;
    });
  }

  /**
   * adds click events to term data form, which is already open, when page gets
   * loaded
   */
  Backdrop.attachTermDataForm = function () {
    active_term = $('div.highlightActiveTerm').find('a');
    var tid = $('#taxonomy-term-data').find('input:hidden[name="tid"]').val();
    if (tid) {
      new Backdrop.TermData(tid).form();
    }
  }

  /**
   * loads term data form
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
   * TermData Object
   */
  Backdrop.TermData = function (tid) {
    this.tid = tid;
    this.div = $('#taxonomy-term-data');
  }

  /**
   * adds events to possible operations
   */
  Backdrop.TermData.prototype.form = function () {
    var termdata = this;

    $(this.div).find('#term-data-close span').on('click', function () {
      termdata.div.children().hide();
    });

    $(this.div).find('a.taxonomy-term-data-name-link').on('click', function () {
      var tid = this.href.split("/").pop();
      Backdrop.loadTermDataForm(tid, true);
      return false;
    });

    $(this.div).find("legend").each(function () {
      var staticOffsetX, staticOffsetY = null;
      var left, top = 0;
      var div = termdata.div;
      var pos = $(div).position();
      $(this).on('mousedown', startDrag);

      function startDrag(e) {
        if (staticOffsetX == null && staticOffsetY == null) {
          staticOffsetX = e.pageX;
          staticOffsetY = e.pageY;
        }
        $(document).on('mousemove', performDrag).on('mouseup', endDrag);
        return false;
      }

      function performDrag(e) {
        left = e.pageX - staticOffsetX;
        top = e.pageY - staticOffsetY;
        $(div).css({
          position: "absolute",
          "left": pos.left + left + "px",
          "top": pos.top + top + "px"
        });
        return false;
      }

      function endDrag(e) {
        $(document).off("mousemove", performDrag).off("mouseup", endDrag);
      }
    });
  }

  /**
   * hightlights current term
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
