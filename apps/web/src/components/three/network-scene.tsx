"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useWarm } from "./use-3d";

const COUNT = 150;
const RADIUS = 1.5;

/** Points spread evenly over a ball, so the network looks the same from every side. */
const NODES = Array.from({ length: COUNT }, (_, i) => {
  const y = 1 - (i / (COUNT - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(RADIUS);
});
/** Each pair on the page meets at its own two places. */
const ENDS: readonly (readonly [number, number])[] = [[58, 82], [41, 70], [78, 99], [50, 89], [66, 95], [53, 75]];

/** People on the network, in the colours of different fields. */
const PEOPLE = NODES.flatMap((at, i) => (i % 6 === 3 ? [{ at, colour: ["#8fd3ff", "#ff7f9f", "#ffc78f", "#e3f3ff"][(i / 6 | 0) % 4]! }] : []));
/** A soft edge of light, strongest where the ball turns away from the reader. */
const GLOW = {
  vertexShader: "varying vec3 n; void main() { n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec3 n; void main() { float e = pow(clamp(0.72 + n.z, 0.0, 1.0), 3.0); gl_FragColor = vec4(0.26, 0.62, 1.0, (1.0 - e) * smoothstep(0.0, 0.62, -n.z) * 0.62); }",
};

/** Far stars, placed by a fixed rule so every visit shows the same sky. */
const STARS = new Float32Array(Array.from({ length: 420 }, (_, i) => {
  const y = 1 - ((i * 0.618) % 1) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, far = 2.5 + ((i * 7919) % 100) / 55;
  return [Math.cos(a) * r * far, y * far, Math.sin(a) * r * far - 1.2];
}).flat());

/** Tilted rings around the network, each with a traveller on it. */
const ORBITS = [
  { radius: 1.86, tilt: [1.25, 0.25, 0], speed: 0.42, colour: "#8fd3ff" },
  { radius: 2.02, tilt: [1.75, -0.45, 0], speed: -0.31, colour: "#ff7f9f" },
  { radius: 1.94, tilt: [0.55, 0.9, 0], speed: 0.24, colour: "#c4f0ff" },
] as const;

function Orbit({ radius, tilt, speed, colour }: (typeof ORBITS)[number]) {
  const traveller = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (traveller.current) traveller.current.rotation.z = clock.elapsedTime * speed; });
  return (
    <group rotation={[...tilt]}>
      <mesh><torusGeometry args={[radius, 0.004, 6, 160]} /><meshBasicMaterial color={colour} transparent opacity={0.38} /></mesh>
      <group ref={traveller}>
        <mesh position={[radius, 0, 0]}><sphereGeometry args={[0.045, 16, 12]} /><meshBasicMaterial color={colour} /></mesh>
        <mesh position={[radius, 0, 0]}><sphereGeometry args={[0.1, 16, 12]} /><meshBasicMaterial color={colour} transparent opacity={0.22} depthWrite={false} /></mesh>
        {/* The trail it leaves behind. */}
        <mesh rotation={[0, 0, speed > 0 ? -0.7 : 0]}><torusGeometry args={[radius, 0.011, 6, 40, 0.7]} /><meshBasicMaterial color={colour} transparent opacity={0.6} /></mesh>
      </group>
    </group>
  );
}

/** The sky follows the pointer less than the network does, which is what gives the scene its depth. */
function Sky() {
  const sky = useRef<THREE.Points>(null);
  useFrame(({ clock, pointer }, delta) => {
    if (!sky.current) return;
    sky.current.rotation.y = THREE.MathUtils.damp(sky.current.rotation.y, clock.elapsedTime * 0.02 + pointer.x * 0.08, 2, delta);
    sky.current.rotation.x = THREE.MathUtils.damp(sky.current.rotation.x, -pointer.y * 0.06, 2, delta);
  });
  return <points ref={sky}><bufferGeometry><bufferAttribute attach="attributes-position" args={[STARS, 3]} /></bufferGeometry><pointsMaterial color="#d9ecff" size={0.022} transparent opacity={0.75} depthWrite={false} /></points>;
}

export type Pair = { index: number; from: string; to: string };
type Labels = { from: RefObject<HTMLDivElement | null>; to: RefObject<HTMLDivElement | null> };

