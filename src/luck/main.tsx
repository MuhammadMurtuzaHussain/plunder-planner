import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import '@fontsource-variable/bricolage-grotesque';
import '../styles.css';
import './luck.css';
import { LuckPage } from './LuckPage.tsx';

createRoot(document.getElementById('root')!).render(<StrictMode><LuckPage /></StrictMode>);
