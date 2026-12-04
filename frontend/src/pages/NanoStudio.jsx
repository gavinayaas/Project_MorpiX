
import { useState, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import * as THREE from "three";

import {
  Atom,
  Box,
  RotateCcw,
  Play,
  Pause,
  Maximize,
  Sun,
  Moon,
  Layers,
  Activity,
  MousePointer2,
  FlaskConical,
  Settings2,
  Download,
  Info,
  ZoomIn,
  ZoomOut,
  Sparkles,
} from "lucide-react";

import "../styles/NanoStudio.css";

/* =====================================
   ELEMENT INFORMATION
===================================== */

const ELEMENTS = {
  H: {
    name: "Hydrogen",
    number: 1,
    mass: 1.008,
    color: "#f1f5f9",
    radius: 0.25,
  },
  C: {
    name: "Carbon",
    number: 6,
    mass: 12.011,
    color: "#475569",
    radius: 0.38,
  },
  N: {
    name: "Nitrogen",
    number: 7,
    mass: 14.007,
    color: "#3979ff",
    radius: 0.36,
  },
  O: {
    name: "Oxygen",
    number: 8,
    mass: 15.999,
    color: "#ff4545",
    radius: 0.36,
  },
};

const atom = (element, x, y, z) => ({
  element,
  position: [x, y, z],
});

/* =====================================
   MOLECULAR STRUCTURES
===================================== */

const MOLECULES = {
  water: {
    name: "Water",
    formula: "H₂O",
    category: "Polar molecule",
    description:
      "A bent molecular structure containing one oxygen and two hydrogen atoms.",
    atoms: [
      atom("O", 0, 0, 0),
      atom("H", -0.9, 0.7, 0),
      atom("H", 0.9, 0.7, 0),
    ],
    bonds: [[0, 1], [0, 2]],
  },

  methane: {
    name: "Methane",
    formula: "CH₄",
    category: "Organic compound",
    description:
      "A tetrahedral structure containing four hydrogen atoms around a carbon atom.",
    atoms: [
      atom("C", 0, 0, 0),
      atom("H", 0.8, 0.8, 0.8),
      atom("H", -0.8, -0.8, 0.8),
      atom("H", -0.8, 0.8, -0.8),
      atom("H", 0.8, -0.8, -0.8),
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
  },

  carbonDioxide: {
    name: "Carbon Dioxide",
    formula: "CO₂",
    category: "Linear molecule",
    description:
      "A linear molecular structure with a carbon atom between two oxygen atoms.",
    atoms: [
      atom("C", 0, 0, 0),
      atom("O", -1.4, 0, 0),
      atom("O", 1.4, 0, 0),
    ],
    bonds: [[0, 1, 2], [0, 2, 2]],
  },

  ammonia: {
    name: "Ammonia",
    formula: "NH₃",
    category: "Trigonal pyramidal",
    description:
      "A nitrogen atom bonded to three hydrogen atoms in a pyramidal arrangement.",
    atoms: [
      atom("N", 0, 0.45, 0),
      atom("H", 1, -0.35, 0),
      atom("H", -0.5, -0.35, 0.866),
      atom("H", -0.5, -0.35, -0.866),
    ],
    bonds: [[0, 1], [0, 2], [0, 3]],
  },

  benzene: {
    name: "Benzene",
    formula: "C₆H₆",
    category: "Aromatic compound",
    description:
      "A six-carbon aromatic ring with one hydrogen attached to each carbon.",
    atoms: [
      ...Array.from({ length: 6 }, (_, i) => {
        const angle = i * Math.PI / 3;

        return atom(
          "C",
          Math.cos(angle) * 1.3,
          0,
          Math.sin(angle) * 1.3
        );
      }),

      ...Array.from({ length: 6 }, (_, i) => {
        const angle = i * Math.PI / 3;

        return atom(
          "H",
          Math.cos(angle) * 2.2,
          0,
          Math.sin(angle) * 2.2
        );
      }),
    ],
    bonds: [
      ...Array.from({ length: 6 }, (_, i) => [
        i,
        (i + 1) % 6,
        i % 2 === 0 ? 2 : 1,
      ]),

      ...Array.from({ length: 6 }, (_, i) => [
        i,
        i + 6,
      ]),
    ],
  },
};

/* =====================================
   DNA HELIX SCHEMATIC
===================================== */

function createHelix() {
  const atoms = [];
  const bonds = [];

  for (let i = 0; i < 16; i++) {
    const angle = i * 0.52;
    const y = (i - 7.5) * 0.3;

    atoms.push(
      atom(
        "C",
        Math.cos(angle) * 1.05,
        y,
        Math.sin(angle) * 1.05
      )
    );

    atoms.push(
      atom(
        "N",
        -Math.cos(angle) * 1.05,
        y,
        -Math.sin(angle) * 1.05
      )
    );

    bonds.push([i * 2, i * 2 + 1]);

    if (i > 0) {
      bonds.push([i * 2 - 2, i * 2]);
      bonds.push([i * 2 - 1, i * 2 + 1]);
    }
  }

  return {
    name: "DNA Helix",
    formula: "Double helix",
    category: "Biomolecular schematic",
    description:
      "A simplified double-helix illustration. The spheres represent schematic markers, not a complete DNA atomic structure.",
    schematic: true,
    atoms,
    bonds,
  };
}

/* =====================================
   CARBON LATTICE SCHEMATIC
===================================== */

function createLattice() {
  const atoms = [];
  const bonds = [];
  const positions = new Map();

  function add(x, z) {
    const key =
      x.toFixed(4) + ":" + z.toFixed(4);

    if (positions.has(key)) {
      return positions.get(key);
    }

    const index = atoms.length;

    atoms.push(atom("C", x, 0, z));

    positions.set(key, index);

    return index;
  }

  const seen = new Set();

  for (let row = -1; row <= 1; row++) {
    for (let col = -1; col <= 1; col++) {
      const cx = Math.sqrt(3) *
        (col + row / 2);

      const cz = row * 1.5;

      const ring = [];

      for (let i = 0; i < 6; i++) {
        const angle =
          Math.PI / 6 + i * Math.PI / 3;

        ring.push(
          add(
            cx + Math.cos(angle),
            cz + Math.sin(angle)
          )
        );
      }

      for (let i = 0; i < 6; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % 6];

        const key = [a, b]
          .sort((x, y) => x - y)
          .join(":");

        if (!seen.has(key)) {
          seen.add(key);
          bonds.push([a, b]);
        }
      }
    }
  }

  return {
    name: "Carbon Lattice",
    formula: "C lattice",
    category: "Nanomaterial schematic",
    description:
      "A finite honeycomb carbon lattice inspired by the geometry of graphene.",
    schematic: true,
    atoms,
    bonds,
  };
}

MOLECULES.helix = createHelix();
MOLECULES.lattice = createLattice();

/* =====================================
   3D BOND
===================================== */

function Bond({
  start,
  end,
  thickness,
  wireframe,
  order = 1,
}) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);

  const direction = b.clone().sub(a);
  const length = direction.length();

  const center = a.clone()
    .add(b)
    .multiplyScalar(0.5);

  const quaternion = new THREE.Quaternion()
    .setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.clone().normalize()
    );

  return (
    <group
      position={center}
      quaternion={quaternion}
    >
      {Array.from({ length: order }, (_, i) => (
        <mesh
          key={i}
          position={[
            (i - (order - 1) / 2) *
              thickness * 2.5,
            0,
            0,
          ]}
        >
          <cylinderGeometry
            args={[
              thickness,
              thickness,
              length,
              16,
            ]}
          />

          <meshStandardMaterial
            color="#94a3b8"
            metalness={0.35}
            roughness={0.35}
            wireframe={wireframe}
          />
        </mesh>
      ))}
    </group>
  );
}

