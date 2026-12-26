"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useMono, useWarm } from "./use-3d";

const COUNT = 9000;
type Point = [number, number, number];

/** The same "random" numbers on every visit. */
function numbers(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** Four shapes made of the same points, one for each step. The first half of the points is you, the second half your partner. */
function shapes() {
  const next = numbers(20270);
  const sets = [0, 1, 2, 3].map(() => new Float32Array(COUNT * 3));
  const who = new Float32Array(COUNT), chance = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const partner = i >= COUNT / 2, side = partner ? 1 : -1;
    who[i] = partner ? 1 : 0;
    chance[i] = next();
    const up = next() * 2 - 1, a = next() * Math.PI, r = Math.sqrt(1 - up * up);
    // A half ball that opens towards the middle.
    const half: Point = [side * Math.sin(a) * r, up, Math.cos(a) * r];
    const far = 1.05 + next() * 0.85;
    const put = (set: number, p: Point) => sets[set]!.set(p, i * 3);
    // 1: your half is there, the other is still dust.
    put(0, partner ? [half[0] * far * 0.8 + 0.3, half[1] * far, half[2] * far * 0.8] : [half[0] * 1.35, half[1] * 1.35, half[2] * 1.35]);
    // 2: the two halves meet.
    put(1, [half[0] * 1.35 + side * 0.09, half[1] * 1.35, half[2] * 1.35]);
    // 3: a closed room with the two of you inside.
    if (i % 5 < 2) put(2, [side * 0.42 + (next() * 2 - 1 > 0 ? 1 : -1) * Math.sin(a) * r * 0.34, up * 0.34, Math.cos(a) * r * 0.34]);
    else {
      const along = next() * 2 - 1, edge = i % 12, s1 = edge & 1 ? 1 : -1, s2 = edge & 2 ? 1 : -1, size = 1.12, axis = Math.floor(edge / 4);
      const wall: Point = axis === 0 ? [along * size, s1 * size, s2 * size] : axis === 1 ? [s1 * size, along * size, s2 * size] : [s1 * size, s2 * size, along * size];
      put(2, wall);
    }
    // 4: the work grows, one level on top of the other.
    const level = i % 6, turn = next() * Math.PI * 2, reach = (1.45 - level * 0.2) * (i % 3 ? 1 : Math.sqrt(next()));
    put(3, [Math.cos(turn) * reach, -1.15 + level * 0.46, Math.sin(turn) * reach]);
  }
  return { sets, who, chance };
}

const VERTEX = `
attribute vec3 b; attribute vec3 c; attribute vec3 d; attribute float who; attribute float chance;
uniform float stage; uniform float size; varying float vWho; varying float vDepth;
float go(float x) { return smoothstep(0.0, 1.0, clamp(x * 1.5 - chance * 0.5, 0.0, 1.0)); }
void main() {
  float s1 = go(stage), s2 = go(stage - 1.0), s3 = go(stage - 2.0);
  vec3 p = mix(mix(mix(position, b, s1), c, s2), d, s3);
  float mid = s1 * (1.0 - s1) + s2 * (1.0 - s2) + s3 * (1.0 - s3);
  float turn = mid * 3.2; p.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xz * (1.0 + mid * chance * 1.6);
  vec4 v = modelViewMatrix * vec4(p, 1.0);
  vWho = who; vDepth = clamp((-v.z - 5.8) / 3.2, 0.0, 1.0);
  gl_PointSize = size * (0.7 + chance * 0.8) / -v.z; gl_Position = projectionMatrix * v;
}`;
const FRAGMENT = `
uniform vec3 you; uniform vec3 partner; varying float vWho; varying float vDepth;
void main() {
  float r = length(gl_PointCoord - 0.5); if (r > 0.5) discard;
  gl_FragColor = vec4(mix(you, partner, vWho), (1.0 - vDepth * 0.78) * smoothstep(0.5, 0.3, r));
}`;

function Dust({ stage }: { stage: number }) {
  const mono = useMono();
  const group = useRef<THREE.Group>(null);
  const { geometry, material } = useMemo(() => {
    const { sets, who, chance } = shapes();
    const geometry = new THREE.BufferGeometry();
    ["position", "b", "c", "d"].forEach((k, i) => geometry.setAttribute(k, new THREE.BufferAttribute(sets[i]!, 3)));
    geometry.setAttribute("who", new THREE.BufferAttribute(who, 1));
    geometry.setAttribute("chance", new THREE.BufferAttribute(chance, 1));
    const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, uniforms: { stage: { value: 0 }, size: { value: 40 }, you: { value: new THREE.Color() }, partner: { value: new THREE.Color() } } });
    return { geometry, material };
  }, []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  const points = useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
  useFrame(({ clock, pointer, gl, size }, delta) => {
    if (!group.current || !points.current) return;
    const u = points.current.material.uniforms, step = Math.min(delta, 0.05);
    u.stage!.value = THREE.MathUtils.damp(u.stage!.value, stage, 2.6, step);
    u.size!.value = (Math.min(size.height, size.width * 1.2) / 21) * gl.getPixelRatio();
    // Written as the screen shows them: this material skips three's own colour conversion.
    (u.you!.value as THREE.Color).setStyle(mono ? "#ffffff" : "#8fd3ff", THREE.LinearSRGBColorSpace);
    (u.partner!.value as THREE.Color).setStyle(mono ? "#9a9a9a" : "#ff7f9f", THREE.LinearSRGBColorSpace);
    // A narrow place gets a smaller shape, so nothing is cut off at the sides.
    group.current.scale.setScalar(Math.min(1.25, (size.width / size.height) * 1.32));
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, Math.sin(clock.elapsedTime * 0.3) * 0.5 + pointer.x * 0.5, 3, step);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, 0.3 - pointer.y * 0.3, 3, step);
  });
  return <group ref={group}><points ref={points} geometry={geometry} material={material} frustumCulled={false} /></group>;
}

export default function StoryScene({ stage, visible, onReady }: { stage: number; visible: boolean; onReady: () => void }) {
  const { warm, onCreated } = useWarm(onReady);
  return (
    <Canvas aria-hidden="true" frameloop={visible && warm ? "always" : "never"} dpr={[1, 1.6]} camera={{ fov: 38, position: [0, 0, 7.4] }} gl={{ alpha: true, antialias: false, powerPreference: "low-power" }} onCreated={onCreated} style={{ touchAction: "pan-y" }}>
      <Dust stage={stage} />
    </Canvas>
  );
}
