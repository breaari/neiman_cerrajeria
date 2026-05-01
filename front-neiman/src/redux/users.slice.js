// src/redux/users.slice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_USERS_URL ??
  "https://neimancerrajeriadelautomotor.com/backphp-neiman/users/users.php";

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

const saveAuth = (u) => localStorage.setItem("user", JSON.stringify(u));
const clearAuth = () => localStorage.removeItem("user");

export const DEFAULT_USER_FILTERS = { q: "" };

/* =========================
   LISTADO / FILTROS / PAGINACIÓN
   ========================= */
export const fetchUsers = createAsyncThunk(
  "users/fetchAll",
  async (overrides = {}, { getState, rejectWithValue }) => {
    try {
      const s = getState().users;
      const limit = overrides.limit ?? s.pagination.limit ?? 10;
      const offset = overrides.offset ?? s.pagination.offset ?? 0;
      const q = overrides.q ?? s.filters.q ?? "";

      const params = new URLSearchParams();
      params.set("limit", String(limit));
      params.set("offset", String(offset));
      if (q && q.trim()) params.set("q", q.trim());

      const { data } = await api.get(`?${params.toString()}`);

      console.log("🔍 RESPUESTA DEL BACK (fetchUserById):", data);


      const users = Array.isArray(data?.users) ? data.users : [];
      const total = Number.isFinite(data?.total) ? Number(data.total) : users.length;
      const lim = Number.isFinite(data?.limit) ? Number(data.limit) : limit;
      const off = Number.isFinite(data?.offset) ? Number(data.offset) : offset;

      return { users, total, limit: lim, offset: off };
    } catch (e) {
      return rejectWithValue(e?.response?.data?.message || "No se pudo obtener el listado.");
    }
  }
);

/* =========================
   GET USER BY ID
   (tu backend devuelve { users: [...] })
   ========================= */
export const fetchUserById = createAsyncThunk(
  "users/fetchById",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`?id=${id}`);

      // Soportamos ambas estructuras:
      // 1) { user: {...} }
      // 2) { users: [ {...} ] }

      let user = null;

      if (data?.user) {
        user = data.user; // backend tipo 1
      } else if (Array.isArray(data?.users) && data.users.length > 0) {
        user = data.users[0]; // backend tipo 2
      }

      if (!user) {
        return rejectWithValue("Usuario no encontrado.");
      }

      return user;

    } catch (e) {
      return rejectWithValue(
        e?.response?.data?.message || "No se pudo obtener el usuario."
      );
    }
  }
);


/* =========================
   AUTH
   ========================= */
export const login = createAsyncThunk(
  "auth/login",
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(
        import.meta.env.VITE_API_LOGIN_URL ?? "https://neimancerrajeriadelautomotor.com/backphp-neiman/login/login.php",
        { email, password },
        { headers: { "Content-Type": "application/json" } }
      );

      if (!data?.user) return rejectWithValue(data?.message || "Credenciales inválidas.");

      saveAuth(data.user);
      return data.user;

    } catch (e) {
      return rejectWithValue(e?.response?.data?.message || "Error iniciando sesión.");
    }
  }
);

/* =========================
   CREATE / UPDATE / DELETE
   ========================= */
export const createUser = createAsyncThunk(
  "users/create",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post("", payload);
      const user = data?.user;
      if (!user?.id) throw new Error(data?.message || "Respuesta inválida del servidor.");
      return user;
    } catch (e) {
      return rejectWithValue(e?.response?.data?.message || e.message || "Error creando usuario.");
    }
  }
);

export const updateUser = createAsyncThunk(
  "users/update",
  async ({ id, updates }, { rejectWithValue }) => {
    try {
      await api.put(`?id=${id}`, updates);
      return { id, ...updates };
    } catch (e) {
      return rejectWithValue(e?.response?.data?.message || "No se pudo actualizar.");
    }
  }
);

export const deleteUser = createAsyncThunk(
  "users/delete",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`?id=${id}&hard=1`);
      if (!data?.ok || !(data.deleted > 0)) {
        throw new Error(data?.message || "El servidor no confirmó el borrado.");
      }
      return data.deleted;
    } catch (e) {
      return rejectWithValue(e?.response?.data?.message || e.message || "No se pudo eliminar.");
    }
  }
);

/* =========================
   STATE
   ========================= */
