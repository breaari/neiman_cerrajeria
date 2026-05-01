// src/components/UserAuthentication.jsx
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

export default function UserAuthentication({ children }) {
  const location = useLocation();
  const { authUser, authStatus } = useSelector((s) => s.users);

  const isAuthenticated = !!authUser?.id;

  // Mientras Redux está cargando el usuario persistido, evitar redirect
  if (authStatus === "loading") {
    return (
      <div className="w-full h-screen flex items-center justify-center text-gray-600">
        Cargando...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children ?? <Outlet />;
}
