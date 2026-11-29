/* Spotify embed: no third-party requests until explicit interaction. */
(function () {
  'use strict';
  var button = document.getElementById('playlist-toggle');
  var panel = document.getElementById('playlist-player');
  if (!button || !panel) return;
  button.hidden = false;
  button.addEventListener('click', function () {
    if (button.getAttribute('aria-expanded') === 'true') {
      panel.replaceChildren();
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('data-track', 'playlist-player-open');
      button.textContent = 'Carregar player';
      return;
    }
    var frame = document.createElement('iframe');
    frame.title = 'Player Spotify — In Constant Beta';
    frame.setAttribute('allow', 'encrypted-media; fullscreen; picture-in-picture');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.setAttribute('allowfullscreen', '');
    frame.src = 'https://open.spotify.com/embed/playlist/6WO9rRMZjd1KRYA5D92AHw';
    panel.replaceChildren(frame);
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('data-track', 'playlist-player-close');
    button.textContent = 'Fechar player';
  });
})();