/* =====================================
   3D ATOM
===================================== */

function AtomMesh({
  data,
  index,
  selected,
  atomSize,
  mode,
  onSelect,
}) {
  const element = ELEMENTS[data.element];

  const radius =
    element.radius *
    atomSize *
    (mode === "space" ? 1.85 : 1);

  return (
    <group position={data.position}>

      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onSelect(index);
        }}
      >
        <sphereGeometry
          args={[radius, 40, 40]}
        />

        <meshStandardMaterial
          color={element.color}
          metalness={0.15}
          roughness={0.25}
          wireframe={mode === "wireframe"}
          emissive={
            selected
              ? "#ff6508"
              : "#000000"
          }
          emissiveIntensity={
            selected ? 0.65 : 0
          }
        />
      </mesh>

      {selected && (
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry
            args={[
              radius * 1.45,
              0.025,
              12,
              64,
            ]}
          />

          <meshBasicMaterial
            color="#ff6508"
          />
        </mesh>
      )}

    </group>
  );
}

/* =====================================
   MOLECULAR SCENE
===================================== */

function MolecularScene({
  molecule,
  selected,
  onSelect,
  settings,
}) {
  const group = useRef(null);

  const transform = useMemo(() => {
    const points = molecule.atoms.map(
      (item) =>
        new THREE.Vector3(...item.position)
    );

    const bounds = new THREE.Box3()
      .setFromPoints(points);

    const center = bounds.getCenter(
      new THREE.Vector3()
    );

    const size = bounds.getSize(
      new THREE.Vector3()
    );

    return {
      center: center.multiplyScalar(-1),
      scale:
        3.8 /
        Math.max(size.x, size.y, size.z, 1.8),
    };
  }, [molecule]);

  useFrame((_, delta) => {
    if (group.current && settings.rotate) {
      group.current.rotation.y +=
        delta * settings.speed * 0.35;
    }
  });

  return (
    <group ref={group} scale={transform.scale}>

      <group position={transform.center}>

        {settings.showBonds &&
          settings.mode !== "space" &&
          molecule.bonds.map(
            ([a, b, order], index) => (
              <Bond
                key={index}
                start={molecule.atoms[a].position}
                end={molecule.atoms[b].position}
                order={order || 1}
                thickness={settings.bondSize}
                wireframe={
                  settings.mode === "wireframe"
                }
              />
            )
          )}

        {molecule.atoms.map((data, index) => (
          <AtomMesh
            key={index}
            data={data}
            index={index}
            selected={selected === index}
            atomSize={settings.atomSize}
            mode={settings.mode}
            onSelect={onSelect}
          />
        ))}

      </group>

    </group>
  );
}

