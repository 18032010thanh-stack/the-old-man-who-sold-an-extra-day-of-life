import React, {useLayoutEffect, useRef} from 'react';
import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  DataTexture,
  IcosahedronGeometry,
  InstancedMesh,
  LinearMipmapLinearFilter,
  Object3D,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three';

type V3 = [number, number, number];
type Place = 'square' | 'hospital' | 'courtyard';
type Surface = 'plaster' | 'paving' | 'timber';

const block = new BoxGeometry(1, 1, 1);
const facadeArch = new Shape();
facadeArch.moveTo(-0.5, 0);
facadeArch.lineTo(-0.5, 0.59);
facadeArch.absarc(0, 0.59, 0.5, Math.PI, 0, true);
facadeArch.lineTo(0.5, 0);
facadeArch.closePath();
const archGeometry = new ShapeGeometry(facadeArch, 16);

function noise(x: number, y: number) {
  const a = Math.sin(x * 137.1 + y * 49.73) * 43758.5453;
  return a - Math.floor(a);
}

function mottling(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = x - ix;
  const v = y - iy;
  const sx = u * u * (3 - 2 * u);
  const sy = v * v * (3 - 2 * v);
  const top = noise(ix, iy) * (1 - sx) + noise(ix + 1, iy) * sx;
  const bottom = noise(ix, iy + 1) * (1 - sx) + noise(ix + 1, iy + 1) * sx;
  return top * (1 - sy) + bottom * sy;
}

