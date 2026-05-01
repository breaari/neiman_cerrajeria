import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const API =
  import.meta.env.VITE_API_PROVIDERS_URL ??
  "https://neimancerrajeriadelautomotor.com/backphp-neiman/providers/providers.php";

// =====================
// Async Thunks
// =====================

// ---- LISTADO (lee los filtros del state) ----
// export const fetchProviders = createAsyncThunk(
//   "providers/fetchProviders",
//   async (
//     { q = "", limit = 50, offset = 0, active = "" } = {},
//     { rejectWithValue }
//   ) => {
//     try {
//       const params = { q, limit, offset };

//       // si hay filtro activo
//       if (active !== "" && active !== null && active !== undefined) {
//         params.active = active;
//       }

//       const { data } = await axios.get(API, { params });
//       return data;
//     } catch (err) {
//       return rejectWithValue(
//         err.response?.data || { message: "Error al listar proveedores" }
//       );
//     }
//   }
// );

export const fetchProviders = createAsyncThunk(
  "providers/fetchProviders",
  async (params, { getState, rejectWithValue }) => {
    try {
      const st = getState().providers;

      const filters = st.filters;
      const pagination = st.pagination;

      const query = {
        q: filters.q || "",
        active: filters.active || "",
        limit: pagination.limit,
        offset: pagination.offset,
        ...(params || {}),
      };

      const { data } = await axios.get(API, { params: query });

      return {
        providers: data.providers ?? [],
        total: Number(data.total ?? 0),
        limit: Number(data.limit ?? pagination.limit),
        offset: Number(data.offset ?? pagination.offset),
      };
    } catch (err) {
      return rejectWithValue(
        err.response?.data || { message: "Error al listar proveedores" }
      );
    }
  }
);



// ---- DETALLE ----
export const fetchProviderById = createAsyncThunk(
  "providers/fetchProviderById",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axios.get(`${API}?id=${id}`);
      return data.provider;
    } catch (err) {
      return rejectWithValue(
        err.response?.data || { message: "Error al obtener proveedor" }
      );
    }
  }
);

// ---- CREAR ----
export const createProvider = createAsyncThunk(
  "providers/createProvider",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(API, payload);
      return data.provider;
    } catch (err) {
      return rejectWithValue(
        err.response?.data || { message: "Error al crear proveedor" }
      );
    }
  }
);

// ---- ACTUALIZAR ----
export const updateProvider = createAsyncThunk(
  "providers/updateProvider",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const { data } = await axios.put(`${API}?id=${id}`, payload);
      return data.provider;
    } catch (err) {
      return rejectWithValue(
        err.response?.data || { message: "Error al actualizar proveedor" }
      );
    }
  }
);

// ---- BORRAR / DESACTIVAR ----
// export const deleteProvider = createAsyncThunk(
//   "providers/deleteProvider",
//   async (id, { rejectWithValue }) => {
//     try {
//       const { data } = await axios.delete(`${API}?id=${id}`);
//       return data.deleted;
//     } catch (err) {
//       return rejectWithValue(
//         err.response?.data || { message: "Error al eliminar proveedor" }
//       );
//     }
//   }
// );

export const deleteProvider = createAsyncThunk(
  "providers/deleteProvider",
  async ({ id, is_active }, { rejectWithValue }) => {
    try {
      const { data } = await axios.delete(`${API}`, {
        params: { id, is_active },
      });
      return { id, is_active };
    } catch (err) {
      return rejectWithValue(
        err.response?.data || { message: "Error al actualizar proveedor" }
      );
    }
  }
);


// =====================
// Slice
// =====================

const providersSlice = createSlice({
  name: "providers",
  // =====================
// Nuevo initialState con pagination
// =====================
initialState: {
  providers: [],
  total: 0,

  filters: {
    q: "",
    active: "",
  },

  pagination: {
    limit: 10,
    offset: 0,
  },

  loading: false,
  error: null,
  selected: null,
},


reducers: {
  setFilters(state, action) {
    state.filters = { ...state.filters, ...action.payload };
    state.pagination.offset = 0;
  },

  resetFilters(state) {
    state.filters = { q: "", active: "" };
    state.pagination.offset = 0;
  },

  setPagination(state, action) {
    state.pagination = { ...state.pagination, ...action.payload };
  },

  setPage(state, action) {
    const page = Math.max(1, parseInt(action.payload || 1, 10));
    state.pagination.offset =
      (page - 1) * state.pagination.limit;
  },

  clearSelected(state) {
    state.selected = null;
  },
},


  extraReducers: (builder) => {
    builder

      // ---- LIST ----
      .addCase(fetchProviders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      // .addCase(fetchProviders.fulfilled, (state, action) => {
      //   state.loading = false;
      //   state.providers = action.payload.providers;
      //   state.total = action.payload.total;
      //   state.limit = action.payload.limit;
      //   state.offset = action.payload.offset;
      //   state.page =
      //     Math.floor(action.payload.offset / action.payload.limit) + 1;
      // })
      .addCase(fetchProviders.fulfilled, (state, action) => {
  state.loading = false;
  state.providers = action.payload.providers;
  state.total = action.payload.total;
  state.pagination.limit = action.payload.limit;
  state.pagination.offset = action.payload.offset;
})

      .addCase(fetchProviders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // ---- GET BY ID ----
      .addCase(fetchProviderById.pending, (state) => {
        state.error = null;
      })
      .addCase(fetchProviderById.fulfilled, (state, action) => {
        state.selected = action.payload;
      })
      .addCase(fetchProviderById.rejected, (state, action) => {
        state.error = action.payload;
      })

      // ---- CREATE ----
      .addCase(createProvider.pending, (state) => {
        state.loading = true;
      })
      .addCase(createProvider.fulfilled, (state, action) => {
        state.loading = false;
        state.providers.unshift(action.payload);
        state.total += 1;
      })
      .addCase(createProvider.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // ---- UPDATE ----
      .addCase(updateProvider.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateProvider.fulfilled, (state, action) => {
        state.loading = false;
        state.providers = state.providers.map((p) =>
          p.id === action.payload.id ? action.payload : p
        );
        state.selected = action.payload;
      })
      .addCase(updateProvider.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // ---- DELETE ----
      .addCase(deleteProvider.pending, (state) => {
        state.loading = true;
      })
     // ---- DELETE = DESACTIVATE ----
// .addCase(deleteProvider.fulfilled, (state, action) => {
//   state.loading = false;
//   // en lugar de borrar, marcamos como inactivo
//   state.providers = state.providers.map(p =>
//     p.id === action.payload ? { ...p, is_active: 0 } : p
//   );
// })

.addCase(deleteProvider.fulfilled, (state, action) => {
  state.loading = false;

  const { id, is_active } = action.payload;
  state.providers = state.providers.map(p =>
    p.id === id ? { ...p, is_active } : p
  );
})


      .addCase(deleteProvider.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearSelected, resetFilters, setFilters, setPage } =
  providersSlice.actions;

export default providersSlice.reducer;
