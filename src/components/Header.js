import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Header = ({ toggleSidebar }) => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleDropdown = () => {
    setShowDropdown(!showDropdown);
  };

  return (
    <header className="header">
      <div className="header-logo">
        <button className="header-toggle" onClick={toggleSidebar}>
          <i className="fas fa-bars"></i>
        </button>
      </div>

      <div className="header-title">
        <span className="header-icon">🚗</span>
        <h1>Araba Bakım Takip</h1>
      </div>

      <div className="header-menu">
        {currentUser && (
          <>
            <button className="header-menu-item" onClick={() => navigate('/hatirlatmalar')}>
              <i className="fas fa-bell"></i>
              <span className="badge">3</span>
            </button>
            
            <div className="header-menu-user">
              <div className="header-menu-item" onClick={toggleDropdown}>
                <i className="fas fa-user-circle"></i> {currentUser.ad_soyad}
                <i className="fas fa-chevron-down" style={{ marginLeft: '8px', fontSize: '0.8rem' }}></i>
              </div>
              
              {showDropdown && (
                <div className="header-dropdown">
                  <div className="dropdown-item" onClick={() => { navigate('/profil'); setShowDropdown(false); }}>
                    <i className="fas fa-user"></i> Profil
                  </div>
                  <div className="dropdown-item" onClick={handleLogout}>
                    <i className="fas fa-sign-out-alt"></i> Çıkış
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
};

export default Header;
