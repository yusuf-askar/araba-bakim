import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import Select from 'react-select';
import { useAuth } from '../context/AuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash, faSave, faCar, faUser, faCalendarAlt, faTachometerAlt, faWrench, faBoxOpen, faReceipt, faStickyNote, faDollarSign } from '@fortawesome/free-solid-svg-icons';

// Helper function to validate Turkish license plate format
const isValidTurkishPlate = (plateStr) => {
  if (!plateStr || typeof plateStr !== 'string') return false;
  // Normalize: remove spaces, uppercase.
  const normalizedPlate = plateStr.toUpperCase().replace(/\s/g, '');
  // Pattern: 2 digits (city code 01-81), 1-3 letters, 2-4 digits.
  // Total length should be between 5 and 9 characters.
  const regex = /^(0[1-9]|[1-7][0-9]|8[01])([A-Z]{1,3})([0-9]{2,4})$/;
  
  if (!regex.test(normalizedPlate)) {
    return false;
  }
  // Ensure the total length matches the sum of parts, implicitly handled by ^...$
  const match = normalizedPlate.match(regex);
  if (normalizedPlate.length !== (match[1].length + match[2].length + match[3].length)) {
    return false; // e.g. "34ABC123EXTRA" would pass regex.test if not anchored with $
  }
  return true;
};

