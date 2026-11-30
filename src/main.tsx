import { createRoot } from 'react-dom/client';
import { App } from './App';
import { SettingsProvider } from './state/settings';
import './styles/fonts.css';
import './styles/base.css';
import './styles/start.css';
import './styles/settings.css';
import './styles/home.css';

createRoot(document.getElementById('root')!).render(
  <SettingsProvider>
    <App />
  </SettingsProvider>,
);
