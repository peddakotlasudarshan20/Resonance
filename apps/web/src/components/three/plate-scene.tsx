"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Mode } from "@/lib/figure";

/**
 * Grains find the figure on the GPU: from its own resting place each grain walks down the slope of |f| to the
 * nearest still line (Newton's method). Nothing is uploaded when the plate retunes; only four numbers change.
 */
const VERTEX = /* glsl */ `
  attribute vec4 seed;
  uniform vec4 uFrom, uTo;       // n1, m1, n2, m2 (n2 = m2 = 0 means one mode)
  uniform float uT, uSettle, uTime, uSize, uPush;
  uniform vec2 uPointer;
  varying float vTone, vMix;
  const float PI = 3.14159265;

  vec3 wave(vec2 k, vec2 p) {    // value, d/dx, d/dy
    vec2 a = k * PI * p.x, b = k * PI * p.y;
    vec2 ca = cos(a), cb = cos(b), sa = sin(a), sb = sin(b);
    return vec3(ca.x * cb.y - ca.y * cb.x,
                PI * (-k.x * sa.x * cb.y + k.y * sa.y * cb.x),
                PI * (-k.y * ca.x * sb.y + k.x * ca.y * sb.x));
  }
  vec2 rest(vec4 modes, vec2 home) {
    vec2 p = home;
    vec2 dir = vec2(0.0);
    for (int i = 0; i < 7; i++) {
      vec3 w = wave(modes.xy, p);
      if (modes.z > 0.0) w += wave(modes.zw, p);
      dir = w.yz / (length(w.yz) + 1e-4);
      vec2 step = -w.x * w.yz / (dot(w.yz, w.yz) + 0.02);
      p += step * min(1.0, 0.11 / (length(step) + 1e-5));
    }
    p += dir * seed.z * 0.012;   // a line of sand has width
    return clamp(p, -0.985, 0.985);
  }
  void main() {
    vec2 home = seed.xy;
    vec2 p = rest(uTo, home);
    float hop = 0.0;
    if (uT < 1.0) {
      float t = smoothstep(0.0, 1.0, clamp(uT * 1.35 - seed.w * 0.35, 0.0, 1.0));
      vec2 q = rest(uFrom, home);
      float shake = sin(t * PI);
      p = mix(q, p, t) + shake * 0.05 * vec2(sin(seed.w * 91.0 + uTime * 31.0), cos(seed.w * 57.0 + uTime * 29.0));
      hop = shake * (0.03 + 0.16 * seed.w * seed.w);
    }
    p = mix(home, p, uSettle);
    vec2 away = p - uPointer;
    float push = uPush * exp(-dot(away, away) * 38.0);
    p += normalize(away + 1e-4) * push * 0.13;
    hop += push * 0.09 * seed.w;
    p = clamp(p, -0.99, 0.99);
    vTone = 0.72 + 0.5 * seed.w;
    vMix = smoothstep(-0.55, 0.55, p.x + (seed.w - 0.5) * 0.7);
    vec4 view = modelViewMatrix * vec4(p.x, 0.006 + hop, p.y, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = uSize * (0.75 + 0.6 * seed.w) / -view.z;
  }`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColour, uSecond;
  varying float vTone, vMix;
  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float r = dot(c, c);
    if (r > 1.0) discard;
    float light = 0.55 + 0.6 * max(0.0, dot(vec3(c.x, -c.y, sqrt(1.0 - r)), normalize(vec3(-0.45, 0.65, 0.6))));
    gl_FragColor = vec4(mix(uColour, uSecond, vMix) * light * vTone, 1.0);
    #include <colorspace_fragment>
  }`;

const pack = (modes: readonly Mode[]) => new THREE.Vector4(modes[0]!.n, modes[0]!.m, modes[1]?.n ?? 0, modes[1]?.m ?? 0);

function seeds(count: number): Float32Array {
  // A fixed generator, so every visit shows the same plate.
  let s = 20270101;
  const random = () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    out[i * 4] = random() * 1.96 - 0.98;
    out[i * 4 + 1] = random() * 1.96 - 0.98;
    out[i * 4 + 2] = (random() + random() + random() - 1.5) * 1.5;
    out[i * 4 + 3] = random();
  }
  return out;
}

type PlateProps = { modes: readonly Mode[]; settle: number; grains: number; brass: string; second?: string; position?: [number, number, number]; interactive: boolean };

export function Plate({ modes, settle, grains, brass, second = brass, position = [0, 0, 0], interactive }: PlateProps) {
  const { invalidate, size } = useThree();
  const target = useRef(settle);
  const push = useRef(0);
  const slow = useRef({ frames: 0, time: 0, level: 1 });

  const { geometry, material } = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const data = seeds(grains);
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(grains * 3), 3));
    geometry.setAttribute("seed", new THREE.BufferAttribute(data, 4));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uFrom: { value: pack(modes) }, uTo: { value: pack(modes) }, uT: { value: 0 }, uSettle: { value: 0 }, uTime: { value: 0 },
        uSize: { value: 10 }, uPush: { value: 0 }, uPointer: { value: new THREE.Vector2(9, 9) }, uColour: { value: new THREE.Color(brass) }, uSecond: { value: new THREE.Color(second) },
      },
    });
    return { geometry, material };
    // The plate is built once; later changes arrive through uniforms.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grains]);

  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useEffect(() => { material.uniforms.uColour!.value.set(brass); material.uniforms.uSecond!.value.set(second); invalidate(); }, [brass, second, material, invalidate]);

  /* Uniforms and the draw range are GPU state, not React state: they are meant to change every frame. */
  /* eslint-disable react-hooks/immutability */
  const tuned = JSON.stringify(modes);
  useEffect(() => {
    const u = material.uniforms;
    const next = pack(modes);
    if (!next.equals(u.uTo!.value)) {
      u.uFrom!.value.copy(u.uTo!.value);
      u.uTo!.value.copy(next);
      u.uT!.value = 0;
    }
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tuned, material, invalidate]);
  useEffect(() => { target.current = settle; invalidate(); }, [settle, invalidate]);

  useFrame(({ gl }, delta) => {
    const dt = Math.min(delta, 0.05);
    const u = material.uniforms;
    u.uSize!.value = (size.height * gl.getPixelRatio()) / 62;
    u.uT!.value = Math.min(1, u.uT!.value + dt / 1.9);
    u.uSettle!.value += (target.current - u.uSettle!.value) * Math.min(1, dt * 3.2);
    u.uPush!.value += (push.current - u.uPush!.value) * Math.min(1, dt * (push.current > 0 ? 9 : 2.4));
    u.uTime!.value += dt;
    const moving = u.uT!.value < 1 || Math.abs(target.current - u.uSettle!.value) > 0.002 || Math.abs(push.current - u.uPush!.value) > 0.004;
    if (!moving) return;
    invalidate();
    // Below about 30 frames a second, draw fewer grains, then fewer pixels.
    const s = slow.current;
    if (delta < 0.5) { s.frames++; s.time += delta; }
    if (s.frames >= 24) {
      if (s.time / s.frames > 0.034 && s.level > 0.3) {
        s.level *= 0.62;
        geometry.setDrawRange(0, Math.floor(grains * s.level));
        gl.setPixelRatio(Math.max(0.75, gl.getPixelRatio() * 0.8));
      }
      s.frames = s.time = 0;
    }
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <group position={position}>
      <mesh position={[0, -0.045, 0]}>
        <boxGeometry args={[2.08, 0.09, 2.08]} />
        <meshStandardMaterial color="#26324a" metalness={0.92} roughness={0.36} />
      </mesh>
      <mesh position={[0, -0.36, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 0.55, 40]} />
        <meshStandardMaterial color="#9aa6ba" metalness={0.95} roughness={0.25} />
      </mesh>
      <points geometry={geometry} material={material} />
      {interactive && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerMove={(e) => { const at = e.eventObject.parent!.worldToLocal(e.point.clone()); material.uniforms.uPointer!.value.set(at.x, at.z); push.current = 1; invalidate(); }}
          onPointerOut={() => { push.current = 0; invalidate(); }}
        >
          <planeGeometry args={[2.05, 2.05]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

export function Studio({ wide, reach = 1 }: { wide: boolean; reach?: number }) {
  const { gl, scene, camera, size, invalidate } = useThree();
  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl);
    const room = maker.fromScene(new RoomEnvironment(), 0.05);
    // Setting scene state is how three.js is configured; React never reads it back.
    // eslint-disable-next-line react-hooks/immutability
    scene.environment = room.texture;
    scene.environmentIntensity = 0.32;
    invalidate();
    return () => { room.dispose(); maker.dispose(); };
  }, [gl, scene, invalidate]);
  useEffect(() => {
    const fit = reach * Math.max(1, (wide ? 2 : 1.12) / (size.width / size.height));
    camera.position.set(wide ? 0 : -0.55 * fit, 2.35 * fit, 2.15 * fit);
    camera.lookAt(0, -0.08, 0);
    invalidate();
  }, [camera, size, wide, reach, invalidate]);
  return (
    <>
      <directionalLight position={[-3, 4, 1.5]} intensity={1.7} color="#dfe9ff" />
      <pointLight position={[1.9, 1.1, -1.7]} intensity={7} color="#e6b85c" />
    </>
  );
}

export type SceneProps = { modes: readonly Mode[]; settle?: number; twin?: boolean; grains: number; brass: string; visible: boolean; onReady: () => void };

export default function PlateScene({ modes, settle = 1, twin, grains, brass, visible, onReady }: SceneProps) {
  const pair = twin !== undefined;
  return (
    <Canvas
      frameloop={visible ? "demand" : "never"}
      dpr={[1, 1.75]}
      camera={{ fov: 38, near: 0.1, far: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      onCreated={onReady}
      style={{ touchAction: "pan-y" }}
      aria-hidden="true"
    >
      <Studio wide={pair} />
      <Plate modes={modes} settle={settle} grains={grains} brass={brass} interactive={!pair} position={pair ? [-1.15, 0, 0] : [0, 0, 0]} />
      {pair && <Plate modes={modes} settle={twin ? 1 : 0} grains={twin ? grains : 1} brass={brass} interactive={false} position={[1.15, 0, 0]} />}
    </Canvas>
  );
}
