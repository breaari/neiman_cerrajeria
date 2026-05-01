// src/components/panel/InvoiceVehicleDocsModal.jsx
import React, { useEffect, useState } from "react";
import { FaPaperclip, FaTimes } from "react-icons/fa";

const API_BASE = "https://neimancerrajeriadelautomotor.com/backphp-neiman";

export default function InvoiceVehicleDocsModal({ invoiceId, trigger }) {
  const [open, setOpen] = useState(false);
  const [docs, setDocs] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  /* ================= HELPERS ================= */

  const abs = (p) => (p.startsWith("http") ? p : `${API_BASE}${p}`);

  const isImageFile = (file) => file.type && file.type.startsWith("image");

  /* ================= DATA ================= */

  const fetchDocs = async () => {
    const r = await fetch(`${API_BASE}/invoices/invoices.php?id=${invoiceId}`, {
      credentials: "include",
    });
    const data = await r.json();
    setDocs(data.vehicle_documents || []);
  };

  useEffect(() => {
    if (open) fetchDocs();
  }, [open]);

  /* ================= UPLOAD ================= */

  const uploadDocs = async () => {
    if (!files.length) return;

    try {
      setLoading(true);
      setErr("");

      const fd = new FormData();
      fd.append("invoice_id", invoiceId);
      files.forEach((f) => fd.append("vehicle_docs[]", f));

      const r = await fetch(`${API_BASE}/invoices/upload_vehicle_docs.php`, {
        method: "POST",
        body: fd,
        credentials: "include",
      });

      const data = await r.json();
      if (!r.ok) throw new Error(data.message);

      setFiles([]);
      fetchDocs();
    } catch (e) {
      setErr(e.message || "Error subiendo archivos");
    } finally {
      setLoading(false);
    }
  };

  /* ================= UI ================= */

  const askDeleteDoc = (doc) => {
    setDocToDelete(doc);
    setConfirmOpen(true);
  };

  const confirmDeleteDoc = async () => {
    if (!docToDelete) return;

    try {
      setDeleting(true);

      await fetch(
        `${API_BASE}/invoices/upload_vehicle_docs.php?id=${docToDelete.id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      setConfirmOpen(false);
      setDocToDelete(null);
      fetchDocs();
    } catch {
      setErr("No se pudo eliminar el documento");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <button
        className="text-lg text-slate-600 hover:text-slate-800"
        title="Documentación"
        onClick={() => setOpen(true)}
      >
        {trigger || <FaPaperclip />}
      </button>

      {open && (
        <div className="modal">
          <div className="modal-overlay" onClick={() => setOpen(false)} />

          <div className="modal-center">
            <div className="modal-card p-5 space-y-4 max-w-lg">
              {/* HEADER */}
              <div className="flex justify-between items-center">
                <h3 className="modal-title">Documentación del vehículo</h3>
                <button onClick={() => setOpen(false)}>
                  <FaTimes />
                </button>
              </div>

              {err && <div className="alert-error">{err}</div>}

              {/* ================= DOCS SUBIDOS ================= */}
              <div>
                <h4 className="text-sm font-medium mb-2">
                  Documentación cargada
                </h4>

                {docs.length === 0 && (
                  <p className="text-slate-500 text-sm">
                    No hay documentación cargada.
                  </p>
                )}

                {docs.length > 0 && (
                  <div className="grid grid-cols-3 gap-3">
                    {docs.map((d) => (
                      <div key={d.id} className="relative border rounded p-2">
                        <button
                          className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-5 h-5"
                          onClick={() => askDeleteDoc(d)}
                        >
                          ×
                        </button>

                        {d.mime?.startsWith("image") ? (
                          <img
                            src={abs(d.file_path)}
                            alt=""
                            className="h-20 w-full object-cover rounded cursor-pointer"
                            onClick={() =>
                              window.open(abs(d.file_path), "_blank")
                            }
                          />
                        ) : (
                          <div
                            className="h-20 flex items-center justify-center bg-slate-100 rounded cursor-pointer text-xs"
                            onClick={() =>
                              window.open(abs(d.file_path), "_blank")
                            }
                          >
                            PDF
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ================= NUEVOS ARCHIVOS ================= */}
              <div>
                <label className="field-label">Agregar documentación</label>

                <input
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  onChange={(e) => {
                    const newFiles = Array.from(e.target.files);
                    setFiles((prev) => [...prev, ...newFiles]);
                    e.target.value = "";
                  }}
                />

                {/* PREVIEW ANTES DE SUBIR */}
                {files.length > 0 && (
                  <div className="grid grid-cols-3 gap-3 mt-3">
                    {files.map((file, idx) => (
                      <div
                        key={idx}
                        className="relative border rounded p-2 text-xs"
                      >
                        <button
                          className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center"
                          onClick={() =>
                            setFiles((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          ×
                        </button>

                        {isImageFile(file) ? (
                          <img
                            src={URL.createObjectURL(file)}
                            alt={file.name}
                            className="h-20 w-full object-cover rounded"
                          />
                        ) : (
                          <div className="h-20 flex items-center justify-center bg-slate-100 rounded">
                            PDF
                          </div>
                        )}

                        <div className="mt-1 truncate">{file.name}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* FOOTER */}
              <div className="flex justify-end gap-2 pt-2">
                <button className="btn-outline" onClick={() => setOpen(false)}>
                  Cerrar
                </button>
                <button
                  className="btn-rojo"
                  disabled={loading || !files.length}
                  onClick={uploadDocs}
                >
                  {loading ? "Subiendo..." : "Subir"}
                </button>
              </div>
              {confirmOpen && (
  <div className="modal">
    <div
      className="modal-overlay"
      onClick={() => setConfirmOpen(false)}
    />

    <div className="modal-center">
      <div className="modal-card p-5 space-y-4 max-w-sm">
        <h3 className="modal-title text-start">
          ¿Eliminar documento?
        </h3>

        <p className="text-sm text-slate-600 text-start">
          Esta acción no se puede deshacer.
        </p>

        <div className="flex justify-end gap-2 pt-2">
          <button
            className="btn-outline"
            onClick={() => setConfirmOpen(false)}
            disabled={deleting}
          >
            Cancelar
          </button>

          <button
            className="btn-rojo"
            onClick={confirmDeleteDoc}
            disabled={deleting}
          >
            {deleting ? "Eliminando..." : "Eliminar"}
          </button>
        </div>
      </div>
    </div>
  </div>
)}

            </div>
          </div>
        </div>
      )}
    </>
  );
}
