/*
 * SpaceEye: https://spaceeye.app
 *
 * Everything here adds to a page that already works without it: the latest
 * satellite image behind the top of the home page, the picker that changes
 * it, and a few small touches further down.
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  /**
   * Download an image, so that it can be shown without a flash of nothing.
   *
   * @param {string} src - URL of the image
   * @returns {Promise<string>} The URL, once the image is ready to show
   */
  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var image = new Image();
      image.onload = function () {
        if (!image.decode) {
          resolve(src);
          return;
        }
        // An image that loaded can still be shown if decoding it early fails
        image.decode().then(
          function () { resolve(src); },
          function () { resolve(src); }
        );
      };
      image.onerror = function () {
        reject(new Error('Unable to load ' + src));
      };
      image.src = src;
    });
  }

  /**
   * The picture behind the top of the home page, and the view picker.
   *
   * The page arrives with an image that is part of the site. The latest image
   * of the same view replaces it once downloaded, and choosing another view
   * in the picker shows that one instead: first its thumbnail, blurred, then
   * the full image when it has arrived.
   */
  function initHero() {
    var hero = document.querySelector('[data-hero][data-live]');
    var picker = hero && hero.querySelector('[data-picker]');
    if (!picker) {
      return;
    }

    var walls = hero.querySelectorAll('.wall');
    var caption = hero.querySelector('[data-caption]');
    var captionPrefix = hero.querySelector('[data-caption-prefix]');
    var captionText = hero.querySelector('[data-caption-text]');
    var statusText = picker.querySelector('[data-picker-status]');
    var tiles = picker.querySelectorAll('.tile[data-view]');
    var filters = picker.querySelectorAll('[data-filter]');

    // Which of the two layers is the one on show
    var shown = 0;
    // Counts the views chosen, so a slow download of an earlier one is dropped
    var latestRequest = 0;

    /**
     * Put an image into a layer's picture, and wait until it can be painted.
     *
     * @param {HTMLElement} wall - Layer to put the image into
     * @param {string} src - URL of an image that has been downloaded
     * @returns {Promise<void>} Resolves when the picture is ready to be seen
     */
    function setPicture(wall, src) {
      var image = wall.querySelector('img');
      image.removeAttribute('srcset');
      image.removeAttribute('sizes');
      image.src = src;
      if (!image.decode) {
        return Promise.resolve();
      }
      return image.decode().catch(function () {
        // It has been downloaded once already, so it will show when it can
      });
    }

    /**
     * Fade from the picture on show to another one.
     *
     * @param {string} src - URL of an image that has been downloaded
     * @param {string} kind - `region` or `full-disk`
     * @param {boolean} isPreview - Whether it is a thumbnail standing in
     * @param {number} request - Number of the request the picture is for
     * @returns {Promise<boolean>} Whether the picture was shown, which it is
     *   not if another view was chosen while it was being made ready
     */
    function fadeTo(src, kind, isPreview, request) {
      var next = walls[1 - shown];
      return setPicture(next, src).then(function () {
        if (request !== latestRequest) {
          return false;
        }
        next.classList.toggle('is-fit', kind === 'full-disk');
        next.classList.toggle('is-preview', isPreview);
        next.classList.add('is-shown');
        walls[shown].classList.remove('is-shown');
        shown = 1 - shown;
        return true;
      });
    }

    /**
     * Describe the view on show, and how its download is going.
     *
     * @param {string} state - `loading`, `live` or `failed`
     * @param {DOMStringMap} view - Data of the view's tile
     */
    function describe(state, view) {
      caption.setAttribute('data-state', state);
      picker.setAttribute('data-state', state);
      captionPrefix.hidden = state !== 'live';
      captionText.textContent = view.satellite + ' · ' + view.name;
      if (state === 'loading') {
        statusText.textContent = 'Downloading the latest image…';
      } else if (state === 'live') {
        statusText.textContent = 'A new image every ' + view.minutes + ' min';
      } else {
        statusText.textContent = 'Couldn’t download the latest image';
      }
    }

    /**
     * Show a view.
     *
     * @param {HTMLElement} tile - The view's tile in the picker
     * @param {boolean} isFirst - Whether this is the view the page opens with,
     *   which already has a picture on show
     */
    function show(tile, isFirst) {
      var view = tile.dataset;
      var request = ++latestRequest;
      var previewShown = false;

      each(tiles, function (other) {
        other.setAttribute('aria-pressed', String(other === tile));
      });
      describe('loading', view);

      var preview = isFirst
        ? Promise.resolve()
        : loadImage(view.thumb)
            .then(function () {
              return fadeTo(view.thumb, view.kind, true, request);
            })
            .then(
              function (wasShown) {
                previewShown = wasShown;
              },
              function () {
                // The full image may still arrive
              }
            );

      preview
        .then(function () {
          return loadImage(view.full);
        })
        .then(function () {
          if (request !== latestRequest) {
            return false;
          }
          if (!previewShown) {
            return fadeTo(view.full, view.kind, false, request);
          }
          // Same layer: swap the thumbnail for the full image, then unblur it
          var wall = walls[shown];
          return setPicture(wall, view.full).then(function () {
            if (request !== latestRequest) {
              return false;
            }
            wall.classList.remove('is-preview');
            return true;
          });
        })
        .then(function (wasShown) {
          if (wasShown) {
            describe('live', view);
          }
        })
        .catch(function () {
          if (request !== latestRequest) {
            return;
          }
          // Keep what is on show: the thumbnail, or the picture before it
          walls[shown].classList.remove('is-preview');
          describe('failed', view);
        });
    }

    each(tiles, function (tile) {
      tile.addEventListener('click', function () {
        show(tile, false);
      });
    });

    each(filters, function (button) {
      button.addEventListener('click', function () {
        picker.setAttribute('data-filter', button.getAttribute('data-filter'));
        each(filters, function (other) {
          other.setAttribute('aria-pressed', String(other === button));
        });
      });
    });

    // Leave the first download to visitors who haven't asked to save data
    var connection = navigator.connection;
    var first = picker.querySelector('.tile[aria-pressed="true"]');
    if (first && !(connection && connection.saveData)) {
      show(first, true);
    }
  }

  /**
   * Let sections rise into place as they are scrolled to.
   *
   * Whatever is already on screen when the page opens is left as it is.
   */
  function initReveal() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!items.length || reduceMotion || !('IntersectionObserver' in window)) {
      return;
    }

    each(items, function (item) {
      if (item.getBoundingClientRect().top < window.innerHeight) {
        item.classList.add('is-visible');
      }
    });
    document.documentElement.classList.add('reveal-ready');

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    each(items, function (item) {
      if (!item.classList.contains('is-visible')) {
        observer.observe(item);
      }
    });
  }

  /**
   * Mark how far through the day the visitor is on the line of images: one
   * for every 20 minutes since midnight where they are.
   */
  function initDayline() {
    var dayline = document.querySelector('[data-dayline]');
    if (!dayline) {
      return;
    }
    var ticks = dayline.querySelectorAll('.dayline__ticks i');
    var count = dayline.querySelector('[data-dayline-count]');
    var label = dayline.querySelector('[data-dayline-label]');

    function update() {
      var now = new Date();
      // Index of the mark for the newest image, counting the one at midnight as 0
      var newest = Math.floor((now.getHours() * 60 + now.getMinutes()) / 20);
      var imagesSoFar = newest + 1;
      each(ticks, function (tick, index) {
        tick.classList.toggle('is-past', index < newest);
        tick.classList.toggle('is-now', index === newest);
      });
      count.textContent = String(imagesSoFar);
      label.textContent = (imagesSoFar === 1 ? 'new image' : 'new images') + ' so far today';
    }

    update();
    window.setInterval(update, 60 * 1000);
  }

  /**
   * Switch between SpaceEye on a Mac and on Windows.
   *
   * Which of the two is on show is an attribute of the page, which its head
   * sets to the visitor's own. The styles do the rest.
   */
  function initPlatform() {
    var root = document.documentElement;
    var buttons = document.querySelectorAll('[data-set-platform]');

    function update() {
      each(buttons, function (button) {
        var isShown = button.getAttribute('data-set-platform') === root.getAttribute('data-platform');
        button.setAttribute('aria-pressed', String(isShown));
      });
    }

    each(buttons, function (button) {
      button.addEventListener('click', function () {
        root.setAttribute('data-platform', button.getAttribute('data-set-platform'));
        update();
      });
    });
    update();
  }

  /**
   * Show the visitor's own time and date in the pictures that have a clock.
   */
  function initClock() {
    var clocks = document.querySelectorAll('[data-clock]');
    var dates = document.querySelectorAll('[data-date]');
    if (!clocks.length) {
      return;
    }

    function update() {
      var now = new Date();
      each(clocks, function (clock) {
        var time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        // StandBy has no room for AM and PM
        clock.textContent = clock.getAttribute('data-clock') === 'short' ? time.replace(/\s?[AP]M$/i, '') : time;
      });
      each(dates, function (date) {
        date.textContent = date.getAttribute('data-date') === 'short'
          ? now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).replace(',', '')
          : now.toLocaleDateString();
      });
    }

    update();
    window.setInterval(update, 30 * 1000);
  }

  /**
   * Make the slider under the small screen change the size of the Earth on it.
   */
  function initSizer() {
    var sizer = document.querySelector('[data-sizer]');
    var input = sizer && sizer.querySelector('input[type="range"]');
    if (!input) {
      return;
    }
    var output = sizer.querySelector('output');

    function update() {
      sizer.style.setProperty('--size', input.value);
      output.textContent = input.value + '%';
    }

    input.addEventListener('input', update);
    update();
  }

  /**
   * Show how many stars the main repo has on GitHub.
   *
   * The places for the number stay hidden if GitHub doesn't answer.
   */
  function initStars() {
    var places = document.querySelectorAll('[data-github-stars]');
    if (!places.length || !window.fetch) {
      return;
    }
    var slug = places[0].getAttribute('data-github-stars');
    var cacheKey = 'github-stars:' + slug;

    function showStars(stars) {
      var text = stars >= 10000 ? (stars / 1000).toFixed(1) + 'k' : stars.toLocaleString('en-US');
      each(places, function (place) {
        place.querySelector('[data-count]').textContent = text;
        place.setAttribute('title', stars.toLocaleString('en-US') + ' stars on GitHub');
        place.hidden = false;
      });
    }

    try {
      var cached = Number(window.sessionStorage.getItem(cacheKey));
      if (cached > 0) {
        showStars(cached);
        return;
      }
    } catch (error) {
      // Storage can be switched off; the number is then asked for each time
    }

    fetch('https://api.github.com/repos/' + slug, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (response) {
        return response.ok ? response.json() : Promise.reject(new Error('GitHub said ' + response.status));
      })
      .then(function (repo) {
        if (typeof repo.stargazers_count !== 'number') {
          return;
        }
        showStars(repo.stargazers_count);
        try {
          window.sessionStorage.setItem(cacheKey, String(repo.stargazers_count));
        } catch (error) {
          // Not being able to remember the number is no loss
        }
      })
      .catch(function () {
        // The link to GitHub is enough without the number
      });
  }

  function init() {
    initHero();
    initReveal();
    initPlatform();
    initDayline();
    initClock();
    initSizer();
    initStars();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
