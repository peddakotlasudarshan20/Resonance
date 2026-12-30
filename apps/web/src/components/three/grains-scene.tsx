"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { shapes } from "./shapes";
import { useWarm } from "./use-3d";

const VERTEX = /* glsl */ `
  attribute vec3 s0, s1, s2, s3, s4;
  attribute float seed, side;
  uniform float uAt, uTime, uSize, uBreath;
  uniform vec2 uPointer;
  varying float vSide, vGlow;
  vec3 shape(int i) { return i <= 0 ? s0 : i == 1 ? s1 : i == 2 ? s2 : i == 3 ? s3 : s4; }
  void main() {
    int from = int(floor(uAt));
    float t = fract(uAt);
    // Each chapter holds its shape for a while; the grains then leave one after another.
    t = smoothstep(0.0, 1.0, clamp((t - 0.3) * 2.6 - seed * 0.75, 0.0, 1.0));
    vec3 a = shape(from), b = shape(from + 1);
    vec3 p = mix(a, b, t);
    float loose = sin(t * 3.14159);
    p += loose * 0.55 * vec3(sin(seed * 91.0 + uTime * 0.7), cos(seed * 57.0 + uTime * 0.6), sin(seed * 33.0 - uTime * 0.5));
    // The scattered grains drift; a plate trembles very slightly, because it is sounding.
    float free = 1.0 - smoothstep(0.0, 0.9, uAt);
    p += free * 0.12 * vec3(sin(uTime * 0.35 + seed * 40.0), cos(uTime * 0.3 + seed * 70.0), sin(uTime * 0.25 + seed * 20.0));
    p.y += (1.0 - free) * 0.012 * sin(uTime * 9.0 + seed * 60.0) * uBreath;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vec2 away = view.xy - uPointer;
    view.xy += normalize(away + 1e-4) * exp(-dot(away, away) * 5.0) * 0.2;
    gl_Position = projectionMatrix * view;
    float near = clamp((view.z + 9.5) / 5.0, 0.0, 1.0);
    vGlow = (0.25 + 0.75 * near) * (0.55 + 0.45 * sin(seed * 200.0 + uTime * (0.4 + seed)));
    vSide = side;
    gl_PointSize = uSize * (0.55 + seed * seed * 1.5) / -view.z;
  }`;
const FRAGMENT = /* glsl */ `
  uniform vec3 uCan, uNeed;
  varying float vSide, vGlow;
  void main() {
    float r = length(gl_PointCoord * 2.0 - 1.0);
    if (r > 1.0) discard;
    float a = pow(1.0 - r, 1.7) * vGlow;
    gl_FragColor = vec4(mix(uCan, uNeed, vSide), a);
    #include <colorspace_fragment>
  }`;

function Grains({ count, progress, mono, shift }: { count: number; progress: RefObject<number>; mono: boolean; shift: boolean }) {
  const { size, camera } = useThree();
  const group = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const slow = useRef({ frames: 0, time: 0, level: 1 });
  const { geometry, material } = useMemo(() => {
    const made = shapes(count);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(made.at[0]!, 3));
    made.at.forEach((a, i) => geometry.setAttribute(`s${i}`, new THREE.BufferAttribute(a, 3)));
    geometry.setAttribute("seed", new THREE.BufferAttribute(made.seed, 1));
    geometry.setAttribute("side", new THREE.BufferAttribute(made.side, 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uAt: { value: 0 }, uTime: { value: 0 }, uSize: { value: 60 }, uBreath: { value: 1 }, uPointer: { value: new THREE.Vector2(9, 9) }, uCan: { value: new THREE.Color() }, uNeed: { value: new THREE.Color() } },
    });
    return { geometry, material };
  }, [count]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  /* Uniforms belong to the graphics card, not to React: they are meant to change every frame. */
  /* eslint-disable react-hooks/immutability */
  useEffect(() => { material.uniforms.uCan!.value.set(mono ? "#ffffff" : "#6f8dff"); material.uniforms.uNeed!.value.set(mono ? "#9a9a9a" : "#ff9b52"); }, [material, mono]);
  useEffect(() => {
    const move = (e: PointerEvent) => { pointer.current.tx = (e.clientX / innerWidth) * 2 - 1; pointer.current.ty = 1 - (e.clientY / innerHeight) * 2; };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  useEffect(() => { (camera as THREE.PerspectiveCamera).position.set(0, 0, size.width / size.height < 0.8 ? 9.2 : 6.6); camera.updateProjectionMatrix(); }, [camera, size]);
  useFrame(({ gl }, delta) => {
    const dt = Math.min(delta, 0.05), u = material.uniforms, p = pointer.current;
    p.x += (p.tx - p.x) * dt * 3; p.y += (p.ty - p.y) * dt * 3;
    u.uTime!.value += dt;
    // The page can jump; the grains catch up at their own pace.
    u.uAt!.value += (Math.min(3.999, progress.current) - u.uAt!.value) * Math.min(1, dt * 5);
    u.uSize!.value = size.height * gl.getPixelRatio() * 0.052;
    const at = u.uAt!.value as number, halfH = Math.tan((20 * Math.PI) / 180) * camera.position.z, halfW = (halfH * size.width) / size.height;
    const x = shift ? halfW * 0.4 : 0, y = shift ? 0 : halfH * 0.34;
    u.uPointer!.value.set(p.x * halfW, p.y * halfH);
    if (group.current) {
      group.current.position.set(x, y, 0);
      const turning = Math.max(0, at - 2.4);
      group.current.rotation.set(-p.y * 0.12, p.x * 0.22 + u.uTime!.value * 0.05 * Math.min(1, turning) + Math.sin(u.uTime!.value * 0.18) * 0.12, 0);
    }
    const s = slow.current;
    if (delta < 0.5) { s.frames++; s.time += delta; }
    if (s.frames >= 40) {
      // Under about 35 frames a second: fewer pixels first, then fewer grains.
      if (s.time / s.frames > 0.029 && s.level > 0.3) { s.level *= 0.7; gl.setPixelRatio(Math.max(0.8, gl.getPixelRatio() * 0.8)); geometry.setDrawRange(0, Math.floor(count * s.level)); }
      s.frames = s.time = 0;
    }
  });
  /* eslint-enable react-hooks/immutability */
  return <group ref={group}><points geometry={geometry} material={material} frustumCulled={false} /></group>;
}

export default function GrainsScene({ progress, visible, mono, onReady }: { progress: RefObject<number>; visible: boolean; mono: boolean; onReady: () => void }) {
  const { warm, onCreated } = useWarm(onReady);
  const wide = typeof window !== "undefined" && innerWidth >= 1024;
  return (
    <Canvas frameloop={visible && warm ? "always" : "never"} dpr={[1, 1.6]} camera={{ fov: 40, near: 0.1, far: 40, position: [0, 0, 6.6] }}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }} onCreated={onCreated} style={{ pointerEvents: "none" }} aria-hidden="true">
      <Grains count={wide ? 26000 : 11000} progress={progress} mono={mono} shift={wide} />
    </Canvas>
  );
}
