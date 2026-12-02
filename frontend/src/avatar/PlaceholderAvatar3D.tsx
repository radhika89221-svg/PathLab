import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { AvatarAnimationState, AvatarExpression } from '../types/avatar';

interface PlaceholderAvatar3DProps {
  expression: AvatarExpression;
  animation: AvatarAnimationState;
  rotationY: number;
}

const EXPRESSION_COLOR_MAP: Record<AvatarExpression, string> = {
  neutral: '#5CE1D1',
  happy: '#5CE1D1',
  thinking: '#9B7CFF',
  surprised: '#FBBF24',
  excited: '#6EE7B7',
  confused: '#FB7185',
};

/**
 * Multi-part procedural 3D Placeholder Avatar.
 * Clearly identified in the UI as a placeholder until a real VRoid .vrm asset is supplied.
 */
export function PlaceholderAvatar3D({
  expression,
  animation,
  rotationY,
}: PlaceholderAvatar3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);

  const eyeColor = useMemo(
    () => new THREE.Color(EXPRESSION_COLOR_MAP[expression] ?? '#5CE1D1'),
    [expression],
  );

  const timeAcc = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    timeAcc.current += dt;
    const t = timeAcc.current;

    if (rootRef.current) {
      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        rotationY,
        6,
        dt,
      );
      const bob = animation === 'celebrating' ? Math.abs(Math.sin(t * 4.5)) * 0.045 : Math.sin(t * 1.6) * 0.015;
      rootRef.current.position.y = bob;
    }

    if (headRef.current) {
      const targetTiltZ =
        expression === 'thinking' ? 0.14 : expression === 'confused' ? -0.18 : 0;
      const targetPitchX =
        animation === 'speaking'
          ? Math.sin(t * 7) * 0.06
          : expression === 'thinking'
            ? -0.06
            : 0;
      headRef.current.rotation.z = THREE.MathUtils.damp(
        headRef.current.rotation.z,
        targetTiltZ,
        7,
        dt,
      );
      headRef.current.rotation.x = THREE.MathUtils.damp(
        headRef.current.rotation.x,
        targetPitchX,
        8,
        dt,
      );
    }

    if (leftArmRef.current && rightArmRef.current) {
      const gestureSwing =
        animation === 'speaking' || animation === 'gesturing'
          ? Math.sin(t * 4.2) * 0.28
          : animation === 'celebrating'
            ? 0.65 + Math.sin(t * 6) * 0.18
            : Math.sin(t * 1.6) * 0.04;

      leftArmRef.current.rotation.z = THREE.MathUtils.damp(
        leftArmRef.current.rotation.z,
        0.14 + gestureSwing * 0.4,
        7,
        dt,
      );
      rightArmRef.current.rotation.z = THREE.MathUtils.damp(
        rightArmRef.current.rotation.z,
        -0.14 - gestureSwing,
        7,
        dt,
      );
    }

    if (haloRef.current) {
      haloRef.current.rotation.z = t * 0.5;
    }

    if (leftEyeRef.current && rightEyeRef.current) {
      const targetScaleY =
        expression === 'happy' || expression === 'excited'
          ? 0.45
          : expression === 'surprised'
            ? 1.45
            : expression === 'thinking'
              ? 0.72
              : 1.0;
      leftEyeRef.current.scale.y = THREE.MathUtils.damp(
        leftEyeRef.current.scale.y,
        targetScaleY,
        10,
        dt,
      );
      rightEyeRef.current.scale.y = THREE.MathUtils.damp(
        rightEyeRef.current.scale.y,
        expression === 'confused' ? 0.55 : targetScaleY,
        10,
        dt,
      );
    }
  });

  return (
    <group position={[0, -0.78, 0]}>
      {/* Grounded Studio Pedestal (bottom flush at y=0 local) */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[0.56, 0.64, 0.08, 32]} />
        <meshStandardMaterial color="#1B1D2C" roughness={0.78} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.085, 0]}>
        <torusGeometry args={[0.52, 0.012, 12, 48]} />
        <meshStandardMaterial
          color="#9B7CFF"
          emissive="#9B7CFF"
          emissiveIntensity={0.45}
          roughness={0.25}
          metalness={0.6}
        />
      </mesh>

      {/* Articulated Placeholder Figure */}
      <group ref={rootRef}>
        {/* Torso Core */}
        <mesh position={[0, 0.62, 0]} castShadow>
          <cylinderGeometry args={[0.21, 0.16, 0.52, 24]} />
          <meshStandardMaterial color="#262A40" roughness={0.72} metalness={0.2} />
        </mesh>

        {/* Chest Collar Trim */}
        <mesh position={[0, 0.86, 0]}>
          <cylinderGeometry args={[0.22, 0.23, 0.08, 24]} />
          <meshStandardMaterial color="#3B4163" roughness={0.35} metalness={0.65} />
        </mesh>

        {/* Chest Indicator Core */}
        <mesh position={[0, 0.66, 0.18]}>
          <boxGeometry args={[0.14, 0.08, 0.04]} />
          <meshStandardMaterial
            color={eyeColor}
            emissive={eyeColor}
            emissiveIntensity={0.5}
            roughness={0.2}
            metalness={0.3}
          />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.28, 0.82, 0]}>
          <mesh position={[0, -0.15, 0]}>
            <capsuleGeometry args={[0.055, 0.24, 8, 16]} />
            <meshStandardMaterial color="#2D324C" roughness={0.7} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color="#9B7CFF" roughness={0.3} metalness={0.65} />
          </mesh>
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.28, 0.82, 0]}>
          <mesh position={[0, -0.15, 0]}>
            <capsuleGeometry args={[0.055, 0.24, 8, 16]} />
            <meshStandardMaterial color="#2D324C" roughness={0.7} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color="#9B7CFF" roughness={0.3} metalness={0.65} />
          </mesh>
        </group>

        {/* Neck & Head Group */}
        <group ref={headRef} position={[0, 1.08, 0]}>
          {/* Neck */}
          <mesh position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.06, 0.075, 0.14, 16]} />
            <meshStandardMaterial color="#3B4163" roughness={0.35} metalness={0.7} />
          </mesh>

          {/* Sculpted Outer Helmet / Head */}
          <mesh position={[0, 0.06, 0]} castShadow>
            <boxGeometry args={[0.38, 0.32, 0.34]} />
            <meshStandardMaterial color="#262A40" roughness={0.68} metalness={0.28} />
          </mesh>

          {/* Glossy Dark Visor Faceplate */}
          <mesh position={[0, 0.06, 0.165]}>
            <boxGeometry args={[0.31, 0.2, 0.03]} />
            <meshStandardMaterial color="#0D0E17" roughness={0.12} metalness={0.4} />
          </mesh>

          {/* Expressive Eyes */}
          <mesh ref={leftEyeRef} position={[-0.07, 0.07, 0.185]}>
            <boxGeometry args={[0.055, 0.055, 0.015]} />
            <meshStandardMaterial
              color={eyeColor}
              emissive={eyeColor}
              emissiveIntensity={0.85}
              roughness={0.2}
            />
          </mesh>
          <mesh ref={rightEyeRef} position={[0.07, 0.07, 0.185]}>
            <boxGeometry args={[0.055, 0.055, 0.015]} />
            <meshStandardMaterial
              color={eyeColor}
              emissive={eyeColor}
              emissiveIntensity={0.85}
              roughness={0.2}
            />
          </mesh>

          {/* Subtle Data Halo Behind Head */}
          <mesh ref={haloRef} position={[0, 0.12, -0.22]}>
            <torusGeometry args={[0.26, 0.01, 10, 40]} />
            <meshStandardMaterial
              color="#5CE1D1"
              emissive="#5CE1D1"
              emissiveIntensity={0.35}
              roughness={0.25}
              metalness={0.6}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
