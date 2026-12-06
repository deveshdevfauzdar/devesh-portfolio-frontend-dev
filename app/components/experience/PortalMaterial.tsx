'use client';

/*
 * Performance-tuned port of drei's <MeshPortalMaterial> (MIT, Poimandres, drei v10.7.7).
 *
 * Rendering, blending and event handling match drei's. Only the offscreen buffer differs:
 *  - 4x MSAA instead of drei's hard-coded 8x. Each portal renders a full-screen buffer every
 *    frame, and 8x on a high-DPR laptop costs hundreds of MB of VRAM per portal.
 *  - Depth lives in a renderbuffer that is never resolved. drei attaches a float depth texture
 *    that nothing samples and blits it every frame.
 *  - No SDF edge-blur machinery (blur is not used here).
 */

import { shaderMaterial, useFBO, useIntersect } from '@react-three/drei';
import { createPortal, RootState, useFrame, useThree } from '@react-three/fiber';
import {
  forwardRef,
  ReactNode,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import * as THREE from 'three';
import { FullScreenQuad } from 'three-stdlib';

const PortalMaterialImpl = shaderMaterial(
  {
    blend: 0,
    map: null,
    resolution: new THREE.Vector2(),
  },
  /* glsl */ `
    void main() {
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  /* glsl */ `
    uniform sampler2D map;
    uniform vec2 resolution;
    void main() {
      vec2 uv = gl_FragCoord.xy / resolution.xy;
      gl_FragColor = texture2D(map, uv);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
);

export type PortalMaterialType = THREE.ShaderMaterial & { blend: number };

type R3FInstance = { __r3f?: { parent?: { object?: THREE.Object3D } } };

const getParentObject = (material: THREE.Material | null) =>
  (material as (THREE.Material & R3FInstance) | null)?.__r3f?.parent?.object;

interface PortalMaterialProps {
  children?: ReactNode;
  samples?: number;
  eventPriority?: number;
  renderPriority?: number;
}

const PortalMaterial = forwardRef<PortalMaterialType, PortalMaterialProps>(({
  children,
  samples = 4,
  eventPriority = 0,
  renderPriority = 0,
}, fref) => {
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);
  const rootScene = useThree((state) => state.scene);
  const width = size.width * dpr;
  const height = size.height * dpr;

  const material = useMemo(() => new PortalMaterialImpl() as unknown as PortalMaterialType, []);
  const fbo = useMemo(() => new THREE.WebGLRenderTarget(width, height, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: THREE.HalfFloatType,
    samples,
    depthBuffer: true,
    stencilBuffer: false,
    resolveDepthBuffer: false,
    generateMipmaps: false,
  }), []);
  const [portalScene] = useState(() => new THREE.Scene());
  const [priority, setPriority] = useState(0);
  const [visible, setVisible] = useState(true);

  // See if the parent mesh is in the camera frustum.
  const parent = useIntersect<THREE.Mesh>(setVisible);

  useImperativeHandle(fref, () => material, [material]);

  useLayoutEffect(() => {
    material.uniforms.map.value = fbo.texture;
    // The material is attached to a mesh, so the mesh is the parent of the material in the R3F tree.
    parent.current = getParentObject(material) as THREE.Mesh;
  }, []);

  useLayoutEffect(() => {
    fbo.setSize(width, height);
    material.uniforms.resolution.value.set(width, height);
  }, [width, height]);

  useEffect(() => () => {
    fbo.dispose();
    material.dispose();
  }, []);

  useFrame(() => {
    // If blend is > 0 then the portal is being entered, the render priority must change.
    const p = material.blend > 0 ? Math.max(1, renderPriority) : 0;
    if (priority !== p) setPriority(p);
  });

  const compute = useCallback((event: PointerEvent, state: RootState) => {
    if (!parent.current) return false;
    state.pointer.set((event.offsetX / state.size.width) * 2 - 1, -(event.offsetY / state.size.height) * 2 + 1);
    state.raycaster.setFromCamera(state.pointer, state.camera);
    if (material.blend === 0) {
      // Quick check against the parent: if it isn't hit there's no need to raycast at all.
      const [intersection] = state.raycaster.intersectObject(parent.current);
      if (!intersection) {
        // Cancel out the raycast camera if the parent mesh isn't hit.
        (state.raycaster as { camera?: THREE.Camera }).camera = undefined;
        return false;
      }
    }
  }, []);

  return (
    <>
      <primitive object={material} attach="material" />
      {createPortal(
        <PortalRenderer fbo={fbo} active={visible} renderPriority={renderPriority}>
          {children}
          <ManagePortalScene rootScene={rootScene} priority={priority} material={material} />
          <group onPointerOver={() => null} />
        </PortalRenderer>,
        portalScene,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        { events: { compute: compute as any, priority: eventPriority } },
      )}
    </>
  );
});
PortalMaterial.displayName = 'PortalMaterial';

