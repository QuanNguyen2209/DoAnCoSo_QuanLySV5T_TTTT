"use client";

// Biểu tượng 3D cho 5 tiêu chí "Sinh viên 5 tốt", đặt trên đỉnh các cột quanh bục cúp.
// Toàn bộ dựng từ hình khối cơ bản của three.js, không cần tải model ngoài.
// Chỉ dùng MeshStandardMaterial (cùng loại vật liệu với phần còn lại của sảnh) và không thêm đèn,
// nên không phát sinh biên dịch shader mới khi mở sảnh.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

export type CriterionIcon = "lotus" | "graduation" | "badminton" | "torch" | "globe";

// ── Vật liệu dùng chung ────────────────────────────────────────────
function useGlowMaterial(color: string, intensity = 0.9, roughness = 0.3, metalness = 0.15) {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: intensity,
        roughness,
        metalness,
        toneMapped: false,
      }),
    [color, intensity, roughness, metalness]
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

function useGoldMaterial() {
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#d4a73c", metalness: 1, roughness: 0.28 }),
    []
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

// ── 1. Đạo đức tốt: hoa sen, "gần bùn mà chẳng hôi tanh" ─────────
// Cánh sen: hình thoi bo tròn đùn mỏng, uốn khum vào trong
function createPetalGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.085, 0.035, 0.085, 0.13, 0, 0.19);
  s.bezierCurveTo(-0.085, 0.13, -0.085, 0.035, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 16,
  });
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // mép cánh khum vào tâm hoa (−z), đầu cánh hơi mở ra
    pos.setZ(i, pos.getZ(i) - 8 * x * x + 0.3 * y * y);
  }
  g.computeVertexNormals();
  return g;
}

const LOTUS_LAYERS = [
  { count: 7, tilt: 0.95, scale: 1.12, offset: 0, color: "#f9a8d4" },
  { count: 7, tilt: 0.58, scale: 1.0, offset: Math.PI / 7, color: "#f472b6" },
  { count: 5, tilt: 0.26, scale: 0.78, offset: 0, color: "#ec4899" },
];

function LotusSymbol() {
  const petal = useMemo(() => createPetalGeometry(), []);
  useEffect(() => () => petal.dispose(), [petal]);
  const outer = useGlowMaterial(LOTUS_LAYERS[0].color, 0.5, 0.45, 0);
  const middle = useGlowMaterial(LOTUS_LAYERS[1].color, 0.55, 0.45, 0);
  const inner = useGlowMaterial(LOTUS_LAYERS[2].color, 0.6, 0.4, 0);
  const pod = useGlowMaterial("#bef264", 0.5, 0.5, 0);
  const leaf = useGlowMaterial("#15803d", 0.3, 0.55, 0);
  const gold = useGoldMaterial();
  const mats = [outer, middle, inner];
  return (
    <group position={[0, -0.12, 0]}>
      {/* lá sen tròn khum nhẹ bên dưới */}
      <mesh position={[0, -0.02, 0]} material={leaf}>
        <cylinderGeometry args={[0.2, 0.15, 0.025, 48]} />
      </mesh>
      {/* đài hoa xanh ôm gốc cánh */}
      <mesh position={[0, 0.0, 0]} material={leaf}>
        <sphereGeometry args={[0.05, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
      </mesh>
      {LOTUS_LAYERS.map((layer, li) =>
        Array.from({ length: layer.count }, (_, i) => (
          <group key={`${li}-${i}`} rotation={[0, layer.offset + (i * Math.PI * 2) / layer.count, 0]}>
            <mesh
              geometry={petal}
              material={mats[li]}
              position={[0, 0.005, 0.025]}
              rotation={[layer.tilt, 0, 0]}
              scale={layer.scale}
            />
          </group>
        ))
      )}
      {/* gương sen + nhị vàng */}
      <mesh position={[0, 0.075, 0]} material={pod}>
        <cylinderGeometry args={[0.042, 0.03, 0.035, 24]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI * 2) / 12;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.05, 0.09, Math.cos(a) * 0.05]} material={gold}>
            <sphereGeometry args={[0.009, 8, 6]} />
          </mesh>
        );
      })}
    </group>
  );
}

