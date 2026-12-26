"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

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
const PEOPLE = NODES.flatMap((at, i) => (i % 6 === 3 ? [{ at, colour: ["#5cc8f2", "#ffd27a", "#f58bb7", "#8ee0b8"][(i / 6 | 0) % 4]! }] : []));
/** A soft edge of light, strongest where the ball turns away from the reader. */
const GLOW = {
  vertexShader: "varying vec3 n; void main() { n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec3 n; void main() { float e = pow(clamp(0.72 + n.z, 0.0, 1.0), 3.0); gl_FragColor = vec4(0.30, 0.56, 1.0, (1.0 - e) * smoothstep(0.0, 0.62, -n.z) * 0.62); }",
};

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
      const half = label.current.offsetWidth / 2 + 4;
      const x = Math.min(size.width - half, Math.max(half, (sway.point.x * 0.5 + 0.5) * size.width));
      label.current.style.transform = `translate(${x}px, ${(-sway.point.y * 0.5 + 0.5) * size.height + 26}px) translateX(-50%)`;
    }
  });

  return (
    <group ref={group}>
      <mesh><sphereGeometry args={[RADIUS * 0.985, 48, 32]} /><meshStandardMaterial color="#16306e" metalness={0.25} roughness={0.55} transparent opacity={0.86} /></mesh>
      <lineSegments geometry={lines}><lineBasicMaterial color="#84aaff" transparent opacity={0.6} /></lineSegments>
      <points geometry={dots}><pointsMaterial color="#dbe7ff" size={0.05} /></points>
      {PEOPLE.map((p, x) => <mesh key={x} position={p.at}><sphereGeometry args={[0.042, 16, 12]} /><meshBasicMaterial color={p.colour} /></mesh>)}
      <mesh geometry={tube}><meshBasicMaterial color="#ffd27a" /></mesh>
      <mesh ref={a} position={NODES[i]}><sphereGeometry args={[0.105, 32, 24]} /><meshStandardMaterial color="#5cc8f2" emissive="#5cc8f2" emissiveIntensity={0.7} /></mesh>
      <mesh ref={b} position={NODES[j]}><sphereGeometry args={[0.105, 32, 24]} /><meshStandardMaterial color="#f58bb7" emissive="#f58bb7" emissiveIntensity={0.7} /></mesh>
      <mesh ref={pulse}><sphereGeometry args={[0.045, 16, 12]} /><meshBasicMaterial color="#ffffff" /></mesh>
    </group>
  );
}

export default function NetworkScene({ pair, visible, onReady }: { pair: Pair; visible: boolean; onReady: () => void }) {
  const from = useRef<HTMLDivElement>(null), to = useRef<HTMLDivElement>(null);
  const label = "absolute top-0 left-0 rounded-md border bg-surface px-3 py-1 text-[.95rem] font-semibold whitespace-nowrap shadow-lg";
  return (
    <div aria-hidden="true" className="relative h-full w-full">
      <Canvas frameloop={visible ? "always" : "never"} dpr={[1, 1.6]} camera={{ fov: 36, position: [0, 0, 6.1] }} gl={{ alpha: true, antialias: true }} onCreated={onReady} style={{ touchAction: "pan-y" }}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[-3, 4, 5]} intensity={2.2} color="#dfe9ff" />
        <mesh scale={1.16}><sphereGeometry args={[RADIUS, 48, 32]} /><shaderMaterial args={[GLOW]} side={THREE.BackSide} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
        <Web pair={pair} labels={{ from, to }} />
      </Canvas>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div ref={from} className={`${label} border-primary`}>{pair.from}</div>
        <div ref={to} className={`${label} border-[#f58bb7]`}>{pair.to}</div>
      </div>
    </div>
  );
}