/* =====================================
   DEFAULT SETTINGS
===================================== */

const DEFAULT_SETTINGS = {
  rotate: true,
  speed: 1,
  atomSize: 1,
  bondSize: 0.075,
  mode: "ball",
  showBonds: true,
  showGrid: true,
  dark: false,
};

/* =====================================
   MAIN NANO STUDIO
===================================== */

export default function NanoStudio() {
  const [active, setActive] = useState("water");

  const [selected, setSelected] = useState(null);

  const [settings, setSettings] = useState(
    DEFAULT_SETTINGS
  );

  const [resetKey, setResetKey] = useState(0);

  const viewport = useRef(null);
  const controls = useRef(null);

  const molecule = MOLECULES[active];

  const selectedAtom =
    selected === null
      ? null
      : molecule.atoms[selected];

  const selectedElement =
    selectedAtom
      ? ELEMENTS[selectedAtom.element]
      : null;

  const elements = [
    ...new Set(
      molecule.atoms.map(
        (item) => item.element
      )
    ),
  ];

  const mass = molecule.atoms.reduce(
    (total, item) =>
      total + ELEMENTS[item.element].mass,
    0
  );

  function update(key, value) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function selectMolecule(key) {
    setActive(key);
    setSelected(null);
    setResetKey((previous) => previous + 1);
  }

  function resetView() {
    setResetKey((previous) => previous + 1);
    setSelected(null);
  }

  function zoom(factor) {
    const orbit = controls.current;

    if (!orbit) return;

    const offset = orbit.object.position
      .clone()
      .sub(orbit.target);

    const distance = THREE.MathUtils.clamp(
      offset.length() * factor,
      3,
      25
    );

    offset.normalize().multiplyScalar(distance);

    orbit.object.position.copy(
      orbit.target.clone().add(offset)
    );

    orbit.update();
  }

  async function fullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await viewport.current?.requestFullscreen();
      }
    } catch (error) {
      console.error(error);
    }
  }

  function exportStructure() {
    const content = JSON.stringify(
      {
        name: molecule.name,
        formula: molecule.formula,
        schematic: true,
        coordinateUnits: "illustrative units",
        atoms: molecule.atoms,
        bonds: molecule.bonds,
      },
      null,
      2
    );

    const url = URL.createObjectURL(
      new Blob([content], {
        type: "application/json",
      })
    );

    const link = document.createElement("a");

    link.href = url;
    link.download = active + "-structure.json";
    link.click();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }

  return (
    <section className="nano-page">

      {/* PREMIUM HEADER */}

      <header className="nano-header">

        <div className="nano-heading">

          <div className="nano-brand-icon">
            <Atom size={30} />
          </div>

          <div>
            <span className="nano-eyebrow">
              MORPHIX SCIENCE LAB
            </span>

            <h1>Nano Technology Studio</h1>

            <p>
              Explore the world beyond
              the visible.
            </p>
          </div>

        </div>

        <button
          className="nano-primary"
          onClick={exportStructure}
        >
          <Download size={17} />
          Export structure
        </button>

      </header>

      {/* STATISTICS */}

      <div className="nano-stats">

        <div className="nano-stat">
          <div className="nano-stat-icon">
            <Atom size={22} />
          </div>

          <div>
            <span>Atoms / markers</span>
            <strong>{molecule.atoms.length}</strong>
          </div>
        </div>

        <div className="nano-stat">
          <div className="nano-stat-icon">
            <Activity size={22} />
          </div>

          <div>
            <span>Connections</span>
            <strong>{molecule.bonds.length}</strong>
          </div>
        </div>

        <div className="nano-stat">
          <div className="nano-stat-icon">
            <Layers size={22} />
          </div>

          <div>
            <span>Element types</span>
            <strong>{elements.length}</strong>
          </div>
        </div>

        <div className="nano-stat">
          <div className="nano-stat-icon">
            <FlaskConical size={22} />
          </div>

          <div>
            <span>Molar mass</span>

            <strong>
              {molecule.schematic
                ? "N/A"
                : mass.toFixed(2)}

              {!molecule.schematic && (
                <small> g/mol</small>
              )}
            </strong>
          </div>
        </div>

      </div>

      {/* STRUCTURE LIBRARY */}

      <div className="nano-section-title">
        <h2>Structure library</h2>

        <span>
          {Object.keys(MOLECULES).length} structures
        </span>
      </div>

      <div className="nano-library">

        {Object.entries(MOLECULES).map(
          ([key, item]) => (
            <button
              key={key}
              className={
                "nano-molecule-card " +
                (active === key ? "active" : "")
              }
              aria-pressed={active === key}
              onClick={() => selectMolecule(key)}
            >
              <div className="nano-molecule-symbol">
                <Atom size={27} />
              </div>

              <strong>{item.formula}</strong>

              <span>{item.name}</span>

              {active === key && (
                <i className="nano-active-dot" />
              )}
            </button>
          )
        )}

      </div>

      {/* MAIN WORKSPACE */}

      <div className="nano-workspace">

        <div
          ref={viewport}
          className={
            "nano-viewport " +
            (settings.dark ? "dark" : "")
          }
        >

          <div className="nano-viewport-header">

            <div>
              <span className="nano-live">
                <i />
                INTERACTIVE 3D
              </span>

              <h2>{molecule.name}</h2>

              <p>{molecule.category}</p>
            </div>

            <button
              className="nano-icon-button"
              title="Toggle viewport theme"
              aria-label="Toggle viewport theme"
              onClick={() =>
                update("dark", !settings.dark)
              }
            >
              {settings.dark
                ? <Sun size={18} />
                : <Moon size={18} />}
            </button>

          </div>

          <div className="nano-canvas">

            <Canvas
              key={resetKey}
              camera={{
                position: [5, 3.5, 7],
                fov: 40,
                near: 0.1,
                far: 100,
              }}
              dpr={[1, 1.5]}
              gl={{ antialias: true }}
              onPointerMissed={() =>
                setSelected(null)
              }
            >

              <color
                attach="background"
                args={[
                  settings.dark
                    ? "#101722"
                    : "#f3f6fa",
                ]}
              />

              <ambientLight intensity={1.1} />

              <hemisphereLight
                args={[
                  "#ffffff",
                  "#94a3b8",
                  1.1,
                ]}
              />

              <directionalLight
                position={[5, 7, 5]}
                intensity={3}
              />

              <directionalLight
                position={[-5, 2, -4]}
                color="#ffb17d"
                intensity={1.5}
              />

              <MolecularScene
                molecule={molecule}
                selected={selected}
                onSelect={setSelected}
                settings={settings}
              />

              {settings.showGrid && (
                <Grid
                  position={[0, -2.8, 0]}
                  args={[20, 20]}
                  cellSize={0.5}
                  cellThickness={0.6}
                  cellColor={
                    settings.dark
                      ? "#334155"
                      : "#d3dbe5"
                  }
                  sectionSize={2}
                  sectionColor="#ff914d"
                  sectionThickness={1}
                  fadeDistance={18}
                  fadeStrength={1}
                />
              )}

              <OrbitControls
                ref={controls}
                makeDefault
                enableDamping
                dampingFactor={0.08}
                minDistance={3}
                maxDistance={25}
              />

            </Canvas>

          </div>

          {/* FLOATING VIEWPORT TOOLBAR */}

          <div className="nano-floating-tools">

            <button
              title={
                settings.rotate
                  ? "Pause rotation"
                  : "Start rotation"
              }
              aria-label="Toggle rotation"
              className={
                settings.rotate ? "active" : ""
              }
              onClick={() =>
                update("rotate", !settings.rotate)
              }
            >
              {settings.rotate
                ? <Pause size={18} />
                : <Play size={18} />}
            </button>

            <button
              title="Zoom in"
              aria-label="Zoom in"
              onClick={() => zoom(0.85)}
            >
              <ZoomIn size={18} />
            </button>

            <button
              title="Zoom out"
              aria-label="Zoom out"
              onClick={() => zoom(1.18)}
            >
              <ZoomOut size={18} />
            </button>

            <button
              title="Reset camera"
              aria-label="Reset camera"
              onClick={resetView}
            >
              <RotateCcw size={18} />
            </button>

            <button
              title="Toggle fullscreen"
              aria-label="Toggle fullscreen"
              onClick={fullscreen}
            >
              <Maximize size={18} />
            </button>

          </div>

          <div className="nano-viewport-hint">
            <MousePointer2 size={13} />

            Drag to rotate · Scroll to zoom
            · Right-drag to pan
          </div>

        </div>

        {/* RIGHT INSPECTOR */}

        <aside className="nano-inspector">

          <div className="nano-panel">

            <div className="nano-panel-heading">
              <Settings2 size={18} />
              <h3>Visualization</h3>
            </div>

            <span className="nano-label">
              Representation
            </span>

            <div className="nano-mode-grid">

              {[
                ["ball", "Ball & stick"],
                ["space", "Space filling"],
                ["wireframe", "Wireframe"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  className={
                    settings.mode === id
                      ? "active"
                      : ""
                  }
                  aria-pressed={
                    settings.mode === id
                  }
                  onClick={() =>
                    update("mode", id)
                  }
                >
                  <Box size={17} />
                  {label}
                </button>
              ))}

            </div>

            <div className="nano-slider">

              <label>
                Atom size
                <strong>
                  {settings.atomSize.toFixed(1)}×
                </strong>
              </label>

              <input
                aria-label="Atom size"
                type="range"
                min="0.5"
                max="1.8"
                step="0.1"
                value={settings.atomSize}
                onChange={(event) =>
                  update(
                    "atomSize",
                    Number(event.target.value)
                  )
                }
              />

            </div>

            <div className="nano-slider">

              <label>
                Bond thickness
                <strong>
                  {settings.bondSize.toFixed(2)}
                </strong>
              </label>

              <input
                aria-label="Bond thickness"
                type="range"
                min="0.02"
                max="0.18"
                step="0.01"
                value={settings.bondSize}
                onChange={(event) =>
                  update(
                    "bondSize",
                    Number(event.target.value)
                  )
                }
              />

            </div>

            <div className="nano-slider">

              <label>
                Rotation speed
                <strong>
                  {settings.speed.toFixed(1)}×
                </strong>
              </label>

              <input
                aria-label="Rotation speed"
                type="range"
                min="0.2"
                max="3"
                step="0.1"
                value={settings.speed}
                onChange={(event) =>
                  update(
                    "speed",
                    Number(event.target.value)
                  )
                }
              />

            </div>

            {[
              ["rotate", "Auto rotation"],
              ["showBonds", "Show bonds"],
              ["showGrid", "Reference grid"],
            ].map(([key, label]) => (
              <label
                className="nano-toggle-row"
                key={key}
              >
                {label}

                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(event) =>
                    update(
                      key,
                      event.target.checked
                    )
                  }
                />

                <span className="nano-switch" />

              </label>
            ))}

            <button
              className="nano-reset"
              onClick={() => {
                setSettings(DEFAULT_SETTINGS);
                resetView();
              }}
            >
              <RotateCcw size={15} />
              Reset settings
            </button>

          </div>

          {/* ATOM INSPECTION */}

          <div className="nano-panel">

            <div className="nano-panel-heading">
              <MousePointer2 size={18} />
              <h3>Atom inspector</h3>
            </div>

            {selectedElement ? (
              <>

                <div className="nano-element-card">

                  <div
                    className="nano-element-symbol"
                    style={{
                      background:
                        selectedElement.color,
                    }}
                  >
                    {selectedAtom.element}
                  </div>

                  <div>
                    <strong>
                      {selectedElement.name}
                    </strong>

                    <span>
                      Atomic number{" "}
                      {selectedElement.number}
                    </span>
                  </div>

                </div>

                <div className="nano-detail">
                  <span>Atomic mass</span>
                  <strong>
                    {selectedElement.mass} u
                  </strong>
                </div>

                <div className="nano-detail">
                  <span>Marker index</span>
                  <strong>{selected + 1}</strong>
                </div>

              </>
            ) : (
              <div className="nano-empty">

                <Atom size={32} />

                <span>
                  Select an atom in the
                  3D viewport to inspect it.
                </span>

              </div>
            )}

          </div>

        </aside>

      </div>

      {/* MOLECULAR INFORMATION */}

      <div className="nano-bottom-grid">

        <article className="nano-panel">

          <div className="nano-panel-heading">
            <Info size={18} />
            <h3>About this structure</h3>
          </div>

          <div className="nano-formula">
            {molecule.formula}
          </div>

          <p>{molecule.description}</p>

        </article>

        <article className="nano-panel">

          <div className="nano-panel-heading">
            <Layers size={18} />
            <h3>Element composition</h3>
          </div>

          {elements.map((symbol) => {
            const count = molecule.atoms.filter(
              (item) => item.element === symbol
            ).length;

            return (
              <div
                className="nano-composition"
                key={symbol}
              >

                <span
                  className="nano-element-dot"
                  style={{
                    background:
                      ELEMENTS[symbol].color,
                  }}
                />

                <span>
                  {ELEMENTS[symbol].name}
                </span>

                <div className="nano-progress">

                  <div
                    style={{
                      width:
                        count /
                        molecule.atoms.length *
                        100 + "%",
                      background:
                        ELEMENTS[symbol].color,
                    }}
                  />

                </div>

                <strong>{count}</strong>

              </div>
            );
          })}

        </article>

      </div>

      <footer className="nano-disclaimer">
        <Sparkles size={16} />

        Educational visualization only.
        Structures, coordinates and atom sizes
        are illustrative, not validated
        scientific simulations.
      </footer>

    </section>
  );
}
