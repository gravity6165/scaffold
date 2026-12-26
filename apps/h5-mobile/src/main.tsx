import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { H5StoreProvider } from './store/h5Store';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <H5StoreProvider>
      <App />
    </H5StoreProvider>
  </React.StrictMode>
);
