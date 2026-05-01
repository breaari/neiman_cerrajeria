// src/components/panel/uploadInvoice.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { createInvoice, fetchInvoices } from "../../redux/invoices.slice";

const PROVIDERS_URL =
  import.meta.env.VITE_API_PROVIDERS_URL ||
  "https://neimancerrajeriadelautomotor.com/backphp-neiman/providers/providers.php";

export default function UploadInvoice({
  children = "+ Cargar Factura",
  onClick,
  onCreated,
}) {
  const dispatch = useDispatch();
  const authUser = useSelector((s) => s.users.authUser);

  const [open, setOpen] = useState(false);

  // Providers (compañías reales)
  const [providers, setProviders] = useState([]);
  const [providerId, setProviderId] = useState("");

  const [loadingProviders, setLoadingProviders] = useState(false);
  const [providersErr, setProvidersErr] = useState("");

  // Campos principales
  const [estimatedPaymentDays, setEstimatedPaymentDays] = useState("");
  const [estimatedPaymentDate, setEstimatedPaymentDate] = useState("");

  const [voucherNumber, setVoucherNumber] = useState("");
  const [siniestroNumber, setSiniestroNumber] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [observations, setObservations] = useState("");
  const [insuredSystem, setInsuredSystem] = useState(false);

  const [invoiceDate, setInvoiceDate] = useState("");

  const [status, setStatus] = useState("Pendiente");
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  /* ==============================
      DÍAS HÁBILES (con fecha base)
  =============================== */
  const addBusinessDays = (baseDate, days) => {
    if (!days) return "";
    const date = baseDate ? new Date(baseDate) : new Date();
    let added = 0;

    while (added < Number(days)) {
      date.setDate(date.getDate() + 1);
      const day = date.getDay();
      if (day !== 0 && day !== 6) added++;
    }

    return date.toISOString().slice(0, 10);
  };

  /* ==============================
      RECÁLCULO AUTOMÁTICO
  =============================== */
  useEffect(() => {
    if (estimatedPaymentDays && invoiceDate) {
      const est = addBusinessDays(invoiceDate, estimatedPaymentDays);
      setEstimatedPaymentDate(est);
    }
  }, [invoiceDate, estimatedPaymentDays]);

  /* ==============================
      VALIDACIÓN
  =============================== */
  const canSubmit = useMemo(
    () => !!authUser?.id && !!providerId,
    [authUser?.id, providerId]
  );

  /* ==============================
      RESET
  =============================== */
  const resetForm = () => {
    setProviderId("");
    setEstimatedPaymentDays("");
    setEstimatedPaymentDate("");
    setVoucherNumber("");
    setSiniestroNumber("");
    setLicensePlate("");
    setVehicleModel("");
    setObservations("");
    setInsuredSystem(false);
    setStatus("Pendiente");
    setInvoiceDate("");
    setFile(null);
    setFileKey((k) => k + 1);
    setErr("");
  };

  const openModal = () => {
    resetForm();
    setOpen(true);
  };
  const closeModal = () => {
    resetForm();
    setOpen(false);
  };

  /* ==============================
      LOAD PROVIDERS
  =============================== */
  useEffect(() => {
    if (!open) return;

    let abort = false;

    (async () => {
      setLoadingProviders(true);

      try {
        const r = await fetch(PROVIDERS_URL, { credentials: "include" });
        const data = await r.json();
        const list = Array.isArray(data?.providers) ? data.providers : [];

        if (!abort) {
          setProviders(list);
        }
      } catch (e) {
        if (!abort) setProvidersErr("Error cargando proveedores");
      } finally {
        if (!abort) setLoadingProviders(false);
      }
    })();

    return () => (abort = true);
  }, [open]);

  /* ==============================
      CHANGE PROVIDER
  =============================== */
  const changeProvider = (id) => {
    setProviderId(id);

    const p = providers.find((s) => s.id === Number(id));

    if (p) {
      setEstimatedPaymentDays(p.estimated_payment_days);
      const base = invoiceDate || new Date().toISOString().slice(0, 10);
      setEstimatedPaymentDate(addBusinessDays(base, p.estimated_payment_days));

      // AUTO-TILDE aseguradora
      setInsuredSystem(false);
    }
  };

  /* ==============================
      CHANGE DAYS MANUAL
  =============================== */
  const changeDays = (days) => {
    setEstimatedPaymentDays(days);
    const base = invoiceDate || new Date().toISOString().slice(0, 10);
    setEstimatedPaymentDate(addBusinessDays(base, days));
  };

  /* ==============================
      UPLOAD FILE
  =============================== */
  const uploadFile = async (f, providerIdForUpload) => {
    const uploadURL = `https://neimancerrajeriadelautomotor.com/backphp-neiman/invoices/upload.php`;

    const fd = new FormData();
    fd.append("file", f);
    fd.append("company_id", providerIdForUpload);

    const res = await fetch(uploadURL, { method: "POST", body: fd });

    const text = await res.text();
    console.log("RAW RESPONSE:", text);

    let data = {};
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error("Respuesta no es JSON válido");
    }

    if (!res.ok) throw new Error(data?.message || "Error subiendo archivo");
    return data.path;
  };

  /* ==============================
      SUBMIT
  =============================== */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");

    if (!canSubmit) return;

    try {
      setLoading(true);

      let archive_path = null;

      if (file) {
        archive_path = await uploadFile(file, providerId);
      }

      const body = {
        company_id: Number(providerId),
        invoice_date: invoiceDate || null,
        voucher_number: voucherNumber || null,
        siniestro_number: siniestroNumber || null,
        license_plate: licensePlate || null,
        vehicle_model: vehicleModel || null,
        observations: observations || null,
        payment_status: status || "Pendiente",
        insured_system: insuredSystem ? 1 : 0,
        estimated_payment_days: estimatedPaymentDays
          ? Number(estimatedPaymentDays)
          : null,
        estimated_payment_date: estimatedPaymentDate || null,
        archive_path: archive_path || null,
      };

      await dispatch(createInvoice(body)).unwrap();
      dispatch(fetchInvoices());

      onClick?.();
      onCreated?.();
      closeModal();
    } catch (e2) {
      setErr(e2?.message || "No se pudo crear la factura.");
    } finally {
      setLoading(false);
    }
  };

  const optionLabel = (p) => `${p.cuit || "—"} — ${p.company_name || ""}`;

  /* ==============================
      UI
  =============================== */

  return (
    <>
      <button onClick={openModal} className="btn-rojo">
        {children}
      </button>

      {open && (
        <div className="modal">
          <div
            className="modal-overlay"
            onClick={() => !loading && closeModal()}
          />
          <div className="modal-center">
            <div
              className="modal-card"
              style={{
                maxHeight: "90vh",
                overflowY: "auto",
              }}
            >
              <div className="flex justify-between mb-3">
                <h3 className="modal-title">Cargar factura</h3>
                <button
                  className="close-btn"
                  onClick={() => !loading && closeModal()}
                >
                  ✕
                </button>
              </div>

              {err && <div className="alert-error">{err}</div>}

              {/* FORM */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* PROVEEDOR / DÍAS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Proveedor">
                    <select
                      className="select border border-slate-300 text-black cursor-pointer"
                      value={providerId ?? ""}
                      onChange={(e) => changeProvider(e.target.value)}
                    >
                      <option value="">Seleccionar proveedor</option>
                      {providers.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {optionLabel(p)}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Días estimados de pago">
                    <select
                      className="select border border-slate-300 text-black cursor-pointer"
                      value={estimatedPaymentDays}
                      onChange={(e) => changeDays(e.target.value)}
                    >
                      <option value="">Seleccionar</option>
                      <option value="15">15 días hábiles</option>
                      <option value="30">30 días hábiles</option>
                      <option value="45">45 días hábiles</option>
                      <option value="60">60 días hábiles</option>
                    </select>
                  </Field>
                </div>

                {estimatedPaymentDate && (
                  <div className="text-rojo">
                    <strong>Fecha estimada de pago:</strong>{" "}
                    {estimatedPaymentDate}
                  </div>
                )}

                {/* FECHA DEL COMPROBANTE */}
                <Field label="Fecha del comprobante">
                  <input
                    type="date"
                    className="select border border-slate-300 text-black cursor-pointer"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                  />
                </Field>

                {/* COMPROBANTE / SINIESTRO */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="N° de comprobante">
                    <input
                      className="select border border-slate-300 text-black cursor-pointer"
                      value={voucherNumber}
                      onChange={(e) => setVoucherNumber(e.target.value)}
                    />
                  </Field>

                  <Field label="N° siniestro">
                    <input
                      className="select border border-slate-300 text-black cursor-pointer"
                      value={siniestroNumber}
                      onChange={(e) => setSiniestroNumber(e.target.value)}
                    />
                  </Field>
                </div>

                {/* PATENTE / MODELO */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Patente">
                    <input
                      className="select border border-slate-300 text-black cursor-pointer"
                      value={licensePlate}
                      onChange={(e) => setLicensePlate(e.target.value)}
                    />
                  </Field>

                  <Field label="Modelo vehículo">
                    <input
                      className="select border border-slate-300 text-black cursor-pointer"
                      value={vehicleModel}
                      onChange={(e) => setVehicleModel(e.target.value)}
                    />
                  </Field>
                </div>

                {/* OBSERVACIONES */}
                <Field label="Observaciones">
                  <textarea
                    className="select border border-slate-300 text-black cursor-pointer"
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                  />
                </Field>

                {/* ARCHIVO */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Archivo">
                    <input
                      key={fileKey}
                      type="file"
                      accept="application/pdf,image/*"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                    />
                    {file && (
                      <p className="text-sm text-black mt-1">
                        Archivo seleccionado: <strong>{file.name}</strong>
                      </p>
                    )}
                  </Field>

                  <div className="flex items-center gap-2">
                    <label className="field-label">
                      Cargada en aseguradora?
                    </label>
                    <input
                      type="checkbox"
                      checked={insuredSystem}
                      onChange={(e) => setInsuredSystem(e.target.checked)}
                      className="h-5 w-5 cursor-pointer"
                    />
                  </div>
                </div>

                {/* BOTONES */}
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={closeModal}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    className="btn-rojo"
                    disabled={!canSubmit || loading}
                  >
                    {loading ? "Guardando..." : "Guardar"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* FIELD WRAPPER */
function Field({ label, children }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
    </div>
  );
}
