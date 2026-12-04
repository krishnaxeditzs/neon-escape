/**
 * Controller connection feedback.
 *
 * A single DOM overlay (outside the canvas) so the notice is visible on every
 * screen, including gameplay where Phaser scenes are paused. Messages are
 * queued so a fast connect/disconnect pair never overwrites itself.
 */

const VISIBLE_MS = 2400;

export function initControllerNotice(inputManager) {
  if (typeof document === 'undefined') return () => {};

  const host = document.createElement('div');
  host.className = 'controller-notice';
  host.setAttribute('role', 'status');
  host.setAttribute('aria-live', 'polite');

  const dot = document.createElement('span');
  dot.className = 'controller-notice__dot';
  dot.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  text.className = 'controller-notice__text';
  const title = document.createElement('strong');
  title.className = 'controller-notice__title';
  const name = document.createElement('span');
  name.className = 'controller-notice__name';
  text.append(title, name);
  host.append(dot, text);

  const existing = document.getElementById('controller-notice');
  if (existing) existing.remove();
  host.id = 'controller-notice';
  document.body.appendChild(host);

  const queue = [];
  let busy = false;
  let timer = 0;

  const present = (message) => {
    title.textContent = message.title;
    name.textContent = message.detail;
    host.classList.toggle('is-disconnect', message.tone === 'disconnect');
    // Force a reflow so a queued notice replays its transition.
    void host.offsetWidth;
    host.classList.add('is-visible');
    busy = true;
    timer = window.setTimeout(() => {
      host.classList.remove('is-visible');
      timer = window.setTimeout(() => {
        busy = false;
        drain();
      }, 260);
    }, VISIBLE_MS);
  };

  const drain = () => {
    if (busy || !queue.length) return;
    present(queue.shift());
  };

  const enqueue = (message) => {
    if (!message) return;
    queue.push(message);
    if (queue.length > 3) queue.splice(0, queue.length - 3);
    drain();
  };

  const label = (count) => (count > 1 ? `${count} CONTROLLERS ACTIVE` : 'INPUT READY');

  const onConnect = ({ name: padName, count }) => {
    enqueue({
      title: 'CONTROLLER CONNECTED',
      detail: `${padName || 'CONTROLLER'}  ·  ${label(count)}`,
      tone: 'connect',
    });
  };

  const onDisconnect = ({ name: padName, count }) => {
    enqueue({
      title: 'CONTROLLER DISCONNECTED',
      detail: count > 0 ? `${padName}  ·  ${count} STILL ACTIVE` : `${padName}  ·  KEYBOARD ACTIVE`,
      tone: 'disconnect',
    });
  };

  const offConnect = inputManager.on('controller:connected', onConnect);
  const offDisconnect = inputManager.on('controller:disconnected', onDisconnect);

  return () => {
    offConnect?.();
    offDisconnect?.();
    window.clearTimeout(timer);
    host.remove();
  };
}
