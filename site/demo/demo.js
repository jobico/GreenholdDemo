// The demo's only script. It does four things and nothing else:
//   1. An action (a form, a button, a link to a page that is not in the demo) shows the notice in place instead of going to
//      the notice page. Without this script the notice page opens instead.
//   2. The Display choices in the demo controls switch the Manager's theme, mode, density and content width, as Settings >
//      Appearance does in the Manager. Without this script they stay hidden.
//   3. The light or dark button at the top of a page steps through System, Light and Dark, as the Manager's button does.
//   4. Page loading in the demo controls (BL-910): a made-up wait before the next page of the demo, a short one or a slow
//      connection's, with the Manager's own loading placeholder in the form of that page. Off by default; the Manager adds none.
// The choices are kept for this browser tab only (sessionStorage), never sent anywhere.
// It loads nothing, sends nothing, sets no cookie and counts nothing.
(function () {
  'use strict';

  var root = document.documentElement;
  var choices = {
    'theme-name': ['hold-calm', 'evergreen'],
    'mode': ['system', 'light', 'dark'],
    'density': ['comfortable', 'compact'],
    'width': ['standard', 'wide', 'full']
  };

  function remembered() {
    try { return JSON.parse(window.sessionStorage.getItem('demo-display') || '{}') || {}; } catch (e) { return {}; }
  }

  function remember(key, value) {
    try {
      var all = remembered();
      all[key] = value;
      window.sessionStorage.setItem('demo-display', JSON.stringify(all));
    } catch (e) { /* the page still switches */ }
  }

  function show() {
    document.querySelectorAll('[data-demo-display]').forEach(function (button) {
      var parts = button.getAttribute('data-demo-display').split(':');
      button.setAttribute('aria-pressed', root.getAttribute('data-' + parts[0]) === parts[1] ? 'true' : 'false');
    });
    var mode = root.getAttribute('data-mode') || 'system';
    document.querySelectorAll('[data-demo-theme]').forEach(function (button) {
      var label = 'Mode: ' + mode.charAt(0).toUpperCase() + mode.slice(1) + '. Select to change it.';
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    });
  }

  function apply(key, value) {
    if (!choices[key] || choices[key].indexOf(value) < 0) { return; }
    root.setAttribute('data-' + key, value);
    show();
  }

  function showNotice(kind) {
    var dialog = document.getElementById('demo-notice');
    if (!dialog || typeof dialog.showModal !== 'function') { return false; }
    dialog.querySelectorAll('[data-kind]').forEach(function (part) { part.hidden = part.getAttribute('data-kind') !== kind; });
    var heading = dialog.querySelector('h2:not([hidden])');
    if (heading) { dialog.setAttribute('aria-labelledby', heading.id || (heading.id = 'demo-notice-' + kind)); }
    dialog.showModal();
    return true;
  }

  // ---- page loading (BL-910): how long the made-up wait is, and after how long the placeholder shows (as page.js does).
  var WAITS = { none: 0, wait: 700, slow: 3000 };
  var PLACEHOLDER_AFTER_MS = 150;
  var waiting = false;

  function loading() {
    var value = remembered().loading;
    return Object.prototype.hasOwnProperty.call(WAITS, value) ? value : 'none';
  }

  function showLoading() {
    var current = loading();
    document.querySelectorAll('[data-demo-loading]').forEach(function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-demo-loading') === current ? 'true' : 'false');
    });
  }

  function showPlaceholder(kind) {
    var page = document.querySelector('main .page');
    var template = document.getElementById('placeholder-' + kind);
    if (!page || !template) { return; }
    page.replaceChildren(template.content.cloneNode(true));
    page.setAttribute('aria-busy', 'true');
  }

  function waitThenOpen(link, event) {
    var wait = WAITS[loading()];
    if (!wait || waiting || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) { return false; }
    waiting = true;
    var kind = link.getAttribute('data-demo-kind');
    var address = link.href;
    window.setTimeout(function () { showPlaceholder(kind); }, PLACEHOLDER_AFTER_MS);
    window.setTimeout(function () { window.location.assign(address); }, wait);
    return true;
  }

  // Back to a page kept by the browser: no wait is running there.
  window.addEventListener('pageshow', function (event) { if (event.persisted) { waiting = false; } });

  document.addEventListener('click', function (event) {
    var load = event.target.closest('[data-demo-loading]');
    if (load) {
      remember('loading', load.getAttribute('data-demo-loading'));
      showLoading();
      return;
    }
    var link = event.target.closest('a[data-demo-kind]');
    if (link && waitThenOpen(link, event)) {
      event.preventDefault();
      return;
    }
    var choice = event.target.closest('[data-demo-display]');
    if (choice) {
      var parts = choice.getAttribute('data-demo-display').split(':');
      apply(parts[0], parts[1]);
      remember(parts[0], parts[1]);
      return;
    }
    var theme = event.target.closest('[data-demo-theme]');
    if (theme) {
      event.preventDefault();
      var next = choices.mode[(choices.mode.indexOf(root.getAttribute('data-mode')) + 1) % choices.mode.length];
      apply('mode', next);
      remember('mode', next);
      return;
    }
    var action = event.target.closest('a[data-demo-action], button[data-demo-action]');
    if (action && showNotice(action.getAttribute('data-demo-action'))) { event.preventDefault(); }
  });

  document.addEventListener('submit', function (event) {
    var form = event.target.closest('form[data-demo-action]');
    if (form && showNotice('action')) { event.preventDefault(); }
  });

  var saved = remembered();
  Object.keys(saved).forEach(function (key) { apply(key, saved[key]); });
  document.querySelectorAll('.demo-display, .demo-loading').forEach(function (panel) { panel.hidden = false; });
  show();
  showLoading();
}());
