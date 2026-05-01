// src/components/panel/EditInvoice.jsx
import React, { useEffect, useMemo, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaEdit } from "react-icons/fa";
import { updateInvoice, fetchInvoices } from "../../redux/invoices.slice";

const PROVIDERS_URL =
  import.meta.env.VITE_API_PROVIDERS_URL ||
  "https://neimancerrajeriadelautomotor.com/backphp-neiman/providers/providers.php";

export default function EditInvoice({
  invoice,
  children,
  className = "",
  onUpdated,
}) {
  const dispatch = useDispatch();
  const authUser = useSelector((s) => s.users.authUser);

  const [open, setOpen] = useState(false);
  const [providers, setProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [providersErr, setProvidersErr] = useState("");

  // Form fields
  const [providerId, setProviderId] = useState(invoice.company_id ?? "");
  const [voucherNumber, setVoucherNumber] = useState(
    invoice.voucher_number ?? ""
  );
  const [siniestroNumber, setSiniestroNumber] = useState(
    invoice.siniestro_number ?? ""
  );
  const [licensePlate, setLicensePlate] = useState(invoice.license_plate ?? "");
  const [vehicleModel, setVehicleModel] = useState(invoice.vehicle_model ?? "");
  const [observations, setObservations] = useState(invoice.observations ?? "");
  const [insuredSystem, setInsuredSystem] = useState(!!invoice.insured_system);
  const [invoiceDate, setInvoiceDate] = useState(invoice.invoice_date ?? "");
  const [status, setStatus] = useState(invoice.payment_status ?? "Pendiente");

  const [estimatedPaymentDays, setEstimatedPaymentDays] = useState(
    invoice.estimated_payment_days ?? ""
  );
  const [estimatedPaymentDate, setEstimatedPaymentDate] = useState(
    invoice.estimated_payment_date ?? ""
  );

  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const nameRef = useRef(null);

  const normalizedProviderId = providerId === "" ? null : Number(providerId);

  /* ==============================
      SUMAR DÍAS HÁBILES
  =============================== */
  const addBusinessDays = (baseDate, days) => {
    if (!days) return "";
    const date = baseDate ? new Date(baseDate) : new Date();
    date.setHours(0, 0, 0, 0);

    let added = 0;
    while (added < Number(days)) {
      date.setDate(date.getDate() + 1);
      const day = date.getDay();
      if (day !== 0 && day !== 6) added++;
    }

    return date.toISOString().slice(0, 10);
  };

  useEffect(() => {
    if (estimatedPaymentDays && invoiceDate) {
      setEstimatedPaymentDate(
        addBusinessDays(invoiceDate, estimatedPaymentDays)
      );
    }
  }, [invoiceDate, estimatedPaymentDays]);

  /* ==============================
      CARGAR PROVEEDORES
  =============================== */
  useEffect(() => {
    if (!open) return;
    let abort = false;

    (async () => {
      setLoadingProviders(true);
      try {
        const r = await fetch(PROVIDERS_URL, { credentials: "include" });
        const data = await r.json().catch(() => ({}));
        const list = Array.isArray(data.providers) ? data.providers : [];
        if (!abort) setProviders(list);
      } catch (e) {
        if (!abort) setProvidersErr("Error cargando proveedores");
      } finally {
        if (!abort) setLoadingProviders(false);
      }
    })();

    return () => (abort = true);
  }, [open]);

  /* ==============================
      OPEN / CLOSE
  =============================== */
  const openModal = () => {
    setProviderId(invoice.company_id ?? "");
    setVoucherNumber(invoice.voucher_number ?? "");
    setSiniestroNumber(invoice.siniestro_number ?? "");
    setLicensePlate(invoice.license_plate ?? "");
    setVehicleModel(invoice.vehicle_model ?? "");
    setObservations(invoice.observations ?? "");
    setInsuredSystem(!!invoice.insured_system);
    setInvoiceDate(invoice.invoice_date ?? "");
    setStatus(invoice.payment_status ?? "Pendiente");
    setEstimatedPaymentDays(invoice.estimated_payment_days ?? "");
    setEstimatedPaymentDate(invoice.estimated_payment_date ?? "");
    setFile(null);
    setFileKey((k) => k + 1);
    setErr("");
    setOpen(true);

    setTimeout(() => nameRef.current?.focus(), 0);
  };

  const closeModal = () => setOpen(false);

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

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Respuesta no válida del servidor");
    }

    if (!res.ok) throw new Error(data.message || "Error subiendo archivo");
    return data.path;
  };

  /* ==============================
      ORIGINAL DATA
  =============================== */
  const original = useMemo(() => {
    return {
      company_id: invoice.company_id ?? null,
      invoice_date: invoice.invoice_date ?? null,
      voucher_number: invoice.voucher_number ?? null,
      siniestro_number: invoice.siniestro_number ?? null,
      license_plate: invoice.license_plate ?? null,
      vehicle_model: invoice.vehicle_model ?? null,
      observations: invoice.observations ?? null,
      insured_system: invoice.insured_system ? 1 : 0,
      payment_status: invoice.payment_status ?? "Pendiente",
      estimated_payment_days: invoice.estimated_payment_days ?? null,
      estimated_payment_date: invoice.estimated_payment_date ?? null,
      archive_path: invoice.archive_path ?? null,
    };
  }, [invoice]);

  const canSubmit = useMemo(() => {
    if (file) return true;
    if (normalizedProviderId !== original.company_id) return true;
    if (invoiceDate !== original.invoice_date) return true;
    if (voucherNumber !== original.voucher_number) return true;
    if (siniestroNumber !== original.siniestro_number) return true;
    if (licensePlate !== original.license_plate) return true;
    if (vehicleModel !== original.vehicle_model) return true;
    if (observations !== original.observations) return true;
    if ((insuredSystem ? 1 : 0) !== original.insured_system) return true;
    if (status !== original.payment_status) return true;
    if (
      String(estimatedPaymentDays) !== String(original.estimated_payment_days)
    )
      return true;
    if (estimatedPaymentDate !== original.estimated_payment_date) return true;

    return false;
  }, [
    file,
    normalizedProviderId,
    invoiceDate,
    voucherNumber,
    siniestroNumber,
    licensePlate,
    vehicleModel,
    observations,
    insuredSystem,
    status,
    estimatedPaymentDays,
    estimatedPaymentDate,
    original,
  ]);

  /* ==============================
      CHANGE PROVIDER
  =============================== */
  const handleChangeProvider = (id) => {
    setProviderId(id);
    const p = providers.find((p) => p.id === Number(id));
    if (p) {
      setEstimatedPaymentDays(p.estimated_payment_days ?? "");
      const base = invoiceDate || new Date().toISOString().slice(0, 10);
      setEstimatedPaymentDate(addBusinessDays(base, p.estimated_payment_days));
      setInsuredSystem(true);
    }
  };

  const emptyToNull = (v) => (v === "" ? null : v);

  /* ==============================
      SUBMIT
  =============================== */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    try {
      setLoading(true);

      const updates = {};

      // if (providerId !== original.company_id)
      //   updates.company_id = Number(providerId);

      if (normalizedProviderId !== original.company_id)
        updates.company_id = normalizedProviderId;

      if (invoiceDate !== original.invoice_date)
        updates.invoice_date = emptyToNull(invoiceDate);

      if (voucherNumber !== original.voucher_number)
        updates.voucher_number = emptyToNull(voucherNumber);

      if (siniestroNumber !== original.siniestro_number)
        updates.siniestro_number = emptyToNull(siniestroNumber);

      if (licensePlate !== original.license_plate)
        updates.license_plate = emptyToNull(licensePlate);

      if (vehicleModel !== original.vehicle_model)
        updates.vehicle_model = emptyToNull(vehicleModel);

      if (observations !== original.observations)
        updates.observations = emptyToNull(observations);

      if ((insuredSystem ? 1 : 0) !== original.insured_system)
        updates.insured_system = insuredSystem ? 1 : 0;

      if (status !== original.payment_status) updates.payment_status = status;

      if (
        String(estimatedPaymentDays) !== String(original.estimated_payment_days)
      ) {
        updates.estimated_payment_days = Number(estimatedPaymentDays);
        updates.estimated_payment_date = estimatedPaymentDate;
      }

      if (file) {
        const newPath = await uploadFile(
          file,
          normalizedProviderId ?? original.company_id
        );

        updates.archive_path = newPath;
      }

      await dispatch(updateInvoice({ id: invoice.id, updates })).unwrap();

      dispatch(fetchInvoices());

      onUpdated?.();
      closeModal();
    } catch (e) {
      setErr(e.message || "Error actualizando la factura.");
    } finally {
      setLoading(false);
    }
  };

  const optionLabel = (p) => `${p.cuit || "—"} — ${p.company_name}`;

  const currentFileHref = invoice.archive_path
    ? invoice.archive_path.startsWith("http")
      ? invoice.archive_path
      : `https://neimancerrajeriadelautomotor.com/backphp-neiman${invoice.archive_path}`
    : null;

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className={
          children ? `btn-outline ${className}` : `icon-btn ${className}`
        }
      >
        {children || <FaEdit className="text-slate-700 text-lg" />}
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
              style={{ maxHeight: "90vh", overflowY: "auto" }}
            >
              {/* HEADER */}
              <div className="flex justify-between mb-3">
                <h3 className="modal-title">Editar factura</h3>
                <button
                  className="close-btn"
                  onClick={() => !loading && closeModal()}
                >
                  ✕
                </button>
              </div>

              {providersErr && <div className="alert-warn">{providersErr}</div>}
              {err && <div className="alert-error">{err}</div>}

              {/* FORM */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* PROVEEDOR / DÍAS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Proveedor">
                    <select
                      className="select border border-slate-300 text-black cursor-pointer"
                      value={providerId ?? ""}
                      onChange={(e) => handleChangeProvider(e.target.value)}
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
                      onChange={(e) => setEstimatedPaymentDays(e.target.value)}
                    >
                      <option value="">Seleccionar</option>
                      <option value="15">15 días hábiles</option>
                      <option value="30">30 días hábiles</option>
                      <option value="45">45 días hábiles</option>
                      <option value="60">60 días hábiles</option>
                    </select>
                  </Field>
                </div>

                {/* FECHA ESTIMADA */}
                {estimatedPaymentDate && (
                  <div className="text-rojo text-left w-full block">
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

                {/* ESTADO */}
                <Field label="Estado de pago">
                  <select
                    className="select border border-slate-300 text-black cursor-pointer"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="Pagado">Pagado</option>
                  </select>
                </Field>

                {/* COMPROBANTE / SINIESTRO */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="N° comprobante">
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

                {/* ARCHIVO ACTUAL */}
                <Field label="Archivo actual">
                  {currentFileHref ? (
                    <a
                      href={currentFileHref}
                      target="_blank"
                      rel="noreferrer"
                      className="text-azuloscuro underline"
                    >
                      Ver archivo
                    </a>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </Field>

                {/* NUEVO ARCHIVO */}
                <Field label="Reemplazar archivo (opcional)">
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

                {/* ASEGURADORA */}
                <div className="flex items-center gap-2">
                  <label className="field-label">Cargada en aseguradora?</label>
                  <input
                    type="checkbox"
                    checked={insuredSystem}
                    onChange={(e) => setInsuredSystem(e.target.checked)}
                    className="h-5 w-5 cursor-pointer"
                  />
                </div>

                {/* BOTONES */}
                <div className="flex justify-end gap-3 pb-2">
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
                    {loading ? "Guardando..." : "Guardar cambios"}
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
    <div className="flex flex-col items-start">
      <label className="field-label">{label}</label>
      {children}
    </div>
  );
}
