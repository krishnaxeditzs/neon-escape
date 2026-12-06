import test from 'node:test';
import assert from 'node:assert/strict';

// Minimal browser surface for the input singleton (no DOM, no Phaser).
globalThis.window = {
  addEventListener: () => {},
  removeEventListener: () => {},
};
let pads = [];
// Node 24 exposes navigator as a getter, so it has to be redefined.
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => pads } });

const { input } = await import('../src/systems/InputManager.js');

const makePad = (index, mapping = 'standard') => ({
  index,
  id: `Pad ${index} (STANDARD GAMEPAD)`,
  connected: true,
  mapping,
  axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
});

const pressButton = (pad, index, value = 1) => {
  pad.buttons[index].pressed = true;
  pad.buttons[index].value = value;
};

const releaseButton = (pad, index) => {
  pad.buttons[index].pressed = false;
  pad.buttons[index].value = 0;
};

const reset = () => {
  input.releaseAll();
  input.pressed.clear();
  pads = [];
  input.pads.clear();
  input.activePadIndex = null;
  input.stickAxis = 0;
  input.gamepadActive = false;
};

// In the browser the gamepad poll loop runs on requestAnimationFrame while
// input.update() only rebuilds merged state. Tests drive the poll explicitly so
// assertions stay deterministic and do not need a live animation frame.
const tick = () => {
  input.pollGamepad();
  input.update();
};

const key = (type, code) => input[type === 'keydown' ? 'handleKeyDown' : 'handleKeyUp']({ code, preventDefault() {} });

test('keyboard movement is continuous and edges are consumed once', () => {
  reset();
  key('keydown', 'ArrowRight');
  input.update();
  assert.equal(input.isDown('right'), true);
  assert.equal(input.consume('right'), true);
  assert.equal(input.consume('right'), false);
  input.update();
  assert.equal(input.isDown('right'), true, 'held key stays down');
  key('keyup', 'ArrowRight');
  input.update();
  assert.equal(input.isDown('right'), false);
});

test('jump edge survives until consumed, endFrame clears leftovers', () => {
  reset();
  key('keydown', 'Space');
  input.update();
  assert.equal(input.consume('jump'), true);
  key('keyup', 'Space');
  key('keydown', 'Space');
  input.endFrame();
  assert.equal(input.consume('jump'), false);
});

test('standard pad: dpad, stick, buttons and triggers map to actions', () => {
  reset();
  const pad = makePad(0);
  pads = [pad];
  tick();

  pressButton(pad, 15);
  tick();
  assert.equal(input.isDown('right'), true);
  releaseButton(pad, 15);

  pressButton(pad, 14);
  tick();
  assert.equal(input.isDown('left'), true);
  releaseButton(pad, 14);

  pressButton(pad, 0);
  tick();
  assert.equal(input.isDown('jump'), true);
  assert.equal(input.isDown('confirm'), true);
  releaseButton(pad, 0);

  pressButton(pad, 5);
  tick();
  assert.equal(input.isDown('dash'), true, 'RB dashes');
  releaseButton(pad, 5);

  pressButton(pad, 9);
  tick();
  assert.equal(input.isDown('pause'), true);
  releaseButton(pad, 9);

  pressButton(pad, 8);
  tick();
  assert.equal(input.isDown('back'), true, 'select/back button 8');
  releaseButton(pad, 8);
});

test('analog-only buttons (value without pressed) still register', () => {
  reset();
  const pad = makePad(0);
  pads = [pad];
  tick();
  pad.buttons[0].pressed = false;
  pad.buttons[0].value = 0.92;
  tick();
  assert.equal(input.isDown('jump'), true);
  pad.buttons[0].value = 0;
  tick();
  assert.equal(input.isDown('jump'), false);
});

test('hat axis 9 reports d-pad on generic pads', () => {
  reset();
  const pad = makePad(0, '');
  pad.axes[9] = -1;
  pads = [pad];
  tick();
  assert.equal(input.isDown('left'), true);
  pad.axes[9] = 1;
  tick();
  assert.equal(input.isDown('right'), true);
});

test('an idle phantom pad never steals input from the real controller', () => {
  reset();
  const phantom = makePad(0, '');
  const real = makePad(1);
  pads = [phantom, real];
  tick();
  input.activePadIndex = phantom.index; // worst case: virtual pad selected first
  pressButton(real, 15);
  tick();
  assert.equal(input.activePadIndex, real.index, 'active pad follows real input');
  assert.equal(input.isDown('right'), true);
});

test('disconnecting a pad clears stale state and reconnection works', () => {
  reset();
  const pad = makePad(0);
  pads = [pad];
  tick();
  pressButton(pad, 15);
  tick();
  assert.equal(input.isDown('right'), true);

  pads = [];
  tick();
  assert.equal(input.isDown('right'), false, 'no stuck movement after unplug');
  assert.equal(input.gamepadActive, false);

  const again = makePad(0);
  pads = [again];
  tick();
  pressButton(again, 14);
  tick();
  assert.equal(input.isDown('left'), true);
});

test('stick produces a smooth axis with a deadzone', () => {
  reset();
  const pad = makePad(0);
  pads = [pad];
  tick();
  pad.axes[0] = 0.1;
  tick();
  assert.equal(input.moveAxis, 0, 'inside deadzone');
  pad.axes[0] = 1;
  tick();
  assert.equal(input.moveAxis, 1);
  pad.axes[0] = -0.5;
  tick();
  assert.ok(input.moveAxis < 0 && input.moveAxis > -0.5);
});
