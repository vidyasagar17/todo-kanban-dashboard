import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { createStore } from './store/index.js';

const root = ReactDOM.createRoot(document.getElementById('root'));

createStore()
  .then((store) =>
    root.render(
      <React.StrictMode>
        <App store={store} />
      </React.StrictMode>
    )
  )
  .catch((error) =>
    root.render(<p className="app-message app-error">Couldn’t start: {error.message}</p>)
  );