function Web({ pair, labels }: { pair: Pair; labels: Labels }) {
  const group = useRef<THREE.Group>(null);
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const [i, j] = ENDS[pair.index % ENDS.length]!;

  const { dots, lines } = useMemo(() => {
    const dots = new THREE.BufferGeometry().setFromPoints(NODES);
    const at: THREE.Vector3[] = [];
    NODES.forEach((n, x) => NODES.forEach((m, y) => { if (y > x && n.distanceTo(m) < 0.56) at.push(n, m); }));
    return { dots, lines: new THREE.BufferGeometry().setFromPoints(at) };
  }, []);
  const { curve, tube, facing } = useMemo(() => {
    const from = NODES[i]!, to = NODES[j]!;
    const middle = from.clone().add(to).normalize();
    const curve = new THREE.QuadraticBezierCurve3(from, middle.clone().multiplyScalar(RADIUS * 1.65), to);
    // Turns the ball until the two people face the reader, side by side.
    const across = to.clone().sub(from).normalize();
    const up = middle.clone().cross(across).normalize();
    const facing = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(middle), up, middle)).invert();
    return { curve, tube: new THREE.TubeGeometry(curve, 60, 0.012, 8), facing };
  }, [i, j]);
  useEffect(() => () => { dots.dispose(); lines.dispose(); }, [dots, lines]);
  useEffect(() => () => tube.dispose(), [tube]);

  const sway = useMemo(() => ({ turn: new THREE.Quaternion(), euler: new THREE.Euler(), point: new THREE.Vector3() }), []);
  useFrame(({ clock, pointer, camera, size }, delta) => {
    const t = clock.elapsedTime;
    if (group.current) {
      sway.turn.setFromEuler(sway.euler.set(0.12 - pointer.y * 0.18, Math.sin(t * 0.25) * 0.22 + pointer.x * 0.25, 0)).multiply(facing);
      group.current.quaternion.slerp(sway.turn, Math.min(1, delta * 2.6));
    }
    const beat = 1 + Math.sin(t * 2.6) * 0.12;
    a.current?.scale.setScalar(beat);
    b.current?.scale.setScalar(2 - beat);
    pulse.current?.position.copy(curve.getPoint((t * 0.45) % 1));
    for (const [mesh, label] of [[a, labels.from], [b, labels.to]] as const) {
      if (!mesh.current || !label.current) continue;
      mesh.current.getWorldPosition(sway.point).project(camera);
      // The canvas reaches a little past its place on the page, so labels keep clear of its edges.
      const half = label.current.offsetWidth / 2 + size.width * 0.065 + 4;
      const x = Math.min(size.width - half, Math.max(half, (sway.point.x * 0.5 + 0.5) * size.width));
      label.current.style.transform = `translate(${x}px, ${(-sway.point.y * 0.5 + 0.5) * size.height + (label === labels.from && size.width < 520 ? -66 : 26)}px) translateX(-50%)`;
    }
  });

  return (
    <group ref={group}>
      <mesh><sphereGeometry args={[RADIUS * 0.985, 48, 32]} /><meshStandardMaterial color="#0f4372" metalness={0.25} roughness={0.55} transparent opacity={0.86} /></mesh>
      <lineSegments geometry={lines}><lineBasicMaterial color="#5fb4ea" transparent opacity={0.6} /></lineSegments>
      <points geometry={dots}><pointsMaterial color="#eef7ff" size={0.05} /></points>
      {PEOPLE.map((p, x) => <mesh key={x} position={p.at}><sphereGeometry args={[0.042, 16, 12]} /><meshBasicMaterial color={p.colour} /></mesh>)}
      <mesh geometry={tube}><meshBasicMaterial color="#ff7f9f" /></mesh>
      <mesh ref={a} position={NODES[i]}><sphereGeometry args={[0.105, 32, 24]} /><meshStandardMaterial color="#8fd3ff" emissive="#8fd3ff" emissiveIntensity={0.7} /></mesh>
      <mesh ref={b} position={NODES[j]}><sphereGeometry args={[0.105, 32, 24]} /><meshStandardMaterial color="#ffc78f" emissive="#ffc78f" emissiveIntensity={0.7} /></mesh>
      <mesh ref={pulse}><sphereGeometry args={[0.045, 16, 12]} /><meshBasicMaterial color="#ffffff" /></mesh>
    </group>
  );
}

export default function NetworkScene({ pair, visible, onReady }: { pair: Pair; visible: boolean; onReady: () => void }) {
  const { warm, onCreated } = useWarm(onReady);
  const from = useRef<HTMLDivElement>(null), to = useRef<HTMLDivElement>(null);
  const label = "absolute top-0 left-0 rounded-md border bg-surface px-2.5 py-0.5 text-[.85rem] font-semibold whitespace-nowrap shadow-lg";
  return (
    <div aria-hidden="true" className="relative h-full w-full">
      <Canvas frameloop={visible && warm ? "always" : "never"} dpr={[1, 1.6]} camera={{ fov: 36, position: [0, 0, 6.9] }} gl={{ alpha: true, antialias: true }} onCreated={onCreated} style={{ touchAction: "pan-y" }}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[-3, 4, 5]} intensity={2.2} color="#fff6e0" />
        <mesh scale={1.16}><sphereGeometry args={[RADIUS, 48, 32]} /><shaderMaterial args={[GLOW]} side={THREE.BackSide} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
        <Sky />
        {ORBITS.map((o) => <Orbit key={o.colour} {...o} />)}
        <Web pair={pair} labels={{ from, to }} />
      </Canvas>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div ref={from} className={`${label} border-primary`}>{pair.from}</div>
        <div ref={to} className={`${label} border-[#ffc78f]`}>{pair.to}</div>
      </div>
    </div>
  );
}
