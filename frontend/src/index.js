import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import Router from './Router';
import * as serviceWorkerRegistration from './serviceWorkerRegistration';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Router />
  </React.StrictMode>
);

// Register service worker for PWA functionality
serviceWorkerRegistration.unregister();