function grain(surface: Surface) {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const fine = noise(x + 19, y + 213);
      const broad = mottling(u * 8 + 13, v * 7 + 4);
      let shade = 219 + 23 * broad + 10 * fine;
      if (surface === 'paving') shade = 215 + 15 * broad + 18 * fine + 6 * mottling(u * 32, v * 29);
      if (surface === 'timber') shade = 214 + 29 * mottling(u * 32 + 0.9 * broad, v * 4) + 8 * fine;
      const index = (y * size + x) * 4;
      data[index] = shade;
      data[index + 1] = shade;
      data[index + 2] = shade;
      data[index + 3] = 255;
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const surfaces = {plaster: grain('plaster'), paving: grain('paving'), timber: grain('timber')};

function Box({at, size, color, tilt = 0, surface, shadow = false}: {
  at: V3;
  size: V3;
  color: string;
  tilt?: number;
  surface?: Surface;
  shadow?: boolean;
}) {
  return (
    <mesh geometry={block} position={at} scale={size} rotation-z={tilt} receiveShadow castShadow={shadow}>
      <meshStandardMaterial color={color} roughness={0.92} map={surface ? surfaces[surface] : undefined} />
    </mesh>
  );
}

function Arch({at, size, color}: {at: V3; size: [number, number]; color: string}) {
  return (
    <mesh geometry={archGeometry} position={at} scale={[...size, 1]}>
      <meshStandardMaterial color={color} roughness={0.92} />
    </mesh>
  );
}

const paving = ['#aca89a', '#b8b0a0', '#a9a69b', '#c2b6a0', '#b3a59b', '#a79c91'];
const PAVER_COLUMNS = 34;
const PAVER_ROWS = 35;

function Paving() {
  const stones = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = stones.current!;
    const stone = new Object3D();
    const tint = new Color();
    for (let row = 0; row < PAVER_ROWS; row++) {
      for (let col = 0; col < PAVER_COLUMNS; col++) {
        const index = row * PAVER_COLUMNS + col;
        stone.position.set((col - 16.5 + (row % 2) * 0.5) * 0.53, -0.033, 5.8 - row * 0.48);
        stone.scale.set(0.506, 0.063 + ((row + col) % 4) * 0.001, 0.456);
        stone.rotation.y = (index % 5 - 2) * 0.008;
        stone.updateMatrix();
        mesh.setMatrixAt(index, stone.matrix);
        mesh.setColorAt(index, tint.set(paving[(index * 7 + row * 3) % paving.length]));
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  return (
    <>
      <Box at={[0, -0.14, 0]} size={[27, 0.2, 24]} color="#8e8b80" />
      <instancedMesh ref={stones} args={[block, undefined, PAVER_COLUMNS * PAVER_ROWS]} receiveShadow>
        <meshStandardMaterial roughness={0.96} map={surfaces.paving} />
      </instancedMesh>
    </>
  );
}

function Window({at, warm = false}: {at: V3; warm?: boolean}) {
  return (
    <group position={at}>
      <Arch at={[0, -0.035, 0]} size={[1.12, 1.43]} color="#eee0bd" />
      <Arch at={[0, 0.012, 0.012]} size={[0.89, 1.24]} color="#344b53" />
      <Arch at={[0, 0.057, 0.024]} size={[0.76, 1.10]} color={warm ? '#b58454' : '#618e9e'} />
      <Arch at={[0.10, 0.17, 0.036]} size={[0.46, 0.85]} color={warm ? '#dba264' : '#82a9b2'} />
      <Box at={[0, 0.57, 0.04]} size={[0.803, 0.046, 0.05]} color="#475758" />
      <Box at={[0, 0.65, 0.04]} size={[0.046, 1.20, 0.05]} color="#475758" />
      <Box at={[0, -0.033, 0.07]} size={[1.16, 0.104, 0.2]} color="#e1c8a0" />
    </group>
  );
}

function Door({at, color}: {at: V3; color: string}) {
  return (
    <group position={at}>
      <Arch at={[0, 0, 0]} size={[1.68, 2.46]} color="#efdeb5" />
      <Arch at={[0, 0, 0.018]} size={[1.34, 2.12]} color="#513e37" />
      <Arch at={[0, 0, 0.028]} size={[1.20, 1.96]} color={color} />
      <Arch at={[0, 1.28, 0.042]} size={[0.91, 0.55]} color="#74929a" />
      {[0.34, 0.89].map((y) => <Box key={y} at={[0, y, 0.054]} size={[0.90, 0.32, 0.025]} color="#68736a" surface="timber" />)}
      <Box at={[-0.39, 1.15, 0.07]} size={[0.12, 0.048, 0.05]} color="#c8a267" />
      <Box at={[0, 0.04, 0.12]} size={[1.7, 0.085, 0.30]} color="#c4ad88" />
    </group>
  );
}

function House({at, width, color, roof, door, yaw = 0}: {
  at: V3;
  width: number;
  color: string;
  roof: string;
  door: string;
  yaw?: number;
}) {
  return (
    <group position={at} rotation-y={yaw}>
      <Box at={[0, 2.38, -0.67]} size={[width, 4.76, 1.36]} color={color} surface="plaster" shadow />
      <Box at={[0, 0.19, 0.02]} size={[width, 0.34, 0.075]} color="#b5a58c" surface="paving" />
      {[-1, 1].flatMap((side) => Array.from({length: 6}, (_, row) => (
        <Box key={side * (row + 1)} at={[side * (width / 2 - 0.14), 0.55 + row * 0.43, 0.025]}
          size={[row % 2 ? 0.22 : 0.36, 0.28, 0.065]} color="#bfaa8b" surface="paving" />
      )))}
      <Box at={[0, 2.87, 0.02]} size={[width + 0.06, 0.10, 0.13]} color="#d4bc95" />
      <Box at={[0, 4.72, 0.02]} size={[width + 0.16, 0.20, 0.20]} color="#ebd0a4" />
      <Box at={[0, 4.90, -0.58]} size={[width + 0.34, 0.24, 1.55]} color={roof} surface="paving" shadow />
      <Box at={[0, 5.03, -0.59]} size={[width + 0.14, 0.12, 1.37]} color={roof} surface="paving" />
      {Array.from({length: 8}, (_, i) => (
        <Box key={i} at={[(i - 3.5) * width / 8, 4.54, 0.035]} size={[0.17, 0.14, 0.16]} color="#bca382" />
      ))}
      <Box at={[width * 0.29, 5.27, -0.61]} size={[0.52, 0.73, 0.55]} color="#91634d" />
      <Box at={[width * 0.29, 5.65, -0.61]} size={[0.63, 0.15, 0.63]} color="#674b42" />
      <Window at={[-width * 0.24, 3.14, 0.02]} />
      <Window at={[width * 0.24, 3.14, 0.02]} warm />
      <Box at={[width * 0.24, 3.08, 0.14]} size={[0.91, 0.21, 0.22]} color="#865543" surface="timber" />
      <Foliage at={[width * 0.24, 3.18, 0.16]} size={0.32} />
      <Door at={[width * -0.23, 0, 0.02]} color={door} />
      <group position={[width * 0.23, 0.96, 0.07]}>
        <Box at={[0, 0.59, 0]} size={[1.60, 1.27, 0.09]} color="#ebd7b1" />
        <Box at={[0, 0.59, 0.056]} size={[1.41, 1.07, 0.04]} color="#44636a" />
        <Box at={[0.26, 0.69, 0.085]} size={[0.46, 0.74, 0.02]} color="#6d939b" tilt={-0.16} />
        <Box at={[0, 0.59, 0.11]} size={[0.048, 1.10, 0.05]} color="#5a5141" />
        <Box at={[0, 0.04, 0.12]} size={[1.69, 0.105, 0.28]} color="#dbc499" />
      </group>
    </group>
  );
}

function Awning({at, dark = '#60897b'}: {at: V3; dark?: string}) {
  return (
    <group position={at}>
      {Array.from({length: 9}, (_, i) => {
        const x = (i - 4) * 0.23;
        const color = i % 2 ? '#e8d8aa' : dark;
        return (
          <group key={i} position-x={x}>
            <mesh geometry={block} position={[0, 0.10, 0.33]} scale={[0.23, 0.065, 0.79]} rotation-x={0.21} castShadow>
              <meshStandardMaterial color={color} roughness={1} />
            </mesh>
            <Box at={[0, -0.02, 0.73]} size={[0.23, 0.21, 0.075]} color={color} />
          </group>
        );
      })}
      {[-0.94, 0.94].map((x) => (
        <Box key={x} at={[x, -0.18, 0.32]} size={[0.06, 0.06, 0.76]} color="#58463b" />
      ))}
    </group>
  );
}

function Lamp({at}: {at: V3}) {
  return (
    <group position={at}>
      <Box at={[0, 0.10, 0]} size={[0.30, 0.20, 0.30]} color="#464b45" />
      <Box at={[0, 1.30, 0]} size={[0.095, 2.60, 0.095]} color="#45514e" />
      <Box at={[0, 2.55, 0]} size={[0.27, 0.095, 0.27]} color="#4c5751" />
      <mesh geometry={block} position={[0, 2.75, 0]} scale={[0.22, 0.35, 0.22]}>
        <meshStandardMaterial color="#ffcf80" emissive="#d8a35c" emissiveIntensity={0.4} roughness={0.65} />
      </mesh>
      <Box at={[0, 2.96, 0]} size={[0.32, 0.10, 0.32]} color="#47534b" />
      <Box at={[0, 3.04, 0]} size={[0.20, 0.07, 0.20]} color="#47534b" />
    </group>
  );
}

const canopy: [number, number, number, number, string][] = [
  [0, 2.83, 0, 0.79, '#608650'],
  [-0.48, 2.50, 0.09, 0.61, '#6f9858'],
  [0.51, 2.48, -0.07, 0.64, '#507c4d'],
  [-0.20, 3.13, -0.21, 0.57, '#7c9c52'],
  [0.36, 3.06, 0.33, 0.52, '#769756'],
  [-0.03, 2.42, 0.44, 0.51, '#658b51'],
];

const foliage: [V3, V3, string][] = [
  [[-0.57, 0.31, 0.03], [0.49, 0.29, 0.47], '#65824d'],
  [[-0.23, 0.45, -0.14], [0.54, 0.38, 0.41], '#73954e'],
  [[0.45, 0.35, -0.12], [0.53, 0.29, 0.43], '#60814a'],
  [[0.38, 0.30, 0.24], [0.49, 0.30, 0.43], '#78964f'],
  [[0.03, 0.36, 0.18], [0.51, 0.39, 0.42], '#698b54'],
];
const leaves = new IcosahedronGeometry(1, 1);

function Foliage({at, size = 1}: {at: V3; size?: number}) {
  return (
    <group position={at} scale={size}>
      {foliage.map(([position, scale, color]) => (
        <mesh key={color} geometry={leaves} position={position} scale={scale} receiveShadow>
          <meshStandardMaterial color={color} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Tree({at, scale = 1}: {at: V3; scale?: number}) {
  return (
    <group position={at} scale={scale}>
      <mesh position={[0, 1.12, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.11, 0.19, 2.24, 8]} />
        <meshStandardMaterial color="#765840" roughness={1} />
      </mesh>
      {canopy.map(([x, y, z, radius, color]) => (
        <mesh key={color} geometry={leaves} position={[x, y, z]} scale={[radius, radius * 1.12, radius]} castShadow receiveShadow>
          <meshStandardMaterial color={color} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Bench({at}: {at: V3}) {
  return (
    <group position={at}>
      {[-0.73, 0.73].map((x) => (
        <group key={x} position-x={x}>
          <Box at={[0, 0.22, 0.02]} size={[0.085, 0.44, 0.47]} color="#534d3f" />
          <Box at={[0, 0.57, -0.19]} size={[0.065, 0.67, 0.065]} color="#534d3f" />
        </group>
      ))}
      {[-0.12, 0.04, 0.20].map((z) => (
        <Box key={z} at={[0, 0.45, z]} size={[1.85, 0.085, 0.15]} color="#996541" surface="timber" />
      ))}
      {[0.60, 0.76, 0.92].map((y) => (
        <Box key={y} at={[0, y, -0.20]} size={[1.85, 0.13, 0.065]} color="#a7744b" surface="timber" />
      ))}
    </group>
  );
}

const pennant = new Shape();
pennant.moveTo(-0.12, 0);
pennant.lineTo(0.12, 0);
pennant.lineTo(0.025, -0.37);
pennant.closePath();
const pennantGeometry = new ShapeGeometry(pennant);
const pennantColors = ['#c67e5b', '#e5bc73', '#77998d', '#b88570', '#c7b995'];

function Bunting({y, z}: {y: number; z: number}) {
  return (
    <group position={[0, y, z]}>
      {Array.from({length: 15}, (_, i) => {
        const x = (i - 7) * 0.45;
        const arc = x * x * 0.054;
        return (
          <group key={i} position={[x, arc, 0]} rotation-z={x * 0.106}>
            <Box at={[0, 0.01, 0]} size={[0.455 + Math.abs(x) * 0.015, 0.019, 0.019]} color="#86715b" />
            <mesh geometry={pennantGeometry} position={[0, -0.002, 0.013]} rotation-y={(i % 3 - 1) * 0.19}>
              <meshStandardMaterial color={pennantColors[i % pennantColors.length]} roughness={1} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

const produce = [
  ['#ae623f', '#c9854c'], ['#aa914e', '#c99751'], ['#79904b', '#8e9e51'],
];

function MarketStall({at, yaw, canvas}: {at: V3; yaw: number; canvas: string}) {
  return (
    <group position={at} rotation-y={yaw}>
      <Box at={[0, 0.46, -0.02]} size={[1.76, 0.78, 0.77]} color="#77533e" surface="timber" shadow />
      <Box at={[0, 0.87, -0.03]} size={[1.93, 0.15, 0.87]} color="#b57f55" surface="timber" shadow />
      {[-0.82, 0.82].map((x) => (
        <Box key={x} at={[x, 1.24, -0.23]} size={[0.10, 2.48, 0.10]} color="#77523c" surface="timber" />
      ))}
      {[0.15, 0.38, 0.61].map((height) => (
        <Box key={height} at={[0, height, 0.37]} size={[1.69, 0.195, 0.06]} color="#926847" surface="timber" />
      ))}
      <Awning at={[0, 2.36, -0.42]} dark={canvas} />
      {produce.map(([dark, light], lane) => {
        const x = (lane - 1) * 0.55;
        return (
          <group key={dark} position={[x, 0.95, 0.02]}>
            <Box at={[0, 0.045, 0]} size={[0.46, 0.09, 0.59]} color="#805f42" surface="timber" />
            {[-0.27, 0.27].map((z) => (
              <Box key={z} at={[0, 0.13, z]} size={[0.47, 0.09, 0.06]} color="#bd9664" surface="timber" />
            ))}
            {Array.from({length: 6}, (_, i) => (
              <mesh key={i} geometry={leaves} position={[(i % 2 - 0.5) * 0.16, 0.15, (Math.floor(i / 2) - 1) * 0.15]}
                scale={[0.085, 0.073, 0.089]} rotation-y={i * 0.66} receiveShadow>
                <meshStandardMaterial color={i % 2 ? dark : light} roughness={0.89} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

function Square() {
  return (
    <>
      <Paving />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box at={[side * 5.2, 0.055, -5.21]} size={[7.5, 0.14, 1.05]} color="#b8ac91" surface="paving" />
          <Box at={[side * 5.2, 0.027, -4.65]} size={[7.5, 0.09, 0.14]} color="#ddc9a9" surface="paving" />
          <Box at={[side * 1.46, 0.006, -7.7]} size={[0.09, 0.026, 4.8]} color="#8a8373" surface="paving" />
        </group>
      ))}
      <House at={[0.4, 0.03, -10.62]} width={3.4} color="#b7ac90" roof="#67656a" door="#687975" yaw={-0.09} />
      <House at={[-6.62, 0.10, -4.6]} width={4.0} color="#a8735e" roof="#76574c" door="#748679" yaw={0.36} />
      <House at={[-3.44, 0.10, -6.41]} width={4.16} color="#cfa678" roof="#795a51" door="#80725e" yaw={0.07} />
      <House at={[3.19, 0.10, -6.28]} width={4.05} color="#a2ac8d" roof="#805d51" door="#647e72" yaw={-0.13} />
      <House at={[6.64, 0.10, -4.77]} width={4.03} color="#ad8080" roof="#70585a" door="#797669" yaw={-0.34} />
      <Awning at={[-2.54, 2.49, -6.38]} />
      <Awning at={[4.06, 2.45, -6.36]} dark="#ad755a" />
      <Bunting y={3.03} z={-5.0} />
      <Bunting y={3.8} z={-8.1} />
      <MarketStall at={[-3.06, 0, -2.55]} yaw={0.51} canvas="#9b645a" />
      <MarketStall at={[3.26, 0, -3.18]} yaw={-0.57} canvas="#6b8e80" />
      <Lamp at={[-2.16, 0, -4.06]} />
      <Lamp at={[2.15, 0, -4.58]} />
      <Tree at={[-5.2, 0, -2.6]} scale={0.96} />
      <Tree at={[5.1, 0, -3.1]} scale={1.03} />
    </>
  );
}

const gardenArch = new Shape();
gardenArch.moveTo(-1.51, 0);
gardenArch.lineTo(-1.51, 1.20);
gardenArch.absarc(0, 1.20, 1.51, Math.PI, 0, true);
gardenArch.lineTo(1.51, 0);
gardenArch.lineTo(1.13, 0);
gardenArch.lineTo(1.13, 1.18);
gardenArch.absarc(0, 1.18, 1.13, 0, Math.PI, false);
gardenArch.lineTo(-1.13, 0);
gardenArch.closePath();
const gardenArchGeometry = new ShapeGeometry(gardenArch, 24);

function Fountain({at}: {at: V3}) {
  return (
    <group position={at}>
      <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.77, 0.90, 0.22, 16]} />
        <meshStandardMaterial color="#a58e75" roughness={0.97} />
      </mesh>
      <mesh position={[0, 0.24, 0]} receiveShadow>
        <cylinderGeometry args={[0.68, 0.55, 0.22, 24, 1, true]} />
        <meshStandardMaterial color="#e0c6a3" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.275, 0]}>
        <cylinderGeometry args={[0.644, 0.605, 0.02, 24]} />
        <meshStandardMaterial color="#78aaae" roughness={0.43} />
      </mesh>
      <mesh position={[0, 0.351, 0]} rotation-x={-Math.PI / 2}>
        <torusGeometry args={[0.68, 0.038, 5, 30]} />
        <meshStandardMaterial color="#ead3aa" roughness={0.91} />
      </mesh>
      <mesh position={[0, 0.49, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.17, 0.47, 13]} />
        <meshStandardMaterial color="#bea889" roughness={0.89} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.27, 0.105, 0.12, 18]} />
        <meshStandardMaterial color="#d6bf94" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.79, 0]}>
        <cylinderGeometry args={[0.06, 0.095, 0.09, 10]} />
        <meshStandardMaterial color="#a58758" roughness={0.84} />
      </mesh>
    </group>
  );
}

function Courtyard() {
  return (
    <>
      <Paving />
      <group position={[0, 0.01, -5.94]}>
        {[-1, 1].map((side) => (
          <group key={side}>
            <Box at={[side * 4.12, 0.95, -0.09]} size={[5.96, 1.90, 0.48]} color="#c3a98a" surface="plaster" shadow />
            <Box at={[side * 4.11, 1.94, -0.09]} size={[6, 0.15, 0.60]} color="#a57d65" surface="paving" />
            <Box at={[side * 1.50, 0.16, 0.18]} size={[0.68, 0.30, 0.32]} color="#c2a78a" surface="paving" />
          </group>
        ))}
        <mesh geometry={gardenArchGeometry} position={[0, 0, 0.17]} receiveShadow>
          <meshStandardMaterial color="#e4cbaa" roughness={1} map={surfaces.paving} />
        </mesh>
        <Box at={[0, 2.48, 0.203]} size={[0.23, 0.43, 0.08]} color="#ebd2ad" tilt={-0.038} />
        <Foliage at={[-1.62, 1.96, 0.10]} size={0.99} />
        <Foliage at={[1.43, 1.99, 0.10]} size={0.84} />
      </group>
      <Tree at={[-2.28, 0, -8.9]} scale={1.27} />
      <Tree at={[2.14, 0, -9.2]} scale={1.27} />
      <Box at={[0.05, 0.020, -3.31]} size={[2.65, 0.027, 5.03]} color="#dfcba4" surface="paving" />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box at={[side * 3.52, 0.08, -2.92]} size={[3.64, 0.18, 4.14]} color="#c6ae88" surface="paving" />
          <Box at={[side * 3.52, 0.167, -2.92]} size={[3.40, 0.035, 3.91]} color="#8b9e5d" surface="paving" />
          <Foliage at={[side * 2.16, 0.185, -4.14]} size={0.82} />
          <Foliage at={[side * 2.36, 0.185, -3.9]} size={0.69} />
          <Foliage at={[side * 2.28, 0.185, -1.41]} size={0.61} />
          <Tree at={[side * 3.50, 0.18, -3.54]} scale={side === 1 ? 1.15 : 1.02} />
        </group>
      ))}
      <Bench at={[-2.80, 0.19, -2.08]} />
      <Bench at={[2.83, 0.19, -2.40]} />
      <Fountain at={[0.64, 0.07, -4.37]} />
    </>
  );
}

const ivTube = new TubeGeometry(new CatmullRomCurve3([
  new Vector3(-0.16, 1.76, 0.046), new Vector3(-0.18, 1.47, 0.047),
  new Vector3(-0.29, 1.08, 0.11), new Vector3(-0.56, 0.84, 0.24),
]), 14, 0.011, 5);

function PrivacyCurtain() {
  return (
    <group position={[2.58, 0, -3.18]}>
      <Box at={[0, 2.79, 0]} size={[1.87, 0.045, 0.062]} color="#828e80" />
      {Array.from({length: 12}, (_, i) => {
        const x = (i - 5.5) * 0.139;
        const y = 1.52 + Math.sin(i * 0.42) * 0.036;
        return (
          <group key={i} position={[x, y, Math.sin(i * 1.64) * 0.040]} rotation-y={(i % 2 ? 1 : -1) * 0.36}>
            <Box at={[0, 0, 0]} size={[0.165, 2.30, 0.035]} color={i % 2 ? '#9cae9d' : '#bcc3aa'} surface="plaster" />
            <Box at={[0, -1.12, 0.002]} size={[0.17, 0.084, 0.044]} color="#7f9b91" />
            <Box at={[0, 1.205, 0]} size={[0.042, 0.129, 0.045]} color="#899889" />
          </group>
        );
      })}
    </group>
  );
}

function Hospital() {
  return (
    <>
      <Box at={[0, -0.10, 0.75]} size={[15, 0.20, 13]} color="#c8c7b8" surface="paving" />
      {Array.from({length: 13}, (_, i) => (
        <Box key={i} at={[(i - 6) * 0.81, 0.001, 0.75]} size={[0.009, 0.003, 13]} color="#a9aea4" />
      ))}
      {Array.from({length: 13}, (_, i) => (
        <Box key={i} at={[0, 0.001, 5.5 - i * 0.81]} size={[15, 0.003, 0.009]} color="#a9aea4" />
      ))}
      <Box at={[0, 2.29, -3.80]} size={[13, 4.62, 0.19]} color="#e3d9bd" surface="plaster" />
      <Box at={[0, 0.62, -3.685]} size={[13, 1.24, 0.06]} color="#83a097" surface="plaster" />
      <Box at={[0, 1.26, -3.63]} size={[13, 0.10, 0.07]} color="#a8bbae" />
      <Box at={[0, 0.085, -3.63]} size={[13, 0.17, 0.095]} color="#637771" />
      <Box at={[-4.53, 2.29, -0.25]} size={[0.13, 4.62, 6.94]} color="#d3d3b7" surface="plaster" />
      <Box at={[-4.44, 0.62, -0.25]} size={[0.06, 1.24, 6.94]} color="#78978e" surface="plaster" />
      <Box at={[-4.41, 1.26, -0.25]} size={[0.06, 0.10, 6.94]} color="#a8bbae" />
      <group position={[-1.47, 2.55, -3.59]}>
        <Box at={[0, 0, 0]} size={[2.34, 1.68, 0.145]} color="#eee8d1" />
        <Box at={[0, 0, 0.08]} size={[2.15, 1.47, 0.062]} color="#597878" />
        <mesh geometry={block} position={[0, 0, 0.12]} scale={[2.06, 1.38, 0.03]}>
          <meshStandardMaterial color="#a4c9cf" emissive="#82b3c2" emissiveIntensity={0.22} roughness={0.46} />
        </mesh>
        <Box at={[-0.54, -0.12, 0.144]} size={[0.92, 0.17, 0.01]} color="#b7d4d1" tilt={0.54} />
        <Box at={[0.46, -0.12, 0.145]} size={[0.9, 0.062, 0.01]} color="#c2d9d6" tilt={0.54} />
        <Box at={[0, 0, 0.16]} size={[0.064, 1.42, 0.04]} color="#e9e2cb" />
        <Box at={[0, 0, 0.16]} size={[2.10, 0.061, 0.04]} color="#e9e2cb" />
        <Box at={[0, -0.79, 0.16]} size={[2.44, 0.11, 0.30]} color="#e8e0c7" />
      </group>
      <group position={[0.68, 2.54, -3.53]}>
        <Box at={[0, 0, 0]} size={[0.58, 0.58, 0.10]} color="#f6efdc" />
        <Box at={[0, 0, 0.065]} size={[0.35, 0.113, 0.035]} color="#9a5147" />
        <Box at={[0, 0, 0.065]} size={[0.113, 0.35, 0.035]} color="#9a5147" />
      </group>
      <PrivacyCurtain />
      <group position={[0.85, 0, -0.65]}>
        {[-0.93, 0.93].map((x) => (
          <group key={x} position-x={x}>
            <Box at={[0, 0.24, 0]} size={[0.09, 0.45, 0.87]} color="#6a8179" />
            {[-0.35, 0.35].map((z) => (
              <mesh key={z} position={[0, 0.09, z]} rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.08, 0.08, 0.08, 12]} />
                <meshStandardMaterial color="#485652" roughness={1} />
              </mesh>
            ))}
          </group>
        ))}
        <Box at={[0, 0.42, 0]} size={[2.38, 0.10, 0.99]} color="#67817b" shadow />
        <Box at={[0, 0.555, 0]} size={[2.25, 0.18, 0.91]} color="#e7e4d3" shadow />
        <Box at={[-0.37, 0.655, 0]} size={[1.45, 0.052, 0.92]} color="#89a89e" surface="plaster" />
        <Box at={[-0.38, 0.542, 0.466]} size={[1.44, 0.22, 0.045]} color="#769a91" surface="plaster" />
        <Box at={[-0.38, 0.449, 0.489]} size={[1.44, 0.028, 0.022]} color="#c3c8ad" />
        <Box at={[0.30, 0.682, 0]} size={[0.15, 0.055, 0.92]} color="#afc0a9" />
        <Box at={[0.81, 0.688, -0.10]} size={[0.60, 0.105, 0.65]} color="#f4ecda" />
        <Box at={[1.16, 0.65, 0]} size={[0.08, 0.58, 1.04]} color="#75948a" />
        <Box at={[1.16, 0.91, 0]} size={[0.11, 0.079, 1.08]} color="#92ac9e" />
        <Box at={[-1.14, 0.57, 0]} size={[0.09, 0.36, 0.98]} color="#819c91" />
        <Box at={[-1.14, 0.77, 0]} size={[0.115, 0.062, 1.02]} color="#abc4b3" />
        <Box at={[-0.42, 0.80, -0.49]} size={[1.11, 0.043, 0.047]} color="#b8c7b8" />
        {[-0.91, 0.07].map((x) => (
          <Box key={x} at={[x, 0.64, -0.49]} size={[0.040, 0.32, 0.045]} color="#a4b8ac" />
        ))}
      </group>
      <group position={[2.40, 0, -1.69]}>
        <Box at={[0, 0.42, 0]} size={[0.68, 0.82, 0.55]} color="#7c9c91" />
        <Box at={[0, 0.80, 0]} size={[0.77, 0.08, 0.62]} color="#c7cdba" />
        <Box at={[0, 0.59, 0.285]} size={[0.59, 0.28, 0.05]} color="#a9bcae" />
        <Box at={[0, 0.60, 0.32]} size={[0.15, 0.033, 0.05]} color="#506a61" />
        <Box at={[0, 1.07, 0]} size={[0.56, 0.47, 0.29]} color="#60746a" />
        <Box at={[0, 1.09, 0.16]} size={[0.44, 0.31, 0.035]} color="#354e47" />
        {[[-0.13, 1.05, 0.12, 0], [-0.045, 1.10, 0.10, 0.98], [0.006, 1.11, 0.087, -1.18], [0.104, 1.05, 0.14, 0]].map(([x, y, w, tilt]) => (
          <Box key={x} at={[x, y, 0.183]} size={[w, 0.022, 0.015]} color="#b6d4a6" tilt={tilt} />
        ))}
      </group>
      <group position={[1.88, 0, -1.33]}>
        <Box at={[0, 0.09, 0]} size={[0.45, 0.07, 0.11]} color="#62746d" />
        <Box at={[0, 0.09, 0]} size={[0.11, 0.07, 0.45]} color="#62746d" />
        <Box at={[0, 1.12, 0]} size={[0.038, 2.16, 0.038]} color="#879a8e" />
        <Box at={[0, 2.16, 0]} size={[0.37, 0.035, 0.035]} color="#879a8e" />
        <Box at={[-0.16, 1.95, 0]} size={[0.19, 0.28, 0.071]} color="#e0e6ce" />
        <Box at={[-0.16, 1.93, 0.042]} size={[0.16, 0.103, 0.024]} color="#b1cbb8" />
        <Box at={[-0.16, 1.801, 0]} size={[0.039, 0.059, 0.057]} color="#abc1b5" />
        <mesh geometry={ivTube}>
          <meshStandardMaterial color="#95b5b0" roughness={0.54} />
        </mesh>
      </group>
    </>
  );
}

export const Sets = React.memo(function Sets({place}: {place: Place}) {
  if (place === 'hospital') return <Hospital />;
  if (place === 'courtyard') return <Courtyard />;
  return <Square />;
});
