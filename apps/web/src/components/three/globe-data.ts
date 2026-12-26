type Place = [lat: number, lon: number];

/** Invented pairs that show the kind of connection the platform is for. They are not members. */
export const ROUTES: [Place, Place][] = [
  [[17.4, 78.5], [-1.3, 36.8]],
  [[12.97, 77.6], [48.1, 11.6]],
  [[28.6, 77.2], [1.35, 103.8]],
  [[23.8, 90.4], [35.7, 139.7]],
  [[6.5, 3.4], [51.5, -0.1]],
  [[-23.5, -46.6], [38.7, -9.1]],
];

export function toSphere(lat: number, lon: number, r: number): [number, number, number] {
  const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180;
  return [r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b)];
}
