// src/components/panel/Providers.jsx
import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Navbar } from "../navbar/navbar";
import ProvidersTable from "./providersTable";
import AddProvider from "./addProvider";

export default function Providers() {
  const authUser = useSelector((s) => s.users.authUser);
  const isLogged = !!authUser; // Solo verificar si está logueado

  const [activeTab, setActiveTab] = useState("proveedores");

  if (!isLogged) {
    return (
      <div className="p-10 text-center text-red-600">
        Debes iniciar sesión para acceder a esta sección.
      </div>
    );
  }

  return (
    <div className="page">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <main className="container-xl">
        {/* Banda superior */}
        <section className="band-yellow">
          <div className="panel-row">
            <h2 className="text-xl md:text-2xl font-semibold">Proveedores</h2>

            <AddProvider>
              + Nuevo proveedor
            </AddProvider>
          </div>
        </section>

        {/* Tabla */}
        <section className="mt-5">
          <ProvidersTable />
        </section>
      </main>
    </div>
  );
}
