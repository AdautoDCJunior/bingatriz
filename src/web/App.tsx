import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import type { UserView } from '../shared/types';
import { ApiError, api, errorMessage } from './api';
import logo from './assets/logo-horizontal.webp';
import { CreateRoom } from './pages/CreateRoom';
import { Login } from './pages/Login';
import { Menu } from './pages/Menu';
import { RoomPage } from './pages/RoomPage';

export function App() {
  const [user, setUser] = useState<UserView | null>();
  const [error, setError] = useState('');

  useEffect(() => {
    api<UserView>('/me')
      .then(setUser)
      .catch((cause) => {
        if (cause instanceof ApiError && cause.status === 401) setUser(null);
        else setError(errorMessage(cause));
      });
  }, []);

  if (error) {
    return (
      <main className="page narrow centered">
        <p className="notice error">{error}</p>
        <button className="button" onClick={() => window.location.reload()}>
          Tentar de novo
        </button>
      </main>
    );
  }
  if (user === undefined) return <p className="loading">Carregando…</p>;
  if (!user) return <Login onEnter={setUser} />;

  async function logout() {
    await api('/logout', 'POST');
    setUser(null);
  }

  const topBar = (
    <header className="topbar">
      <Link to="/" className="brand">
        <img src={logo} alt="Bingatriz" width="540" height="181" />
      </Link>
      <span className="topbar-user">{user.name}</span>
      <button className="link" onClick={logout}>
        Sair
      </button>
    </header>
  );

  return (
    <Routes>
      <Route
        path="/"
        element={
          <>
            {topBar}
            <Menu />
          </>
        }
      />
      <Route
        path="/nova"
        element={
          <>
            {topBar}
            <CreateRoom />
          </>
        }
      />
      <Route path="/sala/:code" element={<RoomPage topBar={topBar} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
