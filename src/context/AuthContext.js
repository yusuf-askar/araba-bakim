import React, { createContext, useState, useEffect } from 'react';

// Context oluşturma
const AuthContext = createContext();

// Provider component
export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  // Sayfa yenilendiğinde giriş durumunu kontrol et
  useEffect(() => {
    const checkLoggedIn = async () => {
      try {
        // Local storage'dan kullanıcı bilgisini al
        const user = localStorage.getItem('currentUser');
        if (user) {
          setCurrentUser(JSON.parse(user));
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.error('Giriş kontrolü hatası:', error);
        localStorage.removeItem('currentUser');
        setCurrentUser(null);
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };

    checkLoggedIn();
  }, []);

  // Giriş fonksiyonu
  const login = async (userData) => { // Modified to accept userData
    try {
      if (userData) { // Check if userData is provided
        // Kullanıcı bilgilerini sakla
        setCurrentUser(userData);
        setIsAuthenticated(true);
        
        // Local storage'a kullanıcı bilgilerini kaydet
        localStorage.setItem('currentUser', JSON.stringify(userData));
        
        return { success: true };
      } else {
        // This case should ideally not be hit if Login.js always provides userData
        // Or, it could be an entry point for a different login flow if needed in the future
        console.warn('AuthContext login called without userData');
        return { 
          success: false, 
          message: 'Kullanıcı bilgisi sağlanmadı.'
        };
      }
    } catch (error) {
      console.error('Giriş (AuthContext) hatası:', error);
      return { success: false, message: 'Kimlik doğrulama sırasında bir hata oluştu.' };
    }
  };

  // Çıkış fonksiyonu
  const logout = () => {
    localStorage.removeItem('currentUser');
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  // Context değerleri
  const value = {
    currentUser,
    isAuthenticated,
    loading,
    login,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Context hook
export const useAuth = () => {
  return React.useContext(AuthContext);
};

// Context'i dışa aktar
AuthProvider.context = AuthContext;
export default AuthContext;
