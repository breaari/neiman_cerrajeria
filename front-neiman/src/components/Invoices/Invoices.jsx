// src/panel/panel.jsx
import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Navbar } from "../navbar/navbar";
import UploadInvoice from "./uploadInvoice";
import InvoicesTable from "./InvoicesTable";

export default function Invoices() {
  // usuario logueado (email + name + id)
  const authUser = useSelector((s) => s.users.authUser);

  // pestaña activa en navbar
  const [activeTab, setActiveTab] = useState("facturas");

  const handleCargarFactura = () => {
    console.log("Cargar factura");
  };

  return (
    <div className="page">
      
      {/* NAVBAR ya sin roles */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <main className="container-xl">
        
        {/* Encabezado */}
        <section className="band-yellow">
          <div className="panel-row">
              <h2 className="text-xl md:text-2xl font-semibold">
                Facturas
              </h2>
            <UploadInvoice onClick={handleCargarFactura}>
              + Cargar Factura
            </UploadInvoice>
          </div>
        </section>

        {/* Tabla de facturas */}
        <section className="mt-5">
          <InvoicesTable />
        </section>
      </main>
    </div>
  );
}
