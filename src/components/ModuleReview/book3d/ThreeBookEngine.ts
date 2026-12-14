import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  GRID_COLS,
  GRID_ROWS,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  PageClothPhysics,
  VERTEX_COUNT,
  getRestPageY,
} from './pagePhysics';
import {
  PageTextureSurface,
  createBookCoverTexture,
  createPageBlockEdgeTexture,
} from './pageTextureRenderer';
import { BookPageSlot, PageLayoutResult } from './types';

export interface BookViewData {
  isSpreadMode: boolean;
  /** Progress through the whole book in [0..1] for realistic stack thickness shift */
  bookRatio: number;
  canTurnPrev: boolean;
  canTurnNext: boolean;
  staticLeft: BookPageSlot | null;
  staticRight: BookPageSlot | null;
  /** Slots for the turning leaf when turning forward (next) */
  nextLeafFront: BookPageSlot | null;
  nextLeafBack: BookPageSlot | null;
  nextRevealRight: BookPageSlot | null;
  /** Slots for the turning leaf when turning backward (prev) */
  prevLeafFront: BookPageSlot | null;
  prevLeafBack: BookPageSlot | null;
  prevRevealLeft: BookPageSlot | null;
  /** Bookmark lookup callback */
  isSlotBookmarked: (slot: BookPageSlot | null) => boolean;
}

export interface BookEngineCallbacks {
  onTurnCommitted: (direction: 'next' | 'prev') => void;
  onToggleBookmark: (itemId: string) => void;
  onRestart: () => void;
  onInteractionStart?: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function buildPageGridIndices(): Uint16Array {
  const quadCount = (GRID_COLS - 1) * (GRID_ROWS - 1);
  const indices = new Uint16Array(quadCount * 6);
  let ptr = 0;
  for (let r = 0; r < GRID_ROWS - 1; r++) {
    for (let c = 0; c < GRID_COLS - 1; c++) {
      const a = r * GRID_COLS + c;
      const b = a + 1;
      const d = (r + 1) * GRID_COLS + c;
      const e = d + 1;
      // CCW winding for +Y upward normal
      indices[ptr++] = a;
      indices[ptr++] = d;
      indices[ptr++] = b;
      indices[ptr++] = b;
      indices[ptr++] = d;
      indices[ptr++] = e;
    }
  }
  return indices;
}

function buildTurningLeafGeometry(mirrorU: boolean): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(VERTEX_COUNT * 3);
  const normals = new Float32Array(VERTEX_COUNT * 3);
  const uvs = new Float32Array(VERTEX_COUNT * 2);

  for (let r = 0; r < GRID_ROWS; r++) {
    const v = r / (GRID_ROWS - 1);
    for (let c = 0; c < GRID_COLS; c++) {
      const u = c / (GRID_COLS - 1);
      const i = r * GRID_COLS + c;
      positions[i * 3] = u * PAGE_WIDTH;
      positions[i * 3 + 1] = 0.12;
      positions[i * 3 + 2] = (v - 0.5) * PAGE_HEIGHT;
      normals[i * 3] = 0;
      normals[i * 3 + 1] = 1;
      normals[i * 3 + 2] = 0;
      uvs[i * 2] = mirrorU ? 1 - u : u;
      uvs[i * 2 + 1] = 1 - v;
    }
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(buildPageGridIndices(), 1));
  return geo;
}

function buildStaticPageGeometry(
  side: 'left' | 'right',
  spineX: number,
  spineY: number,
  outerY: number
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(VERTEX_COUNT * 3);
  const uvs = new Float32Array(VERTEX_COUNT * 2);

  for (let r = 0; r < GRID_ROWS; r++) {
    const v = r / (GRID_ROWS - 1);
    const z = (v - 0.5) * PAGE_HEIGHT;
    for (let c = 0; c < GRID_COLS; c++) {
      const frac = c / (GRID_COLS - 1);
      const i = r * GRID_COLS + c;
      const x =
        side === 'left'
          ? spineX - PAGE_WIDTH + frac * PAGE_WIDTH
          : spineX + frac * PAGE_WIDTH;
      const uFromSpine = side === 'left' ? 1 - frac : frac;
      const y = getRestPageY(uFromSpine, spineY, outerY);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      uvs[i * 2] = frac;
      uvs[i * 2 + 1] = 1 - v;
    }
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(buildPageGridIndices(), 1));
  geo.computeVertexNormals();
  return geo;
}

