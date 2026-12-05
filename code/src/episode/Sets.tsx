import React, {useLayoutEffect, useRef} from 'react';
import {
  BoxGeometry,
  Color,
  InstancedMesh,
  Object3D,
  Shape,
  ShapeGeometry,
} from 'three';

type V3 = [number, number, number];
type Place = 'square' | 'hospital' | 'courtyard';

const block = new BoxGeometry(1, 1, 1);
const facadeArch = new Shape();
facadeArch.moveTo(-0.5, 0);
facadeArch.lineTo(-0.5, 0.59);
facadeArch.absarc(0, 0.59, 0.5, Math.PI, 0, true);
facadeArch.lineTo(0.5, 0);
facadeArch.closePath();
const archGeometry = new ShapeGeometry(facadeArch, 16);

function Box({at, size, color, tilt = 0}: {
  at: V3;
  size: V3;
  color: string;
  tilt?: number;
}) {
  return (
    <mesh geometry={block} position={at} scale={size} rotation-z={tilt} receiveShadow>
      <meshStandardMaterial color={color} roughness={0.92} />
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
const tileCount = 34 * 24;

function Paving() {
  const stones = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = stones.current!;
    const stone = new Object3D();
    const tint = new Color();
    for (let row = 0; row < 24; row++) {
      for (let col = 0; col < 34; col++) {
        const index = row * 34 + col;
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
      <instancedMesh ref={stones} args={[block, undefined, tileCount]} receiveShadow>
        <meshStandardMaterial roughness={0.96} />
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
      {[0.34, 0.89].map((y) => <Box key={y} at={[0, y, 0.054]} size={[0.90, 0.32, 0.025]} color="#59655c" />)}
      <Box at={[-0.39, 1.15, 0.07]} size={[0.12, 0.048, 0.05]} color="#c8a267" />
      <Box at={[0, 0.04, 0.12]} size={[1.7, 0.085, 0.30]} color="#c4ad88" />
    </group>
  );
}

function House({at, width, color, roof, door}: {
  at: V3;
  width: number;
  color: string;
  roof: string;
  door: string;
}) {
  return (
    <group position={at}>
      <Box at={[0, 2.38, -0.49]} size={[width, 4.76, 1.0]} color={color} />
      <Box at={[0, 0.19, 0.02]} size={[width, 0.34, 0.075]} color="#b5a58c" />
      <Box at={[0, 2.87, 0.02]} size={[width + 0.06, 0.10, 0.13]} color="#d4bc95" />
      <Box at={[0, 4.72, 0.02]} size={[width + 0.16, 0.20, 0.20]} color="#ebd0a4" />
      <Box at={[0, 4.90, -0.42]} size={[width + 0.34, 0.24, 1.22]} color={roof} />
      <Box at={[0, 5.03, -0.42]} size={[width + 0.14, 0.12, 1.02]} color={roof} />
      <Box at={[width * 0.29, 5.27, -0.61]} size={[0.52, 0.73, 0.55]} color="#91634d" />
      <Box at={[width * 0.29, 5.65, -0.61]} size={[0.63, 0.15, 0.63]} color="#674b42" />
      <Window at={[-width * 0.24, 3.14, 0.02]} />
      <Window at={[width * 0.24, 3.14, 0.02]} warm />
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

function Awning({at}: {at: V3}) {
  return (
    <group position={at}>
      {Array.from({length: 9}, (_, i) => {
        const x = (i - 4) * 0.23;
        const color = i % 2 ? '#e8d8aa' : '#60897b';
        return (
          <group key={i} position-x={x}>
            <mesh geometry={block} position={[0, 0.10, 0.33]} scale={[0.23, 0.065, 0.79]} rotation-x={0.21}>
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

function Tree({at, scale = 1}: {at: V3; scale?: number}) {
  return (
    <group position={at} scale={scale}>
      <mesh position={[0, 1.12, 0]}>
        <cylinderGeometry args={[0.11, 0.19, 2.24, 8]} />
        <meshStandardMaterial color="#765840" roughness={1} />
      </mesh>
      {canopy.map(([x, y, z, radius, color]) => (
        <mesh key={color} position={[x, y, z]} scale={[1, 1.12, 1]}>
          <icosahedronGeometry args={[radius, 1]} />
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
        <Box key={z} at={[0, 0.45, z]} size={[1.85, 0.085, 0.15]} color="#996541" />
      ))}
      {[0.60, 0.76, 0.92].map((y) => (
        <Box key={y} at={[0, y, -0.20]} size={[1.85, 0.13, 0.065]} color="#a7744b" />
      ))}
    </group>
  );
}

function Square({courtyard}: {courtyard: boolean}) {
  return (
    <>
      <Paving />
      <Box at={[0, 0.055, -4.7]} size={[22, 0.14, 1.05]} color="#c3b292" />
      <Box at={[0, 0.028, -4.12]} size={[22, 0.095, 0.12]} color="#e4ceb0" />
      <House at={[-6.45, 0.10, -5.8]} width={4.1} color="#aa7660" roof="#754f49" door="#748679" />
      <House at={[-2.20, 0.10, -5.7]} width={4.27} color="#d3a573" roof="#79564f" door="#7b7261" />
      <House at={[2.0, 0.10, -6.01]} width={4.05} color="#bfc4a0" roof="#815b4b" door="#778b79" />
      <House at={[6.12, 0.10, -5.80]} width={4.07} color="#b2846d" roof="#704c45" door="#797661" />
      <Awning at={[-1.22, 2.52, -5.65]} />
      <Awning at={[6.99, 2.52, -5.75]} />
      <Lamp at={[-3.17, 0, -2.32]} />
      <Lamp at={[3.04, 0, -3.57]} />
      {courtyard ? (
        <>
          <Box at={[-4.26, 0.09, -2.60]} size={[3.12, 0.2, 2.62]} color="#819555" />
          <Box at={[4.19, 0.09, -2.36]} size={[3.0, 0.2, 2.62]} color="#819555" />
          <Tree at={[-3.55, 0.17, -2.6]} />
          <Tree at={[3.56, 0.17, -2.65]} scale={1.14} />
          <Bench at={[-2.76, 0, -1.54]} />
          <Bench at={[2.86, 0, -1.91]} />
        </>
      ) : (
        <>
          <Tree at={[-5.43, 0, -4.34]} scale={1.13} />
          <Tree at={[5.44, 0, -4.46]} />
          <Bench at={[3.97, 0, -3.35]} />
        </>
      )}
    </>
  );
}

function Hospital() {
  return (
    <>
      <Box at={[0, -0.10, 0.75]} size={[15, 0.20, 13]} color="#babbb1" />
      {Array.from({length: 13}, (_, i) => (
        <Box key={i} at={[(i - 6) * 0.81, 0.001, 0.75]} size={[0.009, 0.003, 13]} color="#a9aea4" />
      ))}
      {Array.from({length: 13}, (_, i) => (
        <Box key={i} at={[0, 0.001, 5.5 - i * 0.81]} size={[15, 0.003, 0.009]} color="#a9aea4" />
      ))}
      <Box at={[0, 2.29, -3.80]} size={[13, 4.62, 0.19]} color="#e3d9bd" />
      <Box at={[0, 0.62, -3.685]} size={[13, 1.24, 0.06]} color="#83a097" />
      <Box at={[0, 1.26, -3.63]} size={[13, 0.10, 0.07]} color="#a8bbae" />
      <Box at={[0, 0.085, -3.63]} size={[13, 0.17, 0.095]} color="#637771" />
      <Box at={[-4.53, 2.29, -0.25]} size={[0.13, 4.62, 6.94]} color="#d3d3b7" />
      <Box at={[-4.44, 0.62, -0.25]} size={[0.06, 1.24, 6.94]} color="#78978e" />
      <Box at={[-4.41, 1.26, -0.25]} size={[0.06, 0.10, 6.94]} color="#a8bbae" />
      <group position={[-1.47, 2.55, -3.59]}>
        <Box at={[0, 0, 0]} size={[2.34, 1.68, 0.145]} color="#eee8d1" />
        <Box at={[0, 0, 0.08]} size={[2.15, 1.47, 0.062]} color="#597878" />
        <Box at={[0, 0, 0.12]} size={[2.06, 1.38, 0.03]} color="#8eb9c1" />
        <Box at={[-0.30, -0.13, 0.144]} size={[1.14, 0.07, 0.01]} color="#adcbd0" tilt={0.54} />
        <Box at={[-0.05, -0.22, 0.145]} size={[1.14, 0.034, 0.01]} color="#adcbd0" tilt={0.54} />
        <Box at={[0, 0, 0.16]} size={[0.064, 1.42, 0.04]} color="#e9e2cb" />
        <Box at={[0, 0, 0.16]} size={[2.10, 0.061, 0.04]} color="#e9e2cb" />
        <Box at={[0, -0.79, 0.16]} size={[2.44, 0.11, 0.30]} color="#e8e0c7" />
      </group>
      <group position={[2.55, 2.77, -3.55]}>
        <Box at={[0, 0, 0]} size={[0.58, 0.58, 0.10]} color="#f6efdc" />
        <Box at={[0, 0, 0.065]} size={[0.35, 0.113, 0.035]} color="#9a5147" />
        <Box at={[0, 0, 0.065]} size={[0.113, 0.35, 0.035]} color="#9a5147" />
      </group>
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
        <Box at={[0, 0.42, 0]} size={[2.38, 0.10, 0.99]} color="#67817b" />
        <Box at={[0, 0.555, 0]} size={[2.25, 0.18, 0.91]} color="#e7e4d3" />
        <Box at={[-0.37, 0.655, 0]} size={[1.45, 0.052, 0.92]} color="#748f86" />
        <Box at={[-0.38, 0.542, 0.466]} size={[1.44, 0.22, 0.045]} color="#6a897e" />
        <Box at={[0.30, 0.682, 0]} size={[0.15, 0.055, 0.92]} color="#afc0a9" />
        <Box at={[0.81, 0.688, -0.10]} size={[0.60, 0.105, 0.65]} color="#f4ecda" />
        <Box at={[1.16, 0.65, 0]} size={[0.08, 0.58, 1.04]} color="#75948a" />
        <Box at={[1.16, 0.91, 0]} size={[0.11, 0.079, 1.08]} color="#92ac9e" />
      </group>
      <group position={[2.62, 0, -1.40]}>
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
      <group position={[3.12, 0, -2.26]}>
        <Box at={[0, 0.09, 0]} size={[0.45, 0.07, 0.11]} color="#62746d" />
        <Box at={[0, 0.09, 0]} size={[0.11, 0.07, 0.45]} color="#62746d" />
        <Box at={[0, 1.12, 0]} size={[0.038, 2.16, 0.038]} color="#879a8e" />
        <Box at={[0, 2.16, 0]} size={[0.37, 0.035, 0.035]} color="#879a8e" />
        <Box at={[-0.14, 1.95, 0]} size={[0.14, 0.28, 0.071]} color="#d5dac3" />
        <Box at={[-0.14, 1.86, 0.043]} size={[0.083, 0.10, 0.02]} color="#b0c6b6" />
      </group>
    </>
  );
}

export function Sets({place}: {place: Place}) {
  return place === 'hospital' ? <Hospital /> : <Square courtyard={place === 'courtyard'} />;
}
