import { useSearchParams } from "react-router-dom";
import ModelViewer from "../viewer/ModelViewer";

export default function Studio() {
  const [params] = useSearchParams();

  const modelUrl =
    params.get("model") ||
    "/models/household/Telescope.glb";

  return (
    <section
      className="morphix-studio-page"
      style={{
        width: "100%",
        minWidth: 0,
        minHeight: 0,
      }}
    >
      <ModelViewer modelUrl={modelUrl} />
    </section>
  );
}