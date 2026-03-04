import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppProvider } from './context/AppContext';

// Stilleri içe aktar
import './styles/App.css';

// Bileşenler
import Header from './components/Header';
import Sidebar from './components/Sidebar';

// Sayfalar
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AracSorgula from './pages/AracSorgula';
import AracKayit from './pages/AracKayit';
import BakimGecmisi from './pages/BakimGecmisi'; // Corrected import
import BakimKayit from './pages/BakimKayit';
import MusteriYonetimi from './pages/MusteriYonetimi';
import StokYonetimi from './pages/StokYonetimi';
import FaturaYonetimi from './pages/FaturaYonetimi';
import Hatirlatmalar from './pages/Hatirlatmalar';
import KullaniciYonetimi from './pages/KullaniciYonetimi';

// Yetkilendirme kontrolü için özel route bileşeni
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = React.useContext(AuthProvider.context);
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // Sidebar geçişi için fonksiyon
  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };
  
  return (
    <AppProvider>
      <AuthProvider>
        <div className="app">
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <div className="app-container">
                    <Header toggleSidebar={toggleSidebar} />
                    <div className="main-container">
                      <Sidebar isOpen={sidebarOpen} />
                      <main className={`content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
                        <Routes>
                          <Route path="/" element={<Dashboard />} />
                          <Route path="/arac-sorgula" element={<AracSorgula />} />
                          <Route path="/arac-kayit" element={<AracKayit />} />
                          <Route path="/arac-duzenle/:plakaId" element={<AracKayit />} />
                          <Route path="/musteri-sadece-duzenle/:musteriId" element={<AracKayit />} />
                          <Route path="/bakim-gecmisi/:aracId" element={<BakimGecmisi />} />
                          <Route path="/bakim-kayit" element={<BakimKayit />} />
                          <Route path="/bakim-kayit/:aracId" element={<BakimKayit />} />
                          <Route path="/bakim-duzenle/:bakimId" element={<BakimKayit />} />
                          <Route path="/musteriler" element={<MusteriYonetimi />} />
                          <Route path="/stok-yonetimi" element={<StokYonetimi />} />
                          <Route path="/faturalar" element={<FaturaYonetimi />} />
                          <Route path="/hatirlatmalar" element={<Hatirlatmalar />} />
                          <Route path="/kullanici-yonetimi" element={<KullaniciYonetimi />} />
                          <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                      </main>
                    </div>
                  </div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </div>
      </AuthProvider>
    </AppProvider>
  );
}

export default App;
