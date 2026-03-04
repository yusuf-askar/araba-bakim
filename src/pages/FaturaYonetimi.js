import React, { useState, useEffect, useCallback } from 'react';
import { useAppContext } from '../context/AppContext';

const FaturaYonetimi = () => {
  const { state, actions } = useAppContext();
  
  // Global state'den al
  const faturalar = state.faturalar;
  const searchTerm = state.faturaSearchTerm;
  const odemeDurumuFiltre = state.faturaOdemeDurumuFiltre;
  
  // Local state
  const [filtrelenmisFaturalar, setFiltrelenmisFaturalar] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedFatura, setSelectedFatura] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingFatura, setDeletingFatura] = useState(null);
  
  // Gelişmiş arama state
  const [aramaTuru, setAramaTuru] = useState('tumu');
  const [tarihBaslangic, setTarihBaslangic] = useState('');
  const [tarihBitis, setTarihBitis] = useState('');
  const [tutarMin, setTutarMin] = useState('');
  const [tutarMax, setTutarMax] = useState('');
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);

  const odemeDurumuOptions = [
    { value: 'Tümü', label: 'Tümü' },
    { value: 'Ödendi', label: 'Ödendi' },
    { value: 'Ödenmedi', label: 'Ödenmedi' },
  ];

  const aramaTuruOptions = [
    { value: 'tumu', label: 'Tümünde Ara' },
    { value: 'fatura_no', label: 'Fatura No' },
    { value: 'musteri_adi', label: 'Müşteri Adı' },
    { value: 'plaka', label: 'Plaka' },
    { value: 'tutar', label: 'Tutar' }
  ];

  const faturalariGetir = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const response = await window.electron.faturaListele({ odeme_durumu: odemeDurumuFiltre.value });
      if (response.success) {
        actions.setFaturalar(response.faturalar);
      } else {
        setError(response.message || 'Faturalar yüklenemedi.');
      }
    } catch (err) {
      setError(`Faturalar yüklenirken bir hata oluştu: ${err.message}`);
    }
    setLoading(false);
  }, [odemeDurumuFiltre.value]); // Sadece değişen değeri dependency olarak al

  // İlk yükleme - sadece bir kez çalışsın
  useEffect(() => {
    let mounted = true;
    
    const loadInitialData = async () => {
      if (mounted && faturalar.length === 0) {
        await faturalariGetir();
      }
    };
    
    loadInitialData();
    
    return () => {
      mounted = false;
    };
  }, []); // Boş dependency array - sadece mount'ta çalış

  // Ödeme durumu filtresi değiştiğinde yenile
  useEffect(() => {
    if (faturalar.length > 0) {
      faturalariGetir();
    }
  }, [odemeDurumuFiltre.value]); // Sadece filtre değiştiğinde

  useEffect(() => {
    let guncelFaturalar = [...faturalar];

    if (odemeDurumuFiltre.value !== 'Tümü') {
      guncelFaturalar = guncelFaturalar.filter(f => f.odeme_durumu === odemeDurumuFiltre.value);
    }

    // Arama filtresi
    if (searchTerm) {
      guncelFaturalar = guncelFaturalar.filter(fatura => {
        const searchLower = searchTerm.toLowerCase();
        
        switch (aramaTuru) {
          case 'fatura_no':
            return fatura.fatura_no.toLowerCase().includes(searchLower);
          case 'musteri_adi':
            return fatura.musteri_adi?.toLowerCase().includes(searchLower);
          case 'plaka':
            return fatura.plaka?.toLowerCase().includes(searchLower);
          case 'tutar':
            return fatura.toplam_tutar.toString().includes(searchTerm);
          default: // 'tumu'
            return fatura.fatura_no.toLowerCase().includes(searchLower) ||
                   fatura.plaka?.toLowerCase().includes(searchLower) ||
                   fatura.musteri_adi?.toLowerCase().includes(searchLower) ||
                   fatura.toplam_tutar.toString().includes(searchTerm);
        }
      });
    }

    // Tarih aralığı filtresi
    if (tarihBaslangic || tarihBitis) {
      guncelFaturalar = guncelFaturalar.filter(fatura => {
        const faturaTarihi = new Date(fatura.tarih);
        const baslangic = tarihBaslangic ? new Date(tarihBaslangic) : null;
        const bitis = tarihBitis ? new Date(tarihBitis) : null;
        
        let tarihUygun = true;
        if (baslangic) {
          tarihUygun = tarihUygun && faturaTarihi >= baslangic;
        }
        if (bitis) {
          tarihUygun = tarihUygun && faturaTarihi <= bitis;
        }
        return tarihUygun;
      });
    }

    // Tutar aralığı filtresi
    if (tutarMin || tutarMax) {
      guncelFaturalar = guncelFaturalar.filter(fatura => {
        const tutar = fatura.toplam_tutar;
        let tutarUygun = true;
        
        if (tutarMin) {
          tutarUygun = tutarUygun && tutar >= parseFloat(tutarMin);
        }
        if (tutarMax) {
          tutarUygun = tutarUygun && tutar <= parseFloat(tutarMax);
        }
        return tutarUygun;
      });
    }
    setFiltrelenmisFaturalar(guncelFaturalar);
  }, [searchTerm, odemeDurumuFiltre, faturalar, aramaTuru, tarihBaslangic, tarihBitis, tutarMin, tutarMax]);

  // Filtreleri temizle
  const clearFilters = () => {
    actions.setFaturaSearchTerm('');
    setAramaTuru('tumu');
    setTarihBaslangic('');
    setTarihBitis('');
    setTutarMin('');
    setTutarMax('');
    actions.setFaturaOdemeDurumuFiltre({ value: 'Tümü', label: 'Tümü' });
  };

  // Hızlı arama fonksiyonları
  const quickSearch = (type, value) => {
    clearFilters();
    setAramaTuru(type);
    actions.setFaturaSearchTerm(value);
  };

  const handleOdemeDurumuDegistir = async (faturaId, yeniDurum) => {
    try {
      const result = await window.electron.faturaGuncelle(faturaId, yeniDurum);
      if (result.success) {
        // Global state'i güncelle
        actions.updateFaturaOdemeDurumu(faturaId, yeniDurum);
      } else {
        alert('Fatura durumu güncellenirken hata: ' + result.message);
      }
    } catch (err) {
      alert('Fatura durumu güncellenirken bir hata oluştu: ' + err.message);
    }
  };

  const openFaturaDetayModal = (fatura) => {
    setSelectedFatura(fatura);
    setIsModalOpen(true);
  };

  const closeFaturaDetayModal = () => {
    setIsModalOpen(false);
    setSelectedFatura(null);
  };

  const openDeleteModal = (fatura) => {
    setDeletingFatura(fatura);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setDeletingFatura(null);
  };

  const handleDeleteFatura = async () => {
    if (!deletingFatura) return;

    try {
      setLoading(true);
      const result = await window.electron.faturaSil(deletingFatura._id);
      
      if (result.success) {
        // Global state'den sil
        actions.deleteFatura(deletingFatura._id);
        closeDeleteModal();
        
        // Success message (optional)
        alert('Fatura başarıyla silindi.');
      } else {
        alert('Fatura silinirken hata: ' + result.message);
      }
    } catch (err) {
      alert('Fatura silinirken bir hata oluştu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p className="loading-text">Faturalar yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <i className="fas fa-exclamation-triangle" style={{ fontSize: '3rem', color: 'var(--danger-color)', marginBottom: '20px' }}></i>
            <h3>Hata</h3>
            <p>{error}</p>
            <button className="btn btn-primary" onClick={faturalariGetir}>
              <i className="fas fa-redo"></i> Tekrar Dene
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div className="page-title">
          <i className="fas fa-file-invoice-dollar"></i>
          <h2>Fatura Yönetimi</h2>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3><i className="fas fa-list"></i> Faturalar</h3>
          <div className="filter-options">
            <div className="search-section">
              <div className="search-box">
                <select
                  value={aramaTuru}
                  onChange={(e) => setAramaTuru(e.target.value)}
                  className="search-type-select"
                >
                  {aramaTuruOptions.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder={
                    aramaTuru === 'fatura_no' ? 'Fatura numarası girin...' :
                    aramaTuru === 'musteri_adi' ? 'Müşteri adı girin...' :
                    aramaTuru === 'plaka' ? 'Plaka girin...' :
                    aramaTuru === 'tutar' ? 'Tutar girin...' :
                    'Fatura No, Müşteri, Plaka ara...'
                  }
                  value={searchTerm}
                  onChange={(e) => actions.setFaturaSearchTerm(e.target.value)}
                />
                <i className="fas fa-search"></i>
              </div>
              
              <button
                className="btn btn-outline-primary"
                onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
                title="Gelişmiş Arama"
              >
                <i className="fas fa-filter"></i>
                {showAdvancedSearch ? ' Basit' : ' Gelişmiş'}
              </button>
              
              <button
                className="btn btn-outline-secondary"
                onClick={clearFilters}
                title="Filtreleri Temizle"
              >
                <i className="fas fa-times"></i>
                Temizle
              </button>
            </div>

            <div className="filter-row">
              <select
                value={odemeDurumuFiltre.value}
                onChange={(e) => actions.setFaturaOdemeDurumuFiltre({ value: e.target.value, label: e.target.value })}
                className="form-control"
              >
                {odemeDurumuOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <span className="filter-count">{filtrelenmisFaturalar.length} fatura</span>
            </div>
          </div>
        </div>

        {/* Gelişmiş Arama Paneli */}
        {showAdvancedSearch && (
          <div className="card-body advanced-search-panel">
            <div className="form-row">
              <div className="form-col">
                <label className="form-label">
                  <i className="fas fa-calendar"></i>
                  Tarih Aralığı
                </label>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="date"
                    className="form-control"
                    value={tarihBaslangic}
                    onChange={(e) => setTarihBaslangic(e.target.value)}
                    placeholder="Başlangıç"
                  />
                  <span>-</span>
                  <input
                    type="date"
                    className="form-control"
                    value={tarihBitis}
                    onChange={(e) => setTarihBitis(e.target.value)}
                    placeholder="Bitiş"
                  />
                </div>
              </div>
              
              <div className="form-col">
                <label className="form-label">
                  <i className="fas fa-money-bill"></i>
                  Tutar Aralığı (TL)
                </label>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="Min"
                    value={tutarMin}
                    onChange={(e) => setTutarMin(e.target.value)}
                    min="0"
                    step="0.01"
                  />
                  <span>-</span>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="Max"
                    value={tutarMax}
                    onChange={(e) => setTutarMax(e.target.value)}
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
            </div>

            <div className="quick-filters">
              <h5><i className="fas fa-bolt"></i> Hızlı Filtreler:</h5>
              <div className="quick-filter-buttons">
                <button
                  className="btn btn-sm btn-outline-info"
                  onClick={() => {
                    setTarihBaslangic(new Date().toISOString().split('T')[0]);
                    setTarihBitis(new Date().toISOString().split('T')[0]);
                  }}
                >
                  Bugün
                </button>
                <button
                  className="btn btn-sm btn-outline-info"
                  onClick={() => {
                    const today = new Date();
                    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
                    setTarihBaslangic(weekAgo.toISOString().split('T')[0]);
                    setTarihBitis(today.toISOString().split('T')[0]);
                  }}
                >
                  Son 7 Gün
                </button>
                <button
                  className="btn btn-sm btn-outline-info"
                  onClick={() => {
                    const today = new Date();
                    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
                    setTarihBaslangic(monthAgo.toISOString().split('T')[0]);
                    setTarihBitis(today.toISOString().split('T')[0]);
                  }}
                >
                  Son 30 Gün
                </button>
                <button
                  className="btn btn-sm btn-outline-warning"
                  onClick={() => actions.setFaturaOdemeDurumuFiltre({ value: 'Ödenmedi', label: 'Ödenmedi' })}
                >
                  Ödenmemiş
                </button>
                <button
                  className="btn btn-sm btn-outline-success"
                  onClick={() => actions.setFaturaOdemeDurumuFiltre({ value: 'Ödendi', label: 'Ödendi' })}
                >
                  Ödenmiş
                </button>
              </div>
            </div>
          </div>
        )}

        {filtrelenmisFaturalar.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-file-invoice empty-icon"></i>
            <p>Gösterilecek fatura bulunmamaktadır.</p>
            {faturalar.length > 0 && <p>Filtre kriterlerinizi değiştirmeyi deneyin.</p>}
          </div>
        ) : (
          <div className="table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Fatura No</th>
                  <th>Müşteri</th>
                  <th>Plaka</th>
                  <th>Tarih</th>
                  <th>Toplam Tutar</th>
                  <th>Ödeme Durumu</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {filtrelenmisFaturalar.map((fatura) => (
                  <tr key={fatura._id}>
                    <td>
                      <strong
                        style={{ cursor: 'pointer', color: 'var(--primary-color)' }}
                        onClick={() => quickSearch('fatura_no', fatura.fatura_no)}
                        title="Bu fatura numarasını ara"
                      >
                        {fatura.fatura_no}
                      </strong>
                    </td>
                    <td>
                      <span
                        style={{ cursor: 'pointer' }}
                        onClick={() => quickSearch('musteri_adi', fatura.musteri_adi)}
                        title="Bu müşteriyi ara"
                      >
                        {fatura.musteri_adi || 'N/A'}
                      </span>
                    </td>
                    <td>
                      <span
                        className="plaka-badge"
                        style={{ cursor: 'pointer' }}
                        onClick={() => quickSearch('plaka', fatura.plaka)}
                        title="Bu plakayı ara"
                      >
                        {fatura.plaka || 'N/A'}
                      </span>
                    </td>
                    <td>
                      <div className="date-info">
                        <i className="fas fa-calendar"></i>
                        {new Date(fatura.tarih).toLocaleDateString('tr-TR')}
                      </div>
                    </td>
                    <td>
                      <strong>{fatura.toplam_tutar.toFixed(2)} TL</strong>
                    </td>
                    <td>
                      <span className={`status-badge ${
                        fatura.odeme_durumu === 'Ödendi' ? 'status-success' : 'status-warning'
                      }`}>
                        {fatura.odeme_durumu}
                      </span>
                    </td>
                    <td className="table-actions">
                      <button
                        onClick={() => handleOdemeDurumuDegistir(
                          fatura._id,
                          fatura.odeme_durumu === 'Ödendi' ? 'Ödenmedi' : 'Ödendi'
                        )}
                        className={`action-btn ${fatura.odeme_durumu === 'Ödendi' ? 'delete' : 'edit'}`}
                        title={fatura.odeme_durumu === 'Ödendi' ? 'Ödenmedi İşaretle' : 'Ödendi İşaretle'}
                        style={{ marginRight: '8px' }}
                      >
                        {fatura.odeme_durumu === 'Ödendi' ? (
                          <i className="fas fa-times"></i>
                        ) : (
                          <i className="fas fa-check"></i>
                        )}
                      </button>
                      <button
                        onClick={() => openFaturaDetayModal(fatura)}
                        className="action-btn view"
                        title="Detayları Görüntüle"
                        style={{ marginRight: '8px' }}
                      >
                        <i className="fas fa-eye"></i>
                      </button>
                      <button
                        onClick={() => openDeleteModal(fatura)}
                        className="action-btn delete"
                        title="Faturayı Sil"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modern Modal */}
      {isModalOpen && selectedFatura && (
        <div className="modal-overlay" onClick={closeFaturaDetayModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><i className="fas fa-file-invoice"></i> Fatura Detayları: {selectedFatura.fatura_no}</h3>
              <button className="modal-close" onClick={closeFaturaDetayModal}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="modal-body">
              <div className="form-row">
                <div className="form-col">
                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-user"></i>
                      Müşteri Adı
                    </label>
                    <div className="form-control-static">{selectedFatura.musteri_adi || 'Belirtilmemiş'}</div>
                  </div>
                </div>
                
                <div className="form-col">
                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-car"></i>
                      Araç Plakası
                    </label>
                    <div className="form-control-static">{selectedFatura.plaka || 'Belirtilmemiş'}</div>
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-col">
                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-calendar"></i>
                      Fatura Tarihi
                    </label>
                    <div className="form-control-static">{new Date(selectedFatura.tarih).toLocaleDateString('tr-TR')}</div>
                  </div>
                </div>
                
                <div className="form-col">
                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-credit-card"></i>
                      Ödeme Durumu
                    </label>
                    <div className="form-control-static">
                      <span className={`status-badge ${selectedFatura.odeme_durumu === 'Ödendi' ? 'status-success' : 'status-warning'}`}>
                        {selectedFatura.odeme_durumu}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-col">
                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-money-bill"></i>
                      Genel Toplam
                    </label>
                    <div className="form-control-static">
                      <strong style={{ fontSize: '1.2rem', color: 'var(--primary-color)' }}>
                        {selectedFatura.toplam_tutar.toFixed(2)} TL
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="form-separator">
                <span>Fatura Detayları</span>
              </div>

              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-list"></i>
                  Kullanılan Parçalar/Hizmetler
                </label>
                {selectedFatura.parcalar && selectedFatura.parcalar.length > 0 ? (
                  <div className="table-container">
                    <table className="modern-table">
                      <thead>
                        <tr>
                          <th>Parça/Hizmet</th>
                          <th>Miktar</th>
                          <th>Birim Fiyat</th>
                          <th>Toplam</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedFatura.parcalar.map((parca, index) => (
                          <tr key={index}>
                            <td>{parca.ad}</td>
                            <td>{parca.miktar}</td>
                            <td>{parca.birim_fiyat.toFixed(2)} TL</td>
                            <td><strong>{(parca.miktar * parca.birim_fiyat).toFixed(2)} TL</strong></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-info">Parça bilgisi bulunmuyor.</div>
                )}
              </div>

              {selectedFatura.iscilik_ucreti > 0 && (
                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-tools"></i>
                    İşçilik Ücreti
                  </label>
                  <div className="form-control-static">
                    <strong>{selectedFatura.iscilik_ucreti.toFixed(2)} TL</strong>
                  </div>
                </div>
              )}
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={closeFaturaDetayModal}
              >
                <i className="fas fa-times"></i> Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && deletingFatura && (
        <div className="modal-overlay" onClick={closeDeleteModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><i className="fas fa-trash"></i> Fatura Sil</h3>
              <button className="modal-close" onClick={closeDeleteModal}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="modal-body">
              <div className="delete-confirmation">
                <div className="delete-icon">
                  <i className="fas fa-exclamation-triangle"></i>
                </div>
                <h4>Faturayı silmek istediğinizden emin misiniz?</h4>
                <p>
                  <strong>Fatura No: {deletingFatura.fatura_no}</strong><br/>
                  Müşteri: {deletingFatura.musteri_adi}<br/>
                  Tutar: {deletingFatura.toplam_tutar.toFixed(2)} TL<br/><br/>
                  Bu işlem geri alınamaz ve fatura kalıcı olarak silinecektir.
                </p>
              </div>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={closeDeleteModal}
                disabled={loading}
              >
                <i className="fas fa-times"></i> İptal
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeleteFatura}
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
      )}
    </div>
  );
};

export default FaturaYonetimi;