/** Renders the portal scene into its buffer every frame while the portal mesh is on screen. */
function PortalRenderer({ fbo, active, renderPriority, children }: {
  fbo: THREE.WebGLRenderTarget;
  active: boolean;
  renderPriority: number;
  children: ReactNode;
}) {
  useFrame((state) => {
    if (!active) return;
    const { gl } = state;
    const oldAutoClear = gl.autoClear;
    const oldXrEnabled = gl.xr.enabled;
    const oldRenderTarget = gl.getRenderTarget();
    const oldIsPresenting = gl.xr.isPresenting;
    gl.autoClear = true;
    gl.xr.enabled = false;
    gl.xr.isPresenting = false;
    gl.setRenderTarget(fbo);
    gl.render(state.scene, state.camera);
    gl.setRenderTarget(oldRenderTarget);
    gl.autoClear = oldAutoClear;
    gl.xr.enabled = oldXrEnabled;
    gl.xr.isPresenting = oldIsPresenting;
  }, renderPriority);

  return <>{children}</>;
}

/** Same as drei: blends the root and portal scenes while entering, then renders the portal alone. */
function ManagePortalScene({ rootScene, material, priority }: {
  rootScene: THREE.Scene;
  material: PortalMaterialType;
  priority: number;
}) {
  const scene = useThree((state) => state.scene);
  const buffer1 = useFBO();
  const buffer2 = useFBO();

  useLayoutEffect(() => {
    scene.matrixAutoUpdate = false;
  }, []);

  const [quad, blend] = useMemo(() => {
    const blend = { value: 0 };
    const quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: {
        a: { value: buffer1.texture },
        b: { value: buffer2.texture },
        blend,
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D a;
        uniform sampler2D b;
        uniform float blend;
        varying vec2 vUv;
        void main() {
          vec4 ta = texture2D(a, vUv);
          vec4 tb = texture2D(b, vUv);
          gl_FragColor = mix(tb, ta, blend);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    return [quad, blend];
  }, []);

  useEffect(() => () => {
    quad.material.dispose();
    quad.dispose();
  }, [quad]);

  useFrame((state) => {
    const parent = getParentObject(material);
    if (!parent) return;

    // Move portal contents along with the parent.
    if (priority && material.blend === 1) parent.updateWorldMatrix(true, false);
    scene.matrixWorld.copy(parent.matrixWorld);

    // Only while blending: this frame has a render priority and takes over the render loop.
    if (!priority) return;
    if (material.blend > 0 && material.blend < 1) {
      // Render both scenes and mix them in the quad.
      blend.value = material.blend;
      state.gl.setRenderTarget(buffer1);
      state.gl.render(scene, state.camera);
      state.gl.setRenderTarget(buffer2);
      state.gl.render(rootScene, state.camera);
      state.gl.setRenderTarget(null);
      quad.render(state.gl);
    } else if (material.blend === 1) {
      // Fully inside the portal: only the portal scene is needed.
      state.gl.render(scene, state.camera);
    }
  }, priority);

  return null;
}

export default PortalMaterial;
