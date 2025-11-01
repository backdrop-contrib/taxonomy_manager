/**
 * @files JS for collapsible tree view with some helper functions for updating
 *   tree structure.
 */

(function ($, Backdrop) {

  Backdrop.behaviors.TaxonomyManagerTree = {
    attach: function (context, settings) {
      var treeSettings = settings.taxonomytree || [];
      if (treeSettings instanceof Array) {
        for (var i = 0; i < treeSettings.length; i++) {
          if (!$('#' + treeSettings[i].id + '.tm-processed').length) {
            new Backdrop.TaxonomyManagerTree(treeSettings[i].id, treeSettings[i].vocabulary, treeSettings[i].parents);
          }
        }
      }
      //only add throbber for TM sites
      var throbberSettings = settings.TMAjaxThrobber || [];
      if (throbberSettings['add']) {
        if (!$('#taxonomy-manager-toolbar-throbber.tm-processed').length) {
          $('#taxonomy-manager-toolbar-throbber').addClass('tm-processed');
          Backdrop.attachThrobber();
          Backdrop.attachGlobalSelectAll();
        }
      }
    }
  }

  Backdrop.TaxonomyManagerTree = function (id, vocabulary, parents) {
    this.div = $("#" + id);
    this.ul = $(this.div).children();

    this.form = $(this.div).parents('form');
    this.form_build_id = $(this.form).children().children(':input[name="form_build_id"]').val();
    this.form_id = $(this.form).children().children(' :input[name="form_id"]').val();
    this.form_token = $(this.form).children().children(' :input[name="form_token"]').val();
    this.language = this.getLanguage();
    this.treeId = id;
    this.vocabulary = vocabulary;
    this.formParents = parents;
    this.childFormUrl = Backdrop.settings.childForm['url'];
    this.siblingsFormUrl = Backdrop.settings.siblingsForm['url'];

    this.attachTreeview(this.ul);
    this.attachSiblingsForm(this.ul);
    this.attachSelectAllChildren(this.ul);
    this.attachLanguageSelector();

    //attach term data js, if enabled
    var term_data_settings = Backdrop.settings.termData || [];
    if (term_data_settings['url']) {
      Backdrop.attachTermData(this.ul);
    }
    $(this.div).addClass("tm-processed");
  }

  /**
   * Adds collapsible treeview to a given list.
   */
  Backdrop.TaxonomyManagerTree.prototype.attachTreeview = function (ul, currentIndex) {
    var tree = this;
    if (currentIndex) {
      ul = $(ul).slice(currentIndex);
    }
    var expandableParent = $(ul).find(".tm--expand-collapse-icon");
    $(expandableParent).on('click', function () {
      var $this = $(this);
      var li = $this.parent();
      tree.loadChildForm(li);
      tree.toggleTree(li);
    });
  }

  /**
   * Toggles a collapsible/expandable tree element by swaping classes.
   */
  Backdrop.TaxonomyManagerTree.prototype.toggleTree = function (node) {
    $(node).children("ul").toggle();
    this.swapClasses(node, "expandable", "collapsible");
  }

  /**
   * Helper function for swapping two classes.
   */
  Backdrop.TaxonomyManagerTree.prototype.swapClasses = function (node, c1, c2) {
    if ($(node).hasClass(c1)) {
      $(node).removeClass(c1).addClass(c2);
    }
    else if ($(node).hasClass(c2)) {
      $(node).removeClass(c2).addClass(c1);
    }
  }

  /**
   * Loads child terms and appends html to list.
   * Adds treeview, weighting etc. js to inserted child list.
   */
  Backdrop.TaxonomyManagerTree.prototype.loadChildForm = function (li, update, callback) {
    var tree = this;
    if ($(li).is(".has-children") || update == true) {
      $(li).removeClass("has-children");
      if (update) {
        $(li).children("ul").remove();
      }
      var parentId = Backdrop.getTermId(li);
      var url = tree.childFormUrl + '/' + this.treeId + '/' + this.vocabulary + '/' + parentId;
      var param = new Object();
      param['form_build_id'] = this.form_build_id;
      param['form_id'] = this.form_id;
      param['tree_id'] = this.treeId;
      param['form_parents'] = this.formParents;
      param['language'] = this.language;

      $.ajax({
        data: param,
        type: "GET",
        url: url,
        dataType: 'json',
        success: function (response, status) {
          $(li).append(response.data);
          var ul = $(li).children("ul");
          tree.attachTreeview(ul);
          tree.attachSiblingsForm(ul);
          tree.attachSelectAllChildren(ul);

          //only attach other features if enabled!
          var weight_settings = Backdrop.settings.updateWeight || [];
          if (weight_settings['up']) {
            Backdrop.attachUpdateWeightTerms(li);
          }
          var term_data_settings = Backdrop.settings.termData || [];
          if (term_data_settings['url']) {
            Backdrop.attachTermDataLinks(ul);
          }
          if (typeof (callback) == "function") {
            callback(li, tree);
          }
        }
      });
    }
  }

  /**
   * Function for reloading root tree elements.
   */
  Backdrop.TaxonomyManagerTree.prototype.loadRootForm = function (tids) {
    var tree = this;
    var url = this.childFormUrl + '/' + this.treeId + '/' + this.vocabulary + '/0/';

    var param = new Object();
    param['form_build_id'] = this.form_build_id;
    param['form_id'] = this.form_id;
    param['tree_id'] = this.treeId;
    param['form_parents'] = this.formParents;
    param['language'] = this.language;
    param['terms_to_expand'] = tids; // Can either be a single term id or
                                     // concatenated ids.

    $.ajax({
      data: param,
      type: "GET",
      url: url,
      dataType: 'json',
      success: function (response, status) {
        $('#' + tree.treeId).html(response.data);
        var ul = $('#' + tree.treeId).children("ul");
        tree.attachTreeview(ul);
        tree.attachSiblingsForm(ul);
        tree.attachSelectAllChildren(ul);
        Backdrop.attachUpdateWeightTerms(ul);
        Backdrop.attachTermDataLinks(ul);

        var lang = $('#edit-' + tree.treeId + '-language').val();
        if (lang != "" && lang != tree.langauge) {
          $(tree.div).parent().siblings("div.taxonomy-manager-tree-top").find("select.language-selector option[value=" + lang + "]").attr("selected", "selected");
        }
      }
    });
  }

  /**
   * Adds link for loading next siblings terms, when click terms get loaded
   * through ahah adds all needed js like treeview, weightning, etc.. to new
   * added terms.
   */
  Backdrop.TaxonomyManagerTree.prototype.attachSiblingsForm = function (ul) {
    var tree = this;
    var url = this.siblingsFormUrl;

    var list = "li.has-more-siblings div.term-has-more-siblings";
    if (ul) {
      list = $(ul).find(list);
    }

    $(list).on('click', function () {
      $(this).off("click");
      var li = this.parentNode;
      var all = $('li', li.parentNode);
      var currentIndex = all.index(li);

      var page = Backdrop.getPage(li);
      var prev_id = Backdrop.getTermId(li);
      var parentId = Backdrop.getParentId(li);

      url += '/' + tree.treeId + '/' + page + '/' + prev_id + '/' + parentId;

      var param = new Object();
      param['form_build_id'] = tree.form_build_id;
      param['form_id'] = tree.form_id;
      param['tree_id'] = tree.treeId;
      param['form_parents'] = tree.formParents;
      param['language'] = tree.language;

      $.ajax({
        data: param,
        type: "GET",
        url: url,
        dataType: 'json',
        success: function (response, status) {
          $(list).remove();
          $(li).after(response.data);
          tree.attachTreeview($('li', li.parentNode), currentIndex);
          tree.attachSelectAllChildren($('li', li.parentNode), currentIndex);

          //only attach other features if enabled!
          var weight_settings = Backdrop.settings.updateWeight || [];
          if (weight_settings['up']) {
            Backdrop.attachUpdateWeightTerms($('li', li.parentNode), currentIndex);
          }
          var term_data_settings = Backdrop.settings.termData || [];
          if (term_data_settings['url']) {
            Backdrop.attachTermDataToSiblings($('li', li.parentNode), currentIndex);
          }

          $(li).removeClass("last").removeClass("has-more-siblings");
          $(li).children().children('.term-operations').hide();
          tree.attachSiblingsForm($(li).parent());
        }
      });
    });
  }

  /**
   * Helper function for getting out the current page.
   */
  Backdrop.getPage = function (li) {
    return $(li).find("input:hidden[class=page]").attr("value");
  }

  /**
   * Returns terms id of a given list element.
   */
  Backdrop.getTermId = function (li) {
    return $(li).children().children("input:hidden[class=term-id]").attr("value");
  }

  /**
   * Return term id of a prent of a given list element.
   * If no parent exists (root level), returns 0.
   */
  Backdrop.getParentId = function (li) {
    var parentId;
    try {
      var parentLi = $(li).parent("ul").parent("li");
      parentId = Backdrop.getTermId(parentLi);
    }
    catch (e) {
      return 0;
    }
    return parentId;
  }

  /**
   * Adds button next to parent term to select all available child checkboxes.
   */
  Backdrop.TaxonomyManagerTree.prototype.attachSelectAllChildren = function (parent, currentIndex) {
    var tree = this;
    if (currentIndex) {
      parent = $(parent).slice(currentIndex);
    }
    $(parent).find('a.tm--select-all-children-link, a.tm--deselect-all-children-link').on('click', function (e) {
      e.preventDefault();
      tree.SelectAllChildrenToggle(this);
    });
  }

  /**
   * Selects nested checkboxes.
   */
  Backdrop.TaxonomyManagerTree.prototype.SelectAllChildrenToggle = function (a) {
    var tree = this;
    if ($(a).hasClass("tm--select-all-children-link")) {
      var li = $(a).parents("li:first");
      if ($(li).hasClass("has-children")) {
        this.loadChildForm(li, true, function (li, tree) {
          tree.swapClasses(li, "expandable", "collapsible");
          var this_link = $(li).find('a.tm--select-all-children-link');
          tree.SelectAllChildrenToggle(this_link);
          return;
        });
      }
      else {
        $(a).parents("li:first").find('ul:first').each(function () {
          var first_element = $(this).find('.term-line:first');
          $(first_element).parent().siblings("li").find('div.term-line:first :checkbox').attr('checked', true);
          $(first_element).find(' :checkbox').attr('checked', true);
        });
      }
    }
    else {
      $(a).parents(".term-line").siblings("ul").find(':checkbox').attr("checked", false);
    }
  }

  /**
   * Language selector.
   */
  Backdrop.TaxonomyManagerTree.prototype.attachLanguageSelector = function () {
    var tree = this;
    var selector = $(tree.div).parent().siblings("div.taxonomy-manager-tree-top").find("select.language-selector");
    $(selector).not(".selector-processed").on('change', function () {
      tree.language = $(this).val();
      tree.loadRootForm();
    });
    $(selector).addClass("selector-processed");

  }
  Backdrop.TaxonomyManagerTree.prototype.getLanguage = function () {
    var lang = $('#edit-taxonomy-manager-top-language').val();
    if (typeof (lang) == "undefined") {
      return "";
    }
    return lang;
  }

  /**
   * Return array of selected terms.
   */
  Backdrop.TaxonomyManagerTree.prototype.getSelectedTerms = function () {
    var terms = new Array();
    $(this.div).find("input[type=checkbox][checked]").each(function () {
      var term = $(this).parents("li").eq(0);
      terms.push(term);
    });
    return terms;
  }

  /**
   * Returns li node for a given term id, if it exists in the tree.
   */
  Backdrop.TaxonomyManagerTree.prototype.getLi = function (termId) {
    return $(this.div).find("input:hidden[class=term-id][value=" + termId + "]").parent().parent();
  }

  /**
   * Attaches a throbber element to the taxonomy manager.
   */
  Backdrop.attachThrobber = function () {
    var div = $('#taxonomy-manager');
    var throbber = $('<img src="' + Backdrop.settings.taxonomy_manager['modulePath'] + 'images/ajax-loader.gif" alt="" height="25">');
    throbber.appendTo("#taxonomy-manager-toolbar-throbber").hide();

    throbber.ajaxStart(function () {
      $(this).show();
    });
    throbber.ajaxStop(function () {
      $(this).hide();
    });
    throbber.ajaxError(function () {
      alert("An AJAX error occurred. Reload the page and check your logs.");
      $(this).hide();
    });
  }

  /**
   * Adds select all / remove selection functionality.
   */
  Backdrop.attachGlobalSelectAll = function () {
    $('.tm--select-helpers').once(function () {
      var form = $(this).parents('.form-wrapper:first');
      $('.tm--select-all-link').on('click', function (e) {
        e.preventDefault();
        // Only select those that are visible to the end user.
        $(form).parent().find(':checkbox:visible').attr('checked', true);
      });
      $('.tm--deselect-all-link').on('click', function (e) {
        e.preventDefault();
        $(form).parent().find(':checkbox').attr("checked", false);
      });

      $('.tm--expand-all-link', $(this)).on('click', function (e) {
        e.preventDefault();
        $('.expandable .tm--expand-collapse-icon').trigger('click');
      });

      $('.tm--collapse-all-link', $(this)).on('click', function (e) {
        e.preventDefault();
        $('.collapsible .tm--expand-collapse-icon').trigger('click');
      });

    });
  }

})(jQuery, Backdrop);
