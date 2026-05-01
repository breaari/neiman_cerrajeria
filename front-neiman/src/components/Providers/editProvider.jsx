import React, { useEffect, useState, useMemo } from "react";
import { FaEdit } from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { fetchProviderById, updateProvider } from "../../redux/providers.slice";

const emptyProvider = {
  id: null,
  cuit: "",
  company_name: "",
  fantasy_name: "",
  estimated_payment_days: null,
  is_active: 1,
};

export default function EditProvider({ providerId, onSaved, className }) {
  const dispatch = useDispatch();
  const selected = useSelector((s) => s.providers.selected);

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingProvider, setLoadingProvider] = useState(false);
  const [error, setError] = useState("");

  const [loadedProvider, setLoadedProvider] = useState(emptyProvider);
  const [form, setForm] = useState(emptyProvider);

  const closeModal = () => {
   if (!loading) {
      setOpen(false);
      // dispatch(clearSelected());
      onClose?.(); // <-- muy importante
   }
};


  // cargar provider desde la API cuando se abre el modal
  useEffect(() => {
    if (!open) return;
    if (!providerId) return;

    setLoadingProvider(true);
    dispatch(fetchProviderById(providerId))
      .unwrap()
      .catch(() => setError("No se pudo cargar el proveedor."))
      .finally(() => setLoadingProvider(false));
  }, [open, providerId, dispatch]);

  // cuando redux actualiza selected
  useEffect(() => {
    if (!open) return;
    if (!selected?.id) return;
    if (selected.id !== providerId) return;
    setLoadedProvider(selected);
    setForm(selected);
  }, [selected, open, providerId]);

  const setField = (k, v) =>
  setForm((f) => ({
    ...f,
    [k]: v
  }));

  const canSave = useMemo(() => {
    if (loading || loadingProvider) return false;
    return !!loadedProvider?.id;
  }, [loading, loadingProvider, loadedProvider?.id]);

  const buildDiff = () => {
    const send = {};
    for (const k in form) {
      if (form[k] !== loadedProvider[k]) {
        send[k] =
          k === "estimated_payment_days" && form[k] !== null
            ? Number(form[k])
            : form[k];
      }
    }
    return send;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!canSave) return;

    const payload = buildDiff();
    if (!Object.keys(payload).length) return setOpen(false);

    setLoading(true);
    setError("");

    try {
      const updated = await dispatch(
        updateProvider({ id: loadedProvider.id, payload })
      ).unwrap();

      onSaved?.(updated);
      setOpen(false);
    } catch {
      setError("No se pudo actualizar.");
    } finally {
      setLoading(false);
    }
  };

  // dentro del componente
useEffect(() => {
  console.log("STATE => open:", open);
}, [open]);

const openModal = () => {
  console.log("CLICK => boton editar, providerId:", providerId);
  setError("");
  setOpen(true);
};

useEffect(() => {
  if (!open) return;
  if (!providerId) {
    console.log("FETCH CANCELADO => no hay providerId");
    return;
  }

  console.log("FETCH => iniciando fetchProviderById", providerId);
  setLoadingProvider(true);
  dispatch(fetchProviderById(providerId))
    .unwrap()
    .then((res) => console.log("FETCH OK => respuesta API:", res))
    .catch((err) => {
      console.log("FETCH ERROR =>", err);
      setError("No se pudo cargar el proveedor.");
    })
    .finally(() => setLoadingProvider(false));
}, [open, providerId, dispatch]);

useEffect(() => {
  if (!open) return;
  console.log("REDUX CHANGE => selected actualizado:", selected);

  if (!selected?.id) return console.log("IGNORADO => selected sin id");
  if (selected.id !== providerId)
    return console.log(
      `IGNORADO => selected.id ${selected.id} no coincide con providerId ${providerId}`
    );

  console.log("MATCH => cargando selected en form");
  setLoadedProvider(selected);
  setForm(selected);
}, [selected, open, providerId]);

useEffect(() => {
  if (open) console.log("RENDER => Modal debería estar visible en pantalla");
});

useEffect(() => {
  if (providerId) {
    setOpen(true);
  }
}, [providerId]);


  return (
    <>

    {open && (
  <div className="fixed inset-0 z-[9999] flex items-center justify-center">
    <div
      className="absolute inset-0 bg-black/50"
      onClick={closeModal}
    />


    {/* Contenido del modal */}
    <div
  className="relative bg-white rounded-lg shadow-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
  onClick={(e) => e.stopPropagation()}   // <--- frena el cierre inmediato
>

      <div className="flex justify-between mb-3">
        <h3 className="text-xl font-semibold">Editar proveedor</h3>
        <button className="text-2xl" onClick={closeModal}>✕</button>
      </div>

      {loadingProvider && <p className="text-slate-500">Cargando…</p>}
      {error && <div className="alert-error">{error}</div>}

      {!loadingProvider && (
        <form onSubmit={handleSave} className="space-y-4">

          <Field label="Razón social">
            <input
              className="select border border-slate-300 w-full"
              value={form.company_name || ""}
              onChange={(e) => setField("company_name", e.target.value)}
            />
          </Field>

          <Field label="Nombre de fantasía">
            <input
              className="select border border-slate-300 w-full"
              value={form.fantasy_name || ""}
              onChange={(e) => setField("fantasy_name", e.target.value)}
            />
          </Field>

          <Field label="CUIT">
            <input
              maxLength={14}
              className="select border border-slate-300 w-full"
              value={form.cuit || ""}
              onChange={(e) => setField("cuit", e.target.value)}
            />
          </Field>

          <Field label="Días de pago">
            <select
              className="select border border-slate-300 w-full"
              value={form.estimated_payment_days ?? ""}
              onChange={(e) => setField("estimated_payment_days", e.target.value)}
            >
              <option value="">Seleccionar</option>
              <option value="15">15 días hábiles</option>
              <option value="30">30 días hábiles</option>
              <option value="45">45 días hábiles</option>
              <option value="60">60 días hábiles</option>
            </select>
          </Field>

          <div className="flex items-center gap-2">
            <label className="field-label">Proveedor activo</label>
            <input
  type="checkbox"
  checked={form.is_active === 1}
onChange={(e) => setField("is_active", e.target.checked ? 1 : 0)}

  className="h-5 w-5 cursor-pointer"
/>

          </div>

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
              {loading ? "Guardando…" : "Guardar cambios"}
            </button>
          </div>
        </form>
      )}
    </div>
  </div>
)}

    </>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
    </div>
  );
}
