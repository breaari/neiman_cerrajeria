// src/components/panel/Navbar.jsx
import React, { Fragment, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useNavigate } from "react-router-dom";
import { Dialog, Transition } from "@headlessui/react";
import { logout } from "../../redux/users.slice";
import logo from "../../assets/logo.png";
import { IoMenu } from "react-icons/io5";

export function Navbar({ activeTab, setActiveTab }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const authUser = useSelector((s) => s.users.authUser);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeBtnRef = useRef(null);

  // Tabs fijas (ya no hay roles)
  const tabs = [
    { key: "facturas", label: "Facturas", path: "/dashboard" },
    { key: "proveedores", label: "Proveedores", path: "/providers" },
    { key: "cuenta", label: "Mi cuenta", path: "/account" },
  ];

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login", { replace: true });
  };
  const initial = authUser?.name?.[0]?.toUpperCase() || "U";

  return (
    <nav className="w-full bg-black text-white shadow-md">
      <div className="max-w-6xl mx-auto px-3 md:px-0 py-2 flex items-center justify-between gap-3">
        {/* LOGO + TÍTULO */}
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-3 hover:opacity-90 overflow-hidden max-h-14"
        >
          <img
            src={logo}
            alt="logo"
            className="md:h-[230px] h-[175px] w-auto object-contain"
          />
          <span className="hidden md:inline text-lg font-semibold">
            Gestor de facturación
          </span>
        </button>

        {/* DESKTOP TABS */}
        <div className="hidden md:flex items-center gap-2">
          {tabs.map((t) => (
            <NavLink
              key={t.key}
              to={t.path}
              onClick={() => setActiveTab(t.key)}
              className={({ isActive }) =>
                `px-3 py-2 rounded-md text-sm ${
                  isActive || activeTab === t.key
                    ? "bg-white/10 text-white"
                    : "text-white/80 hover:text-white hover:bg-white/10"
                }`
              }
            >
              {t.label}
            </NavLink>
          ))}

          {/* AVATAR + LOGOUT */}
          <div className="pl-3 ml-2 border-l border-white/20 flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-full bg-slate-200 text-slate-800 grid place-items-center font-bold"
              title={authUser?.name}
            >
              {initial}
            </div>
            <button
              onClick={handleLogout}
              className="text-sm text-white/80 hover:text-white underline underline-offset-4"
            >
              Cerrar sesión
            </button>
          </div>
        </div>

        {/* MOBILE BUTTON */}
        <div className="md:hidden flex items-center gap-2">
          <button
            className="p-2 rounded-md bg-white/10 hover:bg-white/20"
            onClick={() => setMenuOpen(true)}
          >
            <IoMenu className="text-[27px]"/>
          </button>
        </div>
      </div>

      {/* MOBILE MENU */}
      <Transition show={menuOpen} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-50"
          initialFocus={closeBtnRef}
          onClose={setMenuOpen}
        >
          <Transition.Child
            as={Fragment}
            enter="transition-opacity duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/40" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-hidden">
            <div className="absolute inset-y-0 right-0 flex max-w-full pl-10">
              <Transition.Child
                as={Fragment}
                enter="transform transition duration-250"
                enterFrom="translate-x-full"
                enterTo="translate-x-0"
                leave="transform transition duration-200"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full"
              >
                <Dialog.Panel className="w-screen max-w-sm bg-white text-slate-900 shadow-xl">
                  {/* Encabezado mobile */}
                  <div className="flex items-center justify-between px-4 py-3 border-b">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-amarillo text-white grid place-items-center font-bold">
                        {initial}
                      </div>
                      <Dialog.Title className="text-base font-semibold">
                        {authUser?.name ?? "Mi cuenta"}
                      </Dialog.Title>
                    </div>
                    <button
                      ref={closeBtnRef}
                      onClick={() => setMenuOpen(false)}
                      className="p-2 rounded-md hover:bg-slate-100"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Items */}
                  <nav className="flex flex-col p-3">
                    {tabs.map((t) => (
                      <button
                        key={t.key}
                        onClick={() => {
                          navigate(t.path);
                          setActiveTab(t.key);
                          setMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-3 rounded-lg mb-1 text-sm font-medium ${
                          activeTab === t.key
                            ? "bg-amarillo text-white"
                            : "hover:bg-slate-100"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}

                    <div className="my-2 border-t" />

                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-3 rounded-lg text-sm font-semibold text-white bg-rojo hover:bg-rose-700"
                    >
                      Salir
                    </button>
                  </nav>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </nav>
  );
}
