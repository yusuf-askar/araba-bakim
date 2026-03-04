import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useAppContext } from '../context/AppContext';

const KullaniciYonetimi = () => {
  const { state, actions } = useAppContext();
  const { currentUser } = useAuth();
  
  // Global state'den al
  const kullanicilar = state.kullanicilar;
  
  // Local state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    kullanici_adi: '',
    ad_soyad: '',
    rol: 'user',
    eski_sifre: '',
    yeni_sifre: '',
    yeni_sifre_tekrar: ''
  });

  // Kullanıcıları yükle
  const loadUsers = async (forceRefresh = false) => {
    try {
      // Cache kontrolü - eğer veriler taze ise ve force refresh yoksa, servere gitme
      if (!forceRefresh && actions.isDataFresh('kullanicilar') && kullanicilar.length > 0) {
        return;
      }
      
      setLoading(true);
      const response = await window.electron.kullaniciListele();
      
      if (response.success) {
        actions.setKullanicilar(response.kullanicilar);
      } else {
        setError(response.message || 'Kullanıcılar yüklenirken hata oluştu');
      }
    } catch (error) {
      console.error('Kullanıcı listesi yükleme hatası:', error);
      setError('Kullanıcılar yüklenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Form input değişikliği
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Düzenleme modalını aç
  const openEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      kullanici_adi: user.kullanici_adi,
      ad_soyad: user.ad_soyad,
      rol: user.rol,
      eski_sifre: '',
      yeni_sifre: '',
      yeni_sifre_tekrar: ''
    });
    setShowEditModal(true);
    setError('');
    setSuccess('');
  };

  // Silme modalını aç
  const openDeleteModal = (user) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
    setError('');
    setSuccess('');
  };

  // Modal kapat
  const closeModal = () => {
    setShowEditModal(false);
    setShowDeleteModal(false);
    setSelectedUser(null);
    setFormData({
      kullanici_adi: '',
      ad_soyad: '',
      rol: 'user',
      eski_sifre: '',
      yeni_sifre: '',
      yeni_sifre_tekrar: ''
    });
    setError('');
    setSuccess('');
  };

  // Kullanıcı güncelle
  const handleUpdateUser = async (e) => {
    e.preventDefault();
    
    // Validasyon
    if (!formData.ad_soyad.trim()) {
      setError('Ad soyad alanı zorunludur');
      return;
    }

    if (formData.yeni_sifre && formData.yeni_sifre !== formData.yeni_sifre_tekrar) {
      setError('Yeni şifreler eşleşmiyor');
      return;
    }

    if (formData.yeni_sifre && formData.yeni_sifre.length < 6) {
      setError('Yeni şifre en az 6 karakter olmalıdır');
      return;
    }

    if (formData.yeni_sifre && !formData.eski_sifre) {
      setError('Şifre değiştirmek için eski şifre gereklidir');
      return;
    }

    try {
      setLoading(true);
      
      const updateData = {
        _id: selectedUser._id,
        kullanici_adi: formData.kullanici_adi,
        ad_soyad: formData.ad_soyad,
        rol: formData.rol
      };

      // Şifre değişiyorsa ekle
      if (formData.yeni_sifre) {
        updateData.eski_sifre = formData.eski_sifre;
        updateData.yeni_sifre = formData.yeni_sifre;
      }

      const response = await window.electron.kullaniciGuncelle(updateData);
      
      if (response.success) {
        setSuccess('Kullanıcı başarıyla güncellendi');
        // Global state'i güncelle
        actions.updateKullanici({ _id: selectedUser._id, ...updateData });
        setTimeout(() => {
          closeModal();
        }, 1500);
      } else {
        setError(response.message || 'Kullanıcı güncellenirken hata oluştu');
      }
    } catch (error) {
      console.error('Kullanıcı güncelleme hatası:', error);
      setError('Kullanıcı güncellenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  // Kullanıcı sil
  const handleDeleteUser = async () => {
    try {
      setLoading(true);
      
      const response = await window.electron.kullaniciSil(selectedUser._id);
      
      if (response.success) {
        setSuccess('Kullanıcı başarıyla silindi');
        // Global state'den sil
        actions.deleteKullanici(selectedUser._id);
        setTimeout(() => {
          closeModal();
        }, 1500);
      } else {
        setError(response.message || 'Kullanıcı silinirken hata oluştu');
      }
    } catch (error) {
      console.error('Kullanıcı silme hatası:', error);
      setError('Kullanıcı silinirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div className="page-title">
          <i className="fas fa-user-cog"></i>
          <h2>Kullanıcı Yönetimi</h2>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3><i className="fas fa-users"></i> Sistem Kullanıcıları</h3>
          <span className="filter-count">{kullanicilar.length} kullanıcı</span>
        </div>

        {loading && (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p className="loading-text">Kullanıcılar yükleniyor...</p>
          </div>
        )}

        {!loading && kullanicilar.length === 0 && (
          <div className="empty-state">
            <i className="fas fa-users empty-icon"></i>
            <p>Henüz kullanıcı bulunmuyor</p>
          </div>
        )}

        {!loading && kullanicilar.length > 0 && (
          <div className="table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Kullanıcı Adı</th>
                  <th>Ad Soyad</th>
                  <th>Rol</th>
                  <th>Kayıt Tarihi</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {kullanicilar.map((user) => (
                  <tr key={user._id}>
                    <td>
                      <div className="musteri-info">
                        <div className="musteri-avatar">
                          {user.kullanici_adi.charAt(0).toUpperCase()}
                        </div>
                        <span className="musteri-name">{user.kullanici_adi}</span>
                      </div>
                    </td>
                    <td>{user.ad_soyad}</td>
                    <td>
                      <span className={`status-badge ${user.rol === 'admin' ? 'status-danger' : 'status-primary'}`}>
                        {user.rol === 'admin' ? 'Yönetici' : 'Kullanıcı'}
                      </span>
                    </td>
                    <td>
                      <div className="date-info">
                        <i className="fas fa-calendar"></i>
                        {new Date(user.olusturma_tarihi).toLocaleDateString('tr-TR')}
                      </div>
                    </td>
                    <td className="table-actions">
                      <button
                        className="action-btn edit"
                        onClick={() => openEditModal(user)}
                        title="Düzenle"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      {currentUser._id !== user._id && (
                        <button
                          className="action-btn delete"
                          onClick={() => openDeleteModal(user)}
                          title="Sil"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Düzenleme Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><i className="fas fa-edit"></i> Kullanıcı Düzenle</h3>
              <button className="modal-close" onClick={closeModal}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="modal-body">
              {error && (
                <div className="alert alert-danger">
                  <i className="fas fa-exclamation-circle"></i> {error}
                </div>
              )}

              {success && (
                <div className="alert alert-success">
                  <i className="fas fa-check-circle"></i> {success}
                </div>
              )}

              <form onSubmit={handleUpdateUser}>
                <div className="form-row">
                  <div className="form-col">
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-user"></i>
                        Kullanıcı Adı
                      </label>
                      <input
                        type="text"
                        name="kullanici_adi"
                        className="form-control"
                        value={formData.kullanici_adi}
                        onChange={handleInputChange}
                        disabled={loading}
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="form-col">
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-id-card"></i>
                        Ad Soyad <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        name="ad_soyad"
                        className="form-control"
                        value={formData.ad_soyad}
                        onChange={handleInputChange}
                        disabled={loading}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-col">
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-user-tag"></i>
                        Rol
                      </label>
                      <select
                        name="rol"
                        className="form-control"
                        value={formData.rol}
                        onChange={handleInputChange}
                        disabled={loading}
                      >
                        <option value="user">Kullanıcı</option>
                        <option value="admin">Yönetici</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="form-separator">
                  <span>Şifre Değiştir (Opsiyonel)</span>
                </div>

                <div className="form-row">
                  <div className="form-col">
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-lock"></i>
                        Eski Şifre
                      </label>
                      <input
                        type="password"
                        name="eski_sifre"
                        className="form-control"
                        value={formData.eski_sifre}
                        onChange={handleInputChange}
                        disabled={loading}
                        placeholder="Şifre değiştirmek için girin"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-col">
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-lock"></i>
                        Yeni Şifre
                      </label>
                      <input
                        type="password"
                        name="yeni_sifre"
                        className="form-control"
                        value={formData.yeni_sifre}
                        onChange={handleInputChange}
                        disabled={loading}
                        placeholder="En az 6 karakter"
                        minLength="6"
                      />
                    </div>
                  </div>
                  
                  <div className="form-col">
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-lock"></i>
                        Yeni Şifre Tekrar
                      </label>
                      <input
                        type="password"
                        name="yeni_sifre_tekrar"
                        className="form-control"
                        value={formData.yeni_sifre_tekrar}
                        onChange={handleInputChange}
                        disabled={loading}
                        placeholder="Yeni şifreyi tekrar girin"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={closeModal}
                    disabled={loading}
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <i className="fas fa-spinner fa-spin"></i>
                        Güncelleniyor...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-save"></i>
                        Kaydet
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Silme Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><i className="fas fa-trash"></i> Kullanıcı Sil</h3>
              <button className="modal-close" onClick={closeModal}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="modal-body">
              {error && (
                <div className="alert alert-danger">
                  <i className="fas fa-exclamation-circle"></i> {error}
                </div>
              )}

              {success && (
                <div className="alert alert-success">
                  <i className="fas fa-check-circle"></i> {success}
                </div>
              )}

              <div className="delete-confirmation">
                <div className="delete-icon">
                  <i className="fas fa-exclamation-triangle"></i>
                </div>
                <h4>Kullanıcıyı silmek istediğinizden emin misiniz?</h4>
                <p>
                  <strong>{selectedUser?.kullanici_adi}</strong> ({selectedUser?.ad_soyad}) kullanıcısı kalıcı olarak silinecektir.
                  Bu işlem geri alınamaz.
                </p>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeModal}
                  disabled={loading}
                >
                  İptal
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleDeleteUser}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i>
                      Siliniyor...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-trash"></i>
                      Evet, Sil
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KullaniciYonetimi;
