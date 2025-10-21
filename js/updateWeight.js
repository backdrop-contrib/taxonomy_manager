/**
 * @file js for changing weights of terms with Up and Down arrows
 */

(function ($) {

//object to store weights (tid => weight)
  var termWeightsData = new Object();

  Backdrop.behaviors.TaxonomyManagerWeights = {
    attach: function (context, settings) {
      var weightSettings = settings.updateWeight || [];
      if (!$('#edit-tm-toolbar.tm-weights-processed').length) {
        $('#edit-tm-toolbar').addClass('tm-weights-processed');
        termWeightsData['form_token'] = $('input[name=form_token]').val();
        termWeightsData['form_id'] = $('input[name=form_id]').val();
        termWeightsData['weights'] = new Object();
        Backdrop.attachUpdateWeightToolbar(weightSettings['up'], weightSettings['down']);
        Backdrop.attachUpdateWeightTerms();
      }
    }
  }

  /**
   * adds click events for Up and Down buttons in the toolbar, which
   * allow the moving of selected (can be more) terms
   */
  Backdrop.attachUpdateWeightToolbar = function (upButton, downButton) {
    var selected;
    var url = Backdrop.settings.updateWeight['url'];

    $('#' + upButton).on('click', function () {
      selected = Backdrop.getSelectedTerms();
      for (var i = 0; i < selected.length; i++) {
        var upTerm = selected[i];
        var downTerm = $(upTerm).prev();

        Backdrop.orderTerms(upTerm, downTerm);
      }
      if (selected.length > 0) {
        $.post(url, termWeightsData);
      }
    });

    $('#' + downButton).on('click', function () {
      selected = Backdrop.getSelectedTerms();
      for (var i = selected.length - 1; i >= 0; i--) {
        var downTerm = selected[i];
        var upTerm = $(downTerm).next();

        Backdrop.orderTerms(upTerm, downTerm);
      }
      if (selected.length > 0) {
        $.post(url, termWeightsData);
      }
    });
  }

  /**
   * adds small up and down arrows to each term
   * arrows get displayed on mouseover
   */
  Backdrop.attachUpdateWeightTerms = function (parent, currentIndex) {
    var settings = Backdrop.settings.updateWeight || [];
    var disable = settings['disable_mouseover'];

    if (!disable) {
      var url = Backdrop.settings.updateWeight['url'];

      var termLineClass = 'div.term-line';
      var termUpClass = 'img.term-up';
      var termDownClass = 'img.term-down';

      if (parent && currentIndex) {
        parent = $(parent).slice(currentIndex);
      }
      if (parent) {
        termLineClass = $(parent).find(termLineClass);
        termUpClass = $(parent).find(termUpClass);
        termDownClass = $(parent).find(termDownClass);
      }

      $(termLineClass).on('mouseover', function () {
        $(this).find('div.term-operations').show();
      });

      $(termLineClass).on('mouseout', function () {
        $(this).find('div.term-operations').hide();
      });

      $(termUpClass).on('click', function () {
        var upTerm = $(this).parents("li").eq(0);
        var downTerm = $(upTerm).prev();

        Backdrop.orderTerms(upTerm, downTerm);
        $.post(url, termWeightsData);

        $(downTerm).find(termLineClass).off('mouseover');
        setTimeout(function () {
          $(upTerm).find('div.term-operations').hide();
          $(downTerm).find(termLineClass).on('mouseover', function () {
            $(this).find('div.term-operations').show();
          });
        }, 1500);

      });

      $(termDownClass).on('click', function () {
        var downTerm = $(this).parents("li").eq(0);
        var upTerm = $(downTerm).next();

        Backdrop.orderTerms(upTerm, downTerm);
        $.post(url, termWeightsData);

        $(upTerm).find(termLineClass).off('mouseover');
        setTimeout(function () {
          $(downTerm).find('div.term-operations').hide();
          $(upTerm).find(termLineClass).on('mouseover', function () {
            $(this).find('div.term-operations').show();
          });
        }, 1500);

      });
    }

  }

  /**
   * return array of selected terms
   */
  Backdrop.getSelectedTerms = function () {
    var terms = new Array();
    $('.treeview').find("input:checked").each(function () {
      var term = $(this).parents("li").eq(0);
      terms.push(term);
    });

    return terms;
  }

  /**
   * reorders terms
   *   - swap list elements in DOM
   *   - post updated weights to callback in php
   *   - update classes of tree view
   */
  Backdrop.orderTerms = function (upTerm, downTerm) {
    try {
      Backdrop.getTermId(upTerm);
      Backdrop.swapTerms(upTerm, downTerm);
      Backdrop.swapWeights(upTerm, downTerm);
      Backdrop.updateTree(upTerm, downTerm);
    }
    catch (e) {
      //no next item, because term to update is last child, continue
    }
  }

  /**
   * simple swap of two elements
   */
  Backdrop.swapTerms = function (upTerm, downTerm) {
    $(upTerm).after(downTerm);
    $(downTerm).before(upTerm);
  }

  /**
   * updating weights of swaped terms
   * if two terms have different weights, then weights are being swapped
   * else, if both have same weights, upTerm gets decreased
   *
   * if prev/next siblings of up/down terms have same weights as current
   * swapped, they have to be updated by de/increasing weight (by 1) to ensure
   * unique position of swapped terms
   */
  Backdrop.swapWeights = function (upTerm, downTerm) {
    var upWeight = Backdrop.getWeight(upTerm);
    var downWeight = Backdrop.getWeight(downTerm);
    var downTid = Backdrop.getTermId(downTerm);
    var upTid = Backdrop.getTermId(upTerm);

    //same weight, decrease upTerm
    if (upWeight == downWeight) {
      termWeightsData['weights'][upTid] = --upWeight;
    }
    //different weights, swap
    else {
      termWeightsData['weights'][upTid] = downWeight;
      termWeightsData['weights'][downTid] = upWeight;
    }

    //update prev siblings if necessary
    try {
      if (Backdrop.getWeight($(upTerm).prev()) >= upWeight) {
        $(upTerm).prevAll().each(function () {
          var id = Backdrop.getTermId(this);
          var weight = Backdrop.getWeight(this);
          termWeightsData['weights'][id] = --weight;
        });
      }
    }
    catch (e) {
      //no prev
    }

    //update next siblings if necessary
    try {
      if (Backdrop.getWeight($(downTerm).next()) <= downWeight) {
        $(downTerm).nextAll().each(function () {
          var id = Backdrop.getTermId(this);
          var weight = Backdrop.getWeight(this);
          termWeightsData['weights'][id] = ++weight;
        });
      }
    }
    catch (e) {
      //no next
    }

  }

  /**
   * helper to return weight of a term
   */
  Backdrop.getWeight = function (li) {
    var id = Backdrop.getTermId(li);
    var weight;

    if (termWeightsData['weights'][id] != null) {
      weight = termWeightsData['weights'][id];
    }
    else {
      weight = $(li).find("input:hidden[class=weight-form]").attr("value");
    }

    return weight;
  }

})(jQuery);
