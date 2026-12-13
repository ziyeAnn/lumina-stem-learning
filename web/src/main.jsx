import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { I18nProvider } from '../../frontend/src/i18n/index.jsx';
import { installAuthFetchInterceptor } from '../../frontend/src/services/api';
import './styles.css';

installAuthFetchInterceptor();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider legacyOnly><App /></I18nProvider>
  </StrictMode>,
);
