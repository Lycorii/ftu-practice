import * as THREE from 'three';

export const GRID_COLS = 21; // 20 horizontal segments from spine (u=0) to outer edge (u=1)
export const GRID_ROWS = 15; // 14 vertical segments from top (v=0) to bottom (v=1)
export const VERTEX_COUNT = GRID_COLS * GRID_ROWS;

export const PAGE_WIDTH = 2.62;
export const PAGE_HEIGHT = 2.96; // Matches 1024x1156 page texture aspect ratio

// Tuned for crisp, semi-rigid 100gsm book paper (subtle weight & natural curl, never cloth-floppy)
const GRAVITY = 2.6;
const AIR_DRAG = 0.85;
const VELOCITY_DAMPING = 4.6;
const SUBSTEPS = 4;
const SOLVER_ITERATIONS = 14;

interface DistanceConstraint {
  a: number;
  b: number;
  restLen: number;
  stiffness: number;
}

/**
 * Shared resting arch height profile for both static pages and the turning sheet.
 * Both left and right pages strictly share `spineY` at u = 0 so the center spine
 * is 100% seamlessly stitched with zero vertical step or gap.
 */
export function getRestPageY(u: number, spineY: number, outerY = spineY): number {
  const clampedU = Math.max(0, Math.min(1, u));
  const baseLine = spineY + (outerY - spineY) * clampedU;
  const gutterArch = Math.sin(Math.pow(clampedU, 0.65) * Math.PI) * 0.038;
  return baseLine + gutterArch;
}

export interface BookStackHeights {
  spineY: number;
  left: number;
  right: number;
}

export interface TurnFlightState {
  active: boolean;
  direction: 'next' | 'prev';
  mode: 'idle' | 'dragging' | 'animating';
  /** 0 = resting on right (+1 side), 1 = resting on left (-1 side) */
  visualP: number;
  /** Target visualP when animating (0 or 1) */
  targetVisualP: 0 | 1;
  /** Vertical grab coordinate in [0..1] (0 = top edge, 1 = bottom edge) */
  grabV: number;
  /** Live world-space finger handle target */
  handleX: number;
  handleY: number;
  handleZ: number;
  /** Animation timing */
  animElapsed: number;
  animDuration: number;
  animStartX: number;
  animStartY: number;
  animStartZ: number;
  animStartVisualP: number;
  animStartGrabV: number;
  settleTimer: number;
}

/**
 * Real-time 2D Position-Based Dynamics (PBD / Verlet) crisp book-paper simulation.
 * Combines inextensible structural/shear links, strong multi-span bending stiffness,
 * gentle developable-arch shaping, and subtle gravity settling.
 */
export class PageClothPhysics {
  public readonly pos = new Float32Array(VERTEX_COUNT * 3);
  private readonly prevPos = new Float32Array(VERTEX_COUNT * 3);
  private readonly invMass = new Float32Array(VERTEX_COUNT);
  private readonly constraints: DistanceConstraint[] = [];

  public spineX = 0;
  public isSpreadMode = true;
  public stackHeights: BookStackHeights = { spineY: 0.12, left: 0.12, right: 0.12 };

  public readonly state: TurnFlightState = {
    active: false,
    direction: 'next',
    mode: 'idle',
    visualP: 0,
    targetVisualP: 1,
    grabV: 0.62,
    handleX: PAGE_WIDTH,
    handleY: 0.1,
    handleZ: 0.35,
    animElapsed: 0,
    animDuration: 0.58,
    animStartX: PAGE_WIDTH,
    animStartY: 0.1,
    animStartZ: 0.35,
    animStartVisualP: 0,
    animStartGrabV: 0.62,
    settleTimer: 0,
  };

  constructor() {
    this.buildConstraints();
    this.snapToRest(0);
  }

  private idx(col: number, row: number): number {
    return row * GRID_COLS + col;
  }

