import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../../api/client.js';

const hasToken = () => Boolean(localStorage.getItem('access_token'));

export const login = createAsyncThunk('auth/login', async (credentials) => {
  const data = await api.post('/auth/login', credentials);
  api.setToken(data.accessToken);
  return data;
});

export const register = createAsyncThunk('auth/register', async (payload) => {
  const data = await api.post('/auth/register', payload);
  api.setToken(data.accessToken);
  return data;
});

export const fetchMe = createAsyncThunk('auth/fetchMe', async () => api.get('/auth/me'));

export const logout = createAsyncThunk('auth/logout', async () => {
  await api.post('/auth/logout', {});
  api.setToken(null);
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    organization: null,
    scopes: [],
    isAuthenticated: hasToken(),
    bootstrapping: hasToken(),
    loading: false,
    error: null,
  },
  reducers: {
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.bootstrapping = false;
        state.user = action.payload.user;
        state.scopes = action.payload.user?.scopes ?? [];
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isAuthenticated = true;
        state.bootstrapping = false;
        state.user = action.payload.user;
        state.organization = action.payload.organization;
      })
      .addCase(fetchMe.pending, (state) => { state.bootstrapping = true; })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.isAuthenticated = true;
        state.bootstrapping = false;
        state.user = action.payload;
        state.organization = action.payload.organization;
        state.scopes = action.payload.scopes ?? [];
      })
      .addCase(fetchMe.rejected, (state) => {
        state.isAuthenticated = false;
        state.bootstrapping = false;
        api.setToken(null);
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.organization = null;
        state.scopes = [];
        state.isAuthenticated = false;
        state.bootstrapping = false;
      });
  },
});

export const { clearError } = authSlice.actions;
export default authSlice.reducer;
