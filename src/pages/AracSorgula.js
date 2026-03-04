import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';

const AracSorgula = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { state, actions } = useAppContext();
  
  const queryParams = new URLSearchParams(location.search);
  const plakaParam = queryParams.get('plaka');

  // Global state'den al
  const sonuc = state.aracSorguSonuc;
  
  // Local state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [tumAraclar, setTumAraclar] = useState([]);
  const [araclarLoading, setAraclarLoading] = useState(false);

  // URL'den gelen plaka parametresi ile otomatik arama yap
  useEffect(() => {
    if (plakaParam) {
      setSearchTerm(plakaParam);
      // Otomatik arama başlat
      const autoSearch = async () => {
        try {
          setLoading(true);
          setError('');
          const response = await window.electron.aracGelismisArama({
            searchTerm: plakaParam,
            searchType: 'all'
          });
          if (response.success && response.araclar.length > 0) {
            // İlk sonucu otomatik seç
            const firstResult = response.araclar[0];
            const detailResponse = await window.electron.aracSorgula(firstResult.arac.plaka);
            if (detailResponse.success) {
              actions.setAracSorguSonuc(detailResponse);
            }
          }
        } catch (error) {
          console.error('Otomatik arama hatası:', error);
        } finally {
          setLoading(false);
        }
      };
      autoSearch();
    }
  }, [plakaParam, actions]);

  // Tüm araçları yükle
  useEffect(() => {
    const yukleAraclar = async () => {
      try {
        setAraclarLoading(true);
        const response = await window.electron.aracGelismisArama({
          searchTerm: '',
          searchType: 'all'
        });
        if (response.success) {
          setTumAraclar(response.araclar);
        }
      } catch (error) {
        console.error('Araçlar yüklenirken hata:', error);
      } finally {
        setAraclarLoading(false);
      }
    };

    yukleAraclar();
  }, []);

  // Gelişmiş arama fonksiyonu
  const handleAdvancedSearch = async (e) => {
    e.preventDefault();
    
    if (!searchTerm.trim()) {
      return setError('Lütfen arama terimini giriniz');
    }
    
    try {
      setLoading(true);
      setError('');
      setSearchResults([]);
      
      // Gelişmiş arama API'sini çağır - her zaman hem plaka hem müşteri adında ara
      const response = await window.electron.aracGelismisArama({
        searchTerm: searchTerm.trim(),
        searchType: 'all'
      });
      
      if (response.success) {
        setSearchResults(response.araclar);
        if (response.araclar.length === 0) {
          setError('Arama kriterlerine uygun araç bulunamadı');
        }
      } else {
        setError(response.message || 'Araç bulunamadı');
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Gelişmiş arama hatası:', error);
      setError('Arama sırasında bir hata oluştu');
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Arama sonuçlarını temizle
  const clearSearchResults = () => {
    setSearchResults([]);
    setSearchTerm('');
    setError('');
  };

  // Arama sonucundan araç seçme
  const selectArac = async (aracData) => {
    try {
      setLoading(true);
      
      // Seçilen araç için detaylı bilgi al
      const response = await window.electron.aracSorgula(aracData.arac.plaka);
      
      if (response.success) {
        actions.setAracSorguSonuc(response);
        setSearchResults([]);
        navigate(`/arac-sorgula?plaka=${aracData.arac.plaka}`, { replace: true });
      }
    } catch (error) {
      console.error('Araç seçme hatası:', error);
      setError('Araç bilgileri alınırken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };
  
  // Yeni araç kaydı sayfasına yönlendirme
  const yeniAracKaydi = () => {
    navigate('/arac-kayit');
  };
  
  // Araç bilgilerini düzenleme sayfasına yönlendirme
  const aracDuzenle = (arac) => {
    navigate(`/arac-kayit/${arac._id}`, { state: { arac } });
  };
  
  // Bakım kaydı sayfasına yönlendirme
  const bakimKaydiOlustur = (arac) => {
    navigate(`/bakim-kayit/${arac._id}`, { state: { arac } });
  };

  return (
    <div className="container">
      <div className="page-header">
        <div className="page-title">
          <i className="fas fa-search"></i>
          <h2>Araç Sorgulama</h2>
        </div>
        <button
          type="button"
          className="btn btn-success"
          onClick={yeniAracKaydi}
        >
          <i className="fas fa-plus"></i> Yeni Araç
        </button>
      </div>

      {/* Tek Arama Bölümü - Gelişmiş */}
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-search"></i> Araç Arama
          </h3>
        </div>

        <div className="card-body">
          <form onSubmit={handleAdvancedSearch}>
            <div className="form-row">
              <div className="form-col" style={{ flex: 4 }}>
                <div className="form-group">
                  <label htmlFor="searchTerm" className="form-label">
                    <i className="fas fa-search"></i>
                    Plaka veya Müşteri Adı
                  </label>
                  <input
                    type="text"
                    id="searchTerm"
                    className="form-control"
                    placeholder="Plaka (Örn: 34ABC123) veya Müşteri Adı (Örn: Ahmet Yılmaz) giriniz..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>
              
              <div className="form-col" style={{ flex: 1, display: 'flex', alignItems: 'flex-end' }}>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flex: 1 }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 2 }}
                    disabled={loading}
                  >
                    {loading ? (
                      <i className="fas fa-spinner fa-spin"></i>
                    ) : (
                      <i className="fas fa-search"></i>
                    )}{' '}
                    Ara
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    style={{ flex: 1 }}
                    onClick={clearSearchResults}
                    disabled={loading}
                  >
                    <i className="fas fa-times"></i>
                  </button>
                </div>
              </div>
            </div>
          </form>

          {error && (
            <div className="alert alert-danger">
              <i className="fas fa-exclamation-circle"></i> {error}
            </div>
          )}

          {/* Arama Sonuçları */}
          {searchResults.length > 0 && (
            <div style={{ marginTop: '25px' }}>
              <h4><i className="fas fa-list"></i> Arama Sonuçları ({searchResults.length} araç bulundu)</h4>
              <div className="table-container">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Plaka</th>
                      <th>Marka/Model</th>
                      <th>Yıl</th>
                      <th>Müşteri</th>
                      <th>Telefon</th>
                      <th>Son Bakım</th>
                      <th>İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.map((item, index) => (
                      <tr key={index}>
                        <td>
                          <span className="plaka-badge">
                            {item.arac.plaka}
                          </span>
                        </td>
                        <td>
                          <strong>{item.arac.marka} {item.arac.model}</strong>
                        </td>
                        <td>{item.arac.yil}</td>
                        <td>
                          <div className="musteri-info">
                            <div className="musteri-name">
                              {item.musteri ? item.musteri.ad_soyad : 'Bilinmiyor'}
                            </div>
                          </div>
                        </td>
                        <td>
                          {item.musteri ? item.musteri.telefon : '-'}
                        </td>
                        <td>
                          {item.sonBakim ? (
                            <div className="date-info">
                              <i className="fas fa-calendar"></i>
                              {new Date(item.sonBakim.tarih).toLocaleDateString('tr-TR')}
                            </div>
                          ) : (
                            <span className="empty-info">Bakım kaydı yok</span>
                          )}
                        </td>
                        <td className="table-actions">
                          <button
                            onClick={() => selectArac(item)}
                            className="action-btn view"
                            title="Bu Aracı Seç ve Detayları Görüntüle"
                            disabled={loading}
                          >
                            <i className="fas fa-eye"></i>
                          </button>
                          <button
                            onClick={() => bakimKaydiOlustur(item.arac)}
                            className="action-btn edit"
                            title="Bakım Kaydı Oluştur"
                            style={{ marginLeft: '8px' }}
                          >
                            <i className="fas fa-tools"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {sonuc && sonuc.arac && (
        <div className="card">
          <div className="card-header">
            <h3>Araç Bilgileri</h3>
            <div>
              <button 
                className="btn" 
                style={{ marginRight: '10px' }}
                onClick={() => aracDuzenle(sonuc.arac)}
              >
                <i className="fas fa-edit"></i> Düzenle
              </button>
            </div>
          </div>
          
          <div className="form-row">
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">Plaka</label>
                <div className="form-control-static">{sonuc.arac.plaka}</div>
              </div>
            </div>
            
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">Marka</label>
                <div className="form-control-static">{sonuc.arac.marka}</div>
              </div>
            </div>
            
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">Model</label>
                <div className="form-control-static">{sonuc.arac.model}</div>
              </div>
            </div>
            
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">Yıl</label>
                <div className="form-control-static">{sonuc.arac.yil}</div>
              </div>
            </div>
          </div>
          
          <div className="form-row">
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">Şasi No</label>
                <div className="form-control-static">{sonuc.arac.sasi_no || '-'}</div>
              </div>
            </div>
            
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">Motor No</label>
                <div className="form-control-static">{sonuc.arac.motor_no || '-'}</div>
              </div>
            </div>
            
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">Kayıt Tarihi</label>
                <div className="form-control-static">
                  {new Date(sonuc.arac.olusturma_tarihi).toLocaleDateString('tr-TR')}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {sonuc && sonuc.musteri && (
        <div className="card">
          <div className="card-header">
            <h3>Müşteri Bilgileri</h3>
          </div>
          
          <div className="form-row">
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">Ad Soyad</label>
                <div className="form-control-static">{sonuc.musteri.ad_soyad}</div>
              </div>
            </div>
            
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">Telefon</label>
                <div className="form-control-static">{sonuc.musteri.telefon}</div>
              </div>
            </div>
            
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">E-posta</label>
                <div className="form-control-static">{sonuc.musteri.email || '-'}</div>
              </div>
            </div>
          </div>
          
          <div className="form-row">
            <div className="form-col">
              <div className="form-group">
                <label className="form-label">Adres</label>
                <div className="form-control-static">{sonuc.musteri.adres || '-'}</div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {sonuc && sonuc.arac && (
        <div className="card">
          <div className="card-header">
            <h3>İşlemler</h3>
          </div>
          
          <div className="row" style={{ padding: '15px' }}>
            <div className="col" style={{ padding: '5px' }}>
              <button
                className="btn btn-block"
                onClick={() => bakimKaydiOlustur(sonuc.arac)}
              >
                <i className="fas fa-tools"></i> Bakım Kaydı Oluştur
              </button>
            </div>
          </div>
        </div>
      )}
      
      {sonuc && sonuc.bakimGecmisi && sonuc.bakimGecmisi.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3>Bakım Geçmişi</h3>
          </div>
          
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>KM</th>
                  <th>Yapılan İşlemler</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {sonuc.bakimGecmisi.map((bakim) => (
                  <tr key={bakim._id}>
                    <td>{new Date(bakim.tarih).toLocaleDateString('tr-TR')}</td>
                    <td>{bakim.km}</td>
                    <td>{bakim.yapilan_islemler.substring(0, 50)}...</td>
                    <td className="table-actions">
                      <button className="action-btn view">
                        <i className="fas fa-eye"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Kayıtlı Araçlar Listesi */}
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-car"></i>
            Kayıtlı Araçlar
          </h3>
          <span className="badge badge-primary">
            {tumAraclar.length} araç kayıtlı
          </span>
        </div>
        
        <div className="card-body">
          {araclarLoading ? (
            <div className="loading-container">
              <div className="loading-spinner"></div>
              <p className="loading-text">Araçlar yükleniyor...</p>
            </div>
          ) : tumAraclar.length === 0 ? (
            <div className="empty-state">
              <i className="fas fa-car empty-icon"></i>
              <p>Henüz kayıtlı araç bulunmuyor</p>
              <button
                className="btn btn-primary"
                onClick={yeniAracKaydi}
              >
                <i className="fas fa-plus"></i> İlk Aracı Ekle
              </button>
            </div>
          ) : (
            <div className="table-container">
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Plaka</th>
                    <th>Marka/Model</th>
                    <th>Yıl</th>
                    <th>Müşteri</th>
                    <th>Telefon</th>
                    <th>Son Bakım</th>
                    <th>İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {tumAraclar.map((item, index) => (
                    <tr key={index}>
                      <td>
                        <span className="plaka-badge">
                          {item.arac.plaka}
                        </span>
                      </td>
                      <td>
                        <strong>{item.arac.marka} {item.arac.model}</strong>
                      </td>
                      <td>{item.arac.yil}</td>
                      <td>
                        <div className="musteri-info">
                          <div className="musteri-name">
                            {item.musteri ? item.musteri.ad_soyad : 'Bilinmiyor'}
                          </div>
                        </div>
                      </td>
                      <td>
                        {item.musteri ? item.musteri.telefon : '-'}
                      </td>
                      <td>
                        {item.sonBakim ? (
                          <div className="date-info">
                            <i className="fas fa-calendar"></i>
                            {new Date(item.sonBakim.tarih).toLocaleDateString('tr-TR')}
                          </div>
                        ) : (
                          <span className="empty-info">Bakım kaydı yok</span>
                        )}
                      </td>
                      <td className="table-actions">
                        <button
                          onClick={() => selectArac(item)}
                          className="action-btn view"
                          title="Bu Aracı Seç ve Detayları Görüntüle"
                          disabled={loading}
                        >
                          <i className="fas fa-eye"></i>
                        </button>
                        <button
                          onClick={() => aracDuzenle(item.arac)}
                          className="action-btn edit"
                          title="Araç Bilgilerini Düzenle"
                          style={{ marginLeft: '8px' }}
                        >
                          <i className="fas fa-edit"></i>
                        </button>
                        <button
                          onClick={() => bakimKaydiOlustur(item.arac)}
                          className="action-btn edit"
                          title="Bakım Kaydı Oluştur"
                          style={{ marginLeft: '8px' }}
                        >
                          <i className="fas fa-tools"></i>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AracSorgula;
