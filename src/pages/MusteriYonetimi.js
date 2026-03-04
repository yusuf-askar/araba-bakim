import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './MusteriYonetimi.css'; // Import the CSS file
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faUsers, faPlus, faSearch, faSortUp, faSortDown, faEye, faCar, faEdit, faTimes, 
  faPhone, faEnvelope, faMapMarkerAlt, faCalendarAlt, faExclamationCircle, faUsersSlash, faSpinner
} from '@fortawesome/free-solid-svg-icons';

const MusteriYonetimi = () => {
  const [musteriler, setMusteriler] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState('ad_soyad');
  const [sortDirection, setSortDirection] = useState('asc');
  const [selectedMusteri, setSelectedMusteri] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const loadMusteriler = async () => {
      try {
        const response = await window.electron.musteriListele();
        if (response.success) {
          setMusteriler(response.musteriler);
        } else {
          setError(response.message);
        }
      } catch (error) {
        console.error('Müşteri listesi yükleme hatası:', error);
        setError('Müşteri listesi yüklenirken bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    loadMusteriler();
  }, []);

  // Arama filtrelemesi
  const filteredMusteriler = musteriler.filter(musteri =>
    musteri.ad_soyad.toLowerCase().includes(searchTerm.toLowerCase()) ||
    musteri.telefon.includes(searchTerm) ||
    musteri.araclar.some(arac => 
      arac.plaka.toLowerCase().includes(searchTerm.toLowerCase()) ||
      arac.marka.toLowerCase().includes(searchTerm.toLowerCase()) ||
      arac.model.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  // Sıralama
  const sortedMusteriler = [...filteredMusteriler].sort((a, b) => {
    let compareA, compareB;
    
    switch(sortField) {
      case 'ad_soyad':
        compareA = a.ad_soyad.toLowerCase();
        compareB = b.ad_soyad.toLowerCase();
        break;
      case 'telefon':
        compareA = a.telefon;
        compareB = b.telefon;
        break;
      case 'arac_sayisi':
        compareA = a.araclar.length;
        compareB = b.araclar.length;
        break;
      case 'kayit_tarihi':
        compareA = new Date(a.olusturma_tarihi).getTime();
        compareB = new Date(b.olusturma_tarihi).getTime();
        break;
      default:
        compareA = a.ad_soyad.toLowerCase();
        compareB = b.ad_soyad.toLowerCase();
    }
    
    if (sortDirection === 'asc') {
      return compareA > compareB ? 1 : -1;
    } else {
      return compareA < compareB ? 1 : -1;
    }
  });

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Müşteri detaylarını gösterme
  const handleShowDetail = (musteri) => {
    setSelectedMusteri(musteri);
    setShowModal(true);
  };

  // Müşteri detay modalını kapatma
  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedMusteri(null);
  };

  if (loading) {
    return (
      <div className="musteri-yonetimi-container loading-container">
        <FontAwesomeIcon icon={faSpinner} spin size="3x" />
        <p className="loading-text">Müşteriler yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="musteri-yonetimi-container">
      <div className="page-header">
        <div className="page-title">
          <FontAwesomeIcon icon={faUsers} />
          <h2>Müşteri Yönetimi</h2>
        </div>
        <Link to="/arac-kayit" className="btn btn-primary">
          <FontAwesomeIcon icon={faPlus} /> Yeni Müşteri/Araç Ekle
        </Link>
      </div>

      {error && (
        <div className="alert alert-danger">
          <FontAwesomeIcon icon={faExclamationCircle} /> {error}
        </div>
      )}

      <div className="card search-card">
        <div className="card-header">
          <h3><FontAwesomeIcon icon={faSearch} /> Müşteri Ara</h3>
        </div>
        <div className="card-body">
          <div className="search-controls">
            <input
              type="text"
              placeholder="İsim, telefon veya araç bilgisi ile ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-control search-input"
            />
            <span className="filter-count">
              {filteredMusteriler.length} müşteri bulundu
            </span>
          </div>
        </div>
      </div>

      <div className="card table-card">
        <div className="card-body">
          <div className="table-responsive">
            <table className="table modern-table">
              <thead>
                <tr>
                  <th onClick={() => handleSort('ad_soyad')} className="sortable-header">
                    Müşteri Adı Soyadı
                    {sortField === 'ad_soyad' && (
                      <FontAwesomeIcon icon={sortDirection === 'asc' ? faSortUp : faSortDown} />
                    )}
                  </th>
                  <th onClick={() => handleSort('telefon')} className="sortable-header">
                    İletişim
                    {sortField === 'telefon' && (
                      <FontAwesomeIcon icon={sortDirection === 'asc' ? faSortUp : faSortDown} />
                    )}
                  </th>
                  <th>Araçlar</th>
                  <th onClick={() => handleSort('kayit_tarihi')} className="sortable-header">
                    Kayıt Tarihi
                    {sortField === 'kayit_tarihi' && (
                      <FontAwesomeIcon icon={sortDirection === 'asc' ? faSortUp : faSortDown} />
                    )}
                  </th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {sortedMusteriler.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="no-data-message">
                      <FontAwesomeIcon icon={searchTerm ? faSearch : faUsersSlash} size="2x" />
                      <p>{searchTerm ? 'Arama kriterlerine uygun müşteri bulunamadı.' : 'Henüz kayıtlı müşteri bulunmuyor.'}</p>
                    </td>
                  </tr>
                ) : (
                  sortedMusteriler.map((musteri) => (
                    <tr key={musteri._id}>
                      <td>
                        <div className="musteri-info">
                          <div className="musteri-avatar">
                            {musteri.ad_soyad.charAt(0).toUpperCase()}
                          </div>
                          <span className="musteri-name">{musteri.ad_soyad}</span>
                        </div>
                      </td>
                      <td>
                        <div className="contact-info">
                          <div><FontAwesomeIcon icon={faPhone} /> {musteri.telefon}</div>
                          {musteri.email && <div><FontAwesomeIcon icon={faEnvelope} /> {musteri.email}</div>}
                        </div>
                      </td>
                      <td>
                        {musteri.araclar.length === 0 ? (
                          <span className="empty-info">Araç yok</span>
                        ) : (
                          <div className="arac-list">
                            {musteri.araclar.slice(0, 2).map((arac) => (
                              <Link key={arac._id} to={`/arac-sorgula?plaka=${arac.plaka}`} className="arac-badge">
                                {arac.plaka}
                              </Link>
                            ))}
                            {musteri.araclar.length > 2 && (
                              <span className="more-badge" onClick={() => handleShowDetail(musteri)}>
                                +{musteri.araclar.length - 2}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td>
                        <FontAwesomeIcon icon={faCalendarAlt} /> {new Date(musteri.olusturma_tarihi).toLocaleDateString('tr-TR')}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button 
                            className="action-btn view" 
                            onClick={() => handleShowDetail(musteri)}
                            title="Detayları Görüntüle"
                          >
                            <FontAwesomeIcon icon={faEye} />
                          </button>
                          <Link 
                            to={`/arac-kayit?musteriId=${musteri._id}`} 
                            className="action-btn primary"
                            title="Yeni Araç Ekle"
                          >
                            <FontAwesomeIcon icon={faCar} />
                          </Link>
                          <Link 
                            to={musteri.araclar && musteri.araclar.length > 0 ? `/arac-duzenle/${musteri.araclar[0].plaka}` : `/musteri-sadece-duzenle/${musteri._id}`}
                            state={{ musteri: musteri, arac: musteri.araclar && musteri.araclar.length > 0 ? musteri.araclar[0] : null }}
                            className="action-btn edit"
                            title="Müşteri ve İlk Aracı Düzenle"
                          >
                            <FontAwesomeIcon icon={faEdit} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && selectedMusteri && (
        <div className="modal-backdrop" onClick={handleCloseModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><FontAwesomeIcon icon={faUsers} /> Müşteri Detayları</h3>
              <button className="close-btn" onClick={handleCloseModal}>
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            <div className="modal-body">
              <div className="customer-detail-header">
                <div className="customer-avatar large">
                  {selectedMusteri.ad_soyad.charAt(0).toUpperCase()}
                </div>
                <div className="customer-info-main">
                  <h4>{selectedMusteri.ad_soyad}</h4>
                  <div className="contact-details">
                    <span><FontAwesomeIcon icon={faPhone} /> {selectedMusteri.telefon}</span>
                    {selectedMusteri.email && <span><FontAwesomeIcon icon={faEnvelope} /> {selectedMusteri.email}</span>}
                  </div>
                </div>
              </div>
              
              {selectedMusteri.adres && (
                <div className="detail-section">
                  <h5><FontAwesomeIcon icon={faMapMarkerAlt} /> Adres</h5>
                  <p>{selectedMusteri.adres}</p>
                </div>
              )}
              
              <div className="detail-section">
                <h5><FontAwesomeIcon icon={faCar} /> Araçlar ({selectedMusteri.araclar.length})</h5>
                {selectedMusteri.araclar.length === 0 ? (
                  <p className="empty-info">Bu müşteriye ait araç kaydı bulunmuyor.</p>
                ) : (
                  <div className="vehicles-list-modal">
                    {selectedMusteri.araclar.map((arac) => (
                      <div key={arac._id} className="vehicle-card-modal">
                        <div className="vehicle-plate">{arac.plaka}</div>
                        <div className="vehicle-details">
                          <span className="vehicle-model">{arac.marka} {arac.model} ({arac.yil})</span>
                        </div>
                        <Link to={`/arac-sorgula?plaka=${arac.plaka}`} className="btn btn-sm btn-primary">
                          <FontAwesomeIcon icon={faSearch} /> İncele
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="detail-section">
                <h5><FontAwesomeIcon icon={faCalendarAlt} /> Kayıt Bilgileri</h5>
                <div className="meta-info">
                  <div>
                    <span className="meta-label">Kayıt Tarihi:</span>
                    <span className="meta-value">{new Date(selectedMusteri.olusturma_tarihi).toLocaleDateString('tr-TR')}</span>
                  </div>
                  <div>
                    <span className="meta-label">Son Güncelleme:</span>
                    <span className="meta-value">
                      {selectedMusteri.guncelleme_tarihi 
                        ? new Date(selectedMusteri.guncelleme_tarihi).toLocaleDateString('tr-TR')
                        : 'Yok'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
               <Link 
                to={selectedMusteri.araclar && selectedMusteri.araclar.length > 0 ? `/arac-duzenle/${selectedMusteri.araclar[0].plaka}` : `/musteri-sadece-duzenle/${selectedMusteri._id}`}
                state={{ musteri: selectedMusteri, arac: selectedMusteri.araclar && selectedMusteri.araclar.length > 0 ? selectedMusteri.araclar[0] : null }}
                className="btn btn-light"
              >
                <FontAwesomeIcon icon={faEdit} /> Bilgileri Düzenle
              </Link>
              <Link 
                to={`/arac-kayit?musteriId=${selectedMusteri._id}`} 
                className="btn btn-primary"
              >
                <FontAwesomeIcon icon={faCar} /> Yeni Araç Ekle
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MusteriYonetimi;
