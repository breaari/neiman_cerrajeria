// src/components/providers/ProvidersTable.jsx
import React, { useEffect, useMemo, useState } from "react";
import { FaEdit, FaBan, FaCheckCircle } from "react-icons/fa";

import { useDispatch, useSelector } from "react-redux";
import {
  fetchProviders,
  deleteProvider,
  setFilters,
  setPage,
  resetFilters,
} from "../../redux/providers.slice";
import { formatCuit } from "../utils";
import EditProvider from "./editProvider";

const getErrorText = (err) => {
  if (!err && err !== 0) return "";
  if (typeof err === "string") return err;
  if (err?.message) return err.message;
  if (err?.error) return err.error;
  if (err?.detail) return err.detail;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
};

export default function ProvidersTable() {
  const dispatch = useDispatch();
  const providersState = useSelector((s) => s.providers || {});
  const {
    providers: items,
    loading,
    error,
    total,
    q,
    filters: _filters,
  } = providersState;
  const { limit, offset } = providersState.pagination || {
    limit: 10,
    offset: 0,
  };

  const filters = _filters || {};
  const safeItems = Array.isArray(items) ? items : [];
  const errorText = getErrorText(error);

  // --- LOG: estado completo cada vez que cambia (útil) ---
  useEffect(() => {
    console.log("[ProvidersTable] providersState changed:", {
      loading,
      error: errorText,
      total,
      limit,
      offset,
      q,
      filters,
      itemsCount: safeItems.length,
    });
  }, [
    loading,
    errorText,
    total,
    limit,
    offset,
    q,
    JSON.stringify(filters),
    safeItems.length,
  ]);

  // buscador
  const [localQ, setLocalQ] = useState(q ?? "");
  useEffect(() => {
    const t = setTimeout(() => {
      dispatch(setFilters({ q: (localQ || "").trim() }));
      dispatch(setPage(1)); // 🔑 CLAVE
    }, 350);

    return () => clearTimeout(t);
  }, [localQ, dispatch]);

  const handleResetFilters = () => {
    setLocalQ("");
    dispatch(resetFilters());
    // specifically fetch page 1 after reset
    dispatch(setPage(1));
    dispatch(fetchProviders())
      .unwrap()
      .then((res) =>
        console.log("[ProvidersTable] after reset fetchProviders ->", res)
      )
      .catch((err) =>
        console.error(
          "[ProvidersTable] fetchProviders error after reset ->",
          err
        )
      );
  };

  // Fetch / re-fetch: log before/after
  useEffect(() => {
    const params = {
      q: filters.q ?? "",
      limit,
      offset,
      active: filters.active ?? "",
    };

    console.log("[ProvidersTable] fetching providers with params:", params);

    // Dispatch and unwrap so we can inspect returned payload
    dispatch(fetchProviders(params))
      .unwrap()
      .then((payload) => {
        console.log(
          "[ProvidersTable] fetchProviders fulfilled payload:",
          payload
        );
      })
      .catch((err) => {
        console.error("[ProvidersTable] fetchProviders rejected:", err);
      });
  }, [dispatch, filters.q, limit, offset, filters.active]);

  const handlePageChange = (next) => {
    const pageCount = Math.max(
      1,
      Math.ceil((Number(total) || 0) / (Number(limit) || 1))
    );
    console.log("[ProvidersTable] handlePageChange called:", {
      next,
      pageCount,
      total,
      limit,
      offset,
    });
    if (next < 1 || next > pageCount) {
      console.warn("[ProvidersTable] handlePageChange aborted: out of range");
      return;
    }
    dispatch(setPage(next));
  };

  const [editingId, setEditingId] = useState(null);

  // ==========================
  //   MODAL ACTIVAR/DESACTIVAR
  // ==========================
  const [delModal, setDelModal] = useState({
    open: false,
    loading: false,
    error: "",
    provider: null,
    mode: "deactivate", // "activate" cuando corresponda
  });

  // Abrir modal según estado del proveedor
  const openDelete = (p) => {
    console.log("[ProvidersTable] openDelete modal for provider:", p);
    setDelModal({
      open: true,
      loading: false,
      error: "",
      provider: p,
      mode: p.is_active === 1 ? "deactivate" : "activate",
    });
  };

  const closeDelete = () => {
    console.log("[ProvidersTable] closeDelete modal");
    setDelModal({
      open: false,
      loading: false,
      error: "",
      provider: null,
      mode: "deactivate",
    });
  };

  // Confirmar acción
  const confirmDelete = async () => {
    if (!delModal.provider?.id) {
      console.warn("[ProvidersTable] confirmDelete aborted: no provider id");
      return;
    }

    const newState = delModal.mode === "activate" ? 1 : 0;

    setDelModal((m) => ({ ...m, loading: true, error: "" }));

    try {
      console.log("[ProvidersTable] dispatching deleteProvider:", {
        id: delModal.provider.id,
        is_active: newState,
      });

      const res = await dispatch(
        deleteProvider({ id: delModal.provider.id, is_active: newState })
      ).unwrap();

      console.log("[ProvidersTable] deleteProvider result:", res);

      // Re-fetch after change to reflect server state and updated total
      dispatch(
        fetchProviders({
          q,
          limit,
          offset: 0,
          active: filters.active ?? "",
        })
      )
        .unwrap()
        .then((r) => {
          console.log("[ProvidersTable] fetchProviders after delete ->", r);
        })
        .catch((e) =>
          console.error(
            "[ProvidersTable] fetchProviders after delete error ->",
            e
          )
        );

      closeDelete();
    } catch (e) {
      console.error("[ProvidersTable] deleteProvider error:", e);
      setDelModal((m) => ({
        ...m,
        loading: false,
        error: e?.message || "Error",
      }));
    }
  };

  const { pagination } = useSelector((s) => s.providers || {});
  const page = Math.floor(offset / limit) + 1;
  const pageCount = Math.max(1, Math.ceil((total || 0) / limit));

  return (
    <div className="p-4 md:p-5">
      {/* BUSCADOR */}
      <section className="mb-5">
        <div className="rounded-md bg-white p-4 md:p-5">
          <label className="field-label mb-2">
            Buscar proveedores (razón social / fantasía / CUIT)
          </label>

          <div className="flex flex-col md:flex-row md:items-end md:space-x-4 gap-3 mt-2">
            <input
              type="search"
              className="select flex-1 rounded-md border border-slate-300 px-3 py-2"
              placeholder="Ej: ASEGURADORA / Mercantil / 20320987543"
              value={localQ}
              onChange={(e) => setLocalQ(e.target.value)}
            />

            <div className="flex flex-col">
              <label className="field-label mb-1">Estado</label>
              <select
                className="w-[150px] rounded-md border border-slate-300 px-3 py-2"
                value={filters?.active ?? ""}
                onChange={(e) => {
                  const v = e.target.value === "" ? "" : e.target.value;
                  console.log("[ProvidersTable] setFilters active ->", v);
                  dispatch(setFilters({ active: v }));
                }}
              >
                <option value="">Todos</option>
                <option value="1">Activos</option>
                <option value="0">Inactivos</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 h-[42px]"
            >
              Limpiar
            </button>
          </div>
        </div>
      </section>

      {/* LISTA MOBILE */}
      <div className="md:hidden mt-4 space-y-3">
        {!loading &&
          safeItems.map((p) => {
            const cuitFmt = formatCuit(p.cuit);
            return (
              <div
                key={p.id}
                className="rounded-xl border bg-white p-3 shadow-sm"
              >
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-500">{cuitFmt}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setEditingId(p.id)}>
                      <FaEdit />
                    </button>

                    <button
                      type="button"
                      onClick={() => openDelete(p)}
                      className={`${
                        p.is_active === 1
                          ? "text-red-600" // desactivar
                          : "text-green-600" // activar
                      } `}
                      title={
                        p.is_active === 1
                          ? "Desactivar proveedor"
                          : "Activar proveedor"
                      }
                    >
                      {p.is_active === 1 ? <FaBan /> : <FaCheckCircle />}
                    </button>
                  </div>
                </div>

                <div className="mt-2 text-left text-sm font-semibold text-slate-900">
                  {p.company_name}
                  {p.fantasy_name ? ` (${p.fantasy_name})` : ""}
                </div>
              </div>
            );
          })}
      </div>

      {/* DESKTOP TABLE */}
      <div className="hidden md:block card mt-2">
        <div className="overflow-x-auto">
          <table className="table">
            <thead className="thead">
              <tr>
                <Th>CUIT</Th>
                <Th>Razón social (fantasía)</Th>
                <Th>Días de pago</Th>
                <Th>Estado</Th>
                <Th className="text-right">Acciones</Th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {!loading &&
                safeItems.map((p) => {
                  const cuitFmt = formatCuit(p.cuit);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50 group">
                      <Td>{cuitFmt}</Td>
                      <Td>
                        {p.company_name}
                        {p.fantasy_name ? ` (${p.fantasy_name})` : ""}
                      </Td>
                      <Td>
                        {p.estimated_payment_days ?? p.payment_days ?? "-"}
                      </Td>

                      <Td>
                        {p.is_active === 1 ? (
                          <span className="text-green-600 font-semibold">
                            Activo
                          </span>
                        ) : (
                          <span className="text-red-600 font-semibold">
                            Inactivo
                          </span>
                        )}
                      </Td>

                      <Td className="text-right">
                        <div className="flex justify-end items-center gap-3">
                          <button onClick={() => setEditingId(p.id)}>
                            <FaEdit />
                          </button>

                          <button
                            type="button"
                            onClick={() => openDelete(p)}
                            className={`${
                              p.is_active === 1
                                ? "text-red-600" // desactivar
                                : "text-green-600" // activar
                            } opacity-0 group-hover:opacity-100 transition-opacity`}
                            title={
                              p.is_active === 1
                                ? "Desactivar proveedor"
                                : "Activar proveedor"
                            }
                          >
                            {p.is_active === 1 ? <FaBan /> : <FaCheckCircle />}
                          </button>
                        </div>
                      </Td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINACIÓN */}
      <div className="mt-4 flex items-center justify-between text-sm">
        <div className="text-slate-500">
          Mostrando {pagination.offset + 1} -{" "}
          {Math.min(pagination.offset + pagination.limit, total)} de {total}{" "}
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={offset === 0}
            onClick={() => dispatch(setPage(page - 1))}
            className="px-2 py-1 border rounded-md disabled:opacity-60"
          >
            Anterior
          </button>

          <button
            disabled={offset + limit >= total}
            onClick={() => dispatch(setPage(page + 1))}
            className="px-2 py-1 border rounded-md disabled:opacity-60"
          >
            Siguiente
          </button>
        </div>
      </div>

      {/* MODAL EDIT */}
      {editingId && (
        <EditProvider
          providerId={editingId}
          onSaved={() => setEditingId(null)}
          onClose={() => setEditingId(null)}
        />
      )}

      {delModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={delModal.loading ? undefined : closeDelete}
          />

          <div className="relative bg-white rounded-md shadow-xl w-full max-w-md p-6 z-10">
            <h2 className="text-lg font-semibold text-red-600">
              {delModal.mode === "deactivate"
                ? "Desactivar proveedor"
                : "Activar proveedor"}
            </h2>

            <p className="mt-3 text-sm text-slate-700">
              ¿Querés{" "}
              <span className="font-semibold">
                {delModal.mode === "deactivate" ? "desactivar" : "activar"}
              </span>{" "}
              a{" "}
              <span className="font-medium">
                {delModal.provider?.company_name}
              </span>
              ?
            </p>

            {delModal.error && (
              <div className="mt-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm p-3">
                {delModal.error}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeDelete}
                disabled={delModal.loading}
                className="rounded-md border border-slate-300 px-4 py-2 bg-white text-sm"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                disabled={delModal.loading}
                className="rounded-md bg-red-600 px-4 py-2 text-sm text-white"
              >
                {delModal.loading
                  ? delModal.mode === "deactivate"
                    ? "Desactivando…"
                    : "Activando…"
                  : delModal.mode === "deactivate"
                  ? "Desactivar"
                  : "Activar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Th({ children }) {
  return <th className="th">{children}</th>;
}
function Td({ children, className = "" }) {
  return <td className={`td ${className}`}>{children}</td>;
}
