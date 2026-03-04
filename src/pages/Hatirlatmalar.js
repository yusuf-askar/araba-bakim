import React, { useState, useEffect } from 'react';

const Hatirlatmalar = () => {
  const [hatirlatmalar, setHatirlatmalar] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState('all'); // 'all', 'pending', 'completed'
  const [showModal, setShowModal] = useState(false);

  // localStorage'dan tamamlanan hatırlatmaları al
  const getTamamlananHatirlatmalar = () => {
    try {
      const stored = localStorage.getItem('tamamlananHatirlatmalar');
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('localStorage okuma hatası:', error);
      return {};
    }
  };

  // localStorage'a tamamlanan hatırlatmaları kaydet
  const setTamamlananHatirlatmalar = (tamamlananlar) => {
    try {
      localStorage.setItem('tamamlananHatirlatmalar', JSON.stringify(tamamlananlar));
    } catch (error) {
      console.error('localStorage yazma hatası:', error);
    }
  };

  // Hatırlatma ID'si oluştur (tutarlı olması için)
  const createReminderKey = (arac_id, tur, tarih) => {
    return `${arac_id}_${tur}_${tarih}`;
  };

  // Bakım geçmişinden hatırlatmalar oluştur
  const createRemindersFromMaintenance = async () => {
    try {
      setLoading(true);
      
      // localStorage'dan tamamlanan hatırlatmaları al
      const tamamlananHatirlatmalar = getTamamlananHatirlatmalar();
      
      // Tüm araçları al
      const araclarResponse = await window.electron.aracGelismisArama({
        searchTerm: '',
        searchType: 'all'
      });

      if (!araclarResponse.success) {
        console.error('Araçlar alınamadı:', araclarResponse.message);
        return [];
      }

      const araclar = araclarResponse.araclar;
      const hatirlatmaListesi = [];
      let idCounter = 1;

      // Her araç için son bakımı kontrol et ve hatırlatma oluştur
      for (const aracData of araclar) {
        const arac = aracData.arac;
        const musteri = aracData.musteri;
        const sonBakim = aracData.sonBakim;

        if (sonBakim && sonBakim.sonraki_bakim_tarihi) {
          const sonrakiBakimTarihi = new Date(sonBakim.sonraki_bakim_tarihi);
          const bugun = new Date();
          const kalanGun = Math.ceil((sonrakiBakimTarihi - bugun) / (1000 * 60 * 60 * 24));

          // Sadece gelecek 60 gün içindeki hatırlatmaları göster
          if (kalanGun <= 60 && kalanGun >= -30) {
            const oncelik = kalanGun <= 7 ? 'yuksek' : kalanGun <= 15 ? 'orta' : 'normal';
            let durum = kalanGun < 0 ? 'gecikti' : 'beklemede';
            
            // Tutarlı key oluştur
            const reminderKey = createReminderKey(arac._id, 'tarih_bazli', sonBakim.sonraki_bakim_tarihi);
            
            // localStorage'dan durumu kontrol et
            if (tamamlananHatirlatmalar[reminderKey]) {
              durum = 'tamamlandi';
            }

            hatirlatmaListesi.push({
              id: idCounter++,
              reminderKey: reminderKey, // localStorage için key
              baslik: 'Sonraki Bakım Hatırlatması',
              aciklama: `${arac.plaka} plakalı ${arac.marka} ${arac.model} için sonraki bakım tarihi ${kalanGun < 0 ? 'geçti' : 'yaklaştı'}`,
              tur: 'bakim',
              oncelik: oncelik,
              tarih: sonBakim.sonraki_bakim_tarihi,
              durum: durum,
              arac_plaka: arac.plaka,
              musteri: musteri?.ad_soyad || 'Bilinmiyor',
              kalan_gun: kalanGun,
              arac_id: arac._id,
              son_bakim_tarihi: sonBakim.tarih,
              son_bakim_km: sonBakim.km,
              sonraki_bakim_km: sonBakim.sonraki_bakim_km
            });
          }
        }

        // KM bazlı hatırlatma (son bakımdan 15.000 km geçmişse)
        if (sonBakim && sonBakim.km && arac.guncel_km) {
          const kmFarki = arac.guncel_km - sonBakim.km;
          if (kmFarki >= 12000) { // 12.000 km'den sonra uyar
            const oncelik = kmFarki >= 15000 ? 'yuksek' : 'orta';
            let durum = 'beklemede';
            
            // Tutarlı key oluştur
            const reminderKey = createReminderKey(arac._id, 'km_bazli', sonBakim.km.toString());
            
            // localStorage'dan durumu kontrol et
            if (tamamlananHatirlatmalar[reminderKey]) {
              durum = 'tamamlandi';
            }
            
            hatirlatmaListesi.push({
              id: idCounter++,
              reminderKey: reminderKey, // localStorage için key
              baslik: 'KM Bazlı Bakım Hatırlatması',
              aciklama: `${arac.plaka} plakalı araç son bakımdan ${kmFarki.toLocaleString()} km geçti. Bakım zamanı geldi.`,
              tur: 'bakim',
              oncelik: oncelik,
              tarih: new Date().toISOString().split('T')[0], // Bugün
              durum: durum,
              arac_plaka: arac.plaka,
              musteri: musteri?.ad_soyad || 'Bilinmiyor',
              kalan_gun: 0, // Acil
              arac_id: arac._id,
              son_bakim_km: sonBakim.km,
              guncel_km: arac.guncel_km,
              km_farki: kmFarki
            });
          }
        }

        // Hiç bakım yapılmamış araçlar için hatırlatma
        if (!sonBakim) {
          const aracKayitTarihi = new Date(arac.olusturma_tarihi);
          const bugun = new Date();
          const gecenGun = Math.ceil((bugun - aracKayitTarihi) / (1000 * 60 * 60 * 24));

          if (gecenGun >= 30) { // 30 günden uzun süredir bakım yapılmamış
            let durum = 'beklemede';
            
            // Tutarlı key oluştur
            const reminderKey = createReminderKey(arac._id, 'ilk_bakim', arac.olusturma_tarihi);
            
            // localStorage'dan durumu kontrol et
            if (tamamlananHatirlatmalar[reminderKey]) {
              durum = 'tamamlandi';
            }

            hatirlatmaListesi.push({
              id: idCounter++,
              reminderKey: reminderKey, // localStorage için key
              baslik: 'İlk Bakım Hatırlatması',
              aciklama: `${arac.plaka} plakalı araç için henüz bakım kaydı bulunmuyor. İlk bakım zamanı geldi.`,
              tur: 'bakim',
              oncelik: gecenGun >= 90 ? 'yuksek' : 'orta',
              tarih: new Date().toISOString().split('T')[0],
              durum: durum,
              arac_plaka: arac.plaka,
              musteri: musteri?.ad_soyad || 'Bilinmiyor',
              kalan_gun: 0,
              arac_id: arac._id,
              kayit_tarihi: arac.olusturma_tarihi,
              gecen_gun: gecenGun
            });
          }
        }
      }

      // Kalan gün sayısına göre sırala (acil olanlar önce)
      hatirlatmaListesi.sort((a, b) => a.kalan_gun - b.kalan_gun);

      return hatirlatmaListesi;
    } catch (error) {
      console.error('Hatırlatmalar oluşturulurken hata:', error);
      return [];
    }
  };

  useEffect(() => {
    const loadReminders = async () => {
      setLoading(true);
      const reminders = await createRemindersFromMaintenance();
      setHatirlatmalar(reminders);
      setLoading(false);
    };

    loadReminders();
  }, []);

  const filteredHatirlatmalar = hatirlatmalar.filter(item => {
    if (filterType === 'all') return true;
    if (filterType === 'pending') return item.durum === 'beklemede' || item.durum === 'gecikti';
    if (filterType === 'completed') return item.durum === 'tamamlandi';
    return true;
  });

  const getOncelikIcon = (oncelik) => {
    switch (oncelik) {
      case 'yuksek': return 'fas fa-exclamation-triangle';
      case 'orta': return 'fas fa-exclamation-circle';
      default: return 'fas fa-info-circle';
    }
  };

  const getOncelikClass = (oncelik) => {
    switch (oncelik) {
      case 'yuksek': return 'danger';
      case 'orta': return 'warning';
      default: return 'info';
    }
  };

  const getTurIcon = (tur) => {
    switch (tur) {
      case 'bakim': return 'fas fa-tools';
      case 'muayene': return 'fas fa-clipboard-check';
      case 'sigorta': return 'fas fa-shield-alt';
      default: return 'fas fa-bell';
    }
  };

  const getKalanGunBadge = (kalanGun) => {
    if (kalanGun < 0) {
      return <span className="badge badge-danger">Gecikmiş</span>;
    } else if (kalanGun <= 7) {
      return <span className="badge badge-danger">{kalanGun} gün kaldı</span>;
    } else if (kalanGun <= 15) {
      return <span className="badge badge-warning">{kalanGun} gün kaldı</span>;
    } else {
      return <span className="badge badge-success">{kalanGun} gün kaldı</span>;
    }
  };

  const handleDurumDegistir = (id, yeniDurum) => {
    setHatirlatmalar(prev =>
      prev.map(item => {
        if (item.id === id) {
          // localStorage'da durumu güncelle
          const tamamlananHatirlatmalar = getTamamlananHatirlatmalar();
          
          if (yeniDurum === 'tamamlandi') {
            // Tamamlandı olarak işaretle
            tamamlananHatirlatmalar[item.reminderKey] = {
              durum: 'tamamlandi',
              timestamp: new Date().toISOString(),
              arac_plaka: item.arac_plaka
            };
          } else {
            // Tamamlandı durumunu kaldır
            delete tamamlananHatirlatmalar[item.reminderKey];
          }
          
          setTamamlananHatirlatmalar(tamamlananHatirlatmalar);
          
          return { ...item, durum: yeniDurum };
        }
        return item;
      })
    );
  };

  return (
    <div className="container">
      <div className="page-header">
        <div className="page-title">
          <i className="fas fa-bell"></i>
          <h2>Hatırlatmalar</h2>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowModal(true)}
        >
          <i className="fas fa-plus"></i>
          Yeni Hatırlatma
        </button>
      </div>

      {/* İstatistik Kartları */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon danger">
            <i className="fas fa-exclamation-triangle"></i>
          </div>
          <div className="stat-content">
            <h3>{hatirlatmalar.filter(h => (h.kalan_gun <= 7 && h.durum === 'beklemede') || h.durum === 'gecikti').length}</h3>
            <p>Acil Hatırlatma</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon warning">
            <i className="fas fa-clock"></i>
          </div>
          <div className="stat-content">
            <h3>{hatirlatmalar.filter(h => h.durum === 'beklemede' || h.durum === 'gecikti').length}</h3>
            <p>Bekleyen</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon success">
            <i className="fas fa-check-circle"></i>
          </div>
          <div className="stat-content">
            <h3>{hatirlatmalar.filter(h => h.durum === 'tamamlandi').length}</h3>
            <p>Tamamlanan</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon primary">
            <i className="fas fa-list"></i>
          </div>
          <div className="stat-content">
            <h3>{hatirlatmalar.length}</h3>
            <p>Toplam</p>
          </div>
        </div>
      </div>

      {/* Filtre Bölümü */}
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-filter"></i>
            Hatırlatma Listesi
          </h3>
          <div className="filter-buttons">
            <button
              className={`btn ${filterType === 'all' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setFilterType('all')}
            >
              Tümü ({hatirlatmalar.length})
            </button>
            <button
              className={`btn ${filterType === 'pending' ? 'btn-warning' : 'btn-outline-warning'}`}
              onClick={() => setFilterType('pending')}
            >
              Bekleyen ({hatirlatmalar.filter(h => h.durum === 'beklemede' || h.durum === 'gecikti').length})
            </button>
            <button
              className={`btn ${filterType === 'completed' ? 'btn-success' : 'btn-outline-success'}`}
              onClick={() => setFilterType('completed')}
            >
              Tamamlanan ({hatirlatmalar.filter(h => h.durum === 'tamamlandi').length})
            </button>
          </div>
        </div>

        <div className="card-body">
          {loading ? (
            <div className="loading-container">
              <div className="loading-spinner"></div>
              <p className="loading-text">Hatırlatmalar yükleniyor...</p>
            </div>
          ) : filteredHatirlatmalar.length === 0 ? (
            <div className="empty-state">
              <i className="fas fa-bell-slash empty-icon"></i>
              <p>
                {filterType === 'all'
                  ? 'Henüz hatırlatma bulunmuyor'
                  : `${filterType === 'pending' ? 'Bekleyen' : 'Tamamlanan'} hatırlatma bulunmuyor`}
              </p>
              {filterType === 'all' && (
                <button
                  className="btn btn-primary"
                  onClick={() => setShowModal(true)}
                >
                  <i className="fas fa-plus"></i>
                  İlk Hatırlatmayı Oluştur
                </button>
              )}
            </div>
          ) : (
            <div className="hatirlatma-list">
              {filteredHatirlatmalar.map((item) => (
                <div key={item.id} className={`hatirlatma-item ${item.durum}`}>
                  <div className="hatirlatma-icon">
                    <i className={getTurIcon(item.tur)}></i>
                  </div>
                  
                  <div className="hatirlatma-content">
                    <div className="hatirlatma-header">
                      <h4>{item.baslik}</h4>
                      <div className="hatirlatma-badges">
                        {getKalanGunBadge(item.kalan_gun)}
                        <span className={`priority-badge ${getOncelikClass(item.oncelik)}`}>
                          <i className={getOncelikIcon(item.oncelik)}></i>
                          {item.oncelik}
                        </span>
                      </div>
                    </div>
                    
                    <p className="hatirlatma-description">{item.aciklama}</p>
                    
                    <div className="hatirlatma-details">
                      <div className="detail-item">
                        <i className="fas fa-car"></i>
                        <span>{item.arac_plaka}</span>
                      </div>
                      <div className="detail-item">
                        <i className="fas fa-user"></i>
                        <span>{item.musteri}</span>
                      </div>
                      <div className="detail-item">
                        <i className="fas fa-calendar"></i>
                        <span>{new Date(item.tarih).toLocaleDateString('tr-TR')}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="hatirlatma-actions">
                    {item.durum === 'beklemede' || item.durum === 'gecikti' ? (
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => handleDurumDegistir(item.id, 'tamamlandi')}
                        title="Tamamlandı olarak işaretle"
                      >
                        <i className="fas fa-check"></i>
                      </button>
                    ) : (
                      <button
                        className="btn btn-warning btn-sm"
                        onClick={() => handleDurumDegistir(item.id, 'beklemede')}
                        title="Bekliyor olarak işaretle"
                      >
                        <i className="fas fa-undo"></i>
                      </button>
                    )}
                    <button
                      className="btn btn-primary btn-sm"
                      title="Düzenle"
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      title="Sil"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal (Placeholder) */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                <i className="fas fa-plus"></i>
                Yeni Hatırlatma Oluştur
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              <p style={{ textAlign: 'center', padding: '40px' }}>
                Yeni hatırlatma oluşturma formu yakında eklenecektir.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Hatirlatmalar;