function updateStaticPageGeometry(
  geo: THREE.BufferGeometry,
  side: 'left' | 'right',
  spineX: number,
  spineY: number,
  outerY: number
) {
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;
  for (let r = 0; r < GRID_ROWS; r++) {
    const v = r / (GRID_ROWS - 1);
    const z = (v - 0.5) * PAGE_HEIGHT;
    for (let c = 0; c < GRID_COLS; c++) {
      const frac = c / (GRID_COLS - 1);
      const i3 = (r * GRID_COLS + c) * 3;
      const x =
        side === 'left'
          ? spineX - PAGE_WIDTH + frac * PAGE_WIDTH
          : spineX + frac * PAGE_WIDTH;
      const uFromSpine = side === 'left' ? 1 - frac : frac;
      arr[i3] = x;
      arr[i3 + 1] = getRestPageY(uFromSpine, spineY, outerY);
      arr[i3 + 2] = z;
    }
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}

function createRoundedBoardGeometry(
  width: number,
  depth: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const r = 0.09;
  const hw = width / 2;
  const hd = depth / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  extrude.rotateX(-Math.PI / 2);
  return extrude;
}

function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const grad = ctx.createRadialGradient(256, 256, 70, 256, 256, 248);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.24)');
    grad.addColorStop(0.62, 'rgba(15, 23, 42, 0.12)');
    grad.addColorStop(0.86, 'rgba(15, 23, 42, 0.035)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft stitched spine fold shading strip bridging the touching left & right pages seamlessly */
function createSpineCreaseTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 16;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
    grad.addColorStop(0.28, 'rgba(30, 26, 20, 0.05)');
    grad.addColorStop(0.46, 'rgba(30, 26, 20, 0.13)');
    grad.addColorStop(0.5, 'rgba(20, 16, 12, 0.2)');
    grad.addColorStop(0.54, 'rgba(30, 26, 20, 0.13)');
    grad.addColorStop(0.72, 'rgba(30, 26, 20, 0.05)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SPINE_Y = 0.12;

// Reusable scratch objects (zero per-frame GC)
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _bookPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SPINE_Y);

export class ThreeBookEngine {
  private readonly container: HTMLElement;
  private readonly hitTarget: HTMLElement;
  private readonly callbacks: BookEngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly envTexture: THREE.Texture;

  // Composite Book Group Parts
  private readonly bookGroup = new THREE.Group();
  private readonly spreadCoverMesh: THREE.Mesh;
  private readonly singleCoverMesh: THREE.Mesh;
  private readonly leftBlockMesh: THREE.Mesh;
  private readonly rightBlockMesh: THREE.Mesh;
  private readonly spineCreaseMesh: THREE.Mesh;
  private readonly contactShadowMesh: THREE.Mesh;
  private readonly deskMesh: THREE.Mesh;

  // Static & Turning Page Meshes
  private readonly staticLeftGeo: THREE.BufferGeometry;
  private readonly staticRightGeo: THREE.BufferGeometry;
  private readonly staticLeftMesh: THREE.Mesh;
  private readonly staticRightMesh: THREE.Mesh;

  private readonly leafFrontGeo: THREE.BufferGeometry;
  private readonly leafBackGeo: THREE.BufferGeometry;
  private readonly leafFrontMesh: THREE.Mesh;
  private readonly leafBackMesh: THREE.Mesh;
  private readonly turningLeafGroup = new THREE.Group();

  // Dynamic Canvas Texture Surfaces
  private readonly staticLeftSurface: PageTextureSurface;
  private readonly staticRightSurface: PageTextureSurface;
  private readonly leafFrontSurface: PageTextureSurface;
  private readonly leafBackSurface: PageTextureSurface;

  private readonly disposables: Array<{ dispose: () => void }> = [];

  // Physics & View State
  private readonly physics = new PageClothPhysics();
  private viewData: BookViewData | null = null;
  private leftScrollY = 0;
  private rightScrollY = 0;
  private leftTargetScrollY = 0;
  private rightTargetScrollY = 0;
  private leftMetrics: PageLayoutResult = { maxScrollY: 0, contentHeight: 0, viewportHeight: 1100 };
  private rightMetrics: PageLayoutResult = { maxScrollY: 0, contentHeight: 0, viewportHeight: 1100 };
  private isTurning = false;
  private activeTurnDir: 'next' | 'prev' = 'next';
  private isSpreadMode = true;
  private disposed = false;

  // On-demand & software-WebGL loop management
  private loopActive = false;
  private renderBusy = false;
  private renderDirty = false;
  private frameHandle = 0;
  private lastTickTime = 0;
  private resizeObserver: ResizeObserver;

  // Pointer / Touch Gesture State
  private pointer = {
    down: false,
    pointerId: -1,
    pointerType: 'mouse',
    startClientX: 0,
    startClientY: 0,
    lastClientX: 0,
    lastClientY: 0,
    axis: 'undecided' as 'undecided' | 'horizontal' | 'vertical' | 'scrollbar',
    scrollSide: 'right' as 'left' | 'right',
    grabSide: 'right' as 'left' | 'right',
    grabV: 0.5,
    grabOffsetX: 0,
    maxTravelPx: 0,
    samples: [] as Array<{ x: number; t: number }>,
    verticalVel: 0,
    moved: false,
  };

  constructor(
    container: HTMLElement,
    callbacks: BookEngineCallbacks,
    hitTarget?: HTMLElement
  ) {
    this.container = container;
    this.hitTarget = hitTarget ?? container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    // 1. Renderer — NoToneMapping preserves 1:1 faithful bright off-white paper & crisp pitch ink
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.background = 'transparent';
    canvas.style.pointerEvents = hitTarget ? 'none' : 'auto';
    // Strictly lock touch scrolling inside the book hit target so vertical drags scroll long answers, never the outer webpage
    this.hitTarget.style.touchAction = 'none';
    this.hitTarget.style.cursor = 'grab';
    this.container.appendChild(canvas);

    // 2. Scene & Studio RoomEnvironment
    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.2;
    this.disposables.push(this.envTexture);

    // 3. Camera
    const rect = this.container.getBoundingClientRect();
    const initW = Math.max(300, rect.width || 900);
    const initH = Math.max(300, rect.height || 560);
    this.camera = new THREE.PerspectiveCamera(30, initW / initH, 0.1, 40);
    this.renderer.setSize(initW, initH, false);

    // 4. Exact-Luminance Studio Lighting:
    // Ambient (0.72) + Directional (0.88 / PI = 0.28) = 1.000 exact diffuse reflectance on flat resting pages!
    // Result: Bright cream paper & high-contrast black ink match the CSS reference 1:1,
    // while lifted/turning pages cast realistic soft shadows (~28% shadow contrast) and show true 3D shading!
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xf6f6f3, 0.74);
    hemiLight.position.set(0, 10, 0);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.86);
    keyLight.position.set(0.3, 10.5, 1.1);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 16;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.014;
    keyLight.shadow.radius = 4;
    this.scene.add(keyLight);

    // 5. Grounding Studio Desk & Soft Contact Shadow
    const deskGeo = new THREE.PlaneGeometry(18, 12);
    deskGeo.rotateX(-Math.PI / 2);
    const deskMat = new THREE.ShadowMaterial({ opacity: 0.08 });
    this.deskMesh = new THREE.Mesh(deskGeo, deskMat);
    this.deskMesh.position.y = -0.01;
    this.deskMesh.receiveShadow = true;
    this.scene.add(this.deskMesh);
    this.disposables.push(deskGeo, deskMat);

    const shadowTex = createSoftContactShadowTexture();
    const contactGeo = new THREE.PlaneGeometry(PAGE_WIDTH * 2.18, PAGE_HEIGHT * 1.12);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    this.contactShadowMesh = new THREE.Mesh(contactGeo, contactMat);
    this.contactShadowMesh.position.y = 0.002;
    this.bookGroup.add(this.contactShadowMesh);
    this.disposables.push(shadowTex, contactGeo, contactMat);

    // 6. Seamless Unified Hardcover Frame (zero middle split or protruding cylinder!)
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const coverTex = createBookCoverTexture(maxAniso);
    const coverMat = new THREE.MeshStandardMaterial({
      map: coverTex,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.0,
    });
    this.disposables.push(coverTex, coverMat);

    const frameMargin = 0.14;
    const spreadCoverGeo = createRoundedBoardGeometry(
      PAGE_WIDTH * 2 + frameMargin,
      PAGE_HEIGHT + frameMargin,
      0.045
    );
    const singleCoverGeo = createRoundedBoardGeometry(
      PAGE_WIDTH + frameMargin,
      PAGE_HEIGHT + frameMargin,
      0.045
    );
    this.disposables.push(spreadCoverGeo, singleCoverGeo);

    this.spreadCoverMesh = new THREE.Mesh(spreadCoverGeo, coverMat);
    this.spreadCoverMesh.position.set(0, 0.015, 0);
    this.spreadCoverMesh.receiveShadow = true;
    this.spreadCoverMesh.castShadow = true;
    this.bookGroup.add(this.spreadCoverMesh);

    this.singleCoverMesh = new THREE.Mesh(singleCoverGeo, coverMat);
    this.singleCoverMesh.position.set(0, 0.015, 0);
    this.singleCoverMesh.receiveShadow = true;
    this.singleCoverMesh.castShadow = true;
    this.singleCoverMesh.visible = false;
    this.bookGroup.add(this.singleCoverMesh);

    // Subtle stacked paper blocks seated cleanly beneath the stitched pages
    const edgeTex = createPageBlockEdgeTexture(maxAniso);
    const blockEdgeMat = new THREE.MeshStandardMaterial({
      map: edgeTex,
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.0,
    });
    const blockTopMat = new THREE.MeshStandardMaterial({
      color: 0xf7f7f4,
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.0,
    });
    const blockGeo = new THREE.BoxGeometry(PAGE_WIDTH - 0.015, 1, PAGE_HEIGHT - 0.008);
    this.disposables.push(edgeTex, blockEdgeMat, blockTopMat, blockGeo);

    const blockMats = [
      blockEdgeMat,
      blockEdgeMat,
      blockTopMat,
      blockTopMat,
      blockEdgeMat,
      blockEdgeMat,
    ];
    this.leftBlockMesh = new THREE.Mesh(blockGeo, blockMats);
    this.leftBlockMesh.receiveShadow = true;
    this.bookGroup.add(this.leftBlockMesh);

    this.rightBlockMesh = new THREE.Mesh(blockGeo, blockMats);
    this.rightBlockMesh.receiveShadow = true;
    this.bookGroup.add(this.rightBlockMesh);

    // 7. Crisp High-Contrast Page Texture Surfaces & Identical Matte Paper Materials
    this.staticLeftSurface = new PageTextureSurface(maxAniso);
    this.staticRightSurface = new PageTextureSurface(maxAniso);
    this.leafFrontSurface = new PageTextureSurface(maxAniso);
    this.leafBackSurface = new PageTextureSurface(maxAniso);

    const makePaperMaterial = (map: THREE.CanvasTexture, side: THREE.Side) =>
      new THREE.MeshStandardMaterial({
        map,
        color: 0xffffff,
        roughness: 0.97,
        metalness: 0.0,
        side,
        envMapIntensity: 0.0, // Zero glossy washout over dark ink
      });

    const staticLeftMat = makePaperMaterial(this.staticLeftSurface.texture, THREE.FrontSide);
    const staticRightMat = makePaperMaterial(this.staticRightSurface.texture, THREE.FrontSide);
    const leafFrontMat = makePaperMaterial(this.leafFrontSurface.texture, THREE.FrontSide);
    const leafBackMat = makePaperMaterial(this.leafBackSurface.texture, THREE.BackSide);
    this.disposables.push(staticLeftMat, staticRightMat, leafFrontMat, leafBackMat);

    this.staticLeftGeo = buildStaticPageGeometry('left', 0, SPINE_Y, SPINE_Y);
    this.staticRightGeo = buildStaticPageGeometry('right', 0, SPINE_Y, SPINE_Y);
    this.staticLeftMesh = new THREE.Mesh(this.staticLeftGeo, staticLeftMat);
    this.staticLeftMesh.receiveShadow = true;
    this.staticRightMesh = new THREE.Mesh(this.staticRightGeo, staticRightMat);
    this.staticRightMesh.receiveShadow = true;
    this.bookGroup.add(this.staticLeftMesh, this.staticRightMesh);
    this.disposables.push(this.staticLeftGeo, this.staticRightGeo);

    // Seamless stitched spine fold shadow ribbon across the center seam
    const creaseTex = createSpineCreaseTexture();
    const creaseGeo = new THREE.PlaneGeometry(0.28, PAGE_HEIGHT);
    creaseGeo.rotateX(-Math.PI / 2);
    const creaseMat = new THREE.MeshBasicMaterial({
      map: creaseTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.spineCreaseMesh = new THREE.Mesh(creaseGeo, creaseMat);
    this.spineCreaseMesh.position.set(0, SPINE_Y + 0.0025, 0);
    this.bookGroup.add(this.spineCreaseMesh);
    this.disposables.push(creaseTex, creaseGeo, creaseMat);

    // Turning Leaf (FrontSide + BackSide sharing exact physics vertex buffer)
    this.leafFrontGeo = buildTurningLeafGeometry(false);
    this.leafBackGeo = buildTurningLeafGeometry(true);
    this.leafFrontMesh = new THREE.Mesh(this.leafFrontGeo, leafFrontMat);
    this.leafFrontMesh.castShadow = !this.isSoftwareGl;
    this.leafFrontMesh.receiveShadow = true;
    this.leafFrontMesh.frustumCulled = false;

    this.leafBackMesh = new THREE.Mesh(this.leafBackGeo, leafBackMat);
    this.leafBackMesh.castShadow = !this.isSoftwareGl;
    this.leafBackMesh.receiveShadow = true;
    this.leafBackMesh.frustumCulled = false;

    this.turningLeafGroup.add(this.leafFrontMesh, this.leafBackMesh);
    this.turningLeafGroup.visible = false;
    this.bookGroup.add(this.turningLeafGroup);
    this.disposables.push(this.leafFrontGeo, this.leafBackGeo);

    this.scene.add(this.bookGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.updateCameraForLayout(initW, initH);

    // Event Listeners bound strictly to the book's layout hit target so transparent bleed margins never block adjacent UI
    this.hitTarget.addEventListener('pointerdown', this.onPointerDown);
    this.hitTarget.addEventListener('pointermove', this.onPointerMove);
    this.hitTarget.addEventListener('pointerup', this.onPointerUp);
    this.hitTarget.addEventListener('pointercancel', this.onPointerCancel);
    this.hitTarget.addEventListener('wheel', this.onWheel, { passive: false });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    if (this.hitTarget !== this.container) {
      this.resizeObserver.observe(this.hitTarget);
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (this.disposed) return;
        this.staticLeftSurface.clearLayoutCache();
        this.staticRightSurface.clearLayoutCache();
        this.leafFrontSurface.clearLayoutCache();
        this.leafBackSurface.clearLayoutCache();
        if (this.viewData) {
          this.refreshStaticTextures(true);
          this.requestRender();
        }
      });
    }
  }

  private updateCameraForLayout(canvasWidth: number, canvasHeight: number) {
    const aspect = Math.max(0.45, canvasWidth / Math.max(1, canvasHeight));
    this.camera.aspect = aspect;

    // Frame the resting book cleanly to the inner layout slot (hitTarget) while letting the
    // expanded transparent canvas provide generous 3D pop-out headroom with zero clipping!
    const canvasRect = this.container.getBoundingClientRect();
    const slotRect = this.hitTarget.getBoundingClientRect();
    const slotW = Math.max(260, slotRect.width || canvasWidth);
    const slotH = Math.max(260, slotRect.height || canvasHeight);

    const slotWorldW = this.isSpreadMode ? PAGE_WIDTH * 2.09 : PAGE_WIDTH * 1.1;
    const slotWorldH = PAGE_HEIGHT * 1.11;
    const worldPerPx = Math.max(slotWorldW / slotW, slotWorldH / slotH);

    // Keep camera distance anchored to the book's inner layout slot (30 deg base FOV) so the 3D
    // page turn keeps full dramatic pop-out perspective, while expanding camera FOV to fill the
    // oversized transparent canvas with generous unclipped headroom!
    const baseTanHalfV = Math.tan(THREE.MathUtils.degToRad(30) / 2);
    const slotVisibleWorldH = worldPerPx * slotH;
    const dist = slotVisibleWorldH / (2 * baseTanHalfV);

    const expandedTanHalfV = baseTanHalfV * (canvasHeight / slotH);
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(expandedTanHalfV));

    const offsetPxX =
      canvasRect.width > 0 && slotRect.width > 0
        ? slotRect.left + slotRect.width / 2 - (canvasRect.left + canvasRect.width / 2)
        : 0;
    const offsetPxY =
      canvasRect.height > 0 && slotRect.height > 0
        ? slotRect.top + slotRect.height / 2 - (canvasRect.top + canvasRect.height / 2)
        : 0;

    const camX = -offsetPxX * worldPerPx;
    const camZ = -offsetPxY * worldPerPx;

    // Direct overhead view (pitch = 0 deg): zero slant, crisp un-distorted typography
    this.camera.up.set(0, 0, -1);
    this.camera.position.set(camX, SPINE_Y + dist, camZ);
    this.camera.lookAt(camX, SPINE_Y, camZ);
    this.camera.updateProjectionMatrix();
  }

  private handleResize() {
    if (this.disposed) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width));
    const h = Math.max(260, Math.round(rect.height));
    this.renderer.setSize(w, h, false);
    this.updateCameraForLayout(w, h);
    this.requestRender();
  }

  private updateBookGeometryForState() {
    const data = this.viewData;
    const ratio = data ? THREE.MathUtils.clamp(data.bookRatio, 0, 1) : 0.1;

    // Both pages ALWAYS meet strictly at SPINE_Y at u = 0 (stitched together seamlessly!),
    // with subtle outer stack taper reflecting progress through the book
    const leftOuterY = this.isSpreadMode
      ? SPINE_Y + THREE.MathUtils.lerp(-0.012, 0.012, ratio)
      : SPINE_Y;
    const rightOuterY = this.isSpreadMode
      ? SPINE_Y + THREE.MathUtils.lerp(0.012, -0.012, ratio)
      : SPINE_Y;

    const spineX = this.isSpreadMode ? 0 : -PAGE_WIDTH / 2;
    this.physics.spineX = spineX;
    this.physics.isSpreadMode = this.isSpreadMode;
    this.physics.stackHeights = {
      spineY: SPINE_Y,
      left: leftOuterY,
      right: rightOuterY,
    };

    const blockBaseY = 0.06;
    const leftBlockH = Math.max(0.03, leftOuterY - blockBaseY - 0.004);
    const rightBlockH = Math.max(0.03, rightOuterY - blockBaseY - 0.004);

    if (this.isSpreadMode) {
      this.spreadCoverMesh.visible = true;
      this.singleCoverMesh.visible = false;
      this.leftBlockMesh.visible = true;
      this.staticLeftMesh.visible = true;
      this.spineCreaseMesh.visible = true;

      this.leftBlockMesh.scale.set(1, leftBlockH, 1);
      this.leftBlockMesh.position.set(-PAGE_WIDTH / 2 - 0.003, blockBaseY + leftBlockH / 2, 0);

      this.rightBlockMesh.scale.set(1, rightBlockH, 1);
      this.rightBlockMesh.position.set(PAGE_WIDTH / 2 + 0.003, blockBaseY + rightBlockH / 2, 0);

      this.contactShadowMesh.scale.set(1, 1, 1);
      this.contactShadowMesh.position.set(0, 0.002, 0);
    } else {
      this.spreadCoverMesh.visible = false;
      this.singleCoverMesh.visible = true;
      this.leftBlockMesh.visible = false;
      this.staticLeftMesh.visible = false;
      this.spineCreaseMesh.visible = false;

      this.rightBlockMesh.scale.set(1, rightBlockH, 1);
      this.rightBlockMesh.position.set(0, blockBaseY + rightBlockH / 2, 0);

      this.contactShadowMesh.scale.set(0.54, 1, 1);
      this.contactShadowMesh.position.set(0, 0.002, 0);
    }

    updateStaticPageGeometry(this.staticLeftGeo, 'left', spineX, SPINE_Y, leftOuterY);
    updateStaticPageGeometry(this.staticRightGeo, 'right', spineX, SPINE_Y, rightOuterY);
    _bookPlane.constant = -(SPINE_Y + 0.03);
  }

  private refreshStaticTextures(force = false) {
    const data = this.viewData;
    if (!data) return;

    if (this.isSpreadMode && data.staticLeft) {
      this.leftMetrics = this.staticLeftSurface.render(
        {
          slot: data.staticLeft,
          side: 'left',
          isBookmarked: data.isSlotBookmarked(data.staticLeft),
          scrollY: this.leftScrollY,
        },
        force
      );
      this.leftScrollY = Math.min(this.leftScrollY, this.leftMetrics.maxScrollY);
      this.leftTargetScrollY = Math.min(this.leftTargetScrollY, this.leftMetrics.maxScrollY);
    }

    if (data.staticRight) {
      this.rightMetrics = this.staticRightSurface.render(
        {
          slot: data.staticRight,
          side: this.isSpreadMode ? 'right' : 'single',
          isBookmarked: data.isSlotBookmarked(data.staticRight),
          scrollY: this.rightScrollY,
        },
        force
      );
      this.rightScrollY = Math.min(this.rightScrollY, this.rightMetrics.maxScrollY);
      this.rightTargetScrollY = Math.min(this.rightTargetScrollY, this.rightMetrics.maxScrollY);
    }
  }

  public setViewData(nextData: BookViewData, resetScroll = false) {
    const modeChanged = this.isSpreadMode !== nextData.isSpreadMode;
    this.viewData = nextData;
    this.isSpreadMode = nextData.isSpreadMode;

    if (resetScroll || modeChanged) {
      this.leftScrollY = 0;
      this.rightScrollY = 0;
      this.leftTargetScrollY = 0;
      this.rightTargetScrollY = 0;
    }

    if (modeChanged) {
      this.cancelActiveTurn();
      const rect = this.container.getBoundingClientRect();
      this.updateCameraForLayout(Math.max(260, rect.width), Math.max(260, rect.height));
    }

    this.updateBookGeometryForState();
    this.refreshStaticTextures();
    this.requestRender();
  }

  public cancelActiveTurn() {
    this.isTurning = false;
    this.turningLeafGroup.visible = false;
    this.physics.snapToRest(0);
    this.loopActive = false;
    this.refreshStaticTextures();
    this.requestRender();
  }

  private prepareTurnSurfaces(direction: 'next' | 'prev'): boolean {
    const data = this.viewData;
    if (!data) return false;
    if (direction === 'next' && !data.canTurnNext) return false;
    if (direction === 'prev' && !data.canTurnPrev) return false;

    this.activeTurnDir = direction;
    this.isTurning = true;

    if (direction === 'next') {
      if (data.nextLeafFront) {
        this.leafFrontSurface.render({
          slot: data.nextLeafFront,
          side: this.isSpreadMode ? 'right' : 'single',
          isBookmarked: data.isSlotBookmarked(data.nextLeafFront),
          scrollY: this.rightScrollY,
        });
      }
      if (data.nextLeafBack) {
        this.leafBackSurface.render({
          slot: data.nextLeafBack,
          side: 'left',
          isBookmarked: data.isSlotBookmarked(data.nextLeafBack),
          scrollY: 0,
        });
        this.leafBackMesh.visible = true;
      } else {
        this.leafBackSurface.renderBlankPaper('left');
        this.leafBackMesh.visible = true;
      }
      if (data.nextRevealRight) {
        this.staticRightSurface.render({
          slot: data.nextRevealRight,
          side: this.isSpreadMode ? 'right' : 'single',
          isBookmarked: data.isSlotBookmarked(data.nextRevealRight),
          scrollY: 0,
        });
      }
    } else {
      if (data.prevLeafFront) {
        this.leafFrontSurface.render({
          slot: data.prevLeafFront,
          side: this.isSpreadMode ? 'right' : 'single',
          isBookmarked: data.isSlotBookmarked(data.prevLeafFront),
          scrollY: 0,
        });
      }
      if (data.prevLeafBack) {
        this.leafBackSurface.render({
          slot: data.prevLeafBack,
          side: 'left',
          isBookmarked: data.isSlotBookmarked(data.prevLeafBack),
          scrollY: this.leftScrollY,
        });
        this.leafBackMesh.visible = true;
      } else {
        this.leafBackSurface.renderBlankPaper('left');
        this.leafBackMesh.visible = true;
      }
      if (this.isSpreadMode && data.prevRevealLeft) {
        this.staticLeftSurface.render({
          slot: data.prevRevealLeft,
          side: 'left',
          isBookmarked: data.isSlotBookmarked(data.prevRevealLeft),
          scrollY: 0,
        });
      }
    }

    this.turningLeafGroup.visible = true;
    return true;
  }

  public triggerProgrammaticTurn(direction: 'next' | 'prev') {
    const data = this.viewData;
    if (!data) return;

    if (this.isTurning) {
      const pendingDir = this.activeTurnDir;
      this.isTurning = false;
      this.turningLeafGroup.visible = false;
      this.physics.snapToRest(0);
      this.leftScrollY = 0;
      this.rightScrollY = 0;
      this.leftTargetScrollY = 0;
      this.rightTargetScrollY = 0;
      this.callbacks.onTurnCommitted(pendingDir);
      return;
    }

    if (!this.prepareTurnSurfaces(direction)) return;
    this.callbacks.onInteractionStart?.();

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      this.isTurning = false;
      this.turningLeafGroup.visible = false;
      this.leftScrollY = 0;
      this.rightScrollY = 0;
      this.leftTargetScrollY = 0;
      this.rightTargetScrollY = 0;
      this.callbacks.onTurnCommitted(direction);
      return;
    }

    this.physics.startProgrammaticTurn(direction);
    this.physics.syncGeometry(this.leafFrontGeo, this.leafBackGeo);
    this.startLoop();
  }

  // ==================== ROBUST IN-PAGE SCROLLING & POINTER / TOUCH INTERACTION ====================

  private raycastBookPlane(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.camera);
    const hit = _raycaster.ray.intersectPlane(_bookPlane, _hitPoint);
    return hit ? _hitPoint : null;
  }

  private raycastStaticPage(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.camera);

    const targets = this.isSpreadMode
      ? [this.staticRightMesh, this.staticLeftMesh]
      : [this.staticRightMesh];
    const hits = _raycaster.intersectObjects(targets, false);
    if (hits.length === 0 || !hits[0].uv) return null;
    return {
      isRight: hits[0].object === this.staticRightMesh,
      uv: hits[0].uv,
    };
  }

  private scrollSideBy(side: 'left' | 'right', deltaCanvasPx: number, immediate = false) {
    const targetSide = this.resolveScrollableSide(side);
    if (!targetSide) return;

    if (targetSide === 'left') {
      const next = THREE.MathUtils.clamp(
        this.leftTargetScrollY + deltaCanvasPx,
        0,
        this.leftMetrics.maxScrollY
      );
      this.leftTargetScrollY = next;
      if (immediate) {
        this.leftScrollY = next;
        this.refreshStaticTextures();
        this.requestRender();
      } else {
        this.startLoop();
      }
    } else {
      const next = THREE.MathUtils.clamp(
        this.rightTargetScrollY + deltaCanvasPx,
        0,
        this.rightMetrics.maxScrollY
      );
      this.rightTargetScrollY = next;
      if (immediate) {
        this.rightScrollY = next;
        this.refreshStaticTextures();
        this.requestRender();
      } else {
        this.startLoop();
      }
    }
  }

  private resolveScrollableSide(preferred: 'left' | 'right'): 'left' | 'right' | null {
    if (!this.isSpreadMode) {
      return this.rightMetrics.maxScrollY > 0 ? 'right' : null;
    }
    if (preferred === 'left') {
      if (this.leftMetrics.maxScrollY > 0) return 'left';
      if (this.rightMetrics.maxScrollY > 0) return 'right';
      return null;
    }
    if (this.rightMetrics.maxScrollY > 0) return 'right';
    if (this.leftMetrics.maxScrollY > 0) return 'left';
    return null;
  }

  private setScrollFromScrollbarUv(side: 'left' | 'right', uvY: number) {
    // Viewport spans roughly v in [0.09 .. 0.89] (top = 0.89, bottom = 0.09)
    const ratio = THREE.MathUtils.clamp((0.88 - uvY) / 0.78, 0, 1);
    if (side === 'left' && this.leftMetrics.maxScrollY > 0) {
      const next = ratio * this.leftMetrics.maxScrollY;
      this.leftScrollY = next;
      this.leftTargetScrollY = next;
      this.refreshStaticTextures();
      this.requestRender();
    } else if (side === 'right' && this.rightMetrics.maxScrollY > 0) {
      const next = ratio * this.rightMetrics.maxScrollY;
      this.rightScrollY = next;
      this.rightTargetScrollY = next;
      this.refreshStaticTextures();
      this.requestRender();
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!this.viewData) return;

    if (this.isTurning && this.physics.state.mode === 'animating') {
      this.cancelActiveTurn();
    }

    const hit = this.raycastBookPlane(e.clientX, e.clientY);
    if (!hit) return;

    const spineX = this.physics.spineX;
    const relX = hit.x - spineX;
    const grabV = THREE.MathUtils.clamp(hit.z / PAGE_HEIGHT + 0.5, 0.06, 0.94);

    const grabSide: 'left' | 'right' = this.isSpreadMode
      ? relX >= 0
        ? 'right'
        : 'left'
      : 'right';

    const p = this.pointer;
    p.down = true;
    p.pointerId = e.pointerId;
    p.pointerType = e.pointerType;
    p.startClientX = e.clientX;
    p.startClientY = e.clientY;
    p.lastClientX = e.clientX;
    p.lastClientY = e.clientY;
    p.axis = 'undecided';
    p.grabSide = grabSide;
    p.scrollSide = grabSide;
    p.grabV = grabV;
    p.grabOffsetX = 0;
    p.maxTravelPx = 0;
    p.samples = [{ x: e.clientX, t: performance.now() }];
    p.verticalVel = 0;
    p.moved = false;

    // Direct scrollbar thumb/track grab check
    const pageHit = this.raycastStaticPage(e.clientX, e.clientY);
    if (pageHit) {
      const hitSide: 'left' | 'right' = pageHit.isRight ? 'right' : 'left';
      const metrics = hitSide === 'left' ? this.leftMetrics : this.rightMetrics;
      const inScrollbarZone =
        metrics.maxScrollY > 0 &&
        pageHit.uv.y >= 0.08 &&
        pageHit.uv.y <= 0.9 &&
        (hitSide === 'left' ? pageHit.uv.x <= 0.06 : pageHit.uv.x >= 0.94);

      if (inScrollbarZone) {
        p.axis = 'scrollbar';
        p.scrollSide = hitSide;
        p.moved = true;
        this.setScrollFromScrollbarUv(hitSide, pageHit.uv.y);
        try {
          this.hitTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const p = this.pointer;
    if (!p.down || p.pointerId !== e.pointerId) return;

    const dx = e.clientX - p.startClientX;
    const dy = e.clientY - p.startClientY;
    const stepDy = e.clientY - p.lastClientY;
    p.lastClientX = e.clientX;
    p.lastClientY = e.clientY;

    const now = performance.now();
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (absX > 4 || absY > 4) p.moved = true;

    if (p.axis === 'scrollbar') {
      const pageHit = this.raycastStaticPage(e.clientX, e.clientY);
      if (pageHit) {
        this.setScrollFromScrollbarUv(p.scrollSide, pageHit.uv.y);
      }
      return;
    }

    if (p.axis === 'undecided') {
      const threshold = p.pointerType === 'touch' ? 6 : 7;
      if (absX < threshold && absY < threshold) return;

      // Vertical drag inside the book: ALWAYS lock to in-page scrolling, never let outer webpage scroll
      if (absY > absX * 1.1) {
        p.axis = 'vertical';
        try {
          this.hitTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        return;
      }

      // Horizontal drag -> start crisp 3D paper turn!
      const direction: 'next' | 'prev' = dx < 0 ? 'next' : 'prev';
      if (!this.prepareTurnSurfaces(direction)) {
        p.down = false;
        return;
      }

      const hit = this.raycastBookPlane(e.clientX, e.clientY);
      const spineX = this.physics.spineX;
      const restingEdgeX = direction === 'next' ? spineX + PAGE_WIDTH : spineX - PAGE_WIDTH;
      const hitX = hit ? hit.x : restingEdgeX;
      const hitZ = hit ? hit.z : (p.grabV - 0.5) * PAGE_HEIGHT;

      p.grabOffsetX = hitX - restingEdgeX;
      p.axis = 'horizontal';
      this.callbacks.onInteractionStart?.();
      this.hitTarget.style.cursor = 'grabbing';

      this.physics.startDrag(direction, p.grabV, restingEdgeX, hitZ);
      this.physics.syncGeometry(this.leafFrontGeo, this.leafBackGeo);
      this.startLoop();

      try {
        this.hitTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }

    if (p.axis === 'vertical') {
      const deltaCanvasPx = -stepDy * 2.5;
      p.verticalVel = p.verticalVel * 0.5 + deltaCanvasPx * 0.5;
      this.scrollSideBy(p.scrollSide, deltaCanvasPx, true);
      return;
    }

    if (p.axis === 'horizontal' && this.isTurning) {
      p.samples.push({ x: e.clientX, t: now });
      while (p.samples.length > 2 && now - p.samples[0].t > 95) {
        p.samples.shift();
      }
      const travel = Math.abs(dx);
      if (travel > p.maxTravelPx) p.maxTravelPx = travel;

      const hit = this.raycastBookPlane(e.clientX, e.clientY);
      if (hit) {
        const rectW = Math.max(240, this.renderer.domElement.getBoundingClientRect().width);
        let effectiveX: number;
        if (this.isSpreadMode) {
          const blend = THREE.MathUtils.clamp(p.maxTravelPx / (rectW * 0.22), 0, 1);
          effectiveX = hit.x - p.grabOffsetX * (1 - blend);
        } else {
          const spineX = this.physics.spineX;
          const normDelta = THREE.MathUtils.clamp(dx / (rectW * 0.85), -1, 1);
          if (this.activeTurnDir === 'next') {
            effectiveX = spineX + PAGE_WIDTH + normDelta * (PAGE_WIDTH * 2);
          } else {
            effectiveX = spineX - PAGE_WIDTH + normDelta * (PAGE_WIDTH * 2);
          }
        }
        this.physics.updateDragTarget(effectiveX, hit.z);
        this.startLoop();
      }
    }
  };

  private handlePointerEnd = (e: PointerEvent, cancelled: boolean) => {
    const p = this.pointer;
    if (!p.down || p.pointerId !== e.pointerId) return;

    const wasHorizontal = p.axis === 'horizontal';
    const wasVertical = p.axis === 'vertical';
    const verticalMomentum = p.verticalVel;
    const scrollSide = p.scrollSide;
    const wasClick = !p.moved && !cancelled;

    let velPxPerMs = 0;
    if (p.samples.length >= 2) {
      const first = p.samples[0];
      const last = p.samples[p.samples.length - 1];
      const dtMs = Math.max(1, last.t - first.t);
      velPxPerMs = (last.x - first.x) / dtMs;
    }

    p.down = false;
    p.pointerId = -1;
    p.axis = 'undecided';
    this.hitTarget.style.cursor = 'grab';

    try {
      if (this.hitTarget.hasPointerCapture(e.pointerId)) {
        this.hitTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    if (wasClick) {
      this.handleCanvasTap(e.clientX, e.clientY);
      return;
    }

    if (wasVertical && Math.abs(verticalMomentum) > 2) {
      // Smooth kinetic glide after lifting touch finger on long answers
      this.scrollSideBy(scrollSide, verticalMomentum * 5.5, false);
      return;
    }

    if (wasHorizontal && this.isTurning) {
      const s = this.physics.state;
      const progress = s.direction === 'next' ? s.visualP : 1 - s.visualP;
      const directionalVel = s.direction === 'next' ? -velPxPerMs : velPxPerMs;
      const shouldComplete =
        !cancelled && (progress >= 0.35 || (directionalVel >= 0.42 && progress >= 0.06));
      this.physics.releaseDrag(shouldComplete, directionalVel);
      this.startLoop();
    }
  };

  private onPointerUp = (e: PointerEvent) => this.handlePointerEnd(e, false);
  private onPointerCancel = (e: PointerEvent) => this.handlePointerEnd(e, true);

  private handleCanvasTap(clientX: number, clientY: number) {
    if (!this.viewData || this.isTurning) return;
    const hit = this.raycastStaticPage(clientX, clientY);
    if (!hit) return;

    const { isRight, uv } = hit;
    const slot = isRight ? this.viewData.staticRight : this.viewData.staticLeft;
    const metrics = isRight ? this.rightMetrics : this.leftMetrics;

    if (!slot) return;

    if (
      slot.kind === 'question' &&
      metrics.bookmarkHitUv &&
      uv.x >= metrics.bookmarkHitUv.uMin &&
      uv.x <= metrics.bookmarkHitUv.uMax &&
      uv.y >= metrics.bookmarkHitUv.vMin &&
      uv.y <= metrics.bookmarkHitUv.vMax
    ) {
      this.callbacks.onToggleBookmark(slot.item.id);
      return;
    }

    if (
      slot.kind === 'end' &&
      metrics.restartHitUv &&
      uv.x >= metrics.restartHitUv.uMin &&
      uv.x <= metrics.restartHitUv.uMax &&
      uv.y >= metrics.restartHitUv.vMin &&
      uv.y <= metrics.restartHitUv.vMax
    ) {
      this.callbacks.onRestart();
      return;
    }

    // Outer margin tap shortcut to turn forward/backward
    if (isRight && uv.x >= 0.85 && this.viewData.canTurnNext) {
      this.triggerProgrammaticTurn('next');
    } else if (!isRight && uv.x <= 0.15 && this.viewData.canTurnPrev) {
      this.triggerProgrammaticTurn('prev');
    } else if (!this.isSpreadMode && uv.x <= 0.15 && this.viewData.canTurnPrev) {
      this.triggerProgrammaticTurn('prev');
    }
  }

  private onWheel = (e: WheelEvent) => {
    // Strictly prevent scrolling the outer webpage whenever the wheel is over the book
    e.preventDefault();
    e.stopPropagation();

    if (this.isTurning || !this.viewData) return;

    const rect = this.hitTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const side: 'left' | 'right' = this.isSpreadMode && relX < 0.5 ? 'left' : 'right';

    // Normalize line/page wheel modes cleanly across mice & trackpads
    let deltaPx = e.deltaY;
    if (e.deltaMode === 1) deltaPx *= 36;
    else if (e.deltaMode === 2) deltaPx *= 420;

    this.scrollSideBy(side, deltaPx * 1.9, false);
  };

  // ==================== ON-DEMAND & SOFTWARE-WEBGL PACED LOOP ====================

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameHandle = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameHandle = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameHandle = window.setTimeout(cb, 80);
      }
    };
    this.frameHandle = window.setTimeout(poll, 5);
  }

  public requestRender() {
    if (this.disposed || this.loopActive) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameHandle = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      this.renderer.render(this.scene, this.camera);
      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty && !this.loopActive && !this.disposed) {
          this.requestRender();
        }
      };
      if (this.isSoftwareGl) this.afterDraw(done);
      else done();
    });
  }

  private startLoop() {
    if (this.disposed || this.loopActive) return;
    this.loopActive = true;
    this.lastTickTime = performance.now();
    this.frameHandle = requestAnimationFrame(this.tick);
  }

  private tick = () => {
    if (this.disposed || !this.loopActive) return;

    const now = performance.now();
    const dt = Math.min(0.033, Math.max(0.004, (now - this.lastTickTime) / 1000));
    this.lastTickTime = now;

    let keepRunning = false;

    // 1. Smooth damped in-page scrolling
    const leftDiff = this.leftTargetScrollY - this.leftScrollY;
    const rightDiff = this.rightTargetScrollY - this.rightScrollY;
    let scrollChanged = false;
    if (Math.abs(leftDiff) > 0.5) {
      this.leftScrollY = THREE.MathUtils.damp(this.leftScrollY, this.leftTargetScrollY, 16, dt);
      if (Math.abs(this.leftTargetScrollY - this.leftScrollY) <= 0.6) {
        this.leftScrollY = this.leftTargetScrollY;
      } else {
        keepRunning = true;
      }
      scrollChanged = true;
    }
    if (Math.abs(rightDiff) > 0.5) {
      this.rightScrollY = THREE.MathUtils.damp(this.rightScrollY, this.rightTargetScrollY, 16, dt);
      if (Math.abs(this.rightTargetScrollY - this.rightScrollY) <= 0.6) {
        this.rightScrollY = this.rightTargetScrollY;
      } else {
        keepRunning = true;
      }
      scrollChanged = true;
    }
    if (scrollChanged && !this.isTurning) {
      this.refreshStaticTextures();
    }

    // 2. Step 3D paper turn physics
    if (this.isTurning) {
      const { settled, completedTurn } = this.physics.step(dt);
      this.physics.syncGeometry(this.leafFrontGeo, this.leafBackGeo);

      if (settled) {
        const committedDir = this.activeTurnDir;
        const data = this.viewData;

        if (completedTurn && data) {
          this.leftScrollY = 0;
          this.rightScrollY = 0;
          this.leftTargetScrollY = 0;
          this.rightTargetScrollY = 0;
          if (committedDir === 'next' && this.isSpreadMode && data.nextLeafBack) {
            this.staticLeftSurface.render({
              slot: data.nextLeafBack,
              side: 'left',
              isBookmarked: data.isSlotBookmarked(data.nextLeafBack),
              scrollY: 0,
            });
          } else if (committedDir === 'prev' && data.prevLeafFront) {
            this.staticRightSurface.render({
              slot: data.prevLeafFront,
              side: this.isSpreadMode ? 'right' : 'single',
              isBookmarked: data.isSlotBookmarked(data.prevLeafFront),
              scrollY: 0,
            });
          }
        }

        this.isTurning = false;
        this.turningLeafGroup.visible = false;

        if (completedTurn) {
          this.callbacks.onTurnCommitted(committedDir);
        } else {
          this.refreshStaticTextures();
        }
      } else {
        keepRunning = true;
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (!keepRunning) {
      this.loopActive = false;
      return;
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameHandle = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    this.loopActive = false;
    cancelAnimationFrame(this.frameHandle);
    clearTimeout(this.frameHandle);
    this.resizeObserver.disconnect();

    const canvas = this.renderer.domElement;
    this.hitTarget.removeEventListener('pointerdown', this.onPointerDown);
    this.hitTarget.removeEventListener('pointermove', this.onPointerMove);
    this.hitTarget.removeEventListener('pointerup', this.onPointerUp);
    this.hitTarget.removeEventListener('pointercancel', this.onPointerCancel);
    this.hitTarget.removeEventListener('wheel', this.onWheel);

    this.staticLeftSurface.dispose();
    this.staticRightSurface.dispose();
    this.leafFrontSurface.dispose();
    this.leafBackSurface.dispose();

    for (const item of this.disposables) {
      item.dispose();
    }
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
