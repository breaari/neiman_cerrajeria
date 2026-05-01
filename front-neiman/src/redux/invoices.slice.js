// src/redux/invoices.slice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_INVOICES_URL ??
  "https://neimancerrajeriadelautomotor.com/backphp-neiman/invoices/invoices.php";

const api = axios.create({
  baseURL,
  withCredentials: true,
});

const JSON_HEADERS = { headers: { "Content-Type": "application/json" } };

// querystring helper
const qs = (obj = {}) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && v.trim() === "") continue;
    p.append(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
};

/* ================= Thunks ================= */

// LISTADO
export const fetchInvoices = createAsyncThunk(
  "invoices/fetchList",
  async (params, { getState, rejectWithValue }) => {
    try {
      const st = getState();

      const filters = st?.invoices?.filters ?? {};
      const pagination = st?.invoices?.pagination ?? {};

      const queryBase = {
        company_id: filters.company_id || undefined,
        payment_status: filters.payment_status || undefined,

        // filtros de fecha comprobante
        invoice_date_from: filters.invoice_date_from || undefined,
        invoice_date_to: filters.invoice_date_to || undefined,

        // filtros fecha carga
        date_from: filters.date_from || undefined,
        date_to: filters.date_to || undefined,

        q: filters.q || undefined,

        limit: pagination.limit,
        offset: pagination.offset,
      };

      const overrides = { ...(params || {}) };

      const query = qs({ ...queryBase, ...overrides });

      console.log("REQUEST OFFSET:", pagination.offset);
console.log("REQUEST LIMIT:", pagination.limit);


      const { data } = await api.get(query);

      console.log("RESPONSE OFFSET:", data?.offset);


      return {
        invoices: Array.isArray(data?.invoices) ? data.invoices : [],
        total: Number(data?.total ?? 0),
        limit: Number(data?.limit ?? pagination.limit ?? 10),
        offset: Number(data?.offset ?? pagination.offset ?? 0),
      };
    } catch (e) {
      return rejectWithValue(
        e?.response?.data?.message || "No se pudo obtener las facturas."
      );
    }
  }
);

// DETALLE
export const fetchInvoiceById = createAsyncThunk(
  "invoices/fetchById",
  async ({ id }, { rejectWithValue }) => {
    try {
      const query = qs({ id });
      const { data } = await api.get(query);

      return {
        invoice: data?.invoice ?? null,
      };
    } catch (e) {
      return rejectWithValue(
        e?.response?.data?.message || "No se pudo obtener la factura."
      );
    }
  }
);

// CREAR
export const createInvoice = createAsyncThunk(
  "invoices/create",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post("", payload, JSON_HEADERS);
      return data?.invoice ?? null;
    } catch (e) {
      return rejectWithValue(
        e?.response?.data?.message || "No se pudo crear la factura."
      );
    }
  }
);

// ACTUALIZAR
export const updateInvoice = createAsyncThunk(
  "invoices/update",
  async ({ id, updates }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`?id=${id}`, updates, JSON_HEADERS);
      const updated = data?.invoice ? data.invoice : { id, ...updates };
      return { id, updates: updated };
    } catch (e) {
      return rejectWithValue(
        e?.response?.data?.message || "No se pudo actualizar la factura."
      );
    }
  }
);

// ELIMINAR
export const deleteInvoice = createAsyncThunk(
  "invoices/delete",
  async (payload, { rejectWithValue }) => {
    try {
      const { id, reason, hard } =
        typeof payload === "object" ? payload : { id: payload };

      const { data } = await api.delete("", {
        params: { id, ...(hard ? { hard: 1 } : { reason }) },
      });

      if (hard) {
        return { id, hard: true };
      }

      const updated = data?.invoice
        ? data.invoice
        : { id };

      return { id, updates: updated, hard: false };
    } catch (e) {
      const msg = e?.response?.data?.message;
      const det = e?.response?.data?.detail;
      return rejectWithValue([msg, det].filter(Boolean).join(" — "));
    }
  }
);

