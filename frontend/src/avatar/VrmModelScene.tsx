import { VRM, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { useAvatarStore } from '../state/useAvatarStore';
import { PlaceholderAvatar3D } from './PlaceholderAvatar3D';
import { resolveSupportedExpression } from './vrmCatalog';
import { cacheVrmRig, VrmIdleAnimator, type VrmRigCache } from './vrmIdleAnimator';
import {
  applyVrmExpression,
  computeVrmBustFramingOffset,
  disposeVrmInstance,
  extractVrmDisplayName,
  isGlbBinaryBuffer,
  probeVrmCapabilities,
  resolveVrmAssetUrl,
} from './vrmUtils';

interface VrmModelSceneProps {
  isSoftwareGl: boolean;
}

export function VrmModelScene({ isSoftwareGl }: VrmModelSceneProps) {
  const vrmAssetUrl = useAvatarStore((s) => s.vrmAssetUrl);
  const vrmLoadNonce = useAvatarStore((s) => s.vrmLoadNonce);
  const vrmLoadStatus = useAvatarStore((s) => s.vrmLoadStatus);
  const expression = useAvatarStore((s) => s.expression);
  const animation = useAvatarStore((s) => s.animation);
  const isSpeaking = useAvatarStore((s) => s.isSpeaking);
  const speechText = useAvatarStore((s) => s.tutorMessage.body);
  const speechStartedAt = useAvatarStore((s) => s.speechStartedAt);
  const speechDurationMs = useAvatarStore((s) => s.speechDurationMs);
  const cameraZoom = useAvatarStore((s) => s.cameraZoom);
  const modelRotationY = useAvatarStore((s) => s.modelRotationY);

  const setVrmLoadStatus = useAvatarStore((s) => s.setVrmLoadStatus);
  const setVrmMetaName = useAvatarStore((s) => s.setVrmMetaName);
  const setCapabilities = useAvatarStore((s) => s.setCapabilities);

  const [vrm, setVrm] = useState<VRM | null>(null);
  const [bustOffsetY, setBustOffsetY] = useState(-1.24);
  const vrmRef = useRef<VRM | null>(null);
  const rigCacheRef = useRef<VrmRigCache | null>(null);
  const idleAnimatorRef = useRef<VrmIdleAnimator | null>(null);
  if (!idleAnimatorRef.current) {
    idleAnimatorRef.current = new VrmIdleAnimator();
  }

  const expressionRef = useRef(expression);
  expressionRef.current = expression;
  const animationRef = useRef(animation);
  animationRef.current = animation;
  const isSpeakingRef = useRef(isSpeaking);
  isSpeakingRef.current = isSpeaking;
  const speechTextRef = useRef(speechText);
  speechTextRef.current = speechText;
  const speechStartedAtRef = useRef(speechStartedAt);
  speechStartedAtRef.current = speechStartedAt;
  const speechDurationMsRef = useRef(speechDurationMs);
  speechDurationMsRef.current = speechDurationMs;
  const modelRotationYRef = useRef(modelRotationY);
  modelRotationYRef.current = modelRotationY;

  const { scene, gl, camera, invalidate } = useThree();

  // Procedural studio environment map for calibrated PBR highlights
  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();
    return () => {
      scene.environment = null;
      envTex.dispose();
    };
  }, [gl, scene]);

  // Adjust camera distance smoothly when zoom control changes
  useEffect(() => {
    const targetZ = 2.15 / cameraZoom;
    camera.position.set(0, 0.24, targetZ);
    camera.lookAt(0, 0.16, 0);
    invalidate();
  }, [camera, cameraZoom, invalidate]);

  // Software-WebGL paced animation tick so headless Chromium screenshots never stall
  useEffect(() => {
    if (!isSoftwareGl) return;
    const id = window.setInterval(() => {
      invalidate();
    }, 160);
    return () => window.clearInterval(id);
  }, [invalidate, isSoftwareGl]);

  // Dispose any unmounted VRM only after R3F has removed its <primitive> from the scene
  useEffect(() => {
    return () => {
      if (vrm) {
        disposeVrmInstance(vrm);
      }
    };
  }, [vrm]);

  // Load VRM model directly from verified asset path with abortable GET + GLB validation
  useEffect(() => {
    let cancelled = false;
    const abortController = new AbortController();
    const resolvedUrl = resolveVrmAssetUrl(vrmAssetUrl, import.meta.env.BASE_URL ?? '/');

    rigCacheRef.current = null;
    idleAnimatorRef.current?.reset();
    vrmRef.current = null;
    setVrm(null);
    setVrmLoadStatus('loading', null);
    invalidate();

    const loadVrm = async () => {
      try {
        const resp = await fetch(resolvedUrl, { signal: abortController.signal });
        if (!resp.ok) {
          throw new Error(
            `HTTP ${resp.status} ${resp.statusText || 'Error'} while loading VRM (${resolvedUrl})`,
          );
        }

        const buffer = await resp.arrayBuffer();
        if (cancelled) return;

        if (!isGlbBinaryBuffer(buffer)) {
          throw new Error(
            `Asset at "${resolvedUrl}" is not a valid GLB/VRM binary file.`,
          );
        }

        const loader = new GLTFLoader();
        loader.register((parser) => new VRMLoaderPlugin(parser));

        const gltf = await loader.parseAsync(buffer, '');
        const loadedVrm = gltf.userData.vrm as VRM | undefined;
        if (!loadedVrm) {
          throw new Error(`Loaded asset "${resolvedUrl}" does not contain valid VRM metadata.`);
        }

        if (cancelled) {
          disposeVrmInstance(loadedVrm);
          return;
        }

        // Normalizes VRM 0.x (-Z forward) to VRM 1.0 (+Z forward toward camera)
        VRMUtils.rotateVRM0(loadedVrm);
        loadedVrm.scene.visible = true;
        loadedVrm.scene.position.set(0, 0, 0);
        loadedVrm.scene.scale.setScalar(1);
        loadedVrm.scene.rotation.y = modelRotationYRef.current;

        // Prevent skinned-mesh bounds culling during camera/bone movement
        loadedVrm.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.frustumCulled = false;
          }
        });

        loadedVrm.scene.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(loadedVrm.scene);
        const headBone = loadedVrm.humanoid?.getNormalizedBoneNode('head');
        let headWorldY: number | null = null;
        if (headBone) {
          const headPos = new THREE.Vector3();
          headBone.getWorldPosition(headPos);
          headWorldY = headPos.y;
        }
        const computedOffsetY = computeVrmBustFramingOffset({
          minY: Number.isFinite(bounds.min.y) ? bounds.min.y : 0,
          maxY: Number.isFinite(bounds.max.y) ? bounds.max.y : 1.6,
          headWorldY,
        });

        if (cancelled) {
          disposeVrmInstance(loadedVrm);
          return;
        }

        const cap = probeVrmCapabilities(loadedVrm);
        const resolvedExpr = resolveSupportedExpression(expressionRef.current, cap);
        applyVrmExpression(loadedVrm, resolvedExpr);
        loadedVrm.update(0);

        rigCacheRef.current = cacheVrmRig(loadedVrm, cap.rawExpressionNames);
        idleAnimatorRef.current?.reset();
        vrmRef.current = loadedVrm;
        setBustOffsetY(computedOffsetY);
        setVrmMetaName(extractVrmDisplayName(loadedVrm));
        setCapabilities(cap);
        setVrm(loadedVrm);
        setVrmLoadStatus('loaded', null);
        invalidate();
      } catch (err) {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;

        console.error('[PathLab VRM] Failed to load VRM model:', resolvedUrl, err);
        rigCacheRef.current = null;
        vrmRef.current = null;
        setVrm(null);
        setVrmMetaName(null);

        const message = err instanceof Error ? err.message : 'Unable to load VRM asset.';
        setVrmLoadStatus('error', message);
        invalidate();
      }
    };

    void loadVrm();

    return () => {
      cancelled = true;
      abortController.abort();
      rigCacheRef.current = null;
      idleAnimatorRef.current?.reset();
      vrmRef.current = null;
    };
  }, [invalidate, setCapabilities, setVrmLoadStatus, setVrmMetaName, vrmAssetUrl, vrmLoadNonce]);

  // Apply active expression whenever it changes on a loaded VRM
  useEffect(() => {
    if (vrm) {
      applyVrmExpression(vrm, expression);
      invalidate();
    }
  }, [expression, invalidate, vrm]);

  useEffect(() => {
    if (vrm) {
      invalidate();
    }
  }, [animation, invalidate, isSpeaking, modelRotationY, vrm]);

  // Continuous natural idle + synchronized speaking animation layered smoothly with manual turn
  useFrame((_, delta) => {
    const activeVrm = vrmRef.current;
    const rigCache = rigCacheRef.current;
    const animator = idleAnimatorRef.current;
    if (!activeVrm || !rigCache || !animator) return;

    const dt = Math.min(delta, 0.1);

    activeVrm.scene.rotation.y = THREE.MathUtils.damp(
      activeVrm.scene.rotation.y,
      modelRotationYRef.current,
      6,
      dt,
    );

    const speakingNow = isSpeakingRef.current;
    const elapsedMs = speakingNow ? Math.max(0, Date.now() - speechStartedAtRef.current) : 0;

    animator.applyToVrm(
      activeVrm,
      rigCache,
      dt,
      expressionRef.current,
      animationRef.current,
      {
        isSpeaking: speakingNow,
        text: speechTextRef.current,
        elapsedMs,
        durationMs: speechDurationMsRef.current,
      },
    );

    activeVrm.update(dt);
  });

  const showPlaceholder = !vrm && vrmLoadStatus === 'placeholder-fallback';

  return (
    <>
      <color attach="background" args={['#10111B']} />
      <fog attach="fog" args={['#10111B', 4, 10]} />

      {/* Three-Point Warm/Cool Studio Rig */}
      <hemisphereLight args={['#B8C4FF', '#191C2B', 0.75]} />
      <directionalLight
        position={[2.5, 3.2, 2.5]}
        intensity={1.7}
        color="#FFF3E0"
        castShadow={!isSoftwareGl}
      />
      <directionalLight position={[-2.2, 1.8, -2.0]} intensity={0.95} color="#5CE1D1" />

      {vrm ? (
        <group key={vrm.scene.uuid} position={[0, bustOffsetY, 0]}>
          <primitive object={vrm.scene} />
        </group>
      ) : showPlaceholder ? (
        <PlaceholderAvatar3D
          expression={expression}
          animation={animation}
          rotationY={modelRotationY}
        />
      ) : null}

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableDamping={!isSoftwareGl}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={(Math.PI * 2) / 3}
        target={[0, 0.16, 0]}
      />
    </>
  );
}
