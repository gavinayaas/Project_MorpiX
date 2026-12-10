import { Suspense } from "react";

import {
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";

import WorkspaceLayout from "./components/WorkspaceLayout";
import { moduleRegistry } from "./components/modules/moduleRegistry";
import { getToken } from "./services/auth";

import "./styles/Combined.css";
import "./styles/WorkspacePremium.css";
import "./styles/Member2Premium.css";

function ProtectedRoute({ children }) {
  return getToken()
    ? children
    : <Navigate to="/login" replace />;
}

function Shell() {
  const location = useLocation();

  return (
    <WorkspaceLayout>
      <Suspense
        fallback={
          <div
            style={{
              minHeight: "60vh",
              display: "grid",
              placeItems: "center",
              color: "#f5bc80",
            }}
          >
            Preparing your creative universe...
          </div>
        }
      >
        <div
          key={location.pathname}
          style={{
            width: "100%",
            minWidth: 0,
            animation: "obPageReveal .45s ease both",
          }}
        >
          <Outlet />
        </div>
      </Suspense>
    </WorkspaceLayout>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/app" element={<ProtectedRoute><Shell /></ProtectedRoute>}>
        <Route
          index
          element={<Navigate to="dashboard" replace />}
        />

        <Route
          path="dashboard"
          element={<Dashboard />}
        />

        {Object.entries(moduleRegistry).map(([key, Page]) => (
          <Route
            key={key}
            path={key}
            element={<Page />}
          />
        ))}
      </Route>

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}