// TOGGLE estado
export const toggleInvoiceStatus = createAsyncThunk(
  "invoices/toggleStatus",
  async ({ id, currentStatus }, { rejectWithValue }) => {
    try {
      const next = currentStatus === "Pagado" ? "Pendiente" : "Pagado";

      const { data } = await api.put(
        `?id=${id}`,
        { payment_status: next },
        JSON_HEADERS
      );

      const updated = data?.invoice
        ? data.invoice
        : { id, payment_status: next };

      return { id, updates: updated };
    } catch (e) {
      return rejectWithValue(
        e?.response?.data?.message || "No se pudo cambiar el estado."
      );
    }
  }
);

/* ================= State ================= */

const initialState = {
  items: [],
  total: 0,
  status: "idle",
  error: null,

  selected: null,

  filters: {
    company_id: "",
    payment_status: "",
    invoice_date_from: "",
    invoice_date_to: "",
    date_from: "",
    date_to: "",
    q: "",
  },

  pagination: {
    limit: 10,
    offset: 0,
  },
};

const invoicesSlice = createSlice({
  name: "invoices",
  initialState,
  reducers: {
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
      state.pagination.offset = 0;
    },
    clearFilters(state) {
      state.filters = {
        company_id: "",
        payment_status: "",
        invoice_date_from: "",
        invoice_date_to: "",
        date_from: "",
        date_to: "",
        q: "",
      };
      state.pagination.offset = 0;
    },

    // ✅ NUEVO — resetFilters
    resetFilters(state) {
      state.filters = {
        q: "",
        company_id: "",
        payment_status: "",
        invoice_date_from: "",
        invoice_date_to: "",
        date_from: "",
        date_to: "",
      };
      state.pagination = {
        ...state.pagination,
        offset: 0,
      };
    },

    setPagination(state, action) {
      state.pagination = { ...state.pagination, ...action.payload };
    },
    setPage(state, action) {
      const page = Math.max(1, parseInt(action.payload || 1, 10));
      state.pagination.offset = (page - 1) * state.pagination.limit;
    },
    selectInvoice(state, action) {
      state.selected = action.payload || null;
    },
    clearInvoicesState(state) {
      Object.assign(state, initialState);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInvoices.pending, (s) => {
        s.status = "loading";
        s.error = null;
      })
      .addCase(fetchInvoices.fulfilled, (s, a) => {
        s.status = "succeeded";
        s.items = a.payload.invoices;
        s.total = a.payload.total;
        s.pagination.limit = a.payload.limit;
        // s.pagination.offset = a.payload.offset;
      })
      .addCase(fetchInvoices.rejected, (s, a) => {
        s.status = "failed";
        s.error = a.payload;
      })

      .addCase(fetchInvoiceById.fulfilled, (s, a) => {
        s.status = "succeeded";
        s.selected = a.payload.invoice;
        if (s.selected?.id) {
          s.items = s.items.map((it) =>
            it.id === s.selected.id ? s.selected : it
          );
        }
      })

      .addCase(createInvoice.fulfilled, (s, a) => {
        if (a.payload) {
          s.items = [a.payload, ...s.items];
          s.total += 1;
        }
      })

      .addCase(updateInvoice.fulfilled, (s, a) => {
        const { id, updates } = a.payload;
        s.items = s.items.map((it) =>
          it.id === id ? { ...it, ...updates } : it
        );
        if (s.selected?.id === id) s.selected = { ...s.selected, ...updates };
      })

      .addCase(deleteInvoice.fulfilled, (s, a) => {
        const { id, updates, hard } = a.payload;
        if (hard) {
          s.items = s.items.filter((it) => it.id !== id);
          s.total = Math.max(0, s.total - 1);
          if (s.selected?.id === id) s.selected = null;
        } else {
          s.items = s.items.map((it) =>
            it.id === id ? { ...it, ...updates } : it
          );
          if (s.selected?.id === id)
            s.selected = { ...s.selected, ...updates };
        }
      })

      .addCase(toggleInvoiceStatus.fulfilled, (s, a) => {
        const { id, updates } = a.payload;
        s.items = s.items.map((it) =>
          it.id === id ? { ...it, ...updates } : it
        );
        if (s.selected?.id === id) s.selected = { ...s.selected, ...updates };
      });
  },
});

export const {
  setFilters,
  clearFilters,
  resetFilters, // ✅ exportado
  setPagination,
  setPage,
  selectInvoice,
  clearInvoicesState,
} = invoicesSlice.actions;

export default invoicesSlice.reducer;
