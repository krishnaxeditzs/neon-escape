/**
 * Custom slope resolution for Arcade Physics.
 *
 * Arcade Physics has no sloped collision bodies, so ramps are resolved here:
 * after the Arcade step (which runs before Scene.update) the player's feet are
 * tested against each ramp's surface. When the feet are at or just below the
 * surface, the player is snapped exactly onto it and vertical velocity is
 * cleared. This is position-based, so it is stable at any frame rate and never
 * accumulates gravity into a bounce.
 *
 * Guards keep it from interfering with jumps, dashes through the air and
 * transitions on/off flat platforms.
 */

const MAX_SNAP_UP = 26; // px the player may be lifted per frame (fast falls)
const MAX_SNAP_DOWN = 2; // px tolerance for "already standing on it"
const MAX_STICK_DOWN = 20; // px a grounded player may follow a falling slope
const DEEP_BELOW = 30; // px below the surface that counts as "not landing"

export default class SlopeSystem {
  constructor(scene, ramps) {
    this.scene = scene;
    this.ramps = ramps || [];
  }

  update(player) {
    if (!player || !player.body || !this.ramps.length) return;
    const wasRampGrounded = player.rampGrounded === true;
    player.rampGrounded = false;

    const body = player.body;
    if (!body.enable) {
      player.lastFeet = body.bottom;
      return;
    }

    const dashing = player.state === 'DASHING';
    const airborneControlled = body.allowGravity === false && !dashing;

    // Rising players (jump/double jump) must never be pulled back down.
    if (airborneControlled || body.velocity.y < -20) {
      player.lastFeet = body.bottom;
      return;
    }

    this.snap(player, { dashing, wasRampGrounded });
    player.lastFeet = body.bottom;
  }

  snap(player, { dashing, wasRampGrounded }) {
    const body = player.body;
    const feet = body.bottom;
    const previousFeet = typeof player.lastFeet === 'number' ? player.lastFeet : feet;
    // Use the body centre: the sprite is synced after Scene.update, so at this
    // point player.x is still one step behind a fast dash.
    const bodyX = body.center.x;

    for (const ramp of this.ramps) {
      if (!ramp.overlapsX(bodyX)) continue;
      const surface = ramp.surfaceAt(bodyX);
      const penetration = feet - surface;

      // Too far below the surface: the player is under the ramp, not on it.
      if (previousFeet > surface + DEEP_BELOW) continue;
      // A player who was already standing on a slope follows it downhill at
      // the crest instead of launching into a short, jittery hop.
      const stickDown = wasRampGrounded && body.velocity.y >= -0.5;
      const maxDown = stickDown ? MAX_STICK_DOWN : MAX_SNAP_DOWN;
      if (penetration < -maxDown || penetration > MAX_SNAP_UP) continue;

      // Never snap while moving upward (a jump just started this frame).
      if (body.velocity.y < -0.5) continue;

      const shift = -penetration;
      if (Math.abs(shift) > 0.01) {
        player.y += shift;
        body.position.y += shift;
        body.updateCenter();
      }
      // Keep horizontal momentum, stop vertical drift into the slope.
      body.velocity.y = 0;
      body.blocked.down = true;
      player.rampGrounded = true;
      player.onGround = true;
      void dashing;
      return;
    }
  }
}
