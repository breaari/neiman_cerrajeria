import { IoLockOpen, IoLockClosed } from "react-icons/io5";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { login, clearAuthMessages } from "../../redux/users.slice";
import { useNavigate } from "react-router-dom";
import logo from "../../assets/logo.png";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false); // 👈 NUEVO

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { authStatus, authUser, error } = useSelector((s) => s.users);

  const loading = authStatus === "loading";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (loading) return;
    dispatch(login({ email, password }));
  };

  useEffect(() => {
    if (authUser) navigate("/dashboard", { replace: true });
  }, [authUser, navigate]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        dispatch(clearAuthMessages());
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [error, dispatch]);

  return (
    <div className="min-h-screen flex justify-center items-center bg-gray-100">
      <div className="bg-white w-full max-w-sm p-8 rounded-xl shadow">

        <div className="flex flex-col items-center mb-6">
          <img src={logo} alt="logo" className="w-28 mb-3 rounded-full" />
          <h2 className="text-xl font-semibold text-gray-800">Iniciar sesión</h2>
        </div>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          
          {/* EMAIL */}
          <input
            type="email"
            placeholder="Correo electrónico"
            className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />

          {/* CONTRASEÑA CON OJO */}
          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              placeholder="Contraseña"
              className="px-4 py-3 w-full border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              onClick={() => setShowPass((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition"
            >
              {showPass ? (
                <IoLockOpen size={22} />
              ) : (
                <IoLockClosed size={22} />
              )}
            </button>
          </div>

          {/* ERROR */}
          {error && (
            <div className="bg-red-100 text-red-700 text-sm py-2 px-3 rounded-lg text-center">
              {error}
            </div>
          )}

          {/* BOTÓN */}
          <button
            type="submit"
            disabled={loading}
            className="bg-amarillo hover:bg-yellow-600 transition text-white py-3 rounded-lg font-medium disabled:opacity-60"
          >
            {loading ? "Ingresando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