const initialState = {
  list: [],
  total: 0,
  detail: null,
  filters: { ...DEFAULT_USER_FILTERS },
  pagination: { limit: 10, offset: 0 },
  authUser: null,
  status: "idle",
  detailStatus: "idle",
  authStatus: "idle",
  error: null,
  message: null,
};

/* =========================
   SLICE
   ========================= */
const slice = createSlice({
  name: "users",
  initialState,
  reducers: {
    logout(state) {
      clearAuth();
      state.authUser = null;
      state.authStatus = "idle";
      state.error = null;
      state.message = null;
    },
    clearAuthMessages(state) {
      state.error = null;
      state.message = null;
    },
    hydrateAuth(state, action) {
  console.log("📦 hydrateAuth → cargando desde localStorage:", action.payload);
  state.authUser = action.payload || null;
},

    setFilters(state, action) {
      const { q } = action.payload || {};
      if (typeof q === "string") state.filters.q = q;
      state.pagination.offset = 0;
    },
    resetFilters(state) {
      state.filters = { ...DEFAULT_USER_FILTERS };
      state.pagination.offset = 0;
    },
    setPagination(state, action) {
      const { limit, offset } = action.payload || {};
      if (Number.isFinite(limit) && limit > 0) state.pagination.limit = limit;
      if (Number.isFinite(offset) && offset >= 0) state.pagination.offset = offset;
    },
    setPage(state, action) {
      const page = Number(action.payload) || 1;
      const limit = state.pagination.limit || 10;
      state.pagination.offset = (page - 1) * limit;
    },
  },
  extraReducers: (builder) => {
    builder
      /* LIST */
      .addCase(fetchUsers.pending, (s) => {
        s.status = "loading";
        s.error = null;
      })
      .addCase(fetchUsers.fulfilled, (s, a) => {
        s.status = "succeeded";
        s.list = a.payload.users || [];
        s.total = a.payload.total ?? s.list.length;
        if (Number.isFinite(a.payload.limit)) s.pagination.limit = a.payload.limit;
        if (Number.isFinite(a.payload.offset)) s.pagination.offset = a.payload.offset;
      })
      .addCase(fetchUsers.rejected, (s, a) => {
        s.status = "failed";
        s.error = a.payload;
      })

      /* DETAIL */
      .addCase(fetchUserById.pending, (s) => {
        s.detailStatus = "loading";
        s.error = null;
      })
      .addCase(fetchUserById.fulfilled, (s, a) => {
        s.detailStatus = "succeeded";
        s.detail = a.payload;
      })
      .addCase(fetchUserById.rejected, (s, a) => {
        s.detailStatus = "failed";
        s.error = a.payload;
      })

      /* LOGIN */
      .addCase(login.pending, (s) => {
        s.authStatus = "loading";
        s.error = null;
        s.message = null;
      })
      .addCase(login.fulfilled, (s, a) => {
  console.log("🟢 LOGIN → usuario recibido del backend:", a.payload);
  s.authStatus = "succeeded";
  s.authUser = a.payload;
})

      .addCase(login.rejected, (s, a) => {
        s.authStatus = "failed";
        s.error = a.payload;
      })

      /* CREATE */
      .addCase(createUser.fulfilled, (s, a) => {
        const u = a.payload;
        s.list = [u, ...s.list];
        s.total = (s.total ?? 0) + 1;
      })

      /* UPDATE */
      .addCase(updateUser.fulfilled, (s, a) => {
        const upd = a.payload;
        s.list = s.list.map((u) => (u.id === upd.id ? { ...u, ...upd } : u));
        if (s.detail?.id === upd.id) s.detail = { ...s.detail, ...upd };
        if (s.authUser?.id === upd.id) {
          s.authUser = { ...s.authUser, ...upd };
          saveAuth(s.authUser);
        }
      })

      /* DELETE */
      .addCase(deleteUser.fulfilled, (s, a) => {
        const id = a.payload;
        s.list = s.list.filter((u) => u.id !== id);
        if (s.detail?.id === id) s.detail = null;
        if (s.authUser?.id === id) {
          s.authUser = null;
          clearAuth();
        }
      });
  },
});

export const {
  logout,
  clearAuthMessages,
  hydrateAuth,
  setFilters,
  setPagination,
  setPage,
  resetFilters,
} = slice.actions;

export default slice.reducer;
