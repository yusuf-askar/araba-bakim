import React, { useState, useEffect } from 'react';

const StokYonetimi = () => {
  const [stokListesi, setStokListesi] = useState([]);
  const [yeniStokItem, setYeniStokItem] = useState({ 
    ad: '', 
    kod: '', 
    miktar: '', 
    alis_fiyati: '', 
    satis_fiyati: '' 
  });
  const [duzenlemeModu, setDuzenlemeModu] = useState(null); // Duzenlenen item'in ID'si
  const [duzenlenenItem, setDuzenlenenItem] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchStokListesi = async () => {
    try {
      const response = await window.electron.stokListele();
      if (response.success) {
        setStokListesi(response.stok);
      } else {
        setError(response.message || 'Stok listesi alınamadı.');
      }
    } catch (err) {
      setError('Stok listesi alınırken bir hata oluştu: ' + err.message);
    }
  };

  useEffect(() => {
    fetchStokListesi();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setYeniStokItem({ ...yeniStokItem, [name]: value });
  };

  const handleDuzenlemeInputChange = (e) => {
    const { name, value } = e.target;
    setDuzenlenenItem({ ...duzenlenenItem, [name]: value });
  };

  const handleStokEkle = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!yeniStokItem.ad || !yeniStokItem.miktar || !yeniStokItem.satis_fiyati) {
      setError('Parça Adı, Miktar ve Satış Fiyatı zorunludur.');
      return;
    }
    try {
      const response = await window.electron.stokEkle(yeniStokItem);
      if (response.success) {
        setSuccess(response.message || 'Stok öğesi eklendi.');
        setYeniStokItem({ ad: '', kod: '', miktar: '', alis_fiyati: '', satis_fiyati: '' });
        fetchStokListesi(); // Listeyi yenile
      } else {
        setError(response.message || 'Stok öğesi eklenemedi.');
      }
    } catch (err) {
      setError('Stok eklenirken bir hata oluştu: ' + err.message);
    }
  };

  const handleStokGuncelle = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!duzenlenenItem || !duzenlenenItem.ad || !duzenlenenItem.miktar || !duzenlenenItem.satis_fiyati) {
      setError('Parça Adı, Miktar ve Satış Fiyatı zorunludur.');
      return;
    }
    try {
      const response = await window.electron.stokGuncelle(duzenlenenItem);
      if (response.success) {
        setSuccess(response.message || 'Stok öğesi güncellendi.');
        setDuzenlemeModu(null);
        setDuzenlenenItem(null);
        fetchStokListesi(); // Listeyi yenile
      } else {
        setError(response.message || 'Stok öğesi güncellenemedi.');
      }
    } catch (err) {
      setError('Stok güncellenirken bir hata oluştu: ' + err.message);
    }
  };

  const handleStokSil = async (itemId) => {
    setError('');
    setSuccess('');
    if (window.confirm('Bu stok öğesini silmek istediğinizden emin misiniz?')) {
      try {
        const response = await window.electron.stokSil(itemId);
        if (response.success) {
          setSuccess(response.message || 'Stok öğesi silindi.');
          fetchStokListesi(); // Listeyi yenile
        } else {
          setError(response.message || 'Stok öğesi silinemedi.');
        }
      } catch (err) {
        setError('Stok silinirken bir hata oluştu: ' + err.message);
      }
    }
  };

  const openDuzenlemeModu = (item) => {
    setDuzenlemeModu(item._id);
    setDuzenlenenItem({...item}); // Kopyasını alarak state'i güncelle
    setError('');
    setSuccess('');
  };

  const filteredStokListesi = stokListesi.filter(item => 
    item.ad.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.kod && item.kod.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="container-fluid py-3" style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <h2 className="mb-4">
        <i className="fas fa-boxes mr-2"></i> Stok Yönetimi
      </h2>

      {error && <div className="alert alert-danger alert-dismissible fade show" role="alert">{error}<button type="button" className="close" data-dismiss="alert" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>}
      {success && <div className="alert alert-success alert-dismissible fade show" role="alert">{success}<button type="button" className="close" data-dismiss="alert" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>}

      {/* Yeni Stok Ekleme Formu */}
      <div className="card mb-4 shadow-sm">
        <div className="card-header">
          <h5 className="mb-0"><i className="fas fa-plus-circle mr-2"></i>Yeni Stok Öğesi Ekle</h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleStokEkle}>
            <div className="row">
              <div className="col-md-4 form-group">
                <label htmlFor="ad" className="font-weight-bold small">Parça Adı (*)</label>
                <input type="text" className="form-control form-control-sm" id="ad" name="ad" value={yeniStokItem.ad} onChange={handleInputChange} placeholder="Örn: Hava Filtresi" required />
              </div>
              <div className="col-md-3 form-group">
                <label htmlFor="kod" className="font-weight-bold small">Parça Kodu (Opsiyonel)</label>
                <input type="text" className="form-control form-control-sm" id="kod" name="kod" value={yeniStokItem.kod} onChange={handleInputChange} placeholder="Örn: HF-123" />
              </div>
              <div className="col-md-2 form-group">
                <label htmlFor="miktar" className="font-weight-bold small">Miktar (*)</label>
                <input type="number" className="form-control form-control-sm" id="miktar" name="miktar" value={yeniStokItem.miktar} onChange={handleInputChange} placeholder="Örn: 10" required />
              </div>
              <div className="col-md-3 form-group">
                <label htmlFor="alis_fiyati" className="font-weight-bold small">Alış Fiyatı (₺)</label>
                <input type="number" step="0.01" className="form-control form-control-sm" id="alis_fiyati" name="alis_fiyati" value={yeniStokItem.alis_fiyati} onChange={handleInputChange} placeholder="Örn: 50.75" />
              </div>
              <div className="col-md-3 form-group">
                <label htmlFor="satis_fiyati" className="font-weight-bold small">Satış Fiyatı (₺) (*)</label>
                <input type="number" step="0.01" className="form-control form-control-sm" id="satis_fiyati" name="satis_fiyati" value={yeniStokItem.satis_fiyati} onChange={handleInputChange} placeholder="Örn: 75.50" required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-sm mt-2"><i className="fas fa-plus"></i> Ekle</button>
          </form>
        </div>
      </div>

      {/* Stok Listesi ve Düzenleme */}
      <div className="card shadow-sm">
        <div className="card-header d-flex justify-content-between align-items-center bg-light">
          <h5 className="mb-0"><i className="fas fa-list-ul mr-2"></i>Mevcut Stok Öğeleri</h5>
          <div className="col-md-4">
            <input 
                type="text" 
                className="form-control form-control-sm" 
                placeholder="Stokta Ara (Ad veya Kod)..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="card-body p-0">
          {filteredStokListesi.length === 0 ? (
            <p className="text-center text-muted p-3">Stokta hiç öğe bulunmuyor veya aramanızla eşleşen sonuç yok.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped table-hover table-sm mb-0">
                <thead className="thead-light">
                  <tr>
                    <th>Ad</th>
                    <th>Kod</th>
                    <th>Miktar</th>
                    <th>Alış Fiyatı</th>
                    <th>Satış Fiyatı</th>
                    <th>Ekl. Tarihi</th>
                    <th style={{ width: '120px' }}>İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStokListesi.map(item => (
                    <tr key={item._id}>
                      {duzenlemeModu === item._id ? (
                        <>
                          <td><input type="text" name="ad" value={duzenlenenItem.ad} onChange={handleDuzenlemeInputChange} className="form-control form-control-sm" /></td>
                          <td><input type="text" name="kod" value={duzenlenenItem.kod} onChange={handleDuzenlemeInputChange} className="form-control form-control-sm" /></td>
                          <td><input type="number" name="miktar" value={duzenlenenItem.miktar} onChange={handleDuzenlemeInputChange} className="form-control form-control-sm" /></td>
                          <td><input type="number" step="0.01" name="alis_fiyati" value={duzenlenenItem.alis_fiyati} onChange={handleDuzenlemeInputChange} className="form-control form-control-sm" /></td>
                          <td><input type="number" step="0.01" name="satis_fiyati" value={duzenlenenItem.satis_fiyati} onChange={handleDuzenlemeInputChange} className="form-control form-control-sm" /></td>
                          <td>{new Date(item.eklenme_tarihi).toLocaleDateString()}</td>
                          <td>
                            <button onClick={handleStokGuncelle} className="btn btn-success btn-sm mr-1" title="Kaydet"><i className="fas fa-save"></i></button>
                            <button onClick={() => { setDuzenlemeModu(null); setDuzenlenenItem(null); }} className="btn btn-secondary btn-sm" title="İptal"><i className="fas fa-times"></i></button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td>{item.ad}</td>
                          <td>{item.kod}</td>
                          <td>{item.miktar}</td>
                          <td>{item.alis_fiyati ? item.alis_fiyati.toFixed(2) + ' ₺' : '-'}</td>
                          <td>{item.satis_fiyati ? item.satis_fiyati.toFixed(2) + ' ₺' : '-'}</td>
                          <td>{new Date(item.eklenme_tarihi).toLocaleDateString()}</td>
                          <td>
                            <button onClick={() => openDuzenlemeModu(item)} className="btn btn-warning btn-sm mr-1" title="Düzenle"><i className="fas fa-edit"></i></button>
                            <button onClick={() => handleStokSil(item._id)} className="btn btn-danger btn-sm" title="Sil"><i className="fas fa-trash"></i></button>
                          </td>
                        </>
                      )}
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

export default StokYonetimi;
