// src/panel/InvoicesTable.jsx
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchInvoices,
  deleteInvoice,
  toggleInvoiceStatus,
  setFilters,
  setPage,
  resetFilters,
} from "../../redux/invoices.slice";
import InvoiceVehicleDocsModal from "./invoiceVehicleDocsModal";
import { FaPaperclip } from "react-icons/fa";

import { FaTrash, FaCheckCircle, FaBan, FaEye } from "react-icons/fa";
import { FaChevronDown } from "react-icons/fa6";
import EditInvoice from "./editInvoice";

export default function InvoicesTable() {
  const dispatch = useDispatch();

  const { items, total, pagination, filters } = useSelector((s) => s.invoices);

  const [providers, setProviders] = useState([]);
  const [expandedId, setExpandedId] = useState(null);

  const [q, setQ] = useState(filters.q || "");
  const [companyId, setCompanyId] = useState(filters.company_id || "");
  const [statusFilter, setStatusFilter] = useState(
    filters.payment_status || "",
  );
  const [dateFrom, setDateFrom] = useState(filters.date_from || "");
  const [dateTo, setDateTo] = useState(filters.date_to || "");

  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    dispatch(fetchInvoices());
    loadProviders();
  }, []);

  const loadProviders = async () => {
    try {
      const r = await fetch(
        import.meta.env.VITE_API_PROVIDERS_URL ||
          "https://neimancerrajeriadelautomotor.com/backphp-neiman/providers/providers.php",
      );
      const data = await r.json();
      setProviders(data.providers || []);
    } catch (e) {
      console.error("Error loading providers", e);
    }
  };

  useEffect(() => {
    dispatch(
      setFilters({
        q,
        company_id: companyId,
        payment_status: statusFilter,
        date_from: dateFrom,
        date_to: dateTo,
      }),
    );
    dispatch(setPage(1));
    dispatch(fetchInvoices());
  }, [q, companyId, statusFilter, dateFrom, dateTo]);

  const handleResetFilters = () => {
    setQ("");
    setCompanyId("");
    setStatusFilter("");
    setDateFrom("");
    setDateTo("");

    dispatch(resetFilters());
    dispatch(fetchInvoices());
  };

  const niceDate = (d) => {
    if (!d) return "—";
    const dt = new Date(d);
    return dt.toLocaleDateString("es-AR");
  };

  const absoluteFilePath = (path) => {
    if (!path) return null;
    if (path.startsWith("http")) return path;
    return "https://neimancerrajeriadelautomotor.com/backphp-neiman" + path;
  };

  const handleToggleStatus = async (id, current) => {
    try {
      await dispatch(
        toggleInvoiceStatus({ id, currentStatus: current }),
      ).unwrap();
      dispatch(fetchInvoices());
    } catch (err) {
      alert(err?.message || "Error cambiando estado");
    }
  };

  const confirmDelete = async () => {
    try {
      await dispatch(deleteInvoice({ id: deleteId })).unwrap();
      setDeleteId(null);
      dispatch(fetchInvoices());
    } catch (err) {
      alert(err?.message || "Error al eliminar factura");
    }
  };

  const currentPage = Math.floor(pagination.offset / pagination.limit) + 1;
  const totalPages = Math.ceil(total / pagination.limit);

  useEffect(() => {
    dispatch(fetchInvoices());
  }, [pagination.offset]);

  return (
    <div className="p-4 md:p-5">
      {/* FILTROS */}
      <section className="mb-5">
        <div className="rounded-md bg-white p-4 md:p-5">
          <label className="field-label mb-2">Filtros de facturas</label>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-2">
            <div className="flex flex-col">
              <label className="field-label mb-1">Buscar</label>
              <input
                type="search"
                placeholder="Comprobante / patente / siniestro"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="select rounded-md border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="flex flex-col">
              <label className="field-label mb-1">Compañía</label>
              <select
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              >
                <option value="">Todas</option>
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.company_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label className="field-label mb-1">Estado</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              >
                <option value="">Todos</option>
                <option value="Pendiente">Pendiente</option>
                <option value="Pagado">Pagado</option>
              </select>
            </div>

            <div className="flex flex-col">
              <label className="field-label mb-1">Fecha de emisión</label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-1/2 rounded-md border border-slate-300 px-2 py-2"
                />
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-1/2 rounded-md border border-slate-300 px-2 py-2"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end mt-4">
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
            >
              Limpiar filtros
            </button>
          </div>
        </div>
      </section>

      {/* TABLA */}
      <div className="card mt-2">
        <div className="overflow-x-auto">
          <table className="table">
            <thead className="thead">
              <tr>
                <Th>Fecha de emisión</Th>
                <Th className="hidden md:table-cell">Compañía</Th>
                <Th className="hidden md:table-cell">Estado</Th>
                <Th className="hidden md:table-cell">Cargada?</Th>
                <Th className="hidden md:table-cell">Fecha estimada</Th>
                <Th>Comprobante</Th>
                <Th className="text-right">Acciones</Th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {items.map((inv) => (
                <React.Fragment key={inv.id}>
                  {/* FILA PRINCIPAL */}
                  <tr className="hover:bg-slate-50 group">
                    <Td>{niceDate(inv.invoice_date)}</Td>

                    <Td className="hidden md:table-cell">
                      {inv.company_name ||
                        providers.find((p) => p.id == inv.company_id)
                          ?.company_name ||
                        "—"}
                    </Td>

                    <Td className="hidden md:table-cell">
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          inv.payment_status === "Pagado"
                            ? "bg-green-100 text-green-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {inv.payment_status}
                      </span>
                    </Td>

                    <Td className="hidden md:table-cell">
                      {inv.insured_system ? "Sí" : "No"}
                    </Td>

                    <Td className="hidden md:table-cell">
                      {niceDate(inv.estimated_payment_date)}
                    </Td>

                    <Td>{inv.voucher_number || "—"}</Td>

                    <Td>
                      <div className="flex items-center gap-3">
                        {inv.archive_path ? (
                          <a
                            href={absoluteFilePath(inv.archive_path)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-600 hover:text-slate-800 text-xl"
                          >
                            <FaEye />
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}

                        <EditInvoice invoice={inv} />

                        <InvoiceVehicleDocsModal
                          invoiceId={inv.id}
                          trigger={
                            <FaPaperclip
                              className={
                                inv.vehicle_docs_count > 0
                                  ? "text-slate-700"
                                  : "text-slate-400"
                              }
                            />
                          }
                        />

                        <button
                          onClick={() =>
                            handleToggleStatus(inv.id, inv.payment_status)
                          }
                          className={`text-lg ${
                            inv.payment_status === "Pendiente"
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {inv.payment_status === "Pendiente" ? (
                            <FaCheckCircle />
                          ) : (
                            <FaBan />
                          )}
                        </button>

                        <button
                          className="text-rose-600 text-lg"
                          onClick={() => setDeleteId(inv.id)}
                        >
                          <FaTrash />
                        </button>

                        <button
                          className={`text-xl transition-transform ${
                            expandedId === inv.id ? "rotate-180" : ""
                          }`}
                          onClick={() =>
                            setExpandedId(expandedId === inv.id ? null : inv.id)
                          }
                        >
                          <FaChevronDown />
                        </button>
                      </div>
                    </Td>
                  </tr>

                  {/* FILA EXPANDIDA */}
                  {expandedId === inv.id && (
                    <tr>
                      <Td colSpan={7} className="bg-slate-50 p-0">
                        <div className="p-4 text-sm space-y-3">
                          {/* MOBILE */}
                          <div className="md:hidden space-y-2 text-slate-700">
                            <div>
                              <strong>Compañía:</strong>{" "}
                              {inv.company_name ||
                                providers.find((p) => p.id == inv.company_id)
                                  ?.company_name ||
                                "—"}
                            </div>

                            <div>
                              <strong>Estado:</strong> {inv.payment_status}
                            </div>

                            <div>
                              <strong>Cargada:</strong>{" "}
                              {inv.insured_system ? "Sí" : "No"}
                            </div>

                            <div>
                              <strong>Fecha estimada:</strong>{" "}
                              {niceDate(inv.estimated_payment_date)}
                            </div>

                            <div>
                              <strong>Fecha de carga:</strong>{" "}
                              {niceDate(inv.upload_date)}
                            </div>

                            <div>
                              <strong>N° siniestro:</strong>{" "}
                              {inv.siniestro_number || "—"}
                            </div>

                            <div>
                              <strong>Modelo:</strong>{" "}
                              {inv.vehicle_model || "—"}
                            </div>

                            <div>
                              <strong>Patente:</strong>{" "}
                              {inv.license_plate || "—"}
                            </div>

                            <div>
                              <strong>Observaciones:</strong>{" "}
                              {inv.observations || "—"}
                            </div>
                          </div>

                          {/* DESKTOP */}
                          <div className="hidden md:block">
                            <div className="flex flex-wrap gap-x-6 gap-y-2 mb-2">
                              <span>
                                <strong>Siniestro:</strong>{" "}
                                {inv.siniestro_number || "—"}
                              </span>

                              <span>
                                <strong>Modelo:</strong>{" "}
                                {inv.vehicle_model || "—"}
                              </span>

                              <span>
                                <strong>Patente:</strong>{" "}
                                {inv.license_plate || "—"}
                              </span>

                              <span>
                                <strong>Fecha de carga:</strong>{" "}
                                {niceDate(inv.upload_date)}
                              </span>
                            </div>

                            <div>
                              <strong>Observaciones:</strong>{" "}
                              {inv.observations || "—"}
                            </div>
                          </div>
                        </div>
                      </Td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINACIÓN */}
      <div className="mt-4 flex items-center justify-between text-sm">
        <div className="text-slate-500">
          Mostrando {pagination.offset + 1} -{" "}
          {Math.min(pagination.offset + pagination.limit, total)} de {total}
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={currentPage === 1}
            onClick={() => dispatch(setPage(currentPage - 1))}
            className="px-2 py-1 border rounded-md disabled:opacity-60"
          >
            Anterior
          </button>

          <button
            disabled={currentPage >= totalPages}
            onClick={() => dispatch(setPage(currentPage + 1))}
            className="px-2 py-1 border rounded-md disabled:opacity-60"
          >
            Siguiente
          </button>
        </div>
      </div>

      {/* MODAL DELETE */}
      {deleteId && (
        <div className="modal">
          <div className="modal-overlay" onClick={() => setDeleteId(null)} />
          <div className="modal-center">
            <div className="modal-card p-6 space-y-4">
              <h3 className="text-lg font-semibold">¿Eliminar factura?</h3>
              <p className="text-slate-600">
                Esta acción no se puede deshacer.
              </p>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  onClick={() => setDeleteId(null)}
                  className="px-4 py-2 border border-slate-300 rounded-md"
                >
                  Cancelar
                </button>

                <button
                  onClick={confirmDelete}
                  className="px-4 py-2 bg-rose-600 text-white rounded-md hover:bg-rose-700"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Th({ children, className = "" }) {
  return <th className={`th ${className}`}>{children}</th>;
}

function Td({ children, className = "", ...props }) {
  return (
    <td className={`td ${className}`} {...props}>
      {children}
    </td>
  );
}
