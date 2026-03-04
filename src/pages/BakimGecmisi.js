import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import './BakimGecmisi.css'; // Stil dosyasını import et

const BakimGecmisi = () => {
  const { aracId } = useParams();
  const location = useLocation();
  const [bakimGecmisi, setBakimGecmisi] = useState([]);
  const [aracBilgisi, setAracBilgisi] = useState(location.state?.arac || null);
  const [musteriBilgisi, setMusteriBilgisi] = useState(location.state?.musteri || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBakimGecmisi = async () => {
      setLoading(true);
      setError(null);
      try {
        if (!aracId) {
          setError('Araç ID bulunamadı.');
          setLoading(false);
          return;
        }
        const result = await window.electron.aracBakimGecmisi(aracId);
        if (result.success) {
          setBakimGecmisi(result.bakimGecmisi || []);
          if (result.arac) setAracBilgisi(result.arac);
          if (result.musteri) setMusteriBilgisi(result.musteri);
        } else {
          setError(result.message || 'Bakım geçmişi yüklenirken bir hata oluştu.');
        }
      } catch (err) {
        console.error('Bakım geçmişi alma hatası:', err);
        setError(`İletişim hatası: ${err.message}`);
      }
      setLoading(false);
    };

    fetchBakimGecmisi();
  }, [aracId]);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatCurrency = (amount) => {
    if (typeof amount !== 'number') return '-';
    return amount.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });
  };

  if (loading) {
    return (
      <div className="container bakim-gecmisi-container">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Bakım geçmişi yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container bakim-gecmisi-container">
        <div className="alert alert-danger">
          <i className="fas fa-exclamation-triangle"></i> {error}
        </div>
        <Link to="/dashboard" className="btn btn-secondary">
          <i className="fas fa-arrow-left"></i> Dashboard'a Dön
        </Link>
      </div>
    );
  }

  return (
    <div className="container bakim-gecmisi-container">
      <div className="page-header mb-4">
        <h2>
          <i className="fas fa-history"></i> Araç Bakım Geçmişi
        </h2>
        {aracBilgisi && (
          <div className="arac-info-header">
            <p><strong>Plaka:</strong> {aracBilgisi.plaka}</p>
            <p><strong>Model:</strong> {aracBilgisi.marka} {aracBilgisi.model} ({aracBilgisi.yil})</p>
            {musteriBilgisi && <p><strong>Müşteri:</strong> {musteriBilgisi.ad_soyad}</p>}
          </div>
        )}
      </div>

      {bakimGecmisi.length === 0 ? (
        <div className="alert alert-info">
          <i className="fas fa-info-circle"></i> Bu araç için kayıtlı bakım geçmişi bulunmamaktadır.
          <div className="mt-3">
            <Link to={`/bakim-kayit/${aracId}`} className="btn btn-primary me-2">
              <i className="fas fa-plus-circle"></i> Yeni Bakım Kaydı Oluştur
            </Link>
            <Link to="/dashboard" className="btn btn-secondary">
              <i className="fas fa-arrow-left"></i> Dashboard'a Dön
            </Link>
          </div>
        </div>
      ) : (
        <div className="accordion" id="bakimGecmisiAccordion">
          {bakimGecmisi.map((bakim, index) => (
            <div className="accordion-item" key={bakim._id}>
              <h2 className="accordion-header" id={`heading-${bakim._id}`}>
                <button
                  className={`accordion-button ${index !== 0 ? 'collapsed' : ''}`}
                  type="button"
                  data-bs-toggle="collapse"
                  data-bs-target={`#collapse-${bakim._id}`}
                  aria-expanded={index === 0 ? 'true' : 'false'}
                  aria-controls={`collapse-${bakim._id}`}
                >
                  <span className="bakim-tarihi">{formatDate(bakim.tarih)}</span>
                  <span className="bakim-km">{bakim.km ? `${bakim.km.toLocaleString('tr-TR')} km` : '-'}</span>
                  <span className="bakim-tutar">{formatCurrency(bakim.toplam_tutar)}</span>
                </button>
              </h2>
              <div
                id={`#collapse-${bakim._id}`}
                className={`accordion-collapse collapse ${index === 0 ? 'show' : ''}`}
                aria-labelledby={`heading-${bakim._id}`}
                data-bs-parent="#bakimGecmisiAccordion"
              >
                <div className="accordion-body">
                  <div className="row">
                    <div className="col-md-6">
                      <h5><i className="fas fa-tools"></i> Yapılan İşlemler</h5>
                      <p>{bakim.yapilan_islemler || 'Belirtilmemiş'}</p>
                      
                      {bakim.notlar && (
                        <>
                          <h5><i className="fas fa-sticky-note"></i> Notlar</h5>
                          <p>{bakim.notlar}</p>
                        </>
                      )}
                    </div>
                    <div className="col-md-6">
                      <h5><i className="fas fa-cogs"></i> Kullanılan Parçalar ve Hizmetler</h5>
                      {bakim.detaylar && bakim.detaylar.length > 0 ? (
                        <ul className="list-group list-group-flush">
                          {bakim.detaylar.map((detay, i) => (
                            <li key={i} className="list-group-item d-flex justify-content-between align-items-center">
                              <div>
                                {detay.parca_adi ? (
                                  <>
                                    <strong>{detay.parca_adi}</strong> (Kod: {detay.parca_kodu || '-'})                                    <br />
                                    <small>Miktar: {detay.miktar}, Birim Fiyat: {formatCurrency(detay.birim_fiyat)}</small>
                                  </>
                                ) : (
                                  <strong>{detay.aciklama}</strong> // Hizmet açıklaması
                                )}
                              </div>
                              <span className="badge bg-primary rounded-pill">
                                {formatCurrency(detay.toplam_fiyat || detay.birim_fiyat) }
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>Parça veya hizmet detayı bulunmamaktadır.</p>
                      )}
                    </div>
                  </div>
                  <hr />
                  <div className="row mt-3">
                    <div className="col-md-6">
                        <h5><i className="fas fa-calendar-alt"></i> Sonraki Bakım Bilgileri</h5>
                        <p>
                            <strong>Tarih:</strong> {formatDate(bakim.sonraki_bakim_tarihi) || 'Belirtilmemiş'}
                            <br />
                            <strong>KM:</strong> {bakim.sonraki_bakim_km ? `${bakim.sonraki_bakim_km.toLocaleString('tr-TR')} km` : 'Belirtilmemiş'}
                        </p>
                    </div>
                     <div className="col-md-6 text-end">
                        <h5><i className="fas fa-file-invoice-dollar"></i> Toplam Tutar</h5>
                        <h4>{formatCurrency(bakim.toplam_tutar)}</h4>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 text-center">
        <Link to="/dashboard" className="btn btn-outline-secondary">
          <i className="fas fa-tachometer-alt"></i> Dashboard'a Geri Dön
        </Link>
      </div>
    </div>
  );
};

export default BakimGecmisi;