// ── 2. Học tập tốt: mũ tốt nghiệp có tua vàng ─────────────────────
function GraduationSymbol({ color }: { color: string }) {
  const body = useGlowMaterial("#1e3a8a", 0.35, 0.45, 0.1);
  const board = useGlowMaterial(color, 0.75, 0.35);
  const gold = useGoldMaterial();
  return (
    <group position={[0, -0.02, 0]} rotation={[0.18, 0, 0.08]}>
      {/* phần chụp đầu */}
      <mesh position={[0, -0.05, 0]} material={body}>
        <cylinderGeometry args={[0.15, 0.165, 0.14, 40]} />
      </mesh>
      <mesh position={[0, -0.115, 0]} rotation={[Math.PI / 2, 0, 0]} material={gold}>
        <torusGeometry args={[0.165, 0.012, 10, 40]} />
      </mesh>
      {/* tấm mũ vuông */}
      <mesh position={[0, 0.035, 0]} rotation={[0, Math.PI / 4, 0]} material={board}>
        <boxGeometry args={[0.46, 0.03, 0.46]} />
      </mesh>
      {/* nút + dây tua */}
      <mesh position={[0, 0.06, 0]} material={gold}>
        <sphereGeometry args={[0.026, 16, 12]} />
      </mesh>
      <mesh position={[0.16, 0.055, 0]} rotation={[0, 0, -0.04]} material={gold}>
        <boxGeometry args={[0.32, 0.01, 0.012]} />
      </mesh>
      <mesh position={[0.32, -0.02, 0]} material={gold}>
        <cylinderGeometry args={[0.007, 0.007, 0.15, 8]} />
      </mesh>
      <mesh position={[0.32, -0.12, 0]} material={gold}>
        <coneGeometry args={[0.03, 0.08, 14]} />
      </mesh>
    </group>
  );
}

// ── 3. Thể lực tốt: vợt cầu lông và quả cầu đang bay ─────────────
const HEAD_RX = 0.13; // bán kính ngang mặt vợt
const HEAD_RY = 0.16; // bán kính dọc mặt vợt
const HEAD_Y = 0.12;

