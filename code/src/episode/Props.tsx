type Point = [number, number, number];

export function Box({p, size, color, metal = 0}: {p: Point; size: Point; color: string; metal?: number}) {
  return <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} metalness={metal} roughness={0.58} />
  </mesh>;
}

const brass = '#c8974d';

export function SalesTable() {
  return <group position={[0, 0, 0.22]}>
    <Box p={[0, .80, 0]} size={[1.19, .075, .52]} color="#70412e" />
    <Box p={[0, .721, .022]} size={[1.10, .11, .46]} color="#522c24" />
    {[-.47, .47].flatMap((x) => [-.16, .16].map((z) =>
      <Box key={x + ',' + z} p={[x, .37, z]} size={[.076, .74, .076]} color="#553129" />,
    ))}
    <Box p={[-.2, .848, .046]} size={[.48, .02, .45]} color="#456a64" />
  </group>;
}

export function CashBox({p, slot = false}: {p: Point; slot?: boolean}) {
  return <group position={p}>
    <Box p={[0, 0, 0]} size={[.33, .13, .22]} color="#355653" />
    <Box p={[0, .071, 0]} size={[.35, .022, .234]} color="#527675" />
    {slot && <Box p={[0, .083, .021]} size={[.158, .003, .021]} color="#142b28" />}
    <Box p={[0, -.005, .116]} size={[.056, .055, .011]} color={brass} metal={.3} />
    <Box p={[0, -.002, .122]} size={[.012, .024, .005]} color="#333035" />
    {[-.141, .141].map((x) => <Box key={x} p={[x, .086, 0]} size={[.031, .015, .237]} color={brass} metal={.3} />)}
  </group>;
}

export function FundMarker() {
  return <group position={[-.18, .99, .40]} rotation={[-.22, .09, -.055]}>
    <Box p={[0, 0, 0]} size={[.30, .23, .035]} color="#e7d6aa" />
    <Box p={[0, 0, .021]} size={[.18, .044, .009]} color="#a44f3d" />
    <Box p={[0, 0, .025]} size={[.044, .16, .009]} color="#a44f3d" />
    <Box p={[0, -.137, 0]} size={[.32, .032, .14]} color="#835444" />
  </group>;
}

export function Coin({p, spin = 0}: {p: Point; spin?: number}) {
  return <group position={p} rotation={[.36, spin, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[.078, .078, .017, 28]} />
      <meshStandardMaterial color="#dda855" metalness={.42} roughness={.33} />
    </mesh>
    <mesh position={[0, 0, .01]}>
      <torusGeometry args={[.061, .004, 6, 28]} />
      <meshStandardMaterial color="#fae4a2" metalness={.31} roughness={.42} />
    </mesh>
    <Box p={[0, 0, .013]} size={[.014, .066, .008]} color="#9d662e" />
  </group>;
}

export function Suitcase({p, opening = 0}: {p: Point; opening?: number}) {
  return <group position={p} rotation={[0, -.1, 0]}>
    <Box p={[0, 0, 0]} size={[.46, .13, .29]} color="#773c2b" />
    <Box p={[0, .067, 0]} size={[.402, .012, .23]} color="#432a26" />
    {[-.127, 0, .127].map((x, i) => <group key={x} position={[x, .08, 0]} rotation={[0, .15 - .14 * i, 0]}>
      <Box p={[0, 0, 0]} size={[.102, .033, .158]} color="#9fbf99" />
      <Box p={[0, .018, 0]} size={[.103, .009, .045]} color="#e9dcb7" />
    </group>)}
    <group position={[0, .085, -.143]} rotation={[-opening, 0, 0]}>
      <Box p={[0, .015, .143]} size={[.467, .045, .288]} color="#955339" />
      <Box p={[0, .03, .143]} size={[.32, .023, .237]} color="#814530" />
      {[-.15, .15].map((x) => <Box key={x} p={[x, .004, .29]} size={[.045, .045, .016]} color={brass} metal={.34} />)}
    </group>
    <mesh position={[0, -.015, .166]} scale={[1.25, .52, 1]}>
      <torusGeometry args={[.062, .012, 10, 24, Math.PI]} />
      <meshStandardMaterial color="#482a25" />
    </mesh>
  </group>;
}

export function Watch({p, angle, scale = 1}: {p: Point; angle: number; scale?: number}) {
  return <group position={p} scale={scale}>
    <Box p={[0, .14, -.02]} size={[.10, .29, .032]} color="#59312d" />
    <Box p={[0, -.15, -.02]} size={[.10, .25, .032]} color="#59312d" />
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[.148, .148, .048, 48]} />
      <meshStandardMaterial color={brass} metalness={.44} roughness={.32} />
    </mesh>
    <mesh position={[0, 0, .025]}>
      <circleGeometry args={[.125, 48]} />
      <meshBasicMaterial color="#fff0c6" />
    </mesh>
    {Array.from({length: 12}, (_, i) => {
      const a = i * Math.PI / 6;
      return <group key={i} rotation={[0, 0, a]}>
        <Box p={[0, .107, .027]} size={[i % 3 === 0 ? .012 : .006, .016, .005]} color="#4d3935" />
      </group>;
    })}
    <group rotation={[0, 0, -.54 - angle / 12]}>
      <Box p={[0, .036, .034]} size={[.012, .072, .009]} color="#54392c" />
    </group>
    <group rotation={[0, 0, .89 - angle]}>
      <Box p={[0, .045, .038]} size={[.009, .102, .007]} color="#345b5a" />
    </group>
    <mesh position={[0, 0, .045]}>
      <circleGeometry args={[.012, 16]} />
      <meshBasicMaterial color="#9b6734" />
    </mesh>
  </group>;
}