  private buildConstraints() {
    this.constraints.length = 0;
    const dx = PAGE_WIDTH / (GRID_COLS - 1);
    const dz = PAGE_HEIGHT / (GRID_ROWS - 1);
    const diag = Math.hypot(dx, dz);

    // 1. Structural horizontal & vertical constraints (paper is inextensible)
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const i = this.idx(c, r);
        if (c + 1 < GRID_COLS) {
          this.constraints.push({
            a: i,
            b: this.idx(c + 1, r),
            restLen: dx,
            stiffness: 1.0,
          });
        }
        if (r + 1 < GRID_ROWS) {
          this.constraints.push({
            a: i,
            b: this.idx(c, r + 1),
            restLen: dz,
            stiffness: 1.0,
          });
        }
      }
    }

    // 2. Strong shear diagonal constraints (keeps sheet crisp & prevents cloth pinching)
    for (let r = 0; r < GRID_ROWS - 1; r++) {
      for (let c = 0; c < GRID_COLS - 1; c++) {
        this.constraints.push({
          a: this.idx(c, r),
          b: this.idx(c + 1, r + 1),
          restLen: diag,
          stiffness: 0.94,
        });
        this.constraints.push({
          a: this.idx(c + 1, r),
          b: this.idx(c, r + 1),
          restLen: diag,
          stiffness: 0.94,
        });
      }
    }

    // 3. Firm span-2 & span-3 bending constraints for real heavy book-paper rigidity
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const u = c / (GRID_COLS - 1);
        const uBend2 = THREE.MathUtils.lerp(0.72, 0.44, u);
        if (c + 2 < GRID_COLS) {
          this.constraints.push({
            a: this.idx(c, r),
            b: this.idx(c + 2, r),
            restLen: dx * 2,
            stiffness: uBend2,
          });
        }
        if (r + 2 < GRID_ROWS) {
          this.constraints.push({
            a: this.idx(c, r),
            b: this.idx(c, r + 2),
            restLen: dz * 2,
            stiffness: 0.68,
          });
        }
        // Span-3 bending prevents wrinkling or loose flopping along the vertical & horizontal grain
        if (c + 3 < GRID_COLS) {
          this.constraints.push({
            a: this.idx(c, r),
            b: this.idx(c + 3, r),
            restLen: dx * 3,
            stiffness: THREE.MathUtils.lerp(0.42, 0.24, u),
          });
        }
        if (r + 3 < GRID_ROWS) {
          this.constraints.push({
            a: this.idx(c, r),
            b: this.idx(c, r + 3),
            restLen: dz * 3,
            stiffness: 0.4,
          });
        }
      }
    }

    // Column 0 is strictly pinned to the spine (invMass = 0) so the page NEVER detaches.
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const i = this.idx(c, r);
        if (c === 0) {
          this.invMass[i] = 0;
        } else {
          const u = c / (GRID_COLS - 1);
          const mass = 0.9 + u * 0.25;
          this.invMass[i] = 1 / mass;
        }
      }
    }
  }

  public getFloorY(worldX: number): number {
    const relX = worldX - this.spineX;
    if (relX >= 0) {
      const u = Math.min(1, relX / PAGE_WIDTH);
      return getRestPageY(u, this.stackHeights.spineY, this.stackHeights.right);
    }
    if (!this.isSpreadMode) {
      return Math.max(0.02, this.stackHeights.spineY - 0.04);
    }
    const u = Math.min(1, -relX / PAGE_WIDTH);
    return getRestPageY(u, this.stackHeights.spineY, this.stackHeights.left);
  }

  /** Computes the exact resting 3D position of vertex (col, row) on right (side=0) or left (side=1) */
  private computeRestVertex(
    col: number,
    row: number,
    restSide: 0 | 1,
    out: [number, number, number]
  ) {
    const u = col / (GRID_COLS - 1);
    const v = row / (GRID_ROWS - 1);
    const z = (v - 0.5) * PAGE_HEIGHT;
    const sign = restSide === 0 ? 1 : -1;
    const x = this.spineX + sign * u * PAGE_WIDTH;
    const outerH = restSide === 0 ? this.stackHeights.right : this.stackHeights.left;
    const y = getRestPageY(u, this.stackHeights.spineY, outerH) + 0.004;
    out[0] = x;
    out[1] = y;
    out[2] = z;
  }

  /**
   * Computes a smooth, crisp curved book-page reference surface for a given visualP and corner grabV.
   * Used as a soft elastic shape-restoring guide so paper curves tautly like real stock instead of drooping like cloth.
   */
  private computeCrispArchTarget(
    col: number,
    row: number,
    visualP: number,
    grabV: number,
    spineStackY: number,
    out: [number, number, number]
  ) {
    const u = col / (GRID_COLS - 1);
    const v = row / (GRID_ROWS - 1);
    const arc = Math.sin(visualP * Math.PI);

    // Subtle, tasteful corner lag when grabbed near top or bottom (max ~11 deg phase lag, never rag-like)
    const rowDist = Math.abs(v - grabV);
    const phaseLag = rowDist * 0.095 * arc;
    const localP = THREE.MathUtils.clamp(
      this.state.direction === 'next' ? visualP - phaseLag : visualP + phaseLag,
      0,
      1
    );

    // Smooth curved spine-to-edge bend: inner paper bows smoothly over the gutter, outer edge trails gracefully
    const baseAngle = localP * Math.PI;
    const dirSign = this.state.direction === 'next' ? -1 : 1;
    // Gentle paper bow: lifts slightly higher in the middle of the sheet, creating a clean crisp S-arch
    const curlOffset = dirSign * Math.sin(localP * Math.PI) * 0.28 * Math.pow(u, 1.35);
    const effAngle = THREE.MathUtils.clamp(baseAngle + curlOffset, 0.002, Math.PI - 0.002);

    const x = this.spineX + Math.cos(effAngle) * (u * PAGE_WIDTH);
    // Genuine 3D lift upward toward the overhead camera + subtle gravity bow near outer edge
    const archY = Math.sin(effAngle) * (u * PAGE_WIDTH * 0.58);
    const gravitySag = -Math.sin(localP * Math.PI) * 0.065 * u * u;
    const restBias = getRestPageY(u, spineStackY) - spineStackY;
    const y = Math.max(this.getFloorY(x) + 0.005, spineStackY + archY + gravitySag + restBias * (1 - arc));

    // Preserve vertical paper height cleanly with minimal Z skew
    const z = (v - 0.5) * PAGE_HEIGHT;
    out[0] = x;
    out[1] = y;
    out[2] = z;
  }

  /** Immediately places the entire sheet flush on right (0) or left (1) stack */
  public snapToRest(restSide: 0 | 1) {
    const tmp: [number, number, number] = [0, 0, 0];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const i = this.idx(c, r) * 3;
        this.computeRestVertex(c, r, restSide, tmp);
        this.pos[i] = tmp[0];
        this.pos[i + 1] = tmp[1];
        this.pos[i + 2] = tmp[2];
        this.prevPos[i] = tmp[0];
        this.prevPos[i + 1] = tmp[1];
        this.prevPos[i + 2] = tmp[2];
      }
    }
    this.state.visualP = restSide;
    this.state.active = false;
    this.state.mode = 'idle';
    this.state.settleTimer = 0;
  }

  /** Starts an interactive 1:1 finger/pointer drag on the closest edge */
  public startDrag(direction: 'next' | 'prev', grabV: number, fingerX: number, fingerZ: number) {
    const restSide: 0 | 1 = direction === 'next' ? 0 : 1;
    this.snapToRest(restSide);

    const s = this.state;
    s.active = true;
    s.direction = direction;
    s.mode = 'dragging';
    s.grabV = THREE.MathUtils.clamp(grabV, 0.1, 0.9);
    s.settleTimer = 0;
    this.updateDragTarget(fingerX, fingerZ);

    // Subtle crisp lift impulse along outer edge
    const grabRow = Math.round(s.grabV * (GRID_ROWS - 1));
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 1; c < GRID_COLS; c++) {
        const u = c / (GRID_COLS - 1);
        const dv = Math.abs(r - grabRow) / GRID_ROWS;
        const influence = Math.pow(u, 1.3) * (0.45 + 0.55 * Math.exp(-dv * dv * 3));
        const idx3 = this.idx(c, r) * 3;
        this.pos[idx3 + 1] += influence * 0.045;
      }
    }
  }

  /** Updates the 1:1 3D finger handle position from raycasted book-plane coordinates */
  public updateDragTarget(fingerX: number, fingerZ: number) {
    const s = this.state;
    const minX = this.spineX - PAGE_WIDTH;
    const maxX = this.spineX + PAGE_WIDTH;
    const clampedX = THREE.MathUtils.clamp(fingerX, minX, maxX);

    const normX = THREE.MathUtils.clamp((clampedX - this.spineX) / PAGE_WIDTH, -1, 1);
    const visualP = Math.acos(normX) / Math.PI;
    s.visualP = visualP;

    const arc = Math.sin(visualP * Math.PI);
    const liftHeight = 0.03 + arc * 1.15;
    const baseFloor = this.getFloorY(clampedX);

    // Subtle vertical tracking (keeps paper rigid without wild Z distortion)
    const restZ = (s.grabV - 0.5) * PAGE_HEIGHT;
    const deltaZ = THREE.MathUtils.clamp(fingerZ - restZ, -PAGE_HEIGHT * 0.1, PAGE_HEIGHT * 0.1);

    s.handleX = clampedX;
    s.handleY = baseFloor + liftHeight;
    s.handleZ = restZ + deltaZ * (0.25 + 0.35 * arc);
  }

  /** Releases a drag into crisp momentum + gravity completion or snap-back */
  public releaseDrag(completeTurn: boolean, releaseVelX = 0) {
    const s = this.state;
    const targetVisualP: 0 | 1 =
      s.direction === 'next' ? (completeTurn ? 1 : 0) : completeTurn ? 0 : 1;

    const remaining = Math.abs(targetVisualP - s.visualP);
    const speedBoost = Math.min(0.18, Math.abs(releaseVelX) * 0.035);
    const duration = THREE.MathUtils.clamp(0.24 + remaining * 0.36 - speedBoost, 0.2, 0.56);

    s.mode = 'animating';
    s.targetVisualP = targetVisualP;
    s.animElapsed = 0;
    s.animDuration = duration;
    s.animStartX = s.handleX;
    s.animStartY = s.handleY;
    s.animStartZ = s.handleZ;
    s.animStartVisualP = s.visualP;
    s.animStartGrabV = s.grabV;
    s.settleTimer = 0;
  }

  /** Triggers a crisp, tactile programmatic page turn (Space / Arrow keys / Next & Prev buttons) */
  public startProgrammaticTurn(direction: 'next' | 'prev') {
    const restSide: 0 | 1 = direction === 'next' ? 0 : 1;
    this.snapToRest(restSide);

    const s = this.state;
    s.active = true;
    s.direction = direction;
    s.mode = 'animating';
    s.visualP = restSide;
    s.targetVisualP = direction === 'next' ? 1 : 0;
    s.grabV = 0.64;
    s.animStartGrabV = 0.64;
    s.animStartVisualP = restSide;
    s.animElapsed = 0;
    s.animDuration = 0.56;
    s.settleTimer = 0;

    const sign = restSide === 0 ? 1 : -1;
    s.animStartX = this.spineX + sign * PAGE_WIDTH;
    s.animStartY = this.getFloorY(s.animStartX) + 0.025;
    s.animStartZ = (s.grabV - 0.5) * PAGE_HEIGHT;
    s.handleX = s.animStartX;
    s.handleY = s.animStartY;
    s.handleZ = s.animStartZ;
  }

  /**
   * Steps the semi-rigid 2D book-paper simulation forward by `dt` seconds.
   * Returns `{ settled: boolean, completedTurn: boolean }`.
   */
  public step(dtRaw: number): { settled: boolean; completedTurn: boolean } {
    const s = this.state;
    if (!s.active) {
      return { settled: true, completedTurn: false };
    }

    const dt = Math.min(dtRaw, 0.033);
    const subDt = dt / SUBSTEPS;

    let guidePinStrength = 0.9;
    let landingPull = 0;

    if (s.mode === 'animating') {
      s.animElapsed += dt;
      const t = Math.min(1, s.animElapsed / s.animDuration);

      // Crisp ease-in-out curve for decisive book page turn
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      s.visualP = THREE.MathUtils.lerp(s.animStartVisualP, s.targetVisualP, eased);

      const angle = s.visualP * Math.PI;
      const arc = Math.sin(angle);
      const targetX = this.spineX + Math.cos(angle) * PAGE_WIDTH;
      const targetY = this.getFloorY(targetX) + 0.02 + Math.pow(arc, 0.9) * 1.16;
      const restZ = (s.animStartGrabV - 0.5) * PAGE_HEIGHT;

      const blend = Math.min(1, t * 5.0);
      s.handleX = THREE.MathUtils.lerp(s.animStartX, targetX, blend);
      s.handleY = THREE.MathUtils.lerp(s.animStartY, targetY, blend);
      s.handleZ = THREE.MathUtils.lerp(s.animStartZ, restZ, blend);

      if (t > 0.78) {
        const releaseT = (t - 0.78) / 0.22;
        guidePinStrength = (1 - releaseT) * 0.9;
        landingPull = releaseT * releaseT;
      }

      if (t >= 1) {
        s.settleTimer += dt;
        guidePinStrength = 0;
        landingPull = Math.min(1, 0.55 + s.settleTimer * 6.0);
      }
    }

    const grabRowFloat = s.grabV * (GRID_ROWS - 1);
    const restTmp: [number, number, number] = [0, 0, 0];
    const archTmp: [number, number, number] = [0, 0, 0];
    const isNearRight = s.visualP < 0.5;
    const restTargetSide: 0 | 1 =
      s.mode === 'animating' ? s.targetVisualP : isNearRight ? 0 : 1;

    const spineStackY = this.stackHeights.spineY;

    for (let stepIdx = 0; stepIdx < SUBSTEPS; stepIdx++) {
      // 1. Verlet Integration + Subtle Gravity + Elastic Paper-Sheet Shape Restoring
      const dampFactor = Math.max(0, 1 - VELOCITY_DAMPING * subDt);
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 1; c < GRID_COLS; c++) {
          const i = this.idx(c, r);
          const i3 = i * 3;
          const x = this.pos[i3];
          const y = this.pos[i3 + 1];
          const z = this.pos[i3 + 2];

          let vx = (x - this.prevPos[i3]) * dampFactor;
          let vy = (y - this.prevPos[i3 + 1]) * dampFactor;
          let vz = (z - this.prevPos[i3 + 2]) * dampFactor;

          const speed = Math.hypot(vx, vy, vz);
          if (speed > 1e-5) {
            const drag = Math.min(0.35, AIR_DRAG * speed * 10 * subDt);
            vx *= 1 - drag;
            vy *= 1 - drag;
            vz *= 1 - drag;
          }

          this.prevPos[i3] = x;
          this.prevPos[i3 + 1] = y;
          this.prevPos[i3 + 2] = z;

          const u = c / (GRID_COLS - 1);
          let nx = x + vx;
          let ny = y + vy - GRAVITY * (0.7 + u * 0.35) * subDt * subDt;
          let nz = z + vz;

          // Elastic paper-stock restoring spring toward crisp curved arch (prevents cloth sagging/crumpling
          // while letting inertia, edge pull, and subtle gravity animate smoothly on top!)
          this.computeCrispArchTarget(c, r, s.visualP, s.grabV, spineStackY, archTmp);
          const sheetSpring = THREE.MathUtils.lerp(0.28, 0.14, u);
          nx += (archTmp[0] - nx) * sheetSpring;
          ny += (archTmp[1] - ny) * sheetSpring;
          nz += (archTmp[2] - nz) * (sheetSpring * 1.15);

          // Crisp final landing into exact resting page geometry
          if (landingPull > 0) {
            this.computeRestVertex(c, r, restTargetSide, restTmp);
            const pull = landingPull * (0.28 + (1 - u) * 0.18);
            nx += (restTmp[0] - nx) * pull;
            ny += (restTmp[1] - ny) * pull;
            nz += (restTmp[2] - nz) * pull;
          }

          this.pos[i3] = nx;
          this.pos[i3 + 1] = ny;
          this.pos[i3 + 2] = nz;
        }
      }

      // 2. Broad, Firm Edge Handle (tracks finger 1:1 without pinching like soft cloth)
      if (guidePinStrength > 0.001) {
        for (let r = 0; r < GRID_ROWS; r++) {
          const rowDist = Math.abs(r - grabRowFloat) / (GRID_ROWS - 1);
          const vertWeight = 0.28 + 0.72 * Math.exp(-rowDist * rowDist * 2.2);
          const c = GRID_COLS - 1;
          const w = guidePinStrength * vertWeight * 0.65;
          const i3 = this.idx(c, r) * 3;
          const rowOffsetZ = ((r - grabRowFloat) / (GRID_ROWS - 1)) * PAGE_HEIGHT;

          this.pos[i3] += (s.handleX - this.pos[i3]) * w;
          this.pos[i3 + 1] += (s.handleY - this.pos[i3 + 1]) * (w * 0.85);
          this.pos[i3 + 2] += (s.handleZ + rowOffsetZ - this.pos[i3 + 2]) * (w * 0.55);
        }
      }

      // 3. High-Iteration Distance & Multi-Span Bending Constraints (Crisp Paper Rigidity)
      for (let iter = 0; iter < SOLVER_ITERATIONS; iter++) {
        // Strict spine lock on column 0 every iteration
        for (let r = 0; r < GRID_ROWS; r++) {
          const i3 = this.idx(0, r) * 3;
          this.pos[i3] = this.spineX;
          this.pos[i3 + 1] = spineStackY + 0.004;
          this.pos[i3 + 2] = (r / (GRID_ROWS - 1) - 0.5) * PAGE_HEIGHT;
        }

        for (let ci = 0; ci < this.constraints.length; ci++) {
          const con = this.constraints[ci];
          const wA = this.invMass[con.a];
          const wB = this.invMass[con.b];
          const wSum = wA + wB;
          if (wSum === 0) continue;

          const a3 = con.a * 3;
          const b3 = con.b * 3;
          const dxC = this.pos[b3] - this.pos[a3];
          const dyC = this.pos[b3 + 1] - this.pos[a3 + 1];
          const dzC = this.pos[b3 + 2] - this.pos[a3 + 2];
          const dist = Math.hypot(dxC, dyC, dzC);
          if (dist < 1e-6) continue;

          const diff = ((dist - con.restLen) / dist) * con.stiffness;
          const corrA = (wA / wSum) * diff;
          const corrB = (wB / wSum) * diff;

          this.pos[a3] += dxC * corrA;
          this.pos[a3 + 1] += dyC * corrA;
          this.pos[a3 + 2] += dzC * corrA;

          this.pos[b3] -= dxC * corrB;
          this.pos[b3 + 1] -= dyC * corrB;
          this.pos[b3 + 2] -= dzC * corrB;
        }

        // 4. Book Stack Floor Collision
        for (let r = 0; r < GRID_ROWS; r++) {
          for (let c = 1; c < GRID_COLS; c++) {
            const i3 = this.idx(c, r) * 3;
            const floorY = this.getFloorY(this.pos[i3]) + 0.005;
            if (this.pos[i3 + 1] < floorY) {
              this.pos[i3 + 1] = floorY;
              this.prevPos[i3] = THREE.MathUtils.lerp(this.prevPos[i3], this.pos[i3], 0.45);
              this.prevPos[i3 + 2] = THREE.MathUtils.lerp(
                this.prevPos[i3 + 2],
                this.pos[i3 + 2],
                0.45
              );
            }
          }
        }
      }
    }

    // Crisp settlement check
    if (s.mode === 'animating' && s.settleTimer >= 0.09) {
      let maxErr = 0;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 1; c < GRID_COLS; c++) {
          const i3 = this.idx(c, r) * 3;
          this.computeRestVertex(c, r, s.targetVisualP, restTmp);
          const err =
            Math.abs(this.pos[i3] - restTmp[0]) +
            Math.abs(this.pos[i3 + 1] - restTmp[1]) +
            Math.abs(this.pos[i3 + 2] - restTmp[2]);
          if (err > maxErr) maxErr = err;
        }
      }

      if (maxErr < 0.035 || s.settleTimer >= 0.24) {
        const completedTurn =
          (s.direction === 'next' && s.targetVisualP === 1) ||
          (s.direction === 'prev' && s.targetVisualP === 0);
        this.snapToRest(s.targetVisualP);
        return { settled: true, completedTurn };
      }
    }

    return { settled: false, completedTurn: false };
  }

  /** Copies current vertex positions into FrontSide & BackSide BufferGeometries and recomputes smooth normals */
  public syncGeometry(frontGeometry: THREE.BufferGeometry, backGeometry: THREE.BufferGeometry) {
    const frontPosAttr = frontGeometry.attributes.position as THREE.BufferAttribute;
    (frontPosAttr.array as Float32Array).set(this.pos);
    frontPosAttr.needsUpdate = true;
    frontGeometry.computeVertexNormals();

    const backPosAttr = backGeometry.attributes.position as THREE.BufferAttribute;
    (backPosAttr.array as Float32Array).set(this.pos);
    backPosAttr.needsUpdate = true;

    const frontNorm = frontGeometry.attributes.normal as THREE.BufferAttribute;
    const backNorm = backGeometry.attributes.normal as THREE.BufferAttribute;
    (backNorm.array as Float32Array).set(frontNorm.array as Float32Array);
    backNorm.needsUpdate = true;
  }
}
