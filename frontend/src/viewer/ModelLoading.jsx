
import "./ModelLoading.css";

export default function ModelLoading() {
  return (
    <div className="mx-loading-overlay">
      <div
        className="mx-model-loading"
        role="status"
        aria-live="polite"
      >
        <div className="mx-loading-waves" />
        <div className="mx-loading-ambient" />
        <div className="mx-loading-scan" />

        <div className="mx-loading-brand">
          MORPHIX / WORKSPACE
        </div>

        <div className="mx-loading-content">
          <div className="mx-loading-orbit">
            <div className="mx-loading-ring" />
            <div className="mx-loading-ring-secondary" />

            <svg
              viewBox="0 0 60 60"
              className="mx-loading-cube"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            >
              <path d="
                M30 5 L52 18 L52 43
                L30 56 L8 43 L8 18 Z
                M8 18 L30 31 L52 18
                M30 31 L30 56
                M30 5 L30 31
                M8 43 L30 30 L52 43
              " />
            </svg>
          </div>

          <h2>Preparing your 3D model</h2>

          <p>
            Loading geometry and initializing workspace
          </p>

          <div className="mx-loading-progress">
            <span />
          </div>

          <div className="mx-loading-engine">
            <i />
            MORPHIX ENGINE
          </div>
        </div>
      </div>
    </div>
  );
}
