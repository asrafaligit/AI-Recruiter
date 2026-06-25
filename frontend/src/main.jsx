import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { store } from './store/index.js';
import { theme } from './theme/index.js';
import AppBootstrap from './AppBootstrap.jsx';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <AppBootstrap>
            <App />
          </AppBootstrap>
        </BrowserRouter>
      </ThemeProvider>
    </Provider>
  </StrictMode>,
);
