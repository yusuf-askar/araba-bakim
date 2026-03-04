import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  
  // Kayıt formu için ek state'ler
  const [registerData, setRegisterData] = useState({
    kullanici_adi: '',
    sifre: '',
    sifre_tekrar: '',
    ad_soyad: '',
    rol: 'user'
  });
  
  const { login } = useAuth();
  const navigate = useNavigate();

  // Sayfa yüklendiğinde hatırlanan kullanıcı adını al
  React.useEffect(() => {
    const rememberedUsername = localStorage.getItem('rememberedUsername');
    const shouldRemember = localStorage.getItem('rememberMe') === 'true';
    
    if (rememberedUsername && shouldRemember) {
      setUsername(rememberedUsername);
      setRememberMe(true);
    }
  }, []);
  
  // Şifre görünürlüğünü toggle eden fonksiyon
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!username || !password) {
      setError('Kullanıcı adı ve şifre gereklidir.');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await window.electron.kullaniciGiris({
        kullanici_adi: username,
        sifre: password,
      });
      
      if (response.success) {
        // Beni hatırla seçeneği işaretliyse kullanıcı adını sakla
        if (rememberMe) {
          localStorage.setItem('rememberedUsername', username);
          localStorage.setItem('rememberMe', 'true');
        } else {
          // İşaretli değilse temizle
          localStorage.removeItem('rememberedUsername');
          localStorage.removeItem('rememberMe');
        }
        
        login(response.user);
        navigate('/');
      } else {
        setError(response.message || 'Kullanıcı adı veya şifre hatalı.');
      }
    } catch (error) {
      console.error('Giriş hatası:', error);
      if (error.message === 'ELECTRON_NOT_AVAILABLE') {
        setError('Uygulama başlatılamadı. Lütfen uygulamayı yeniden başlatın.');
      } else {
        setError('Bağlantı hatası oluştu. Lütfen tekrar deneyin.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Kayıt formu submit handler
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    
    // Form validasyonu
    if (!registerData.kullanici_adi || !registerData.sifre || !registerData.ad_soyad) {
      setError('Tüm zorunlu alanları doldurunuz.');
      return;
    }
    
    if (registerData.sifre !== registerData.sifre_tekrar) {
      setError('Şifreler eşleşmiyor.');
      return;
    }
    
    if (registerData.sifre.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await window.electron.kullaniciEkle({
        kullanici_adi: registerData.kullanici_adi,
        sifre: registerData.sifre,
        ad_soyad: registerData.ad_soyad,
        rol: registerData.rol
      });
      
      if (response.success) {
        setSuccess('Kullanıcı başarıyla oluşturuldu! Şimdi giriş yapabilirsiniz.');
        setRegisterData({
          kullanici_adi: '',
          sifre: '',
          sifre_tekrar: '',
          ad_soyad: '',
          rol: 'user'
        });
        
        // 2 saniye sonra giriş formuna geç
        setTimeout(() => {
          setIsRegisterMode(false);
          setSuccess('');
        }, 2000);
      } else {
        setError(response.message || 'Kullanıcı oluşturulurken bir hata oluştu.');
      }
    } catch (error) {
      console.error('Kayıt hatası:', error);
      setError('Bağlantı hatası oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  // Kayıt formu input değişiklik handler
  const handleRegisterInputChange = (e) => {
    const { name, value } = e.target;
    setRegisterData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Mod değiştirme
  const toggleMode = () => {
    setIsRegisterMode(!isRegisterMode);
    setError('');
    setSuccess('');
    
    // Kayıt moduna geçerken kullanıcı adını temizle, giriş moduna dönerken hatırlananı geri yükle
    if (!isRegisterMode) {
      // Kayıt moduna geçiyor
      setUsername('');
      setPassword('');
    } else {
      // Giriş moduna geçiyor
      const rememberedUsername = localStorage.getItem('rememberedUsername');
      const shouldRemember = localStorage.getItem('rememberMe') === 'true';
      
      if (rememberedUsername && shouldRemember) {
        setUsername(rememberedUsername);
        setRememberMe(true);
      } else {
        setUsername('');
      }
      setPassword('');
    }
    
    setRegisterData({
      kullanici_adi: '',
      sifre: '',
      sifre_tekrar: '',
      ad_soyad: '',
      rol: 'user'
    });
  };
  
  return (
    <div className="modern-login-container">
      <div className="login-background">
        <div className="floating-shape shape-1"></div>
        <div className="floating-shape shape-2"></div>
        <div className="floating-shape shape-3"></div>
        <div className="floating-shape shape-4"></div>
      </div>
      
      <div className="login-content">
        <div className="login-card-modern">
          <div className="login-header-modern">
            <div className="login-icon">
              <i className="fas fa-car"></i>
            </div>
            <h1>Araba Bakım Takip</h1>
            <p>{isRegisterMode ? 'Yeni kullanıcı kaydı' : 'Servis ve bakım takip sistemi'}</p>
            <div className="header-decoration"></div>
          </div>
          
          {error && (
            <div className="modern-alert alert-error">
              <div className="alert-icon">
                <i className="fas fa-exclamation-triangle"></i>
              </div>
              <div className="alert-content">
                <h4>Hata!</h4>
                <p>{error}</p>
              </div>
            </div>
          )}

          {success && (
            <div className="modern-alert alert-success">
              <div className="alert-icon">
                <i className="fas fa-check-circle"></i>
              </div>
              <div className="alert-content">
                <h4>Başarılı!</h4>
                <p>{success}</p>
              </div>
            </div>
          )}
          
          
          {!isRegisterMode ? (
            // GİRİŞ FORMU
            <form onSubmit={handleSubmit} className="modern-form">
            <div className="modern-form-group">
              <div className="input-container">
                <input
                  type="text"
                  id="username"
                  className="modern-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                  autoFocus
                  placeholder=" "
                />
                <label htmlFor="username" className="modern-label">
                  <i className="fas fa-user"></i>
                  Kullanıcı Adı
                </label>
                <div className="input-decoration"></div>
              </div>
            </div>
            
            <div className="modern-form-group">
              <div className="input-container password-container">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  className="modern-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  placeholder=" "
                />
                <label htmlFor="password" className="modern-label">
                  <i className="fas fa-lock"></i>
                  Şifre
                </label>
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={togglePasswordVisibility}
                  disabled={loading}
                  title={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                >
                  <i className={showPassword ? 'icon-eye-slash' : 'icon-eye'}></i>
                </button>
                <div className="input-decoration"></div>
              </div>
            </div>

            {/* Beni Hatırla Checkbox */}
            <div className="modern-form-group">
              <div className="remember-me-container">
                <label htmlFor="remember-me" className="remember-me-label">
                  <input
                    type="checkbox"
                    id="remember-me"
                    className="remember-me-checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={loading}
                  />
                  <span className="checkmark"></span>
                  <span className="remember-me-text">Beni Hatırla</span>
                </label>
              </div>
            </div>
            
            <button
              type="submit"
              className="modern-login-btn"
              disabled={loading}
            >
              <span className="btn-content">
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    Giriş Yapılıyor...
                  </>
                ) : (
                  <>
                    <i className="fas fa-sign-in-alt"></i>
                    Giriş Yap
                  </>
                )}
              </span>
              <div className="btn-shine"></div>
            </button>
          </form>
          ) : (
            // KAYIT FORMU
            <form onSubmit={handleRegisterSubmit} className="modern-form">
              <div className="modern-form-group">
                <div className="input-container">
                  <input
                    type="text"
                    id="register-username"
                    name="kullanici_adi"
                    className="modern-input"
                    value={registerData.kullanici_adi}
                    onChange={handleRegisterInputChange}
                    disabled={loading}
                    autoFocus
                    placeholder=" "
                    required
                  />
                  <label htmlFor="register-username" className="modern-label">
                    <i className="fas fa-user"></i>
                    Kullanıcı Adı
                  </label>
                  <div className="input-decoration"></div>
                </div>
              </div>

              <div className="modern-form-group">
                <div className="input-container">
                  <input
                    type="text"
                    id="register-fullname"
                    name="ad_soyad"
                    className="modern-input"
                    value={registerData.ad_soyad}
                    onChange={handleRegisterInputChange}
                    disabled={loading}
                    placeholder=" "
                    required
                  />
                  <label htmlFor="register-fullname" className="modern-label">
                    <i className="fas fa-id-card"></i>
                    Ad Soyad
                  </label>
                  <div className="input-decoration"></div>
                </div>
              </div>

              <div className="modern-form-group">
                <div className="input-container">
                  <select
                    id="register-role"
                    name="rol"
                    className="modern-input"
                    value={registerData.rol}
                    onChange={handleRegisterInputChange}
                    disabled={loading}
                    required
                  >
                    <option value="user">Kullanıcı</option>
                    <option value="admin">Yönetici</option>
                  </select>
                  <label htmlFor="register-role" className="modern-label">
                    <i className="fas fa-user-tag"></i>
                    Rol
                  </label>
                  <div className="input-decoration"></div>
                </div>
              </div>
              
              <div className="modern-form-group">
                <div className="input-container password-container">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="register-password"
                    name="sifre"
                    className="modern-input"
                    value={registerData.sifre}
                    onChange={handleRegisterInputChange}
                    disabled={loading}
                    placeholder=" "
                    required
                    minLength="6"
                  />
                  <label htmlFor="register-password" className="modern-label">
                    <i className="fas fa-lock"></i>
                    Şifre
                  </label>
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={togglePasswordVisibility}
                    disabled={loading}
                    title={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                  >
                    <i className={showPassword ? 'icon-eye-slash' : 'icon-eye'}></i>
                  </button>
                  <div className="input-decoration"></div>
                </div>
              </div>

              <div className="modern-form-group">
                <div className="input-container">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="register-password-repeat"
                    name="sifre_tekrar"
                    className="modern-input"
                    value={registerData.sifre_tekrar}
                    onChange={handleRegisterInputChange}
                    disabled={loading}
                    placeholder=" "
                    required
                    minLength="6"
                  />
                  <label htmlFor="register-password-repeat" className="modern-label">
                    <i className="fas fa-lock"></i>
                    Şifre Tekrar
                  </label>
                  <div className="input-decoration"></div>
                </div>
              </div>
              
              <button
                type="submit"
                className="modern-login-btn"
                disabled={loading}
              >
                <span className="btn-content">
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i>
                      Kayıt Oluşturuluyor...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-user-plus"></i>
                      Kullanıcı Oluştur
                    </>
                  )}
                </span>
                <div className="btn-shine"></div>
              </button>
            </form>
          )}
          
          <div className="login-footer">
            <div className="mode-switch">
              <button
                type="button"
                className="mode-switch-btn"
                onClick={toggleMode}
                disabled={loading}
              >
                {isRegisterMode ? (
                  <>
                    <i className="fas fa-sign-in-alt"></i>
                    Giriş Yap
                  </>
                ) : (
                  <>
                    <i className="fas fa-user-plus"></i>
                    Yeni Kullanıcı Kaydı
                  </>
                )}
              </button>
            </div>
            
            <div className="login-info">
              <div className="info-item">
                <i className="fas fa-shield-alt"></i>
                <span>Güvenli {isRegisterMode ? 'Kayıt' : 'Giriş'}</span>
              </div>
              <div className="info-item">
                <i className="fas fa-desktop"></i>
                <span>Masaüstü Uygulaması</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
