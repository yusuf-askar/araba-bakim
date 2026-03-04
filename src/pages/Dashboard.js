import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState({
    aracSayisi: 0,
    musteriSayisi: 0,
    bekleyenBakimlar: 0,
    kritikStoklar: 0
  });
  const [sonIslemler, setSonIslemler] = useState([]);
  const [yaklasanBakimlar, setYaklasanBakimlar] = useState([]); // Yaklaşan bakımlar için state
  const [loading, setLoading] = useState(true);

  // Bakım geçmişinden hatırlatmalar oluştur (Dashboard için optimize edilmiş versiyon)
  const createDashboardReminders = async () => {
    try {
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
      const dashboardHatirlatmalar = [];

      // Her araç için son bakımı kontrol et ve dashboard için hatırlatma oluştur
      for (const aracData of araclar) {
        const arac = aracData.arac;
        const musteri = aracData.musteri;
        const sonBakim = aracData.sonBakim;

        // Sadece en yakın 30 gün içindeki hatırlatmaları dashboard'da göster
        if (sonBakim && sonBakim.sonraki_bakim_tarihi) {
          const sonrakiBakimTarihi = new Date(sonBakim.sonraki_bakim_tarihi);
          const bugun = new Date();
          const kalanGun = Math.ceil((sonrakiBakimTarihi - bugun) / (1000 * 60 * 60 * 24));

          // Dashboard için sadece yakın tarihli hatırlatmaları göster
          if (kalanGun <= 30 && kalanGun >= -7) {
            dashboardHatirlatmalar.push({
              id: `${arac._id}_tarih`,
              plaka: arac.plaka,
              arac_id: arac._id,
              musteri_id: musteri?._id,
              musteri_adi: musteri?.ad_soyad || 'Bilinmiyor',
              sonraki_bakim_tarihi: new Date(sonBakim.sonraki_bakim_tarihi).toLocaleDateString('tr-TR'),
              kalan_gun: kalanGun,
              mesaj: kalanGun < 0
                ? `Bakım tarihi ${Math.abs(kalanGun)} gün geçti`
                : `${kalanGun} gün sonra bakım`,
              oncelik: kalanGun <= 7 ? 'yuksek' : 'orta',
              tur: 'tarih_bazli'
            });
          }
        }

        // KM bazlı hatırlatmalar (Dashboard için sadece kritik olanları)
        if (sonBakim && sonBakim.km && arac.guncel_km) {
          const kmFarki = arac.guncel_km - sonBakim.km;
          if (kmFarki >= 15000) { // Dashboard için sadece 15.000+ km geçenler
            dashboardHatirlatmalar.push({
              id: `${arac._id}_km`,
              plaka: arac.plaka,
              arac_id: arac._id,
              musteri_id: musteri?._id,
              musteri_adi: musteri?.ad_soyad || 'Bilinmiyor',
              sonraki_bakim_tarihi: 'KM Bazlı',
              kalan_gun: 0,
              mesaj: `${kmFarki.toLocaleString()} km geçti - Acil bakım`,
              oncelik: 'yuksek',
              tur: 'km_bazli'
            });
          }
        }

        // Hiç bakım yapılmamış araçlar (Dashboard için 60+ gün)
        if (!sonBakim) {
          const aracKayitTarihi = new Date(arac.olusturma_tarihi);
          const bugun = new Date();
          const gecenGun = Math.ceil((bugun - aracKayitTarihi) / (1000 * 60 * 60 * 24));

          if (gecenGun >= 60) { // Dashboard için 60+ gün
            dashboardHatirlatmalar.push({
              id: `${arac._id}_ilk`,
              plaka: arac.plaka,
              arac_id: arac._id,
              musteri_id: musteri?._id,
              musteri_adi: musteri?.ad_soyad || 'Bilinmiyor',
              sonraki_bakim_tarihi: 'İlk Bakım',
              kalan_gun: 0,
              mesaj: `${gecenGun} gündür bakım yapılmamış`,
              oncelik: 'yuksek',
              tur: 'ilk_bakim'
            });
          }
        }
      }

      // Öncelik ve kalan güne göre sırala
      dashboardHatirlatmalar.sort((a, b) => {
        if (a.oncelik === 'yuksek' && b.oncelik !== 'yuksek') return -1;
        if (a.oncelik !== 'yuksek' && b.oncelik === 'yuksek') return 1;
        return a.kalan_gun - b.kalan_gun;
      });

      // Dashboard için en fazla 10 hatırlatma göster
      return dashboardHatirlatmalar.slice(0, 10);
    } catch (error) {
      console.error('Dashboard hatırlatmaları oluşturulurken hata:', error);
      return [];
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // İstatistikleri ve son işlemleri getir
        const dashboardData = await window.electron.getDashboardData();
        
        // Bekleyen bakımları gerçek verilerden oluştur
        const bekleyenBakimVerileri = await createDashboardReminders();
        
        if (dashboardData.success) {
          setStats({
            aracSayisi: dashboardData.stats.aracSayisi,
            musteriSayisi: dashboardData.stats.musteriSayisi,
            bekleyenBakimlar: bekleyenBakimVerileri.length, // Gerçek bekleyen bakım sayısı
            kritikStoklar: dashboardData.stats.kritikStoklar
          });

          setSonIslemler(dashboardData.sonIslemler);
          setYaklasanBakimlar(bekleyenBakimVerileri); // Gerçek bekleyen bakım verileri
        } else {
          // Eğer dashboard data başarısız olursa en azından hatırlatmaları göster
          setStats(prev => ({
            ...prev,
            bekleyenBakimlar: bekleyenBakimVerileri.length
          }));
          setYaklasanBakimlar(bekleyenBakimVerileri);
        }

        setLoading(false);
      } catch (error) {
        console.error('Dashboard veri yükleme hatası:', error);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p className="loading-text">Veriler yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="dashboard-title">
          <h2>Kontrol Paneli</h2>
        </div>
        <div className="dashboard-welcome">
          <p>Hoş geldiniz, <span className="user-name">{currentUser?.ad_soyad || 'Kullanıcı'}</span></p>
        </div>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card card-primary">
          <div className="card-blur"></div>
          <div className="stat-icon-wrapper">
            <div className="stat-icon">
              <i className="fas fa-car"></i>
            </div>
          </div>
          <div className="stat-info">
            <h3>{stats.aracSayisi} <span className="trend trend-up"><i className="fas fa-arrow-up"></i></span></h3>
            <p>Kayıtlı Araç</p>
          </div>
        </div>

        <div className="stat-card card-success">
          <div className="card-blur"></div>
          <div className="stat-icon-wrapper">
            <div className="stat-icon">
              <i className="fas fa-users"></i>
            </div>
          </div>
          <div className="stat-info">
            <h3>{stats.musteriSayisi}</h3>
            <p>Müşteri</p>
          </div>
        </div>

        <div className="stat-card card-warning">
          <div className="card-blur"></div>
          <div className="stat-icon-wrapper">
            <div className="stat-icon">
              <i className="fas fa-tools"></i>
            </div>
          </div>
          <div className="stat-info">
            <h3>{stats.bekleyenBakimlar}</h3>
            <p>Bekleyen Bakım</p>
          </div>
        </div>

        <div className="stat-card card-danger">
          <div className="card-blur"></div>
          <div className="stat-icon-wrapper">
            <div className="stat-icon">
              <i className="fas fa-exclamation-triangle"></i>
            </div>
          </div>
          <div className="stat-info">
            <h3>{stats.kritikStoklar}</h3>
            <p>Kritik Stok</p>
          </div>
        </div>
      </div>

      <div className="dashboard-card">
        <div className="card-header">
          <h3><i className="fas fa-history"></i> Son İşlemler</h3>
          <Link to="/bakim-kayit" className="btn btn-primary">
            <i className="fas fa-plus"></i> Yeni Bakım
          </Link>
        </div>

        <div className="table-container">
          <table className="table modern-table">
            <thead>
              <tr>
                <th>Plaka</th>
                <th>İşlem Türü</th>
                <th>Müşteri</th>
                <th>Tarih</th>
                <th>Durum</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {sonIslemler.map((islem) => (
                <tr key={islem.id}>
                  <td><span className="plaka-badge">{islem.plaka}</span></td>
                  <td>{islem.islemTuru}</td>
                  <td>{islem.musteri}</td>
                  <td>{islem.tarih}</td>
                  <td>
                    <span className={`status-badge ${islem.durum === 'Tamamlandı' ? 'status-success' : islem.durum === 'Bekliyor' ? 'status-warning' : 'status-primary'}`}>
                      {islem.durum}
                    </span>
                  </td>
                  <td className="table-actions">
                    <Link to={`/arac-sorgula?plaka=${islem.plaka}`} className="action-btn view" title="Detayları Görüntüle">
                      <i className="fas fa-eye"></i>
                    </Link>
                    {islem.islemTuru === 'Bakım' ? (
                      <Link 
                        to={{ 
                          pathname: `/bakim-duzenle/${islem.id}`, 
                          state: { bakimData: islem, plaka: islem.plaka, islemId: islem.id } 
                        }} 
                        className="action-btn edit" 
                        title="Düzenle"
                      >
                        <i className="fas fa-edit"></i>
                      </Link>
                    ) : (
                      <button className="action-btn edit" title="Düzenle" disabled>
                        <i className="fas fa-edit"></i>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="dashboard-row">
        <div className="dashboard-col">
          <div className="dashboard-card">
            <div className="card-header">
              <h3><i className="fas fa-bell"></i> Yaklaşan Bakım Hatırlatmaları</h3>
              <Link to="/hatirlatmalar" className="btn btn-secondary">
                <i className="fas fa-calendar-alt"></i> Tüm Hatırlatmalar
              </Link>
            </div>
            {yaklasanBakimlar.length > 0 ? (
              <div className="table-container">
                <table className="table modern-table">
                  <thead>
                    <tr>
                      <th>Plaka</th>
                      <th>Sonraki Bakım Tarihi</th>
                      <th>Kalan Gün</th>
                      <th>Mesaj</th>
                      <th>İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {yaklasanBakimlar.map((bakim) => (
                      <tr key={bakim.id}>
                        <td><span className="plaka-badge">{bakim.plaka}</span></td>
                        <td>
                          {bakim.tur === 'km_bazli' ? (
                            <span className="badge badge-warning">KM Bazlı</span>
                          ) : bakim.tur === 'ilk_bakim' ? (
                            <span className="badge badge-info">İlk Bakım</span>
                          ) : (
                            bakim.sonraki_bakim_tarihi
                          )}
                        </td>
                        <td>
                          {bakim.tur === 'km_bazli' || bakim.tur === 'ilk_bakim' ? (
                            <span className="kalan-gun-badge kalan-gun-kritik">
                              <i className="fas fa-exclamation-triangle"></i> Acil
                            </span>
                          ) : (
                            <span className={`kalan-gun-badge ${
                              bakim.kalan_gun < 0 ? 'kalan-gun-kritik' :
                              bakim.kalan_gun <= 3 ? 'kalan-gun-kritik' :
                              bakim.kalan_gun <= 7 ? 'kalan-gun-uyari' :
                              'kalan-gun-normal'
                            }`}>
                              {bakim.kalan_gun < 0 ? 'Gecikti' : `${bakim.kalan_gun} gün`}
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={`priority-indicator ${bakim.oncelik}`}>
                            {bakim.oncelik === 'yuksek' && <i className="fas fa-exclamation-triangle"></i>}
                            {bakim.mesaj}
                          </span>
                        </td>
                        <td className="table-actions">
                          <Link
                            to={`/bakim-gecmisi/${bakim.arac_id}`}
                            className="action-btn view"
                            title="Bakım Geçmişini Görüntüle"
                          >
                            <i className="fas fa-history"></i>
                          </Link>
                          <Link
                            to="/bakim-kayit"
                            state={{
                              plaka: bakim.plaka,
                              aracId: bakim.arac_id,
                              musteriId: bakim.musteri_id,
                              musteriAdi: bakim.musteri_adi
                            }}
                            className="action-btn edit"
                            title="Yeni Bakım Kaydı Oluştur"
                          >
                            <i className="fas fa-plus"></i>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <i className="fas fa-check-circle empty-icon"></i>
                <p>Yaklaşan bakım bulunmamaktadır.</p>
              </div>
            )}
          </div>
        </div>

        <div className="dashboard-col">
          <div className="dashboard-card">
            <div className="card-header">
              <h3><i className="fas fa-bolt"></i> Hızlı Erişim</h3>
            </div>
            <div className="quick-actions">
              <Link to="/arac-sorgula" className="quick-action-btn">
                <div className="quick-action-icon action-icon-search">
                  <i className="fas fa-search"></i>
                </div>
                <div className="quick-action-content">
                  <h4>Araç Sorgula</h4>
                  <p>Plaka ile araç bilgilerini görüntüle</p>
                </div>
              </Link>
              
              <Link to="/arac-kayit" className="quick-action-btn">
                <div className="quick-action-icon action-icon-car">
                  <i className="fas fa-car"></i>
                </div>
                <div className="quick-action-content">
                  <h4>Yeni Araç</h4>
                  <p>Sisteme yeni araç kaydı ekle</p>
                </div>
              </Link>
              
              <Link to="/bakim-kayit" className="quick-action-btn">
                <div className="quick-action-icon action-icon-tools">
                  <i className="fas fa-tools"></i>
                </div>
                <div className="quick-action-content">
                  <h4>Bakım Kaydı</h4>
                  <p>Araç bakım kaydı oluştur</p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
