"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useWarm } from "./use-3d";
import land from "@/components/land.json";
import { ROUTES, toSphere } from "./globe-data";

function Earth({ ink, brass }: { ink: string; brass: string }) {
  const group = useRef<THREE.Group>(null);
  const { dots, arcs, ends } = useMemo(() => {
    const p: number[] = [];
    for (let i = 0; i < land.length; i += 2) p.push(...toSphere(land[i]! / 10, land[i + 1]! / 10, 1.003));
    const dots = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const e: number[] = [];
    const arcs = ROUTES.map(([a, b]) => {
      const from = new THREE.Vector3(...toSphere(...a, 1.005)), to = new THREE.Vector3(...toSphere(...b, 1.005));
      e.push(...from.toArray(), ...to.toArray());
      const lift = 1 + from.distanceTo(to) * 0.28;
      const c1 = from.clone().lerp(to, 0.25).normalize().multiplyScalar(lift), c2 = from.clone().lerp(to, 0.75).normalize().multiplyScalar(lift);
      return new THREE.TubeGeometry(new THREE.CubicBezierCurve3(from, c1, c2, to), 48, 0.0045, 6);
    });
    return { dots, arcs, ends: new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(e, 3)) };
  }, []);
  useFrame((_, dt) => { if (group.current) group.current.rotation.y += Math.min(dt, 0.05) * 0.045; });
  return (
    <group rotation={[0.32, 0, 0]}>
      <group ref={group} rotation={[0, -2.45, 0]}>
        <mesh><sphereGeometry args={[1, 64, 48]} /><meshStandardMaterial color="#0b3127" metalness={0.5} roughness={0.55} /></mesh>
        <points geometry={dots}><pointsMaterial color={ink} size={0.017} /></points>
        {arcs.map((g, i) => <mesh key={i} geometry={g}><meshBasicMaterial color={brass} /></mesh>)}
        <points geometry={ends}><pointsMaterial color={brass} size={0.05} /></points>
      </group>
    </group>
  );
}

export default function GlobeScene({ visible, mono, onReady }: { visible: boolean; mono: boolean; onReady: () => void }) {
  const { warm, onCreated } = useWarm(onReady);
  return (
    <Canvas frameloop={visible && warm ? "always" : "never"} dpr={[1, 1.5]} camera={{ fov: 32, position: [0, 0, 3.9] }} gl={{ alpha: true, powerPreference: "low-power" }} onCreated={onCreated} aria-hidden="true">
      <directionalLight position={[-3, 3, 4]} intensity={2.6} color="#fff6e0" />
      <ambientLight intensity={0.5} />
      <Earth ink={mono ? "#bbbbbb" : "#8cc7b1"} brass={mono ? "#ffffff" : "#ffbe3d"} />
    </Canvas>
  );
}
