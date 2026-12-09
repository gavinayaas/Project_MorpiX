import {
  useState,
  useRef,
  useEffect,
  useCallback
} from "react";

import {
  Pencil,
  Eraser,
  Square,
  Circle,
  Triangle,
  Minus,
  Box,
  Undo2,
  Redo2,
  Trash2,
  Download,
  Hand
} from "lucide-react";

import "../styles/GestureCreation.css";

const WIDTH = 1000;
const HEIGHT = 600;

const tools = [
  { id: "pen", label: "Freehand", icon: Pencil },
  { id: "line", label: "Line", icon: Minus },
  { id: "rectangle", label: "Rectangle", icon: Square },
  { id: "circle", label: "Circle", icon: Circle },
  { id: "triangle", label: "Triangle", icon: Triangle },
  { id: "eraser", label: "Eraser", icon: Eraser }
];

const colors = [
  "#ead7ad",
  "#ffffff",
  "#8fb9db",
  "#98c9ad",
  "#d9a0b5",
  "#b7a2df",
  "#d6cf83",
  "#e39797"
];

function renderShape(ctx, item) {
  if (!item?.points?.length) return;

  const points = item.points;
  const first = points[0];
  const last = points[points.length - 1];

  ctx.save();

  ctx.strokeStyle = item.color;
  ctx.fillStyle = item.color;
  ctx.lineWidth = item.size;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (item.tool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
  }

  ctx.beginPath();

  switch (item.tool) {
    case "pen":
    case "eraser":
      if (points.length === 1) {
        ctx.arc(
          first.x,
          first.y,
          item.size / 2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      } else {
        ctx.moveTo(first.x, first.y);

        points.slice(1).forEach(point => {
          ctx.lineTo(point.x, point.y);
        });

        ctx.stroke();
      }
      break;

    case "line":
      ctx.moveTo(first.x, first.y);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
      break;

    case "rectangle":
      ctx.strokeRect(
        first.x,
        first.y,
        last.x - first.x,
        last.y - first.y
      );
      break;

    case "circle": {
      const radius = Math.hypot(
        last.x - first.x,
        last.y - first.y
      );

      ctx.arc(
        first.x,
        first.y,
        radius,
        0,
        Math.PI * 2
      );

      ctx.stroke();
      break;
    }

    case "triangle":
      ctx.moveTo(
        (first.x + last.x) / 2,
        first.y
      );

      ctx.lineTo(last.x, last.y);
      ctx.lineTo(first.x, last.y);
      ctx.closePath();
      ctx.stroke();
      break;

    default:
      break;
  }

  ctx.restore();
}

export default function GestureCreation({
  enabled,
  landmarks,
  gesture,
  onCreateShape,
  onClearShapes,
  onModeChange
}) {
  const canvasRef = useRef(null);
  const activeRef = useRef(null);
  const itemsRef = useRef([]);
  const redoRef = useRef([]);
  const pointerRef = useRef(null);
  const smoothRef = useRef(null);
  const lastGestureRef = useRef("none");
  const lastCreatedRef = useRef(0);
  const mouseDrawingRef = useRef(false);

  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState("#ead7ad");
  const [size, setSize] = useState(5);
  const [drawingEnabled, setDrawingEnabled] = useState(false);
  const [status, setStatus] = useState("Ready");
  const [shape, setShape] = useState("cube");
  const [shapeSize, setShapeSize] = useState(1);
  const [count, setCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);

  const render = useCallback(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    itemsRef.current.forEach(item => {
      renderShape(ctx, item);
    });

    if (activeRef.current) {
      renderShape(ctx, activeRef.current);
    }

    const pointer = pointerRef.current;

    if (pointer) {
      ctx.save();

      ctx.beginPath();

      ctx.arc(
        pointer.x,
        pointer.y,
        10,
        0,
        Math.PI * 2
      );

      ctx.strokeStyle = "#ead7ad";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();

      ctx.arc(
        pointer.x,
        pointer.y,
        3,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = "#ead7ad";
      ctx.fill();

      ctx.restore();
    }
  }, []);

  const finishDrawing = useCallback(() => {
    if (!activeRef.current) return;

    itemsRef.current.push(activeRef.current);

    activeRef.current = null;
    redoRef.current = [];

    setCount(itemsRef.current.length);
    setRedoCount(0);
    setStatus("Drawing saved");

    render();
  }, [render]);

  const startDrawing = useCallback((point) => {
    activeRef.current = {
      tool,
      color,
      size: tool === "eraser" ? size * 5 : size,
      points: [point]
    };

    setStatus(
      tool === "eraser"
        ? "Erasing"
        : "Drawing"
    );

    render();
  }, [tool, color, size, render]);

  const moveDrawing = useCallback((point) => {
    const active = activeRef.current;

    if (!active) return;

    if (
      active.tool === "pen" ||
      active.tool === "eraser"
    ) {
      const previous =
        active.points[active.points.length - 1];

      if (
        Math.hypot(
          point.x - previous.x,
          point.y - previous.y
        ) < 1.5
      ) return;

      active.points.push(point);
    } else {
      active.points = [
        active.points[0],
        point
      ];
    }

    render();
  }, [render]);

  useEffect(() => {
    if (
      !enabled ||
      !drawingEnabled ||
      !Array.isArray(landmarks) ||
      landmarks.length < 21
    ) {
      pointerRef.current = null;
      smoothRef.current = null;
      lastGestureRef.current = "none";

      if (!mouseDrawingRef.current) {
        finishDrawing();
      }

      render();
      return;
    }

    const finger = landmarks[8];

    const raw = {
      x: Math.max(
        0,
        Math.min(WIDTH, (1 - finger.x) * WIDTH)
      ),

      y: Math.max(
        0,
        Math.min(HEIGHT, finger.y * HEIGHT)
      )
    };

    const previous = smoothRef.current;

    const point = previous
      ? {
          x: previous.x + (raw.x - previous.x) * 0.45,
          y: previous.y + (raw.y - previous.y) * 0.45
        }
      : raw;

    smoothRef.current = point;
    pointerRef.current = point;

    if (tool === "3d") {
      if (
        gesture === "pinch" &&
        lastGestureRef.current !== "pinch" &&
        Date.now() - lastCreatedRef.current > 600
      ) {
        lastCreatedRef.current = Date.now();

        onCreateShape?.({
          id: crypto.randomUUID(),
          type: shape,
          color,
          size: shapeSize,
          position: [
            (point.x / WIDTH - 0.5) * 6,
            (0.5 - point.y / HEIGHT) * 4,
            0
          ]
        });

        setStatus(`${shape} created`);
      }

      lastGestureRef.current = gesture;
      render();
      return;
    }

    if (gesture === "fist") {
      finishDrawing();
      setStatus("Drawing paused");
    } else {
      const freehand =
        tool === "pen" ||
        tool === "eraser";

      const shouldDraw = freehand
        ? gesture === "point"
        : gesture === "pinch";

      if (shouldDraw) {
        if (!activeRef.current) {
          startDrawing(point);
        } else {
          moveDrawing(point);
        }
      } else {
        finishDrawing();
      }
    }

    lastGestureRef.current = gesture;

    render();

  }, [
    enabled,
    drawingEnabled,
    landmarks,
    gesture,
    tool,
    shape,
    color,
    shapeSize,
    onCreateShape,
    startDrawing,
    moveDrawing,
    finishDrawing,
    render
  ]);

  function selectTool(nextTool) {
    finishDrawing();
    setTool(nextTool);
    setStatus("Tool selected");
  }

  function undo() {
    finishDrawing();

    const item = itemsRef.current.pop();

    if (!item) return;

    redoRef.current.push(item);

    setCount(itemsRef.current.length);
    setRedoCount(redoRef.current.length);
    setStatus("Undo completed");

    render();
  }

  function redo() {
    const item = redoRef.current.pop();

    if (!item) return;

    itemsRef.current.push(item);

    setCount(itemsRef.current.length);
    setRedoCount(redoRef.current.length);
    setStatus("Redo completed");

    render();
  }

  function clearCanvas() {
    activeRef.current = null;
    itemsRef.current = [];
    redoRef.current = [];
    pointerRef.current = null;

    setCount(0);
    setRedoCount(0);
    setStatus("Canvas cleared");

    render();
  }

  function downloadDrawing() {
    const output = document.createElement("canvas");

    output.width = WIDTH;
    output.height = HEIGHT;

    const ctx = output.getContext("2d");

    itemsRef.current.forEach(item => {
      renderShape(ctx, item);
    });

    if (activeRef.current) {
      renderShape(ctx, activeRef.current);
    }

    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#121210";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const link = document.createElement("a");

    link.download = `MorphiX-Drawing-${Date.now()}.png`;
    link.href = output.toDataURL("image/png");
    link.click();

    setStatus("Drawing exported");
  }

  function getMousePoint(event) {
    const rect =
      canvasRef.current.getBoundingClientRect();

    return {
      x: (event.clientX - rect.left) * WIDTH / rect.width,
      y: (event.clientY - rect.top) * HEIGHT / rect.height
    };
  }

  function handlePointerDown(event) {
    if (drawingEnabled && enabled) return;
    if (tool === "3d") return;

    mouseDrawingRef.current = true;

    event.currentTarget.setPointerCapture(
      event.pointerId
    );

    startDrawing(getMousePoint(event));
  }

  function handlePointerMove(event) {
    if (!mouseDrawingRef.current) return;

    moveDrawing(getMousePoint(event));
  }

  function handlePointerUp() {
    mouseDrawingRef.current = false;
    finishDrawing();
  }

  function createManualShape() {
    onCreateShape?.({
      id: crypto.randomUUID(),
      type: shape,
      color,
      size: shapeSize,
      position: [0, 0, 0]
    });

    setStatus(`${shape} created`);
  }

  return (
    <section className="mxgc">

      <header className="mxgc-header">
        <div>
          <span className="mxgc-kicker">
            MORPHIX / CREATIVE INTERACTION
          </span>

          <h2>Gesture Creation Studio</h2>

          <p>
            Draw, write and create using your hands.
          </p>
        </div>

        <button
          className={`mxgc-activate ${
            drawingEnabled ? "active" : ""
          }`}
          onClick={() => {
            finishDrawing();
            const next = !drawingEnabled;
            setDrawingEnabled(next);
            onModeChange?.(next);
          }}
        >
          <Hand size={18} />

          {drawingEnabled
            ? "Disable Gesture Drawing"
            : "Enable Gesture Drawing"}
        </button>
      </header>

      <div className="mxgc-workspace">

        <aside className="mxgc-sidebar">

          <span className="mxgc-label">
            DRAWING TOOLS
          </span>

          <div className="mxgc-tools">
            {tools.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={tool === id ? "selected" : ""}
                onClick={() => selectTool(id)}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}

            <button
              className={tool === "3d" ? "selected" : ""}
              onClick={() => selectTool("3d")}
            >
              <Box size={18} />
              <span>3D Shapes</span>
            </button>
          </div>

          <div className="mxgc-divider" />

          <span className="mxgc-label">
            COLOUR PALETTE
          </span>

          <div className="mxgc-colors">
            {colors.map(value => (
              <button
                key={value}
                title={value}
                aria-label={`Select colour ${value}`}
                className={color === value ? "selected" : ""}
                style={{ background: value }}
                onClick={() => {
                  finishDrawing();
                  setColor(value);
                }}
              />
            ))}
          </div>

          <label className="mxgc-custom-color">
            Custom colour

            <input
              type="color"
              value={color}
              onChange={event => {
                finishDrawing();
                setColor(event.target.value);
              }}
            />
          </label>

          <div className="mxgc-divider" />

          <label className="mxgc-range-label">
            Brush thickness
            <strong>{size}px</strong>
          </label>

          <input
            type="range"
            min="1"
            max="30"
            value={size}
            onChange={event => {
              finishDrawing();
              setSize(Number(event.target.value));
            }}
          />

          {tool === "3d" && (
            <div className="mxgc-shape-settings">

              <span className="mxgc-label">
                3D GEOMETRY
              </span>

              <select
                value={shape}
                onChange={event =>
                  setShape(event.target.value)
                }
              >
                <option value="cube">Cube</option>
                <option value="sphere">Sphere</option>
                <option value="cone">Cone</option>
                <option value="cylinder">Cylinder</option>
                <option value="torus">Torus</option>
              </select>

              <label className="mxgc-range-label">
                Object size
                <strong>{shapeSize}</strong>
              </label>

              <input
                type="range"
                min="0.3"
                max="2"
                step="0.1"
                value={shapeSize}
                onChange={event =>
                  setShapeSize(Number(event.target.value))
                }
              />

              <button onClick={createManualShape}>
                <Box size={16} />
                Create Shape
              </button>

              <button onClick={onClearShapes}>
                <Trash2 size={16} />
                Clear 3D Shapes
              </button>

            </div>
          )}

        </aside>

        <div className="mxgc-main">

          <div className="mxgc-toolbar">

            <div className="mxgc-status">
              <span />
              {status}
            </div>

            <div className="mxgc-actions">

              <button
                title="Undo"
                disabled={!count}
                onClick={undo}
              >
                <Undo2 size={17} />
              </button>

              <button
                title="Redo"
                disabled={!redoCount}
                onClick={redo}
              >
                <Redo2 size={17} />
              </button>

              <button
                title="Clear drawing"
                onClick={clearCanvas}
              >
                <Trash2 size={17} />
              </button>

              <button
                title="Export PNG"
                onClick={downloadDrawing}
              >
                <Download size={17} />
              </button>

            </div>

          </div>

          <div className="mxgc-canvas-wrap">

            <canvas
              ref={canvasRef}
              width={WIDTH}
              height={HEIGHT}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onLostPointerCapture={handlePointerUp}
            />

            {!count && status === "Ready" && (
              <div className="mxgc-empty">
                <Pencil size={34} strokeWidth={1} />
                <h3>Your imagination starts here</h3>
                <p>Use gestures or draw with your mouse.</p>
              </div>
            )}

            <span className="mxgc-canvas-tag">
              CREATIVE CANVAS
            </span>

          </div>

          <footer className="mxgc-footer">
            <span>
              {count} drawing elements
            </span>

            <span>
              {drawingEnabled && enabled
                ? "Gesture input active"
                : "Mouse input active"}
            </span>
          </footer>

        </div>

      </div>

      <div className="mxgc-instructions">

        <article>
          <Pencil size={21} />
          <div>
            <strong>Point to draw</strong>
            <p>Extend your index finger to write freely.</p>
          </div>
        </article>

        <article>
          <Hand size={21} />
          <div>
            <strong>Pinch to create</strong>
            <p>Pinch and move to draw geometric shapes.</p>
          </div>
        </article>

        <article>
          <Box size={21} />
          <div>
            <strong>Release to finish</strong>
            <p>Release the gesture to complete your drawing.</p>
          </div>
        </article>

      </div>

    </section>
  );
}
