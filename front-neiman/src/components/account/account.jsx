import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navbar } from "../navbar/navbar";
import { fetchUserById, updateUser } from "../../redux/users.slice";
import { IoLockOpen, IoLockClosed } from "react-icons/io5";

function ReadField({ label, value }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      <div className="mt-1 text-sm">{value || "—"}</div>
    </div>
  );
}

function EditField({ label, children }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
    </div>
  );
}

export default function Account() {
  const dispatch = useDispatch();
  const authUser = useSelector((s) => s.users.authUser);
  const detail = useSelector((s) => s.users.detail);
  const detailStatus = useSelector((s) => s.users.detailStatus);
  const backendError = useSelector((s) => s.users.error);

  const [activeTab, setActiveTab] = useState("account");

  // password fields
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [show, setShow] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (authUser?.id) {
      dispatch(fetchUserById(authUser.id));
    }
  }, [authUser?.id]);

  const user = detailStatus === "succeeded" ? detail : authUser;

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setLocalError("");
    setSuccess("");

    if (
      !form.newPassword &&
      !form.currentPassword &&
      !form.confirmPassword
    ) {
      return setLocalError("No ingresaste ninguna contraseña nueva.");
    }

    if (!form.currentPassword)
      return setLocalError("Debés ingresar tu contraseña actual.");

    if (form.newPassword.length < 6)
      return setLocalError("La nueva contraseña debe tener al menos 6 caracteres.");

    if (form.newPassword !== form.confirmPassword)
      return setLocalError("Las contraseñas no coinciden.");

    setLoading(true);
    try {
      await dispatch(
        updateUser({
          id: user.id,
          updates: { password: form.newPassword },
        })
      ).unwrap();

      setSuccess("Contraseña actualizada con éxito.");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setLocalError(err || "Error al guardar cambios.");
    }

    setLoading(false);
  };

  if (!authUser) {
    return (
      <div className="p-10 text-center text-red-600">
        Debes iniciar sesión para acceder a esta sección.
      </div>
    );
  }

  return (
    <div className="page">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="max-w-5xl mx-auto p-4 md:p-6">
        {/* BANDA AMARILLA */}
        <section className="band-yellow">
          <h2 className="text-xl md:text-2xl font-semibold">Mi Cuenta</h2>
        </section>

        {/* DATOS DEL USUARIO */}
        <section className="mt-6">
          <div className="bg-white rounded-md shadow-sm border p-5">
            <h3 className="text-lg font-semibold text-azuloscuro mb-4">
              Datos del usuario
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <ReadField label="Email" value={user?.email} />
              <ReadField label="Nombre" value={user?.name} />
            </div>

            <p className="text-xs text-slate-500 mt-4">
              Esta información no puede modificarse desde este panel.
            </p>
          </div>
        </section>

        {/* CAMBIAR CONTRASEÑA */}
        <section className="mt-6">
          <div className="bg-white rounded-md shadow-sm border p-5">
            <h3 className="text-lg font-semibold text-azuloscuro mb-4">
              Cambiar contraseña
            </h3>

            <form onSubmit={submit} className="space-y-4">

              {/* CONTRASEÑA ACTUAL */}
              <EditField label="Contraseña actual">
                <div className="relative">
                  <input
                    type={show.current ? "text" : "password"}
                    className="select border border-slate-300 text-black w-full pr-10"
                    value={form.currentPassword}
                    onChange={(e) => setField("currentPassword", e.target.value)}
                  />

                  <button
                    type="button"
                    className="absolute right-3 top-2.5 text-slate-600 text-xl"
                    onClick={() =>
                      setShow((p) => ({ ...p, current: !p.current }))
                    }
                  >
                    {show.current ? <IoLockOpen /> : <IoLockClosed />}
                  </button>
                </div>
              </EditField>

              {/* NUEVA CONTRASEÑA */}
              <EditField label="Nueva contraseña">
                <div className="relative">
                  <input
                    type={show.new ? "text" : "password"}
                    className="select border border-slate-300 text-black w-full pr-10"
                    value={form.newPassword}
                    onChange={(e) => setField("newPassword", e.target.value)}
                  />

                  <button
                    type="button"
                    className="absolute right-3 top-2.5 text-slate-600 text-xl"
                    onClick={() =>
                      setShow((p) => ({ ...p, new: !p.new }))
                    }
                  >
                    {show.new ? <IoLockOpen /> : <IoLockClosed />}
                  </button>
                </div>
              </EditField>

              {/* CONFIRMAR */}
              <EditField label="Confirmar nueva contraseña">
                <div className="relative">
                  <input
                    type={show.confirm ? "text" : "password"}
                    className="select border border-slate-300 text-black w-full pr-10"
                    value={form.confirmPassword}
                    onChange={(e) => setField("confirmPassword", e.target.value)}
                  />

                  <button
                    type="button"
                    className="absolute right-3 top-2.5 text-slate-600 text-xl"
                    onClick={() =>
                      setShow((p) => ({ ...p, confirm: !p.confirm }))
                    }
                  >
                    {show.confirm ? <IoLockOpen /> : <IoLockClosed />}
                  </button>
                </div>
              </EditField>

              {(localError || backendError) && (
                <div className="alert-error mt-2">
                  {localError || backendError}
                </div>
              )}

              {success && <div className="alert-success mt-2">{success}</div>}

              <div className="flex justify-end pt-4">
                <button className="btn-rojo" type="submit" disabled={loading}>
                  {loading ? "Guardando…" : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
