// player.js — pointer lock, WASD+SHIFT movement, collision, head bob / FOV kick.
import * as THREE from 'three';
import { CELL, EYE } from '@mall/world';

const WALK_SPEED = 3; // m/s
const RUN_SPEED = 8; // m/s
const PLAYER_RADIUS = 0.4; // m
const MOUSE_SENS = 0.0022;
const ACCEL = 15; // speeding up (per second)
const DECEL = 34; // stopping: quick, so you plant instead of gliding
const PITCH_LIMIT = Math.PI / 2 - 0.01;
const JUMP_SPEED = 4.3; // m/s upward: a hop of about 0.75 m
const GRAVITY = 12.5; // m/s²
const SEAT_EYE = 0.62; // eye height above the seat you are sitting on
const SKIN = 1e-4; // touching a wall is not the same as being inside it
const MOVE_KEYS = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

// Signed distance to a box: outside is positive; inside is negative, even when
// the player centre is inside the furniture. This detects incremental escape.
function boxClearance(x, z, b) {
  const dx = Math.max(b.minX - x, x - b.maxX);
  const dz = Math.max(b.minZ - z, z - b.maxZ);
  return dx > 0 || dz > 0 ? Math.hypot(Math.max(0, dx), Math.max(0, dz)) : Math.max(dx, dz);
}

