"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { FIELDS, modeOf, type FieldKey } from "@/lib/fields";
import { Plate, Studio } from "./plate-scene";

/** WebGL cannot read CSS variables, so these repeat the midnight field colours from globals.css. */
const COLOUR: Record<FieldKey, string> = {
  physics: "#7ea4ff", chemistry: "#ff8b86", mathematics: "#bf97fb", electronics: "#f5a04c", "computer-science": "#56c4e4",
  biology: "#79cc86", medicine: "#f58bb7", agriculture: "#c3cf56", environment: "#4fcab3", other: "#c4b19c",
};

/** One sphere per field, circling the plate. The chosen ones glow and grow. */
function Orbs({ picked, mono, onPick }: { picked: readonly FieldKey[]; mono: boolean; onPick: (f: FieldKey) => void }) {
  const ring = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!ring.current) return;
    ring.current.rotation.y += Math.min(delta, 0.05) * 0.11;
    ring.current.children.forEach((orb, i) => {
      const goal = picked.includes(FIELDS[i]!.slug) ? 1.7 : 1;
      orb.scale.setScalar(orb.scale.x + (goal - orb.scale.x) * Math.min(1, delta * 6));
    });
  });
  return (
    <group rotation={[0.16, 0, -0.1]}>
      <group ref={ring}>
        {FIELDS.map(({ slug }, i) => {
          const angle = (i / FIELDS.length) * Math.PI * 2;
          const on = picked.includes(slug);
          const colour = mono ? "#ffffff" : COLOUR[slug];
          return (
            <mesh key={slug} position={[Math.cos(angle) * 1.78, Math.sin(i * 2.4) * 0.13, Math.sin(angle) * 1.78]} onClick={() => onPick(slug)}>
              <sphereGeometry args={[0.075, 32, 24]} />
              <meshStandardMaterial color={colour} emissive={colour} emissiveIntensity={on ? 0.85 : 0.12} metalness={0.35} roughness={0.22} />
            </mesh>
          );
        })}
      </group>
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.78, 0.004, 8, 160]} /><meshBasicMaterial color={mono ? "#777777" : "#4a628c"} /></mesh>
    </group>
  );
}

/** Two gimbal rings, like the mount of a laboratory instrument. */
function Rings({ mono }: { mono: boolean }) {
  const outer = useRef<THREE.Mesh>(null);
  const inner = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (outer.current) { outer.current.rotation.x += dt * 0.12; outer.current.rotation.y += dt * 0.07; }
    if (inner.current) { inner.current.rotation.y -= dt * 0.16; inner.current.rotation.x += dt * 0.05; }
  });
  return (
    <>
      <mesh ref={outer} rotation={[0.5, 0.3, 0]}><torusGeometry args={[2.12, 0.016, 16, 200]} /><meshStandardMaterial color={mono ? "#dddddd" : "#e6b85c"} metalness={1} roughness={0.2} /></mesh>
      <mesh ref={inner} rotation={[1.1, -0.4, 0]}><torusGeometry args={[1.98, 0.009, 16, 200]} /><meshStandardMaterial color="#c3ccda" metalness={1} roughness={0.18} /></mesh>
    </>
  );
}

function Dust() {
  const points = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    let s = 7;
    const random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const at = new Float32Array(420 * 3);
    for (let i = 0; i < at.length; i += 3) {
      const r = 2.3 + random() * 2.6, a = random() * Math.PI * 2;
      at.set([Math.cos(a) * r, (random() - 0.5) * 4, Math.sin(a) * r], i);
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(at, 3));
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((_, delta) => { if (points.current) points.current.rotation.y -= Math.min(delta, 0.05) * 0.02; });
  return <points ref={points} geometry={geometry}><pointsMaterial color="#9db4dc" size={0.018} transparent opacity={0.6} depthWrite={false} /></points>;
}

/** The whole instrument leans gently towards the pointer. */
function Instrument({ picked, mono, grains, onPick }: Omit<HeroProps, "visible" | "onReady">) {
  const group = useRef<THREE.Group>(null);
  const plate = useRef<THREE.Group>(null);
  const { pointer } = useThree();
  const modes = useMemo(() => picked.map(modeOf), [picked]);
  useFrame(({ clock }, delta) => {
    const ease = Math.min(1, delta * 2.5);
    if (group.current) {
      group.current.rotation.x += (-pointer.y * 0.14 - group.current.rotation.x) * ease;
      group.current.rotation.z += (-pointer.x * 0.1 - group.current.rotation.z) * ease;
      group.current.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.035;
    }
    if (plate.current) plate.current.rotation.y = Math.sin(clock.elapsedTime * 0.13) * 0.55;
  });
  const [a, b] = picked;
  return (
    <group ref={group}>
      <group ref={plate}>
        <Plate modes={modes} settle={1} grains={grains} brass={mono ? "#ffffff" : COLOUR[a!]} second={mono ? "#ffffff" : COLOUR[b ?? a!]} interactive />
      </group>
      <Orbs picked={picked} mono={mono} onPick={onPick} />
      <Rings mono={mono} />
      <Dust />
    </group>
  );
}

export type HeroProps = { picked: readonly FieldKey[]; mono: boolean; grains: number; visible: boolean; onPick: (f: FieldKey) => void; onReady: () => void };

export default function HeroScene({ visible, onReady, ...rest }: HeroProps) {
  return (
    <Canvas frameloop={visible ? "always" : "never"} dpr={[1, 1.6]} camera={{ fov: 38, near: 0.1, far: 30 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={onReady} style={{ touchAction: "pan-y" }} aria-hidden="true">
      <Studio wide={false} reach={1.72} />
      <Instrument {...rest} />
    </Canvas>
  );
}
