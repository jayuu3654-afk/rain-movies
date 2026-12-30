import React from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { SearchModal } from './components/SearchModal';
import { AuthModal } from './components/AuthModal';
import { HomePage } from './pages/HomePage';
import { BrowsePage } from './pages/BrowsePage';
import { InternationalPage } from './pages/InternationalPage';
import { DetailPage } from './pages/DetailPage';
import { WatchPage } from './pages/WatchPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { SettingsPage } from './pages/SettingsPage';

const AppShell: React.FC = () => {
  const location = useLocation();
  const isWatchPage = location.pathname.startsWith('/watch/');

  return (
    <div className="min-h-screen bg-black text-[#F5F5F7]">
      {!isWatchPage && <Navbar />}
      <SearchModal />
      <AuthModal />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/movies" element={<BrowsePage type="movie" />} />
        <Route path="/series" element={<BrowsePage type="series" />} />
        <Route path="/international" element={<InternationalPage />} />
        <Route path="/title/:type/:id" element={<DetailPage />} />
        <Route path="/watch/:type/:id" element={<WatchPage />} />
        <Route path="/watchlist" element={<WatchlistPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
