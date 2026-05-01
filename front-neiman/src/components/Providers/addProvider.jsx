// src/components/providers/AddProvider.jsx
import React, { Fragment, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { createProvider } from "../../redux/providers.slice";

const digitsOnly = (s = "") => String(s || "").replace(/\D+/g, "");

const emptyForm = {
  cuit: "",
  company_name: "",
  fantasy_name: "",
  estimated_payment_days: "",
  is_active: 1,
};
console.log("emptyForm", emptyForm);
export default function AddProvider({ onCreated, children = "+ Nuevo proveedor" }) {
  const dispatch = useDispatch();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [touched, setTouched] = useState({
    company_name: false,
    fantasy_name: false,
    cuit: false,
    estimated_payment_days: false,
  });

  const [submitTried, setSubmitTried] = useState(false);

  const markTouched = (k) =>
    setTouched((t) => (t[k] ? t : { ...t, [k]: true }));

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // VALIDACIONES
  const companyOk = !!form.company_name.trim();
  const fantasyOk = !!form.fantasy_name.trim();

  const cuitDigits = useMemo(() => digitsOnly(form.cuit), [form.cuit]);
  const cuitOk = cuitDigits.length === 11;

  const paymentOk = !form.estimated_payment_days || !isNaN(form.estimated_payment_days);

  const canSave = companyOk && fantasyOk && cuitOk && paymentOk && !loading;

  const showCompanyError = (touched.company_name || submitTried) && !companyOk;
  const showFantasyError = (touched.fantasy_name || submitTried) && !fantasyOk;
  const showCuitError = (touched.cuit || submitTried) && !cuitOk;
  const showPaymentError =
    (touched.estimated_payment_days || submitTried) && !paymentOk;

  // OPEN / CLOSE
  const openModal = () => {
    setError("");
    setForm(emptyForm);
    setTouched({
      company_name: false,
      fantasy_name: false,
      cuit: false,
      estimated_payment_days: false,
    });
    setSubmitTried(false);
    setOpen(true);
  };

  const closeModal = () => {
    if (!loading) setOpen(false);
  };

  const buildPayload = () => ({
  cuit: cuitDigits,
  company_name: form.company_name.trim(),
  fantasy_name: form.fantasy_name.trim(),
  estimated_payment_days:
    form.estimated_payment_days ? Number(form.estimated_payment_days) : null,
  is_active: Number(!!form.is_active),
});


  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitTried(true);

    if (!canSave) return;

    try {
      setLoading(true);
      const created = await dispatch(createProvider(buildPayload())).unwrap();
      onCreated?.(created);
      setOpen(false);
    } catch (e) {
      setError(typeof e === "string" ? e : e?.message || "Error al crear.");
    } finally {
      setLoading(false);
    }
  };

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
            <div className="modal-card">
              {/* HEADER */}
              <div className="flex justify-between mb-3">
                <h3 className="modal-title">Nuevo proveedor</h3>
                <button
                  className="close-btn"
                  onClick={() => !loading && closeModal()}
                >
                  ✕
                </button>
              </div>

              {error && <div className="alert-error">{error}</div>}

              {/* FORM */}
              <form onSubmit={handleCreate} className="space-y-4">

                {/* RAZÓN SOCIAL / FANTASÍA */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Razón social */}
                  <Field label="Razón social *">
                    <input
                      className={`select border border-slate-300 text-black cursor-pointer ${
                        showCompanyError ? "border-red-300" : ""
                      }`}
                      value={form.company_name}
                      onChange={(e) =>
                        setField("company_name", e.target.value)
                      }
                      onBlur={() => markTouched("company_name")}
                    />
                    {showCompanyError && (
                      <Error>Campo requerido.</Error>
                    )}
                  </Field>

                  {/* Fantasía */}
                  <Field label="Nombre de fantasía *">
                    <input
                      className={`select border border-slate-300 text-black cursor-pointer ${
                        showFantasyError ? "border-red-300" : ""
                      }`}
                      value={form.fantasy_name}
                      onChange={(e) =>
                        setField("fantasy_name", e.target.value)
                      }
                      onBlur={() => markTouched("fantasy_name")}
                    />
                    {showFantasyError && (
                      <Error>Campo requerido.</Error>
                    )}
                  </Field>
                </div>

                {/* CUIT / DÍAS PAGO */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* CUIT */}
                  <Field label="CUIT *">
                    <input
                      maxLength={14}
                      className={`select border border-slate-300 text-black cursor-pointer ${
                        showCuitError ? "border-red-300" : ""
                      }`}
                      value={form.cuit}
                      onChange={(e) => setField("cuit", e.target.value)}
                      onBlur={() => markTouched("cuit")}
                    />
                    {showCuitError && (
                      <Error>Debe tener 11 dígitos.</Error>
                    )}
                  </Field>

                  {/* Días de pago */}
                  <Field label="Días de pago (opcional)">
                    <select
                      className={`select border border-slate-300 text-black cursor-pointer ${
                        showPaymentError ? "border-red-300" : ""
                      }`}
                      value={form.estimated_payment_days}
                      onChange={(e) =>
                        setField("estimated_payment_days", e.target.value)
                      }
                      onBlur={() => markTouched("estimated_payment_days")}
                    >
                      <option value="">Seleccionar</option>
                      <option value="15">15 días hábiles</option>
                      <option value="30">30 días hábiles</option>
                      <option value="45">45 días hábiles</option>
                      <option value="60">60 días hábiles</option>
                    </select>
                    {showPaymentError && (
                      <Error>Valor inválido.</Error>
                    )}
                  </Field>
                </div>

                {/* ACTIVO */}
                <div className="flex items-center gap-2">
                  <label className="field-label">Proveedor activo</label>
                  <input
                    type="checkbox"
                    checked={form.is_active === 1}
onChange={(e) => setField("is_active", e.target.checked ? 1 : 0)}

                    className="h-5 w-5 cursor-pointer"
                  />
                </div>

                {/* BOTONES */}
                <div className="flex justify-end gap-3 pt-4">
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
                    disabled={!canSave || loading}
                  >
                    {loading ? "Guardando..." : "Crear proveedor"}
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

/* ERROR */
function Error({ children }) {
  return <p className="text-xs text-red-600 mt-1">{children}</p>;
}