const BakimKayit = () => {
  const location = useLocation();
  const { bakimId, aracId: paramAracId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [isEditMode, setIsEditMode] = useState(false);
  const [currentBakimId, setCurrentBakimId] = useState(null);

  const [seciliArac, setSeciliArac] = useState(null);
  const [araclarListesi, setAraclarListesi] = useState([]);
  const [musteriId, setMusteriId] = useState(null);
  const [musteriAdi, setMusteriAdi] = useState('');
  const [musteriAdiLoading, setMusteriAdiLoading] = useState(false);

  const [tarih, setTarih] = useState(new Date().toISOString().slice(0, 10));
  const [km, setKm] = useState('');
  const [yapilanIslemler, setYapilanIslemler] = useState('');
  const [parcalar, setParcalar] = useState([{ parca_id: '', miktar: 1, birim_fiyat: 0, stok_adi: '', stok_satis_fiyati: 0 }]);
  const [ekHizmetler, setEkHizmetler] = useState([{ aciklama: '', tutar: 0 }]);
  const [sonrakiBakimTarihi, setSonrakiBakimTarihi] = useState('');
  const [sonrakiBakimKm, setSonrakiBakimKm] = useState('');
  const [bakimNotlari, setBakimNotlari] = useState('');

  const [stokListesi, setStokListesi] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Araç listesini yükle
  useEffect(() => {
    const yukleAraclar = async () => {
      try {
        const response = await window.electron.aracListele();
        if (response.success) {
          const aracOptions = response.araclar.map(arac => ({
            value: arac._id,
            label: `${arac.plaka} - ${arac.marka} ${arac.model}`,
            musteri_id: arac.musteri_id,
            originalPlaka: arac.plaka
          }));
          setAraclarListesi(aracOptions);

          let varsayilanAracOption = null;
          if (paramAracId) {
            varsayilanAracOption = aracOptions.find(option => option.value === paramAracId);
          } else if (location.state?.arac) {
            varsayilanAracOption = aracOptions.find(option => option.value === location.state.arac._id);
          }

          if (varsayilanAracOption) {
            setSeciliArac(varsayilanAracOption);
            setMusteriId(varsayilanAracOption.musteri_id);
          }
        } else {
          setError(response.message || 'Araç listesi yüklenemedi.');
        }
      } catch (err) {
        setError(`Araç listesi yüklenirken bir hata oluştu: ${err.message}`);
      }
    };
    yukleAraclar();
  }, [location.state?.arac, paramAracId]);

  // Stok listesini yükle
  useEffect(() => {
    const yukleStok = async () => {
      try {
        const response = await window.electron.stokListele();
        if (response.success) {
          setStokListesi(response.stok.map(item => ({
            value: item._id,
            label: `${item.ad} (Kod: ${item.kod || 'Yok'}) - Stok: ${item.miktar} - Fiyat: ${item.satis_fiyati} TL`,
            satis_fiyati: item.satis_fiyati,
            stok_adi: item.ad
          })));
        } else {
          setError(response.message || 'Stok listesi yüklenemedi.');
        }
      } catch (err) {
        setError(`Stok listesi yüklenirken bir hata oluştu: ${err.message}`);
      }
    };
    yukleStok();
  }, []);

  // Düzenleme modu için bakım verilerini yükle
  useEffect(() => {
    if (bakimId) {
      setIsEditMode(true);
      setCurrentBakimId(bakimId);
      const yukleBakimDetaylari = async () => {
        setLoading(true);
        try {
          const response = await window.electron.bakimDetayGetir(bakimId);
          if (response.success && response.bakim) {
            const bakim = response.bakim;
            const aracOption = araclarListesi.find(a => a.value === bakim.arac_id);
            if (aracOption) {
              setSeciliArac(aracOption);
              setMusteriId(aracOption.musteri_id);
            } else if (bakim.arac_id) {
              if (bakim.arac_plaka) {
                setSeciliArac({ value: bakim.arac_id, label: bakim.arac_plaka, musteri_id: bakim.musteri_id, originalPlaka: bakim.arac_plaka });
                setMusteriId(bakim.musteri_id);
              }
            }

            setTarih(new Date(bakim.tarih).toISOString().slice(0, 10));
            setKm(bakim.km?.toString() || '');
            setYapilanIslemler(bakim.yapilan_islemler || '');
            setParcalar(bakim.parcalar?.map(p => ({ 
              parca_id: p.parca_id?._id || p.parca_id,
              miktar: p.miktar, 
              birim_fiyat: p.birim_fiyat, 
              stok_adi: p.stok_adi || p.parca_id?.ad,
              stok_satis_fiyati: p.parca_id?.satis_fiyati || p.birim_fiyat
            })) || [{ parca_id: '', miktar: 1, birim_fiyat: 0, stok_adi: '', stok_satis_fiyati: 0 }]);
            setEkHizmetler(bakim.ek_hizmetler?.map(h => ({ 
              aciklama: h.aciklama, 
              tutar: h.tutar 
            })) || [{ aciklama: '', tutar: 0 }]);
            setSonrakiBakimTarihi(bakim.sonraki_bakim_tarihi ? new Date(bakim.sonraki_bakim_tarihi).toISOString().slice(0, 10) : '');
            setSonrakiBakimKm(bakim.sonraki_bakim_km?.toString() || '');
            setBakimNotlari(bakim.notlar || '');
            
            if (bakim.musteri_id && !musteriAdi) {
                const musteriResponse = await window.electron.musteriGetir(bakim.musteri_id);
                if (musteriResponse.success && musteriResponse.musteri) {
                    setMusteriAdi(musteriResponse.musteri.ad_soyad);
                } else {
                    setMusteriAdi('Müşteri bilgisi yüklenemedi.');
                }
            } else if (bakim.musteri_adi) {
                setMusteriAdi(bakim.musteri_adi);
            }
          } else {
            setError(response.message || 'Bakım detayları yüklenemedi.');
            navigate('/bakim-gecmisi');
          }
        } catch (err) {
          setError(`Bakım detayları yüklenirken bir hata oluştu: ${err.message}`);
          navigate('/bakim-gecmisi');
        } finally {
          setLoading(false);
        }
      };

      if (araclarListesi.length > 0 && stokListesi.length > 0) {
        yukleBakimDetaylari();
      }
    } else if (location.state?.plaka && location.state?.aracId) {
        const aracOption = araclarListesi.find(option => option.value === location.state.aracId);
        if (aracOption) {
            setSeciliArac(aracOption);
            setMusteriId(aracOption.musteri_id);
            if (location.state.musteriAdi) {
                setMusteriAdi(location.state.musteriAdi);
            }
        }
        setTarih(new Date().toISOString().slice(0, 10));
        setKm('');
        setYapilanIslemler('');
        setParcalar([{ parca_id: '', miktar: 1, birim_fiyat: 0, stok_adi: '', stok_satis_fiyati: 0 }]);
        setEkHizmetler([{ aciklama: '', tutar: 0 }]);
        setSonrakiBakimTarihi('');
        setSonrakiBakimKm('');
        setBakimNotlari('');
    } else {
      setIsEditMode(false);
      setCurrentBakimId(null);
    }
  }, [bakimId, location.state, navigate, araclarListesi, stokListesi]);

  // Müşteri ID'si değiştiğinde müşteri adını fetch et
  useEffect(() => {
    const fetchMusteriAdi = async () => {
      if (!musteriId) {
        setMusteriAdi('');
        return;
      }
      setMusteriAdiLoading(true);
      try {
        const response = await window.electron.musteriGetir(musteriId);
        if (response.success && response.musteri) {
          setMusteriAdi(response.musteri.ad_soyad);
        } else {
          setMusteriAdi('Müşteri bilgisi bulunamadı.');
        }
      } catch (err) {
        setMusteriAdi('Müşteri adı alınırken hata.');
      } finally {
        setMusteriAdiLoading(false);
      }
    };

    fetchMusteriAdi();
  }, [musteriId]);

  const handleAracSecim = (selectedOption) => {
    setError('');
    setSuccess('');

    if (selectedOption) {
      if (selectedOption.originalPlaka && !isValidTurkishPlate(selectedOption.originalPlaka)) {
        setError(
          `Hata: Seçilen aracın plakası (${selectedOption.originalPlaka}) geçersiz formatta. Lütfen bu araçla işlem yapmadan önce plaka bilgisini Araç Kayıt ekranından düzeltin.`
        );
        setSeciliArac(null);
        setMusteriId(null);
        setMusteriAdi('');
        return;
      }
      setSeciliArac(selectedOption);
      setMusteriId(selectedOption.musteri_id);
    } else {
      setSeciliArac(null);
      setMusteriId(null);
      setMusteriAdi('');
    }
  };

  const handleParcaChange = (index, field, value) => {
    const yeniParcalar = [...parcalar];
    if (field === 'parca_id') {
      const secilenStokItem = stokListesi.find(item => item.value === value);
      yeniParcalar[index].parca_id = value;
      yeniParcalar[index].stok_adi = secilenStokItem ? secilenStokItem.stok_adi : '';
      yeniParcalar[index].birim_fiyat = secilenStokItem ? secilenStokItem.satis_fiyati : 0;
      yeniParcalar[index].stok_satis_fiyati = secilenStokItem ? secilenStokItem.satis_fiyati : 0;
    } else {
      yeniParcalar[index][field] = value;
    }
    setParcalar(yeniParcalar);
  };

  const addParca = () => {
    setParcalar([...parcalar, { parca_id: '', miktar: 1, birim_fiyat: 0, stok_adi: '', stok_satis_fiyati: 0 }]);
  };

  const removeParca = (index) => {
    const yeniParcalar = parcalar.filter((_, i) => i !== index);
    setParcalar(yeniParcalar);
  };

  const handleEkHizmetChange = (index, field, value) => {
    const yeniEkHizmetler = [...ekHizmetler];
    yeniEkHizmetler[index][field] = value;
    setEkHizmetler(yeniEkHizmetler);
  };

  const addEkHizmet = () => {
    setEkHizmetler([...ekHizmetler, { aciklama: '', tutar: 0 }]);
  };

  const removeEkHizmet = (index) => {
    const yeniEkHizmetler = ekHizmetler.filter((_, i) => i !== index);
    setEkHizmetler(yeniEkHizmetler);
  };

  const calculateToplamParcaMaliyeti = useCallback(() => {
    return parcalar.reduce((acc, parca) => acc + (Number(parca.miktar) * Number(parca.birim_fiyat)), 0);
  }, [parcalar]);

  const calculateToplamEkHizmetMaliyeti = useCallback(() => {
    return ekHizmetler.reduce((acc, hizmet) => acc + Number(hizmet.tutar), 0);
  }, [ekHizmetler]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    // FORM VALİDASYONLARI
    if (!seciliArac) {
      setError('Lütfen bir araç seçin.');
      setLoading(false);
      return;
    }

    if (!tarih) {
      setError('Bakım tarihi zorunludur.');
      setLoading(false);
      return;
    }

    if (!km || km <= 0) {
      setError('Geçerli bir kilometre değeri giriniz.');
      setLoading(false);
      return;
    }

    if (!yapilanIslemler || yapilanIslemler.trim() === '') {
      setError('Yapılan işlemler açıklaması zorunludur.');
      setLoading(false);
      return;
    }

    if (!isEditMode && !musteriId) {
      setError('Seçili araç için müşteri ID bilgisi bulunamadı. Lütfen araç bilgilerini kontrol edin veya aracı yeniden seçin.');
      setLoading(false);
      return;
    }

    if (!isEditMode && (!musteriAdi || musteriAdi === 'Müşteri bilgisi bulunamadı.' || musteriAdi === 'Müşteri adı alınırken hata.')) {
      setError('Seçili araç için geçerli müşteri adı bilgisi alınamadı. İşlem devam ettirilemiyor.');
      setLoading(false);
      return;
    }

    // Parça validasyonları
    const hataliParcalar = parcalar.filter((parca, index) => {
      if (parca.parca_id && (!parca.miktar || parca.miktar <= 0)) {
        return true;
      }
      if (parca.parca_id && (!parca.birim_fiyat || parca.birim_fiyat < 0)) {
        return true;
      }
      return false;
    });

    if (hataliParcalar.length > 0) {
      setError('Seçili parçalar için geçerli miktar ve fiyat bilgilerini giriniz.');
      setLoading(false);
      return;
    }

    // Ek hizmet validasyonları
    const hataliHizmetler = ekHizmetler.filter((hizmet, index) => {
      if (hizmet.aciklama && hizmet.aciklama.trim() !== '' && (!hizmet.tutar || hizmet.tutar <= 0)) {
        return true;
      }
      if (hizmet.tutar && hizmet.tutar > 0 && (!hizmet.aciklama || hizmet.aciklama.trim() === '')) {
        return true;
      }
      return false;
    });

    if (hataliHizmetler.length > 0) {
      setError('Ek hizmetler için hem açıklama hem de geçerli tutar bilgilerini giriniz.');
      setLoading(false);
      return;
    }

    // Tarihi kontrol et
    const bakimTarihi = new Date(tarih);
    const bugün = new Date();
    if (bakimTarihi > bugün) {
      setError('Bakım tarihi gelecek bir tarih olamaz.');
      setLoading(false);
      return;
    }

    // Sonraki bakım tarihi kontrolü
    if (sonrakiBakimTarihi) {
      const sonrakiTarih = new Date(sonrakiBakimTarihi);
      if (sonrakiTarih <= bakimTarihi) {
        setError('Sonraki bakım tarihi, mevcut bakım tarihinden sonra olmalıdır.');
        setLoading(false);
        return;
      }
    }

    // Sonraki bakım KM kontrolü
    if (sonrakiBakimKm && Number(sonrakiBakimKm) <= Number(km)) {
      setError('Sonraki bakım kilometresi, mevcut kilometreden büyük olmalıdır.');
      setLoading(false);
      return;
    }

    const gecerliParcalar = parcalar.filter(p => p.parca_id && p.miktar > 0 && p.birim_fiyat >= 0).map(p => ({
        parca_id: p.parca_id,
        stok_adi: p.stok_adi,
        miktar: Number(p.miktar),
        birim_fiyat: Number(p.birim_fiyat),
        toplam_fiyat: Number(p.miktar) * Number(p.birim_fiyat)
    }));

    const gecerliEkHizmetler = ekHizmetler.filter(h => h.aciklama && h.tutar > 0).map(h => ({
        aciklama: h.aciklama,
        tutar: Number(h.tutar)
    }));
    
    const toplamParcaMaliyeti = calculateToplamParcaMaliyeti();
    const toplamEkHizmetMaliyeti = calculateToplamEkHizmetMaliyeti();
    const genelToplam = toplamParcaMaliyeti + toplamEkHizmetMaliyeti;

    const bakimData = {
      arac_id: seciliArac.value,
      kullanici_id: currentUser?._id,
      tarih: tarih,
      km: km,
      yapilan_islemler: yapilanIslemler,
      parcalar: gecerliParcalar,
      ek_hizmetler: gecerliEkHizmetler,
      toplam_tutar: genelToplam,
      sonraki_bakim_tarihi: sonrakiBakimTarihi || null,
      sonraki_bakim_km: sonrakiBakimKm || null,
      notlar: bakimNotlari,
    };

    if (isEditMode && currentBakimId) {
      bakimData.bakim_id = currentBakimId;
      if (musteriId) bakimData.musteri_id = musteriId;

      try {
        const response = await window.electron.bakimGuncelle(bakimData);
        if (response.success) {
          setSuccess('Bakım kaydı başarıyla güncellendi.');
        } else {
          setError(response.message || 'Bakım kaydı güncellenemedi.');
        }
      } catch (err) {
        setError(`Bakım güncelleme sırasında bir hata oluştu: ${err.message}`);
      } finally {
        setLoading(false);
      }

    } else {
      bakimData.musteri_id = musteriId;
      bakimData.faturaIsteniyor = false; // Önce fatura olmadan bakım kaydını oluştur

      let bakimId = null;
      let faturaId = null;

      try {
        // İlk önce bakım kaydını oluştur
        console.log('Bakım kaydı oluşturuluyor...', bakimData);
        const bakimResponse = await window.electron.bakimKaydet(bakimData);
        
        if (!bakimResponse.success) {
          setError(bakimResponse.message || 'Bakım kaydı oluşturulamadı.');
          setLoading(false);
          return;
        }

        bakimId = bakimResponse.bakim_id;
        console.log('Bakım kaydı başarılı:', bakimId);

        // Şimdi faturayı oluştur
        const faturaData = {
          arac_id: seciliArac.value,
          musteri_id: musteriId,
          bakim_id: bakimId,
          parcalar: gecerliParcalar,
          iscilik_ucreti: toplamEkHizmetMaliyeti,
          genel_toplam: genelToplam,
          tarih: tarih,
        };

        console.log('Fatura oluşturuluyor...', faturaData);
        const faturaResponse = await window.electron.faturaOlustur(faturaData);
        
        if (!faturaResponse.success) {
          // Fatura oluşturulamazsa bakım kaydını da sil
          console.log('Fatura oluşturulamadı, bakım kaydı siliniyor...');
          try {
            await window.electron.bakimSil(bakimId);
            setError(`Fatura oluşturulamadı: ${faturaResponse.message}. Bakım kaydı da iptal edildi.`);
          } catch (silError) {
            setError(`Fatura oluşturulamadı ve bakım kaydı da silinemedi. Manuel kontrol gerekli. Bakım ID: ${bakimId}`);
          }
          setLoading(false);
          return;
        }

        faturaId = faturaResponse.fatura._id;
        console.log('Fatura başarılı:', faturaResponse.fatura.fatura_no);

        // Her şey başarılıysa formu temizle
        setSuccess(`Bakım kaydı başarıyla oluşturuldu (ID: ${bakimId}). Fatura oluşturuldu (No: ${faturaResponse.fatura.fatura_no}).`);
        
        // Formu sıfırla
        setSeciliArac(null);
        setMusteriId(null);
        setMusteriAdi('');
        setKm('');
        setYapilanIslemler('');
        setParcalar([{ parca_id: '', miktar: 1, birim_fiyat: 0, stok_adi: '', stok_satis_fiyati: 0 }]);
        setEkHizmetler([{ aciklama: '', tutar: 0 }]);
        setSonrakiBakimTarihi('');
        setSonrakiBakimKm('');
        setBakimNotlari('');

      } catch (err) {
        console.error('İşlem sırasında hata:', err);
        
        // Hata durumunda, eğer bakım kaydı oluşturulmuşsa sil
        if (bakimId) {
          try {
            await window.electron.bakimSil(bakimId);
            setError(`İşlem sırasında hata oluştu: ${err.message}. Tüm değişiklikler geri alındı.`);
          } catch (silError) {
            setError(`İşlem sırasında hata oluştu ve değişiklikler geri alınamadı. Manuel kontrol gerekli. Bakım ID: ${bakimId}`);
          }
        } else {
          setError(`İşlem sırasında hata oluştu: ${err.message}`);
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const toplamParcaMaliyeti = calculateToplamParcaMaliyeti();
  const toplamEkHizmetMaliyeti = calculateToplamEkHizmetMaliyeti();
  const genelToplam = toplamParcaMaliyeti + toplamEkHizmetMaliyeti;

  return (
    <div className="container">
      <div className="page-header">
        <div className="page-title">
          <i className="fas fa-tools"></i>
          <h2>{isEditMode ? 'Bakım Kaydını Düzenle' : 'Yeni Bakım Kaydı'}</h2>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger">
          <i className="fas fa-exclamation-triangle"></i>
          {error}
        </div>
      )}
      
      {success && (
        <div className="alert alert-success">
          <i className="fas fa-check-circle"></i>
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Araç ve Müşteri Bilgileri */}
        <div className="card">
          <div className="card-header">
            <h3>
              <i className="fas fa-car"></i>
              Araç ve Müşteri Bilgileri
            </h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="aracSecim" className="form-label">
                    <i className="fas fa-car"></i>
                    Araç Seçimi *
                  </label>
                  <Select
                    id="aracSecim"
                    options={araclarListesi}
                    value={seciliArac}
                    onChange={handleAracSecim}
                    placeholder="Araç Plakası veya Model Ara..."
                    isClearable
                    isLoading={!araclarListesi.length && !error}
                    classNamePrefix="react-select"
                    isDisabled={isEditMode}
                    styles={{
                      control: (base) => ({
                        ...base,
                        minHeight: '45px',
                        fontSize: '14px'
                      })
                    }}
                  />
                </div>
              </div>
              {seciliArac && (
                <div className="form-col">
                  <div className="form-group">
                    <label htmlFor="musteriAdi" className="form-label">
                      <i className="fas fa-user"></i>
                      Araç Sahibi
                    </label>
                    <div className="form-control-static">
                      {musteriAdiLoading ? "Yükleniyor..." : musteriAdi}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bakım Temel Bilgileri */}
        <div className="card">
          <div className="card-header">
            <h3>
              <i className="fas fa-tools"></i>
              Bakım Detayları
            </h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="tarih" className="form-label">
                    <i className="fas fa-calendar"></i>
                    Bakım Tarihi *
                  </label>
                  <input
                    type="date"
                    id="tarih"
                    className="form-control"
                    value={tarih}
                    onChange={(e) => setTarih(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="km" className="form-label">
                    <i className="fas fa-tachometer-alt"></i>
                    Araç Kilometresi *
                  </label>
                  <input
                    type="number"
                    id="km"
                    className="form-control"
                    placeholder="Örn: 125000"
                    value={km}
                    onChange={(e) => setKm(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="yapilanIslemler" className="form-label">
                <i className="fas fa-wrench"></i>
                Yapılan İşlemler (Genel Açıklama) *
              </label>
              <textarea
                id="yapilanIslemler"
                className="form-control"
                rows="3"
                placeholder="Örn: Periyodik Bakım, Fren Kontrolü, Motor Yağı Değişimi"
                value={yapilanIslemler}
                onChange={(e) => setYapilanIslemler(e.target.value)}
                required
              />
            </div>
          </div>
        </div>


        {/* Kullanılan Parçalar */}
        <div className="card">
          <div className="card-header">
            <h3>
              <i className="fas fa-box-open"></i>
              Kullanılan Parçalar
            </h3>
            <button
              type="button"
              className="btn btn-primary"
              onClick={addParca}
            >
              <i className="fas fa-plus"></i>
              Parça Ekle
            </button>
          </div>
          <div className="card-body">
            {parcalar.map((parca, index) => (
              <div key={index} className="parca-item">
                <div className="form-row">
                  <div className="form-col" style={{ flex: 3 }}>
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-cog"></i>
                        Parça Seçimi
                      </label>
                      <Select
                        options={stokListesi}
                        value={stokListesi.find(s => s.value === parca.parca_id)}
                        onChange={(selectedOption) => handleParcaChange(index, 'parca_id', selectedOption ? selectedOption.value : '')}
                        placeholder="Stoktan Parça Seçin..."
                        isClearable
                        classNamePrefix="react-select"
                        styles={{
                          control: (base) => ({
                            ...base,
                            minHeight: '40px',
                            fontSize: '14px'
                          })
                        }}
                      />
                    </div>
                  </div>
                  <div className="form-col">
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-sort-numeric-up"></i>
                        Miktar
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        value={parca.miktar}
                        onChange={(e) => handleParcaChange(index, 'miktar', e.target.value)}
                        min="1"
                        placeholder="1"
                      />
                    </div>
                  </div>
                  <div className="form-col">
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-tag"></i>
                        Birim Fiyat
                      </label>
                      <div className="input-group">
                        <input
                          type="number"
                          className="form-control"
                          value={parca.birim_fiyat}
                          disabled
                        />
                        <span className="input-group-text">TL</span>
                      </div>
                    </div>
                  </div>
                  <div className="form-col">
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-calculator"></i>
                        Toplam
                      </label>
                      <div className="input-group">
                        <input
                          type="text"
                          className="form-control"
                          value={(parca.miktar * parca.birim_fiyat).toFixed(2)}
                          disabled
                        />
                        <span className="input-group-text">TL</span>
                      </div>
                    </div>
                  </div>
                  <div className="form-col" style={{ flex: 0.5 }}>
                    <div className="form-group">
                      <label className="form-label">&nbsp;</label>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => removeParca(index)}
                        title="Parçayı Sil"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {parcalar.length === 0 && (
              <div className="empty-state">
                <i className="fas fa-box-open empty-icon"></i>
                <p>Henüz parça eklenmemiş</p>
              </div>
            )}
          </div>
        </div>

        {/* Ek Hizmetler / İşçilik */}
        <div className="card">
          <div className="card-header">
            <h3>
              <i className="fas fa-tools"></i>
              Ek Hizmetler / İşçilik
            </h3>
            <button
              type="button"
              className="btn btn-success"
              onClick={addEkHizmet}
            >
              <i className="fas fa-plus"></i>
              Hizmet Ekle
            </button>
          </div>
          <div className="card-body">
            {ekHizmetler.map((hizmet, index) => (
              <div key={index} className="hizmet-item">
                <div className="form-row">
                  <div className="form-col" style={{ flex: 3 }}>
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-clipboard-list"></i>
                        Hizmet Açıklaması
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Örn: Motor Yağı Değişimi İşçiliği, Fren Kontrolü"
                        value={hizmet.aciklama}
                        onChange={(e) => handleEkHizmetChange(index, 'aciklama', e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="form-col">
                    <div className="form-group">
                      <label className="form-label">
                        <i className="fas fa-money-bill"></i>
                        Tutar
                      </label>
                      <div className="input-group">
                        <input
                          type="number"
                          className="form-control"
                          value={hizmet.tutar}
                          onChange={(e) => handleEkHizmetChange(index, 'tutar', e.target.value)}
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                        />
                        <span className="input-group-text">TL</span>
                      </div>
                    </div>
                  </div>
                  <div className="form-col" style={{ flex: 0.5 }}>
                    <div className="form-group">
                      <label className="form-label">&nbsp;</label>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => removeEkHizmet(index)}
                        title="Hizmeti Sil"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {ekHizmetler.length === 0 && (
              <div className="empty-state">
                <i className="fas fa-tools empty-icon"></i>
                <p>Henüz ek hizmet eklenmemiş</p>
              </div>
            )}
          </div>
        </div>
        
        {/* Toplam Maliyetler */}
        <div className="card">
          <div className="card-header">
            <h3>
              <i className="fas fa-calculator"></i>
              Maliyet Özeti
            </h3>
          </div>
          <div className="card-body">
            <div className="cost-summary">
              <div className="cost-item">
                <span className="cost-label">
                  <i className="fas fa-box-open"></i>
                  Parça Toplamı:
                </span>
                <span className="cost-value">{toplamParcaMaliyeti.toFixed(2)} TL</span>
              </div>
              <div className="cost-item">
                <span className="cost-label">
                  <i className="fas fa-tools"></i>
                  Hizmet/İşçilik Toplamı:
                </span>
                <span className="cost-value">{toplamEkHizmetMaliyeti.toFixed(2)} TL</span>
              </div>
              <div className="cost-total">
                <span className="cost-label">
                  <i className="fas fa-money-bill-wave"></i>
                  Genel Toplam:
                </span>
                <span className="cost-value total">{genelToplam.toFixed(2)} TL</span>
              </div>
            </div>
          </div>
        </div>

        {/* Gelecek Bakım ve Notlar */}
        <div className="card">
          <div className="card-header">
            <h3>
              <i className="fas fa-calendar-plus"></i>
              Gelecek Bakım ve Notlar
            </h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="sonrakiBakimTarihi" className="form-label">
                    <i className="fas fa-calendar"></i>
                    Sonraki Bakım Tarihi
                  </label>
                  <input
                    type="date"
                    id="sonrakiBakimTarihi"
                    className="form-control"
                    value={sonrakiBakimTarihi}
                    onChange={(e) => setSonrakiBakimTarihi(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="sonrakiBakimKm" className="form-label">
                    <i className="fas fa-tachometer-alt"></i>
                    Sonraki Bakım KM
                  </label>
                  <input
                    type="number"
                    id="sonrakiBakimKm"
                    className="form-control"
                    placeholder="Örn: 140000"
                    value={sonrakiBakimKm}
                    onChange={(e) => setSonrakiBakimKm(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="bakimNotlari" className="form-label">
                <i className="fas fa-sticky-note"></i>
                Bakım Notları
              </label>
              <textarea
                id="bakimNotlari"
                className="form-control"
                rows="3"
                placeholder="Müşteriye iletilecek veya dahili kullanım için notlar..."
                value={bakimNotlari}
                onChange={(e) => setBakimNotlari(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Kaydet Butonu */}
        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={loading}
          >
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                Kaydediliyor...
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                {isEditMode ? 'Değişiklikleri Kaydet' : 'Bakım Kaydını Oluştur'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BakimKayit;