export class Player {
  constructor(camera, domElement, world) {
    this.camera = camera;
    this.dom = domElement;
    this.world = world;

    // Spawn at the center of chunk (0,0), which is kept clear of walls.
    this.pos = new THREE.Vector3(0, EYE, 16);
    this.yaw = 0;
    this.pitch = 0;
    this.vel = new THREE.Vector3();
    this.keys = new Set();
    this.locked = false;
    this.bobPhase = 0;
    this.bobOffset = 0;
    this.fov = 70;
    this.lift = 0;      // metres off the floor (a jump)
    this.vy = 0;
    this.seat = null;   // { x, z, yaw, height, exit:[x,z], ... } while sitting; see sit()
    this.sitAmt = 0;    // 0 standing .. 1 settled in the seat

    camera.rotation.order = "YXZ";

    this.onKeyDown = (e) => {
      if (
        e.code.startsWith("Arrow") ||
        e.code === "KeyW" ||
        e.code === "KeyA" ||
        e.code === "KeyS" ||
        e.code === "KeyD"
      ) {
        e.preventDefault();
      }
      if (e.code === "Space" && !e.repeat && !e.target.matches?.("input,textarea,select,button")) { e.preventDefault(); this.jump(); }
      this.keys.add(e.code);
    };
    this.onKeyUp = (e) => this.keys.delete(e.code);
    this.onMouseMove = (e) => {
      if (!this.locked || (this.dragLook && !(e.buttons & 1))) return;
      this.yaw -= e.movementX * MOUSE_SENS;
      this.pitch -= e.movementY * MOUSE_SENS;
      this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch));
    };
    this.onLockChange = () => {
      this.locked = document.pointerLockElement === this.dom;
      if (!this.locked) this.keys.clear();
    };
    this.onBlur = () => this.keys.clear();
  }

  attach() {
    document.addEventListener("keydown", this.onKeyDown);
    document.addEventListener("keyup", this.onKeyUp);
    document.addEventListener("mousemove", this.onMouseMove);
    document.addEventListener("pointerlockchange", this.onLockChange);
    window.addEventListener("blur", this.onBlur);
  }

  detach() {
    document.removeEventListener("keydown", this.onKeyDown);
    document.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener("mousemove", this.onMouseMove);
    document.removeEventListener("pointerlockchange", this.onLockChange);
    window.removeEventListener("blur", this.onBlur);
  }

  lock() {
    try {
      const p = this.dom.requestPointerLock();
      if (p && p.catch) p.catch(() => {}); // some browsers reject without gesture
    } catch {
      /* pointer lock unavailable — overlay stays up */
    }
  }

  // Height of the eyes right now: standing, in the air, or lowered into a seat.
  get eye() { return EYE + this.lift - this.sitAmt * (EYE - ((this.seat?.height ?? this.lastSeatHeight ?? .5) + SEAT_EYE)); }
  get airborne() { return this.lift > 0.001; }

  jump() {
    if (this.frozen || !this.locked) return false;
    if (this.seat) { this.stand(); return true; }            // jumping out of a chair just stands you up
    if (this.airborne) return false;
    this.vy = JUMP_SPEED; this.lift = 0.002;
    dispatchEvent(new CustomEvent("mallworld:jump"));
    return true;
  }

  // Sit on something. The seat says where you sit, which way you face, how high it is, and where you get up to.
  sit(seat) {
    if (!seat || this.airborne) return false;
    this.seat = seat; this.lastSeatHeight = seat.height;
    this.pos.x = seat.x; this.pos.z = seat.z; this.vel.set(0, 0, 0);
    if (seat.yaw !== undefined) this.yaw = seat.yaw;
    this.pitch = Math.max(-.5, Math.min(.5, this.pitch));
    dispatchEvent(new CustomEvent("mallworld:sit", { detail: { id: seat.id } }));
    return true;
  }

  stand() {
    const seat = this.seat; if (!seat) return false;
    this.seat = null;
    if (seat.exit) { this.pos.x = seat.exit[0]; this.pos.z = seat.exit[1]; }
    this.vel.set(0, 0, 0); this.stoodAt = performance.now();
    dispatchEvent(new CustomEvent("mallworld:stand", { detail: { id: seat.id } }));
    return true;
  }

  get hasMovementInput() {
    if (this.padInput && Math.hypot(this.padInput.forward,this.padInput.side) > .01) return true;
    return this.touchInput
      ? Math.hypot(this.touchInput.forward, this.touchInput.side) > .01
      : MOVE_KEYS.some(key => this.keys.has(key));
  }

  get isRunning() {
    return !!this.padInput?.run || this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
  }

  update(dt, pace) {
    // --- input direction (relative to yaw); ignored while unlocked ---
    const k = this.keys;
    const active = this.locked && !this.frozen;   // a sequence is playing: stand still, you can still look
    const keyF = active
      ? (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) -
          (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0)
      : 0;
    const keyS = active
      ? (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) -
          (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0)
      : 0;
    const stick=active&&(this.touchInput||this.padInput);
    const f=stick?stick.forward:keyF;
    const s=stick?stick.side:keyS;
    const speed = active && this.isRunning ? (pace?.run ?? RUN_SPEED) : (pace?.walk ?? WALK_SPEED);

    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    let dx = fx * f + rx * s;
    let dz = fz * f + rz * s;
    const len = Math.hypot(dx, dz);
    if (len > 1) {
      dx /= len;
      dz /= len;
    }

    // --- sitting: you stay put and can look around; pushing the stick stands you up ---
    this.sitAmt += ((this.seat ? 1 : 0) - this.sitAmt) * (1 - Math.exp(-9 * dt));
    if (this.seat) {
      this.seatedFor = (this.seatedFor || 0) + dt;
      if (len > 0.45 && this.seatedFor > 0.5) this.stand();
      else {
        this.vel.set(0, 0, 0); this.pos.x = this.seat.x; this.pos.z = this.seat.z; this.lift = 0; this.vy = 0; this.lastSpeed = 0; this.accel = 0;
        this.bobOffset += (0 - this.bobOffset) * (1 - Math.exp(-10 * dt));
        this.camera.position.set(this.pos.x, this.eye, this.pos.z);
        this.camera.rotation.set(this.pitch, this.yaw, 0);
        return;
      }
    } else this.seatedFor = 0;

    // --- jump: up, then gravity brings you back to the floor ---
    if (this.lift > 0 || this.vy > 0) {
      this.vy -= GRAVITY * dt; this.lift += this.vy * dt;
      if (this.lift <= 0) { this.lift = 0; this.vy = 0; dispatchEvent(new CustomEvent("mallworld:land")); }
    }

    // --- velocity smoothing (frame-rate independent) ---
    const kSm = 1 - Math.exp(-(len > 0.01 ? ACCEL : DECEL) * dt);
    this.vel.x += (dx * speed - this.vel.x) * kSm;
    this.vel.z += (dz * speed - this.vel.z) * kSm;

    // --- move with per-axis collision ---
    // In small steps, so a slow frame or a fast run can never carry you past a thin wall.
    const steps = Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / 0.15));
    for (let i = 0; i < steps; i++) {
      this.moveAxis("x", this.vel.x * dt / steps);
      this.moveAxis("z", this.vel.z * dt / steps);
    }

    // --- head bob + FOV kick ---
    const hSpeed = Math.hypot(this.vel.x, this.vel.z);
    this.stride = (this.stride || 0) + hSpeed * dt;   // metres walked: footfalls and bob follow distance, not time
    this.accel = (hSpeed - (this.lastSpeed || 0)) / Math.max(dt, 1e-3); this.lastSpeed = hSpeed;
    if (hSpeed > 0.5) this.bobPhase = this.stride * (Math.PI / 0.75);
    const bobTarget =
      Math.sin(this.bobPhase) * 0.028 * Math.min(1, hSpeed / WALK_SPEED);
    this.bobOffset += (bobTarget - this.bobOffset) * (1 - Math.exp(-10 * dt));

    const targetFov = active && this.isRunning && hSpeed > 1 ? 74 : 70;
    this.fov += (targetFov - this.fov) * (1 - Math.exp(-8 * dt));
    if (Math.abs(this.fov - this.camera.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // --- camera ---
    this.camera.position.set(this.pos.x, this.eye + (this.airborne ? 0 : this.bobOffset), this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  // Move along one axis. If that puts the player's circle inside a wall or a piece of furniture, back up to where
  // the two just touch. The old version pushed you to the far edge of whatever you overlapped, in the direction
  // you were moving: brushing along the desk could throw you to the far end of it, through the wall behind.
  // Now a push can only ever take you BACK along the step you just made, never further than you came.
  moveAxis(axis, delta) {
    if (delta === 0) return;
    const p = this.pos, from = p[axis], r = PLAYER_RADIUS;
    p[axis] = from + delta;
    for (let pass = 0; pass < 3; pass++) {
      let hit = false;
      for (const b of this.world.colliders) {
        const nx = Math.max(b.minX, Math.min(p.x, b.maxX)), nz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
        const ox = p.x - nx, oz = p.z - nz;
        if (ox * ox + oz * oz >= (r - SKIN) * (r - SKIN)) continue;
        // A scripted pose can begin slightly inside a collider. Allow small
        // steps that decrease penetration (or slide tangentially outside its
        // actual box), without allowing motion deeper into it or through walls.
        const prior = boxClearance(axis === "x" ? from : p.x, axis === "z" ? from : p.z, b);
        const next = boxClearance(p.x, p.z, b);
        if (prior < r - SKIN && (next > prior + 1e-9 || (prior >= 0 && next >= prior - 1e-9))) continue;
        // How far along this axis the circle can sit and still only touch the box.
        const other = axis === "x" ? oz : ox, reach = Math.sqrt(Math.max(0, r * r - other * other));
        const lo = axis === "x" ? b.minX : b.minZ, hi = axis === "x" ? b.maxX : b.maxZ;
        const stop = delta > 0 ? lo - reach : hi + reach;
        // Only back up. If backing up would mean going past where the step started, the step is simply refused.
        p[axis] = delta > 0 ? Math.max(from, Math.min(p[axis], stop)) : Math.min(from, Math.max(p[axis], stop));
        hit = true;
      }
      if (!hit) break;
    }
  }
}