export function GiftLight({from, to, progress}: {from: Point; to: Point; progress: number}) {
  if (progress <= 0 || progress >= 1) return null;
  const intensity = Math.sin(Math.PI * progress);
  const travel = Math.min(1, progress / .80);
  const arrive = Math.max(0, (progress - .74) / .26);
  const pulse: Point = [
    from[0] + (to[0] - from[0]) * travel,
    from[1] + (to[1] - from[1]) * travel + Math.sin(Math.PI * travel) * .17,
    from[2] + (to[2] - from[2]) * travel + .045,
  ];
  return <group>
    {travel < 1 && <group position={pulse} rotation={[.14, -.07, progress * 3]}>
      <mesh>
        <torusGeometry args={[.056, .010, 8, 24]} />
        <meshBasicMaterial color="#ffe697" transparent opacity={Math.min(1, intensity * 2.2)} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[.022, 12, 8]} />
        <meshBasicMaterial color="#fffbe1" transparent opacity={Math.min(1, intensity * 3)} depthWrite={false} />
      </mesh>
    </group>}
    {arrive > 0 && <mesh position={[to[0], to[1], to[2] + .04]} scale={1 + arrive * 3.5}>
      <ringGeometry args={[.048, .054, 26]} />
      <meshBasicMaterial color="#ffdc89" transparent opacity={(1 - arrive) * .60} depthWrite={false} />
    </mesh>}
    {Array.from({length: 18}, (_, i) => {
      const t = Math.max(0, Math.min(1, travel - i * .033));
      const phase = i * 2.39996 + progress * 8;
      const radii = (i % 4 + 1) * .016 * Math.sin(Math.PI * t);
      const p: Point = [
        from[0] + (to[0] - from[0]) * t + Math.cos(phase) * radii,
        from[1] + (to[1] - from[1]) * t + Math.sin(Math.PI * t) * .23 + Math.sin(phase) * radii,
        from[2] + (to[2] - from[2]) * t + Math.cos(phase * 1.2) * radii,
      ];
      return <mesh key={i} position={p}>
        <sphereGeometry args={[.016 + (i % 3) * .008, 8, 6]} />
        <meshBasicMaterial color={i % 3 === 0 ? '#fff7d1' : '#f8c064'} transparent opacity={intensity * (1 - i / 24)} depthWrite={false} />
      </mesh>;
    })}
  </group>;
}
