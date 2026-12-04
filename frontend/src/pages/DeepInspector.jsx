import Frame from "../components/modules/ModuleFrame";
import ModelViewer from "../viewer/ModelViewer";
import { useSearchParams } from "react-router-dom";
export default function DeepInspector() {
  const [p] = useSearchParams();
  return (
    <Frame
      title="Deep 3D Inspector"
      description="Actual mesh statistics and point-to-point measurements."
    >
      <ModelViewer
        modelUrl={p.get("model") || "/models/household/Telescope.glb"}
      />
    </Frame>
  );
}
