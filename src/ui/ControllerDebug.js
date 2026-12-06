/**
 * Optional on-screen Gamepad API inspector.
 * Open the game with ?controllerDebug=1 to view actual browser-reported input.
 */
export function mountControllerDebug(input) {
  const panel = document.createElement('pre');
  panel.id = 'controller-debug';
  panel.setAttribute('aria-live', 'polite');
  Object.assign(panel.style, {
    position: 'fixed',
    zIndex: '9999',
    left: '12px',
    top: '12px',
    width: 'min(460px, calc(100vw - 24px))',
    maxHeight: '42vh',
    overflow: 'auto',
    margin: '0',
    padding: '12px 14px',
    border: '1px solid rgba(57,232,255,.65)',
    borderRadius: '10px',
    background: 'rgba(3,7,18,.94)',
    color: '#dff8ff',
    boxShadow: '0 0 24px rgba(57,232,255,.18)',
    font: '12px/1.5 Consolas, monospace',
    whiteSpace: 'pre-wrap',
    pointerEvents: 'none',
  });

  const heading = document.createElement('strong');
  heading.textContent = 'NEON ESCAPE // CONTROLLER DIAGNOSTICS';
  heading.style.color = '#39e8ff';
  heading.style.display = 'block';
  heading.style.marginBottom = '6px';

  const body = document.createElement('span');
  panel.append(heading, body);
  document.body.appendChild(panel);

  let raf = 0;
  let lastUpdate = 0;
  const render = (time) => {
    raf = requestAnimationFrame(render);
    if (time - lastUpdate < 120) return;
    lastUpdate = time;

    const pads = input.getGamepadDiagnostics();
    const actions = [
      'left', 'right', 'up', 'down', 'jump',
      'dash', 'interact', 'pause', 'confirm', 'back',
    ].filter((action) => input.isDown(action));
    const padText = pads.length
      ? pads.map((pad) => {
          const pressed = pad.buttons
            .map((button) => `B${button.index}=${button.value.toFixed(2)}`)
            .join('  ') || 'no buttons pressed';
          return [
            `Pad ${pad.index}: ${pad.id}`,
            `Mapping: ${pad.mapping}  Active: ${pad.active}`,
            `Axes: [${pad.axes.join(', ')}]`,
            `Buttons: ${pressed}`,
          ].join('\n');
        }).join('\n\n')
      : 'No controller returned by navigator.getGamepads().';

    body.textContent = [
      `Detected pads: ${input.controllerCount}  |  Active index: ${input.activePadIndex ?? 'none'}`,
      `Device: ${input.lastDevice}  |  Move axis: ${input.moveAxis.toFixed(2)}`,
      `Actions: ${actions.join(', ') || 'none'}`,
      '',
      padText,
    ].join('\n');
  };
  raf = requestAnimationFrame(render);

  return () => {
    if (raf) cancelAnimationFrame(raf);
    panel.remove();
  };
}
