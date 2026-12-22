import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  applyTruckGadgetVisuals,
  applyTruckSkinToRig,
  createSnowplowTruck,
  TruckMeshRig,
} from '../game/models';
import { getSkinSpec } from '../game/skins';
import { GadgetId, SkinId, UpgradeLevels } from '../game/types';

interface GarageTruckPreviewProps {
  skinId: SkinId;
  upgrades: UpgradeLevels;
  gadgetId: GadgetId;
  gadgetActivePreview: boolean;
}

function createPreviewShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(15, 27, 41, 0.55)');
    grad.addColorStop(1, 'rgba(15, 27, 41, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const GarageTruckPreview: React.FC<GarageTruckPreviewProps> = ({
  skinId,
  upgrades,
  gadgetId,
  gadgetActivePreview,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<TruckMeshRig | null>(null);
  const stateRef = useRef({
    skinId,
    upgrades,
    gadgetId,
    gadgetActivePreview,
  });
  stateRef.current = { skinId, upgrades, gadgetId, gadgetActivePreview };

  // Apply live paint, upgrade, and gadget changes immediately when props change
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    applyTruckSkinToRig(rig, getSkinSpec(skinId), upgrades);
    applyTruckGadgetVisuals(rig, gadgetId, gadgetActivePreview, performance.now() * 0.001);
  }, [skinId, upgrades, gadgetId, gadgetActivePreview]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'default',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

    const w = container.clientWidth || 360;
    const h = container.clientHeight || 190;
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1b2c3f);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.85;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, w / Math.max(1, h), 0.2, 60);
    camera.position.set(5.1, 3.05, 4.75);
    camera.lookAt(0, 0.92, 0.05);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 1.0);
    const key = new THREE.DirectionalLight(0xffe5b4, 2.2);
    key.position.set(5, 8, 6);
    const rim = new THREE.DirectionalLight(0x7dd3fc, 1.1);
    rim.position.set(-5, 4, -5);
    scene.add(hemi, key, rim);

    // Garage Workshop Turntable Platform
    const turntable = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(2.75, 2.95, 0.24, 32),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.45 }),
    );
    deck.position.y = -0.12;
    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.76, 0.06, 8, 36),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.75,
      }),
    );
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.01;
    turntable.add(deck, trimRing);
    scene.add(turntable);

    const shadowTex = createPreviewShadowTexture();
    const rig = createSnowplowTruck(shadowTex, false);
    rigRef.current = rig;
    applyTruckSkinToRig(rig, getSkinSpec(stateRef.current.skinId), stateRef.current.upgrades);
    applyTruckGadgetVisuals(
      rig,
      stateRef.current.gadgetId,
      stateRef.current.gadgetActivePreview,
      0,
    );
    turntable.add(rig.root);

    let dragActive = false;
    let lastX = 0;
    let yaw = 0.95;

    const onDown = (e: PointerEvent) => {
      dragActive = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragActive) return;
      yaw += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragActive = false;
    };

    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const cw = container.clientWidth || 360;
      const ch = container.clientHeight || 190;
      camera.aspect = cw / Math.max(1, ch);
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let frameId = 0;
    let isTimeout = false;
    let lastTime = performance.now();
    let disposed = false;

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
            isTimeout = true;
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            isTimeout = true;
            frameId = window.setTimeout(animate, 90);
          }
        };
        isTimeout = true;
        frameId = window.setTimeout(poll, 8);
      } else {
        isTimeout = false;
        frameId = requestAnimationFrame(animate);
      }
    };

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const tSec = now * 0.001;

      if (!dragActive) {
        yaw += dt * 0.55;
      }
      turntable.rotation.y = yaw;
      rig.beaconGroup.rotation.y += dt * 7.5;

      const s = stateRef.current;
      applyTruckGadgetVisuals(rig, s.gadgetId, s.gadgetActivePreview, tSec);

      // Spin full wheel groups (spokes, lugs, sidewall stripes & chains) cleanly in 3D preview
      const wheelSpinRate = s.gadgetActivePreview ? 4.8 : 2.1;
      for (let i = 0; i < rig.wheelGroups.length; i++) {
        rig.wheelGroups[i].rotation.x += dt * wheelSpinRate;
      }

      renderer.render(scene, camera);
      scheduleNext();
    };
    animate();

    return () => {
      disposed = true;
      if (isTimeout) {
        clearTimeout(frameId);
      } else {
        cancelAnimationFrame(frameId);
      }
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      rigRef.current = null;
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      shadowTex.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-44 sm:h-48 rounded-xl overflow-hidden border-2 border-[#172638] bg-[#1b2c3f]">
      <div
        ref={mountRef}
        data-testid="garage-truck-preview"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />
      <div className="pointer-events-none absolute left-2.5 bottom-2 px-2 py-0.5 rounded bg-[#0f1b29]/80 text-[11px] font-bold text-[#e2e8f0]">
        Drag to spin 3D truck preview
      </div>
    </div>
  );
};