function BadmintonSymbol({ color }: { color: string }) {
  const frame = useGlowMaterial(color, 0.8, 0.35);
  const grip = useGlowMaterial("#14532d", 0.3, 0.6, 0);
  const strings = useGlowMaterial("#f0fdf4", 0.6, 0.4, 0);
  const feather = useGlowMaterial("#ffffff", 0.45, 0.5, 0);
  const gold = useGoldMaterial();
  // dây đan: các đoạn thẳng cắt theo hình elip của mặt vợt
  const vertical = useMemo(
    () => Array.from({ length: 9 }, (_, i) => {
      const x = -0.1 + i * 0.025;
      return { x, len: 2 * HEAD_RY * Math.sqrt(Math.max(0, 1 - (x / HEAD_RX) ** 2)) * 0.96 };
    }),
    []
  );
  const horizontal = useMemo(
    () => Array.from({ length: 11 }, (_, i) => {
      const y = -0.135 + i * 0.027;
      return { y, len: 2 * HEAD_RX * Math.sqrt(Math.max(0, 1 - (y / HEAD_RY) ** 2)) * 0.96 };
    }),
    []
  );
  return (
    <group position={[-0.04, 0.02, 0]}>
      {/* cây vợt nghiêng như đang vung */}
      <group rotation={[0, 0, 0.45]}>
        <mesh position={[0, HEAD_Y, 0]} scale={[HEAD_RX, HEAD_RY, HEAD_RX]} material={frame}>
          <torusGeometry args={[1, 0.075, 10, 64]} />
        </mesh>
        {vertical.map((v) => (
          <mesh key={`v${v.x}`} position={[v.x, HEAD_Y, 0]} material={strings}>
            <boxGeometry args={[0.003, v.len, 0.003]} />
          </mesh>
        ))}
        {horizontal.map((h) => (
          <mesh key={`h${h.y}`} position={[0, HEAD_Y + h.y, 0]} material={strings}>
            <boxGeometry args={[h.len, 0.003, 0.003]} />
          </mesh>
        ))}
        {/* cổ vợt + thân + cán quấn băng */}
        <mesh position={[0, HEAD_Y - HEAD_RY - 0.012, 0]} material={frame}>
          <coneGeometry args={[0.022, 0.04, 12]} />
        </mesh>
        <mesh position={[0, -0.115, 0]} material={gold}>
          <cylinderGeometry args={[0.007, 0.007, 0.14, 10]} />
        </mesh>
        <mesh position={[0, -0.255, 0]} material={grip}>
          <cylinderGeometry args={[0.019, 0.017, 0.15, 16]} />
        </mesh>
        <mesh position={[0, -0.335, 0]} material={frame}>
          <cylinderGeometry args={[0.021, 0.021, 0.014, 16]} />
        </mesh>
      </group>
      {/* quả cầu lông bay chéo lên cạnh mặt vợt */}
      <group position={[0.2, 0.2, 0.04]} rotation={[0, 0, -0.75]}>
        {/* đế cầu (nút bần) */}
        <mesh position={[0, -0.005, 0]} material={feather}>
          <sphereGeometry args={[0.03, 16, 12]} />
        </mesh>
        <mesh position={[0, 0.003, 0]} material={gold}>
          <cylinderGeometry args={[0.031, 0.031, 0.012, 16]} />
        </mesh>
        {/* váy lông loe ra */}
        <mesh position={[0, 0.055, 0]} rotation={[Math.PI, 0, 0]} material={feather}>
          <coneGeometry args={[0.065, 0.1, 16]} />
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={frame}>
          <torusGeometry args={[0.037, 0.005, 8, 24]} />
        </mesh>
      </group>
    </group>
  );
}

// ── 4. Tình nguyện tốt: ngọn đuốc tình nguyện, lửa cháy lập lòe ──
// Lưỡi lửa hình giọt nước: tiện xoay (lathe) một biên dạng nhọn ở đỉnh
function createFlameGeometry(width: number, height: number) {
  const pts: THREE.Vector2[] = [];
  const N = 24;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push(new THREE.Vector2(width * Math.sin(Math.PI * Math.pow(t, 0.6)), t * height));
  }
  return new THREE.LatheGeometry(pts, 28);
}

const FLAMES = [
  { w: 0.075, h: 0.25, x: 0, tilt: 0, color: "#fbbf24", glow: 1.8, phase: 0 },      // lửa giữa vàng
  { w: 0.05, h: 0.17, x: -0.035, tilt: 0.38, color: "#f97316", glow: 1.6, phase: 1.7 }, // lửa cam bên trái
  { w: 0.05, h: 0.16, x: 0.035, tilt: -0.38, color: "#f97316", glow: 1.6, phase: 3.1 }, // lửa cam bên phải
  { w: 0.045, h: 0.19, x: 0, tilt: 0, color: "#ef4444", glow: 1.4, phase: 4.4, z: -0.03 }, // lửa đỏ phía sau
];
const EMBER_COUNT = 5;

