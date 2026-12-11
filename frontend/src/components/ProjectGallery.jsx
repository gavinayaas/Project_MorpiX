import {
  useEffect,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Box,
  Plus,
  RefreshCw,
  LoaderCircle,
  Layers3,
  Trash2,
  X,
} from "lucide-react";

import { request } from "../services/moduleApi";
import { getToken } from "../services/auth";
import { thumbnail } from "./modelThumbnail";

import "../styles/ProjectGallery.css";

function ProjectThumbnail({ url, name }) {
  const element = useRef(null);

  const [visible, setVisible] = useState(false);
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!element.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "150px" }
    );

    observer.observe(element.current);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !url) return;

    let cancelled = false;
    let objectUrl;

    const controller = new AbortController();

    setImage("");
    setFailed(false);

    async function load() {
      try {
        const token = getToken();

        const modelPath = new URL(
          url,
          window.location.origin
        ).pathname;

        if (!modelPath.startsWith("/api/jobs/")) {
          throw new Error("Invalid project model URL");
        }

        const response = await fetch(modelPath, {
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {},
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Model unavailable");
        }

        const blob = await response.blob();

        if (cancelled) return;

        objectUrl = URL.createObjectURL(blob);

        const preview = await thumbnail(objectUrl);

        if (!cancelled) {
          setImage(preview);
        }
      } catch (error) {
        if (!cancelled) {
          setFailed(true);
        }
      } finally {
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [url, visible]);

  return (
    <div
      ref={element}
      className="mxpg-preview"
    >
      <div className="mxpg-orbit mxpg-orbit-one" />
      <div className="mxpg-orbit mxpg-orbit-two" />
      <div className="mxpg-floor" />
      <div className="mxpg-spotlight" />

      <span className="mxpg-format">GLB</span>

      {image ? (
        <img
          src={image}
          alt={`${name} 3D model`}
          className="mxpg-model-image"
        />
      ) : (
        <div className="mxpg-placeholder">
          {failed ? (
            <>
              <Box size={40} strokeWidth={1} />
              <small>Preview unavailable</small>
            </>
          ) : (
            <>
              <LoaderCircle
                size={28}
                className="mxpg-spinner"
              />
              <small>Rendering preview</small>
            </>
          )}
        </div>
      )}

      <div className="mxpg-preview-label">
        <span />
        3D ASSET
      </div>
    </div>
  );
}

function ProjectCard({ project, onDelete }) {
  const name = project.filename
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ");

  const date = new Date(
    project.created_at
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const path = new URL(
    project.glb_download_url,
    window.location.origin
  ).pathname;

  const studioUrl =
    `/app/studio?model=${encodeURIComponent(path)}`;

  return (
    <article className="mxpg-card">
      <Link
        to={studioUrl}
        className="mxpg-card-link"
        title={`Open ${name} in Studio`}
      >
      <ProjectThumbnail
        url={path}
        name={name}
      />

      <div className="mxpg-card-info">
        <div className="mxpg-card-title">
          <h3>{name}</h3>

          <span className="mxpg-open">
            <ArrowUpRight size={17} />
          </span>
        </div>

        <div className="mxpg-meta">
          <span>{date}</span>
          <span>Generated</span>
        </div>

        <div className="mxpg-engine">
          <span />
          {project.engine || "AI Reconstruction"}
        </div>
      </div>
      </Link>

      <button
        type="button"
        className="mxpg-delete-button"
        title="Delete project"
        aria-label={`Delete ${name}`}
        onClick={() => onDelete(project)}
      >
        <Trash2 size={17} strokeWidth={1.8} />
        <span>Delete</span>
      </button>
    </article>
  );
}

export default function ProjectGallery({
  layout = "carousel",
}) {
  const track = useRef(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await request(
        `/api/jobs/${encodeURIComponent(deleteTarget.job_id)}`,
        { method: "DELETE" }
      );

      setProjects(previous =>
        previous.filter(
          item => item.job_id !== deleteTarget.job_id
        )
      );

      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeleting(false);
    }
  }

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const [position, setPosition] = useState({
    left: false,
    right: false,
  });

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    request("/api/jobs", {
      signal: controller.signal,
    })
      .then(data => {
        if (!controller.signal.aborted) {
          setProjects(
            data.filter(
              project =>
                project.status === "completed" &&
                project.glb_download_url
            )
          );
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setError(error.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [revision]);

  function updatePosition() {
    const node = track.current;

    if (!node) return;

    setPosition({
      left: node.scrollLeft > 5,
      right:
        node.scrollLeft + node.clientWidth <
        node.scrollWidth - 5,
    });
  }

  useEffect(() => {
    const node = track.current;

    if (!node) return;

    updatePosition();

    const observer = new ResizeObserver(
      updatePosition
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [projects, loading]);

  function scroll(direction) {
    const node = track.current;

    if (!node) return;

    const card = node.querySelector(".mxpg-card");

    const distance = card
      ? card.getBoundingClientRect().width + 16
      : 250;

    node.scrollBy({
      left: direction * distance,
      behavior: window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches ? "auto" : "smooth",
    });
  }

  return (
    <div className={`mxpg-gallery mxpg-${layout}`}>

      {deleteTarget && (
        <div className="mxpg-delete-overlay">
          <section
            className="mxpg-delete-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mxpg-delete-title"
          >
            <button
              type="button"
              className="mxpg-dialog-close"
              aria-label="Close confirmation"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              <X size={20} />
            </button>

            <div className="mxpg-delete-icon">
              <Trash2 size={28} strokeWidth={1.5} />
            </div>

            <h2 id="mxpg-delete-title">
              Delete this project?
            </h2>

            <p>
              <strong>{deleteTarget.filename}</strong>
              {" "}will be removed from your Projects
              and My Models collection.
            </p>

            <small>This action cannot be undone from the workspace.</small>

            {deleteError && (
              <p className="mxpg-delete-error">
                {deleteError}
              </p>
            )}

            <div className="mxpg-dialog-actions">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="mxpg-confirm-delete"
                disabled={deleting}
                onClick={confirmDelete}
              >
                <Trash2 size={16} />
                {deleting ? "Deleting..." : "Delete project"}
              </button>
            </div>
          </section>
        </div>
      )}


      <div className="mxpg-toolbar">
        <div className="mxpg-count">
          <Layers3 size={15} />
          {projects.length}{" "}
          {projects.length === 1
            ? "creation"
            : "creations"}
        </div>

        <div className="mxpg-controls">
          <button
            type="button"
            title="Refresh projects"
            aria-label="Refresh projects"
            onClick={() => setRevision(v => v + 1)}
            disabled={loading}
          >
            <RefreshCw
              size={15}
              className={loading ? "mxpg-spinner" : ""}
            />
          </button>

          {layout === "carousel" && (
            <>
              <button
                type="button"
                aria-label="Previous projects"
                disabled={!position.left}
                onClick={() => scroll(-1)}
              >
                <ChevronLeft size={19} />
              </button>

              <button
                type="button"
                aria-label="Next projects"
                disabled={!position.right}
                onClick={() => scroll(1)}
              >
                <ChevronRight size={19} />
              </button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="mxpg-track">
          {[1, 2, 3].map(id => (
            <div
              key={id}
              className="mxpg-skeleton"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mxpg-empty">
          <FolderOpen size={38} />
          <h3>Unable to load projects</h3>
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setRevision(v => v + 1)}
          >
            Try again
          </button>
        </div>
      ) : projects.length === 0 ? (
        <div className="mxpg-empty">
          <div className="mxpg-empty-icon">
            <FolderOpen size={37} strokeWidth={1.2} />
          </div>

          <h3>Your collection starts here.</h3>

          <p>
            Generate a 3D model and it will
            automatically appear in your projects.
          </p>

          <Link to="/app/creation">
            <Plus size={16} />
            Create your first model
          </Link>
        </div>
      ) : (
        <div
          ref={track}
          className="mxpg-track"
          onScroll={updatePosition}
        >
          {projects.map(project => (
            <ProjectCard
              key={project.job_id}
              project={project}
              onDelete={item => {
                setDeleteError("");
                setDeleteTarget(item);
              }}
            />
          ))}
        </div>
      )}

      {layout === "carousel" && (
        <div className="mxpg-footer">
          <span>YOUR CREATIVE COLLECTION</span>

          <Link to="/app/models">
            View all models
            <ArrowUpRight size={15} />
          </Link>
        </div>
      )}
    </div>
  );
}
