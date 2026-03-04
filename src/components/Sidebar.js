import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ isOpen }) => {
  const { currentUser } = useAuth();
  
  // Yönetici yetkisi kontrolü
  const isAdmin = currentUser?.rol === 'admin';

  return (
    <div className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <h3>Menü</h3>
      </div>
      
      <div className="sidebar-menu">
        <NavLink to="/" end className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
          <i className="fas fa-tachometer-alt menu-icon"></i>
          Kontrol Paneli
        </NavLink>
        
        <NavLink to="/arac-sorgula" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
          <i className="fas fa-search menu-icon"></i>
          Araç Sorgula
        </NavLink>
        
        <NavLink to="/arac-kayit" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
          <i className="fas fa-car menu-icon"></i>
          Araç Kaydı
        </NavLink>
        
        <div className="menu-separator">
          <span>Servis İşlemleri</span>
        </div>
        
        <NavLink to="/bakim-kayit" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
          <i className="fas fa-tools menu-icon"></i>
          Bakım Kaydı
        </NavLink>
        
        <NavLink to="/musteriler" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
          <i className="fas fa-users menu-icon"></i>
          Müşteri Yönetimi
        </NavLink>
        
        <div className="menu-separator">
          <span>Finans & Stok</span>
        </div>
        
        <NavLink to="/stok-yonetimi" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
          <i className="fas fa-boxes menu-icon"></i>
          Stok Yönetimi
        </NavLink>
        
        <NavLink to="/faturalar" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
          <i className="fas fa-file-invoice-dollar menu-icon"></i>
          Fatura Yönetimi
        </NavLink>
        
        <NavLink to="/hatirlatmalar" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
          <i className="fas fa-bell menu-icon"></i>
          Hatırlatmalar
        </NavLink>
        
        {isAdmin && (
          <>
            <div className="menu-separator">
              <span>Yönetim</span>
            </div>
            <NavLink to="/kullanici-yonetimi" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <i className="fas fa-user-cog menu-icon"></i>
              Kullanıcı Yönetimi
            </NavLink>
            <NavLink to="/ayarlar" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <i className="fas fa-cogs menu-icon"></i>
              Sistem Ayarları
            </NavLink>
          </>
        )}
      </div>
      
      <div className="sidebar-footer">
        <div className="version">v1.0.0</div>
      </div>
    </div>
  );
};

export default Sidebar;