function TorchSymbol({ color }: { color: string }) {
  const gold = useGoldMaterial();
  const handle = useGlowMaterial("#7c2d12", 0.25, 0.55, 0.1);
  const band = useGlowMaterial(color, 0.6, 0.35);
  const flameMats = [
    useGlowMaterial(FLAMES[0].color, FLAMES[0].glow, 0.4, 0),
    useGlowMaterial(FLAMES[1].color, FLAMES[1].glow, 0.4, 0),
    useGlowMaterial(FLAMES[2].color, FLAMES[2].glow, 0.4, 0),
    useGlowMaterial(FLAMES[3].color, FLAMES[3].glow, 0.4, 0),
  ];
  const ember = useGlowMaterial("#ffd27a", 2.2, 0.3, 0);
  const flameGeos = useMemo(() => FLAMES.map((f) => createFlameGeometry(f.w, f.h)), []);
  useEffect(() => () => flameGeos.forEach((g) => g.dispose()), [flameGeos]);
  const flames = useRef<(THREE.Mesh | null)[]>([]);
  const embers = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // lửa lập lòe: co giãn chiều cao, lắc nhẹ
    flames.current.forEach((m, i) => {
      if (!m) return;
      const f = FLAMES[i];
      const k = Math.sin(t * 9 + f.phase) * 0.5 + Math.sin(t * 13.7 + f.phase * 2) * 0.5;
      m.scale.set(1 - k * 0.05, 1 + k * 0.12, 1 - k * 0.05);
      m.rotation.z = f.tilt + Math.sin(t * 6 + f.phase) * 0.06;
    });
    // tàn lửa bay lên rồi tắt dần, lặp lại
    embers.current.forEach((m, i) => {
      if (!m) return;
      const life = (t * 0.6 + i / EMBER_COUNT) % 1;
      m.position.set(Math.sin(t * 2 + i * 2.4) * 0.05 * life, 0.2 + life * 0.28, Math.cos(t * 1.7 + i) * 0.03 * life);
      m.scale.setScalar(1 - life);
    });
  });

  return (
    <group position={[0, -0.16, 0]} rotation={[0, 0, 0.12]}>
      {/* cán đuốc thuôn dần, có các khâu vàng */}
      <mesh position={[0, 0.1, 0]} material={handle}>
        <cylinderGeometry args={[0.032, 0.02, 0.24, 20]} />
      </mesh>
      <mesh position={[0, -0.025, 0]} material={gold}>
        <sphereGeometry args={[0.026, 16, 12]} />
      </mesh>
      {[0.05, 0.15].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={gold}>
          <cylinderGeometry args={[0.031 - (y - 0.05) * 0.05, 0.031 - (y - 0.05) * 0.05, 0.014, 20]} />
        </mesh>
      ))}
      {/* bầu đuốc: chén vàng loe miệng, đai màu tiêu chí */}
      <mesh position={[0, 0.25, 0]} material={gold}>
        <cylinderGeometry args={[0.085, 0.035, 0.07, 32]} />
      </mesh>
      <mesh position={[0, 0.25, 0]} material={band}>
        <cylinderGeometry args={[0.07, 0.05, 0.03, 32]} />
      </mesh>
      <mesh position={[0, 0.287, 0]} rotation={[Math.PI / 2, 0, 0]} material={gold}>
        <torusGeometry args={[0.085, 0.008, 8, 40]} />
      </mesh>
      {/* ngọn lửa */}
      <group position={[0, 0.27, 0]}>
        {FLAMES.map((f, i) => (
          <mesh
            key={i}
            ref={(m) => { flames.current[i] = m; }}
            geometry={flameGeos[i]}
            material={flameMats[i]}
            position={[f.x, 0, f.z ?? 0]}
            rotation={[0, 0, f.tilt]}
          />
        ))}
        {Array.from({ length: EMBER_COUNT }, (_, i) => (
          <mesh key={i} ref={(m) => { embers.current[i] = m; }} material={ember} scale={0}>
            <sphereGeometry args={[0.012, 8, 6]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ── 5. Hội nhập tốt: quả địa cầu biển xanh dương, lục địa xanh lá ─
// Đường viền lục địa giản lược theo (kinh độ, vĩ độ), đủ nhận ra ở kích thước nhỏ trong sảnh
const CONTINENTS: [number, number][][] = [
  // Bắc Mỹ
  [[-168,66],[-162,70],[-140,70],[-125,72],[-95,72],[-80,73],[-62,66],[-55,52],[-66,45],[-76,38],[-81,31],[-80,25],[-84,30],[-90,29],[-97,26],[-97,21],[-90,21],[-87,15],[-83,9],[-80,8],[-86,12],[-92,15],[-105,20],[-110,24],[-112,31],[-117,32],[-124,40],[-125,49],[-133,56],[-148,60],[-158,57],[-165,61]],
  // Greenland
  [[-55,60],[-44,60],[-20,70],[-18,80],[-35,83],[-60,82],[-70,77],[-55,70]],
  // Nam Mỹ
  [[-80,8],[-72,12],[-62,11],[-50,2],[-35,-5],[-39,-15],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-65,-42],[-68,-50],[-70,-55],[-75,-50],[-73,-40],[-71,-30],[-70,-18],[-76,-14],[-81,-5],[-80,0],[-77,6]],
  // Á – Âu
  [[-10,36],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[10,57],[5,61],[12,66],[25,71],[40,68],[60,70],[80,73],[100,77],[115,74],[140,72],[160,70],[180,68],[180,65],[170,60],[160,58],[156,51],[143,54],[140,48],[132,43],[127,39],[126,35],[121,31],[122,25],[117,23],[110,21],[106,20],[108,15],[109,11],[105,9],[103,11],[100,13],[100,6],[103,1],[98,8],[98,16],[94,17],[90,22],[86,20],[80,15],[77,8],[73,17],[72,21],[67,25],[60,25],[57,26],[56,24],[59,22],[52,16],[44,12],[43,16],[39,22],[35,28],[34,31],[36,36],[30,36],[27,37],[26,40],[23,38],[22,37],[20,40],[19,42],[13,46],[12,44],[16,41],[15,38],[12,42],[8,44],[3,43],[0,39],[-2,37],[-6,36]],
  // Châu Phi
  [[-17,21],[-16,28],[-10,30],[-6,35],[10,37],[11,33],[20,31],[25,32],[32,31],[34,28],[38,20],[43,12],[51,12],[48,5],[40,-3],[39,-10],[40,-16],[35,-24],[33,-29],[27,-34],[20,-35],[18,-30],[14,-23],[12,-15],[13,-6],[9,-1],[9,4],[4,6],[-4,5],[-8,4],[-13,8],[-17,14]],
  // Madagascar
  [[44,-25],[47,-25],[50,-15],[49,-12],[44,-16]],
  // Úc
  [[114,-22],[114,-34],[118,-35],[124,-33],[131,-31],[137,-35],[140,-38],[146,-39],[150,-37],[153,-28],[153,-25],[146,-19],[142,-11],[136,-12],[135,-15],[130,-12],[126,-14],[122,-18]],
  // Nhật Bản, Anh, Sumatra, Borneo, New Guinea
  [[130,31],[132,34],[135,34],[140,35],[141,38],[142,42],[141,45],[144,44],[140,41],[139,38],[136,36],[133,35],[130,33]],
  [[-5,50],[1,51],[2,53],[-1,55],[-3,58],[-6,58],[-5,55],[-3,54],[-4,52]],
  [[95,5],[98,4],[106,-6],[104,-5],[96,2]],
  [[109,1],[111,-3],[116,-4],[119,1],[117,7],[113,3]],
  [[131,-1],[141,-3],[150,-10],[141,-9],[137,-5]],
];

function createGlobeTexture() {
  const W = 1024, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  const px = (lon: number) => ((lon + 180) / 360) * W;
  const py = (lat: number) => ((90 - lat) / 180) * H;

  // đại dương: chuyển màu theo vĩ độ
  const sea = ctx.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, "#0b3a75");
  sea.addColorStop(0.5, "#1d6fd8");
  sea.addColorStop(1, "#0b3a75");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, W, H);

  // lưới kinh – vĩ tuyến mảnh
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1.5;
  for (let lon = -180; lon <= 180; lon += 30) { ctx.beginPath(); ctx.moveTo(px(lon), 0); ctx.lineTo(px(lon), H); ctx.stroke(); }
  for (let lat = -60; lat <= 60; lat += 30) { ctx.beginPath(); ctx.moveTo(0, py(lat)); ctx.lineTo(W, py(lat)); ctx.stroke(); }

  // lục địa xanh lá, viền xanh đậm
  ctx.fillStyle = "#3fbf5a";
  ctx.strokeStyle = "#1f7a36";
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  for (const poly of CONTINENTS) {
    ctx.beginPath();
    poly.forEach(([lon, lat], i) => (i ? ctx.lineTo(px(lon), py(lat)) : ctx.moveTo(px(lon), py(lat))));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Nam Cực: dải băng trắng lượn sóng
  ctx.fillStyle = "#e8f4ff";
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let lon = -180; lon <= 180; lon += 10) ctx.lineTo(px(lon), py(-70 + Math.sin(lon / 17) * 2.5));
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // ngôi sao đỏ đánh dấu Việt Nam
  const sx = px(106), sy = py(16);
  ctx.fillStyle = "#DA251D";
  ctx.beginPath();
  ctx.arc(sx, sy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFCC00";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 4 : 10;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function GlobeSymbol() {
  const earth = useRef<THREE.Mesh>(null);
  const orbit = useRef<THREE.Group>(null);
  const map = useMemo(() => createGlobeTexture(), []);
  // cùng loại vật liệu (map + emissiveMap, DoubleSide) với các lá cờ trong sảnh → không thêm shader mới
  const earthMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: "#ffffff",
        emissiveIntensity: 0.4,
        roughness: 0.4,
        metalness: 0.05,
        side: THREE.DoubleSide,
      }),
    [map]
  );
  useEffect(() => () => { map.dispose(); earthMat.dispose(); }, [map, earthMat]);
  const gold = useGoldMaterial();
  const spark = useGlowMaterial("#fff3c4", 2, 0.2, 0);
  const R = 0.18;

  useFrame((_, delta) => {
    if (earth.current) earth.current.rotation.y += delta * 0.5; // địa cầu tự quay
    if (orbit.current) orbit.current.rotation.y -= delta * 1.2; // vệ tinh bay quanh
  });

  return (
    <group>
      {/* trục nghiêng 23.5° như quả địa cầu để bàn */}
      <group rotation={[0, 0, 0.41]}>
        <mesh ref={earth} material={earthMat}>
          <sphereGeometry args={[R, 48, 32]} />
        </mesh>
        {/* vòng đỡ nửa vòng tròn + chốt trục */}
        <mesh rotation={[0, 0, -Math.PI / 2]} material={gold}>
          <torusGeometry args={[R + 0.035, 0.009, 10, 48, Math.PI]} />
        </mesh>
        <mesh material={gold}>
          <cylinderGeometry args={[0.006, 0.006, 2 * (R + 0.035), 8]} />
        </mesh>
        {[1, -1].map((d) => (
          <mesh key={d} position={[0, d * (R + 0.035), 0]} material={gold}>
            <sphereGeometry args={[0.014, 12, 8]} />
          </mesh>
        ))}
      </group>
      {/* quỹ đạo nghiêng + vệ tinh sáng: kết nối quốc tế */}
      <group rotation={[0.35, 0, -0.25]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={gold}>
          <torusGeometry args={[R + 0.08, 0.0035, 6, 72]} />
        </mesh>
        <group ref={orbit}>
          <mesh position={[R + 0.08, 0, 0]} material={spark}>
            <sphereGeometry args={[0.02, 14, 10]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function CriterionSymbol({ icon, color }: { icon: CriterionIcon; color: string }) {
  switch (icon) {
    case "lotus":
      return <LotusSymbol />;
    case "graduation":
      return <GraduationSymbol color={color} />;
    case "badminton":
      return <BadmintonSymbol color={color} />;
    case "torch":
      return <TorchSymbol color={color} />;
    case "globe":
      return <GlobeSymbol />;
    default:
      return null;
  }
}
