"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import { useRef } from "react";
import type { Group } from "three";

function Composition() {
  const group = useRef<Group>(null);

  useFrame((state) => {
    if (!group.current) return;
    group.current.rotation.y = state.pointer.x * 0.12;
    group.current.rotation.x = -state.pointer.y * 0.08;
  });

  return (
    <group ref={group}>
      <ambientLight intensity={1.8} />
      <directionalLight position={[4, 5, 6]} intensity={3} color="#fff9f0" />
      <pointLight position={[-4, -2, 3]} intensity={2} color="#d9c1bd" />
      <Float speed={1.2} rotationIntensity={0.25} floatIntensity={0.35}>
        <RoundedBox args={[3.2, 3.2, 3.2]} radius={0.32} smoothness={4}>
          <meshStandardMaterial
            color="#641b3a"
            roughness={0.22}
            metalness={0.18}
          />
        </RoundedBox>
      </Float>
      <Float speed={1.5} rotationIntensity={0.35} floatIntensity={0.5}>
        <RoundedBox
          args={[1.2, 1.2, 1.2]}
          radius={0.16}
          smoothness={3}
          position={[2.7, 1.7, -0.5]}
        >
          <meshPhysicalMaterial
            color="#fff9f0"
            roughness={0.12}
            transmission={0.22}
            transparent
            opacity={0.78}
          />
        </RoundedBox>
      </Float>
      <Float speed={1.1} rotationIntensity={0.2} floatIntensity={0.35}>
        <RoundedBox
          args={[1.4, 1.4, 1.4]}
          radius={0.18}
          smoothness={3}
          position={[-2.5, -1.4, 0.4]}
        >
          <meshStandardMaterial
            color="#d9c1bd"
            roughness={0.3}
            metalness={0.08}
          />
        </RoundedBox>
      </Float>
    </group>
  );
}

export function GeometricHero() {
  return (
    <Canvas
      camera={{ position: [0, 0, 8], fov: 38 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
    >
      <Composition />
    </Canvas>
  );
}
