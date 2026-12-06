/**
 * Player controller: a responsive acceleration-based platformer character
 * with coyote time, jump buffering, double jump, dash and a strict state
 * machine so contradictory states can never run at the same time.
 */

import Phaser from 'phaser';
import { PLAYER_PHYSICS as P } from '../config/gameConfig.js';

export const PlayerState = {
  IDLE: 'IDLE',
  RUNNING: 'RUNNING',
  JUMPING: 'JUMPING',
  DOUBLE_JUMPING: 'DOUBLE_JUMPING',
  FALLING: 'FALLING',
  DASHING: 'DASHING',
  HURT: 'HURT',
  DEAD: 'DEAD',
  VICTORY: 'VICTORY',
};

const moveTowards = (current, target, maxDelta) => {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
};

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'robot-idle-0');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(20);
    this.body.setSize(26, 50);
    this.body.setOffset(19, 22);
    this.body.setMaxVelocity(1400, P.maxFallSpeed);
    this.body.setGravityY(P.fallGravity);

    this.state = PlayerState.IDLE;
    this.facing = 1;
    this.onGround = false;
    this.wasOnGround = false;
    this.jumpsUsed = 0;
    this.airJumpBonus = 0;
    this.maxAirJumps = 1;
    this.dashCharges = 1;
    this.bonusDashCharges = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.invulnerable = 0;
    this.hurtTimer = 0;
    this.dashDirection = 1;
    this.speedMultiplier = 1;
    this.trailTimer = 0;
    this.jumpReleased = true;
    this.jumpCutApplied = true;
    this.rampGrounded = false;
    // 1 = normal grip, lower values slide (Frozen Peaks ice).
    this.groundGrip = 1;
    this.lastFeet = null;
    this.time = 0;

    this.play('hero-idle');
  }

  get onGroundState() {
    return this.onGround;
  }

  setState(next) {
    if (this.state === next) return;
    if (this.state === PlayerState.DEAD || this.state === PlayerState.VICTORY) return;
    this.state = next;
  }

  grantAirCharge() {
    this.airJumpBonus = 1;
    this.maxAirJumps = 1 + this.airJumpBonus;
    this.bonusDashCharges = 1;
    this.dashCharges = Math.min(2, this.dashCharges + 1);
    this.dashCooldown = 0;
  }

  clearAirCharge() {
    this.airJumpBonus = 0;
    this.maxAirJumps = 1;
    this.bonusDashCharges = 0;
    this.dashCharges = 1;
  }

  update(dtMs, controller) {
    const dt = Math.min(dtMs, 42) / 1000;
    this.time += dtMs;
    // SlopeSystem marks ramp contact each frame; flat ground uses Arcade flags.
    this.onGround = Boolean(this.body.blocked.down || this.body.touching.down || this.rampGrounded);

    if (this.state === PlayerState.DEAD || this.state === PlayerState.VICTORY) {
      this.updateVisualTimers(dtMs);
      return;
    }

    this.tickTimers(dtMs);

    if (!this.onGround && this.wasOnGround && this.body.velocity.y >= 0) {
      this.coyoteTimer = P.coyoteTimeMs;
    }
    if (this.onGround && !this.wasOnGround) {
      this.jumpsUsed = 0;
      this.clearAirCharge();
      const impact = Math.min(1, Math.abs(this.lastFallSpeed || 0) / 900);
      if (impact > 0.25) this.scene.playerEffect?.('land', { x: this.x, y: this.y + 30, impact });
    }

    if (this.state === PlayerState.DASHING) {
      this.updateDash(dtMs, dt);
    } else {
      this.updateHorizontal(controller, dt);
      this.updateJump(controller);
      this.updateDashInput(controller);
      this.updateGravityFeel();
    }

    this.updateAnimation();
    this.updateVisualTimers(dtMs);
    this.wasOnGround = this.onGround;
    if (!this.onGround) this.lastFallSpeed = this.body.velocity.y;
  }

  tickTimers(dtMs) {
    this.dashCooldown = Math.max(0, this.dashCooldown - dtMs);
    this.coyoteTimer = Math.max(0, this.coyoteTimer - dtMs);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dtMs);
    this.invulnerable = Math.max(0, this.invulnerable - dtMs);
    this.hurtTimer = Math.max(0, this.hurtTimer - dtMs);
    // The hurt state resolves as soon as its stun timer expires.
    if (this.state === PlayerState.HURT && this.hurtTimer <= 0) {
      this.state = PlayerState.IDLE;
    }
  }

  updateHorizontal(controller, dt) {
    const axis = Phaser.Math.Clamp(controller.moveAxis, -1, 1);
    const sensitivity = controller.sensitivity || 1;
    const maxSpeed = P.maxSpeed * this.speedMultiplier;

    if (Math.abs(axis) > 0.06) {
      const accel =
        (this.onGround ? P.speedAccelerationGround : P.speedAccelerationAir) * sensitivity;
      this.body.velocity.x = moveTowards(this.body.velocity.x, axis * maxSpeed, accel * dt);
      this.facing = axis > 0 ? 1 : -1;
      this.setFlipX(this.facing < 0);
    } else {
      const friction = this.onGround ? P.groundFriction * (this.groundGrip ?? 1) : P.airFriction;
      this.body.velocity.x = moveTowards(this.body.velocity.x, 0, friction * dt);
    }
  }

  updateJump(controller) {
    // Jump buffering: remember a press shortly before landing.
    if (controller.consume('jump')) {
      this.jumpBufferTimer = P.jumpBufferMs;
      this.jumpReleased = false;
    }
    if (!controller.isDown('jump')) this.jumpReleased = true;

    const groundJump = this.onGround || this.coyoteTimer > 0;

    if (this.jumpBufferTimer > 0) {
      if (groundJump && this.jumpsUsed === 0) {
        this.performJump(P.jumpVelocity, false);
      } else if (this.jumpsUsed < 1 + this.maxAirJumps) {
        this.performJump(P.doubleJumpVelocity, true);
      }
    }

    // Variable jump height: releasing early cuts the arc exactly once.
    if (
      !controller.isDown('jump') &&
      this.jumpReleased &&
      this.body.velocity.y < -230 &&
      this.jumpsUsed <= 1 &&
      !this.jumpCutApplied
    ) {
      this.body.velocity.y *= P.jumpCutMultiplier;
      this.jumpCutApplied = true;
    }
  }

  performJump(velocity, aerial) {
    this.body.setVelocityY(velocity);
    this.jumpCutApplied = false;
    this.jumpsUsed += 1;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dashTimer = 0;
    this.body.setAllowGravity(true);
    if (aerial) {
      this.setState(PlayerState.DOUBLE_JUMPING);
      this.scene.playerEffect?.('doubleJump', { x: this.x, y: this.y + 22 });
    } else {
      this.setState(PlayerState.JUMPING);
      this.scene.playerEffect?.('jump', { x: this.x, y: this.y + 30 });
    }
  }

  updateDashInput(controller) {
    if (controller.consume('dash')) this.tryDash(controller);
  }

  tryDash(controller) {
    if (this.dashCooldown > 0 || this.dashCharges <= 0) return;
    const axis = controller.moveAxis;
    this.dashDirection = Math.abs(axis) > 0.1 ? Math.sign(axis) : this.facing;
    this.facing = this.dashDirection;
    this.setFlipX(this.facing < 0);
    this.dashTimer = P.dashDurationMs;
    this.dashCooldown = P.dashCooldownMs;
    this.dashCharges = Math.max(0, this.dashCharges - 1);
    this.body.setAllowGravity(false);
    this.body.setVelocity(P.dashSpeed * this.dashDirection, 0);
    this.setState(PlayerState.DASHING);
    this.scene.playerEffect?.('dash', { x: this.x, y: this.y, direction: this.dashDirection });
  }

  updateDash(dtMs, dt) {
    this.dashTimer -= dtMs;
    this.trailTimer -= dtMs;
    this.body.setVelocity(P.dashSpeed * this.dashDirection, 0);

    if (this.trailTimer <= 0) {
      this.trailTimer = 38;
      this.spawnTrail();
    }
    if (this.dashTimer <= 0) {
      this.body.setAllowGravity(true);
      this.body.velocity.x *= 0.55;
      this.dashTimer = 0;
      this.setState(PlayerState.FALLING);
    }
    void dt;
  }

  spawnTrail() {
    const ghost = this.scene.add
      .image(this.x, this.y, 'robot-dash-0')
      .setFlipX(this.facing < 0)
      .setTint(0x39e8ff)
      .setAlpha(0.32)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(19);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      scaleX: 0.82,
      scaleY: 0.82,
      duration: 220,
      ease: 'Quad.easeOut',
      onComplete: () => ghost.destroy(),
    });
  }

  updateGravityFeel() {
    // Lighter gravity while rising, heavier while falling for snappy arcs.
    const desired = this.body.velocity.y < 0 ? P.riseGravity : P.fallGravity;
    this.body.setGravityY(desired);
  }

  updateAnimation() {
    if (this.state === PlayerState.HURT && this.hurtTimer > 0) {
      this.play('hero-hurt', true);
      return;
    }
    if (this.state === PlayerState.DASHING) {
      this.play('hero-dash', true);
      return;
    }
    if (!this.onGround) {
      this.setState(PlayerState.FALLING);
      if (this.body.velocity.y < -30) {
        if (this.jumpsUsed >= 2) {
          this.setState(PlayerState.DOUBLE_JUMPING);
          this.play('hero-double', true);
        } else {
          this.setState(PlayerState.JUMPING);
          this.play('hero-jump', true);
        }
      } else {
        this.play('hero-fall', true);
      }
      return;
    }
    if (Math.abs(this.body.velocity.x) > 22) {
      this.setState(PlayerState.RUNNING);
      this.play('hero-run', true);
    } else {
      this.setState(PlayerState.IDLE);
      this.play('hero-idle', true);
    }
  }

  updateVisualTimers(dtMs) {
    void dtMs;
    if (this.invulnerable > 0 && this.state !== PlayerState.DEAD) {
      this.setAlpha(Math.floor(this.time / 80) % 2 === 0 ? 0.45 : 1);
    } else if (this.state !== PlayerState.DEAD) {
      this.setAlpha(1);
    }
  }

  canBeHurt() {
    return (
      this.invulnerable <= 0 &&
      this.state !== PlayerState.DEAD &&
      this.state !== PlayerState.VICTORY
    );
  }

  applyHurt(fromX, knockback = 250) {
    if (!this.canBeHurt()) return false;
    const dir = this.x < fromX ? -1 : 1;
    this.dashTimer = 0;
    this.body.setAllowGravity(true);
    this.setState(PlayerState.HURT);
    this.hurtTimer = 320;
    this.invulnerable = P.hurtInvulnerabilityMs;
    this.body.setVelocity(dir * knockback, -280);
    this.play('hero-hurt', true);
    this.scene.playerEffect?.('hurt', { x: this.x, y: this.y });
    return true;
  }

  kill() {
    if (this.state === PlayerState.DEAD) return;
    this.state = PlayerState.DEAD;
    this.rampGrounded = false;
    this.body.setVelocity(0, 0);
    this.body.setAllowGravity(false);
    this.setAcceleration(0, 0);
    this.play('hero-hurt', true);
  }

  respawnAt(x, y) {
    this.state = PlayerState.IDLE;
    this.rampGrounded = false;
    this.lastFeet = null;
    this.setPosition(x, y);
    this.body.reset(x, y);
    this.body.setAllowGravity(true);
    this.body.setVelocity(0, 0);
    this.jumpsUsed = 0;
    this.clearAirCharge();
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.hurtTimer = 0;
    this.invulnerable = 900;
    this.setAlpha(1);
    this.setVisible(true);
    this.setActive(true);
    this.play('hero-idle', true);
  }

  setVictory() {
    this.state = PlayerState.VICTORY;
    this.body.setVelocity(0, 0);
    this.body.setAllowGravity(false);
    this.play('hero-idle', true);
  }

  /** 0 = ready, 1 = just used. Used by the HUD dash meter. */
  get dashCooldownRatio() {
    return Phaser.Math.Clamp(1 - this.dashCooldown / P.dashCooldownMs, 0, 1);
  }
}
