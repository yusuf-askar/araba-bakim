import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';

const AracKayit = () => {
  const { plakaId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Başlangıç verileri
  const [formData, setFormData] = useState({
    arac: {
      _id: '',
      plaka: '',
      marka: '',
      model: '',
      yil: '',
      sasi_no: '',
      motor_no: ''
    },
    musteri: {
      _id: '',
      ad_soyad: '',
      telefon: '',
      email: '',
      adres: ''
    }
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [step, setStep] = useState(1); // Form adımları için durum
  
  // URL'den veya location state'inden veri alınması
  useEffect(() => {
    const loadAracData = async () => {
      if (plakaId) { // plakaId, URL'den gelen plaka string'idir (düzenleme modu)
        setLoading(true);
        setError('');
        setSuccess('');
        try {
          let aracData;
          let musteriData;

          // Öncelik: Navigasyon state'i ile gelen veri
          if (location.state && location.state.arac) {
            aracData = location.state.arac;
            if (aracData.musteri_id) {
              const musteriResponse = await window.electron.musteriGetir(aracData.musteri_id);
              if (musteriResponse.success && musteriResponse.musteri) {
                musteriData = musteriResponse.musteri;
              } else {
                console.warn(`Müşteri (ID: ${aracData.musteri_id}) yüklenemedi: ${musteriResponse.message}`);
                // Müşteri yüklenemese bile araç bilgileriyle devam edilebilir.
                // setError(\`Müşteri bilgileri yüklenemedi: ${musteriResponse.message}\`);
              }
            }
          } else {
            // Fallback: plakaId (plaka string'i) kullanarak veriyi IPC ile çek
            const response = await window.electron.aracSorgula(plakaId);
            if (response.success && response.arac) {
              aracData = response.arac;
              musteriData = response.musteri; // aracSorgula müşteri bilgisini de döndürmeli
            } else {
              setError(response.message || 'Araç bilgileri sorgulanırken bir hata oluştu.');
              console.error('Araç sorgulama hatası (düzenleme modu):', response.message);
              setLoading(false);
              return;
            }
          }

          if (aracData) {
            setFormData(prevState => ({
              ...prevState,
              arac: {
                _id: aracData._id || '',
                plaka: aracData.plaka || '',
                marka: aracData.marka || '',
                model: aracData.model || '',
                yil: aracData.yil || '',
                sasi_no: aracData.sasi_no || '',
                motor_no: aracData.motor_no || ''
              }
            }));
          }

          if (musteriData) {
            setFormData(prevState => ({
              ...prevState,
              musteri: {
                _id: musteriData._id || '',
                ad_soyad: musteriData.ad_soyad || '',
                telefon: musteriData.telefon || '',
                email: musteriData.email || '',
                adres: musteriData.adres || ''
              }
            }));
          } else if (aracData && !musteriData) {
            console.warn(`Araç ${aracData.plaka} için müşteri bilgisi bulunamadı veya yüklenemedi. Müşteri alanları boş kalacak.`);
            // Müşteri bilgileri boş olarak formda gösterilecek, kullanıcı doldurabilir.
             setFormData(prevState => ({
                ...prevState,
                musteri: { _id: '', ad_soyad: '', telefon: '', email: '', adres: '' }
            }));
          }
          // Düzenleme modunda doğrudan müşteri bilgilerini gösteren adıma geçilebilir.
          // Ancak mevcut adım yapısı (1: Araç, 2: Müşteri) korunuyorsa, step'i değiştirmeyin.
          // setStep(1); // Ya da hangi adım uygunsa

        } catch (error) {
          console.error('Araç veri yükleme hatası (düzenleme modu):', error);
          setError('Araç bilgileri yüklenirken kritik bir hata oluştu.');
        } finally {
          setLoading(false);
        }
      } else {
        // Yeni kayıt modu
        setFormData({
          arac: { _id: '', plaka: '', marka: '', model: '', yil: '', sasi_no: '', motor_no: '' },
          musteri: { _id: '', ad_soyad: '', telefon: '', email: '', adres: '' }
        });
        setStep(1);
        setError('');
        setSuccess('');
      }
    };
    
    loadAracData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plakaId, location.state?.arac]); // location.state.arac bağımlılığını direkt eklemek yerine location.state kullanmak daha iyi olabilir.
                                      // Ancak location.state.arac değiştiğinde tetiklenmesi için bu şekilde bırakılabilir.
                                      // Ya da sadece plakaId'ye bağımlı yapıp, location.state'i içeride kontrol edin.
                                      // Şimdilik bu şekilde bırakıyorum, test edilmeli.
                                      // Daha güvenli: [plakaId, location.state && location.state.arac]
                                      // VEYA sadece [plakaId] ve location.state'i içeride koşullu kullan.
                                      // En iyisi: Sadece plakaId'ye bağla, location.state'i bir kerelik al.

  // Form alanı değişikliklerini işleme
  const handleAracChange = (e) => {
    const { name, value } = e.target;
    setFormData(prevState => ({
      ...prevState,
      arac: {
        ...prevState.arac,
        [name]: value
      }
    }));
  };
  
  const handleMusteriChange = (e) => {
    const { name, value } = e.target;
    setFormData(prevState => ({
      ...prevState,
      musteri: {
        ...prevState.musteri,
        [name]: value
      }
    }));
  };
  
  // Form adımları arasında geçiş
  const nextStep = () => {
    // Araç bilgilerinin kontrolü
    if (step === 1) {
      if (!formData.arac.plaka || !formData.arac.marka || !formData.arac.model || !formData.arac.yil) {
        setError('Lütfen tüm zorunlu araç bilgilerini doldurun');
        return;
      }
      setError('');
    }
    setStep(prevStep => prevStep + 1);
  };
  
  const prevStep = () => {
    setStep(prevStep => prevStep - 1);
    setError('');
  };
  
  // Form gönderimi
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Gerekli alanların kontrolü
    if (!formData.arac.plaka || !formData.arac.marka || !formData.arac.model || !formData.arac.yil || 
        !formData.musteri.ad_soyad || !formData.musteri.telefon) {
      return setError('Lütfen zorunlu alanları doldurun');
    }

    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      // Araç kaydı (yeni veya güncelleme)
      const response = await window.electron.aracKaydet(formData);
      
      if (response.success) {
        setSuccess(response.message);
        
        // Form gönderildikten sonra başarı durumunu göster
        setStep(3);
        
        // Yeni kayıt ise formu sıfırla
        if (!plakaId) {
          setFormData({
            arac: {
              _id: '',
              plaka: '',
              marka: '',
              model: '',
              yil: '',
              sasi_no: '',
              motor_no: ''
            },
            musteri: {
              _id: '',
              ad_soyad: '',
              telefon: '',
              email: '',
              adres: ''
            }
          });
        }
      } else {
        // Özel hata mesajlarını kontrol et
        if (response.error === 'DUPLICATE_PLATE') {
          setError('Bu plaka numarası başka bir araç için zaten kayıtlı. Lütfen kontrol ediniz.');
        } else {
          setError(response.message || 'Kayıt işlemi başarısız');
        }
      }
    } catch (error) {
      console.error('Araç kaydetme hatası:', error);
      setError('Kayıt sırasında bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };
  
  // İptal et
  const handleCancel = () => {
    navigate(-1);
  };
  
  // Yeni bir kayıt yapmak için formu sıfırla
  const handleNewRecord = () => {
    setFormData({
      arac: {
        _id: '',
        plaka: '',
        marka: '',
        model: '',
        yil: '',
        sasi_no: '',
        motor_no: ''
      },
      musteri: {
        _id: '',
        ad_soyad: '',
        telefon: '',
        email: '',
        adres: ''
      }
    });
    setStep(1);
    setSuccess('');
    setError('');
  };

  return (
    <div className="container">
      <div className="page-header">
        <div className="page-title">
          <i className="fas fa-car"></i>
          <h2>{plakaId ? 'Araç Düzenle' : 'Yeni Araç Kaydı'}</h2>
        </div>
        
        {/* İlerleme çubuğu */}
        <div className="form-progress">
          <div className={`progress-step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
            <div className="step-number">1</div>
            <div className="step-label">Araç Bilgileri</div>
          </div>
          <div className={`progress-connector ${step > 1 ? 'active' : ''}`}></div>
          <div className={`progress-step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
            <div className="step-number">2</div>
            <div className="step-label">Müşteri Bilgileri</div>
          </div>
          <div className={`progress-connector ${step > 2 ? 'active' : ''}`}></div>
          <div className={`progress-step ${step >= 3 ? 'active' : ''}`}>
            <div className="step-number">3</div>
            <div className="step-label">Tamamlandı</div>
          </div>
        </div>
      </div>
      
      {error && (
        <div className="alert alert-danger">
          <i className="fas fa-exclamation-circle"></i> {error}
        </div>
      )}
      
      {success && step === 3 && (
        <div className="alert alert-success">
          <i className="fas fa-check-circle"></i> {success}
        </div>
      )}
      
      <div className="form-card">
        {step === 1 && (
          <div className="form-step fade-in">
            <div className="form-card-header">
              <h3>Araç Bilgileri</h3>
              <p className="form-subtitle">Aracın temel bilgilerini girin</p>
            </div>
            
            <div className="form-row">
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="plaka" className="form-label">
                    <i className="fas fa-id-card"></i> Plaka <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="plaka"
                    name="plaka"
                    className="form-control"
                    value={formData.arac.plaka}
                    onChange={handleAracChange}
                    disabled={loading || plakaId} // Düzenlemede plaka değiştirilemez
                    placeholder="34ABC123"
                  />
                </div>
              </div>
              
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="marka" className="form-label">
                    <i className="fas fa-tag"></i> Marka <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="marka"
                    name="marka"
                    className="form-control"
                    value={formData.arac.marka}
                    onChange={handleAracChange}
                    disabled={loading}
                    placeholder="Örn: Toyota"
                  />
                </div>
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="model" className="form-label">
                    <i className="fas fa-car-side"></i> Model <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="model"
                    name="model"
                    className="form-control"
                    value={formData.arac.model}
                    onChange={handleAracChange}
                    disabled={loading}
                    placeholder="Örn: Corolla"
                  />
                </div>
              </div>
              
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="yil" className="form-label">
                    <i className="fas fa-calendar-alt"></i> Yıl <span className="required">*</span>
                  </label>
                  <input
                    type="number"
                    id="yil"
                    name="yil"
                    className="form-control"
                    value={formData.arac.yil}
                    onChange={handleAracChange}
                    disabled={loading}
                    placeholder="Örn: 2020"
                    min="1950"
                    max={new Date().getFullYear() + 1}
                  />
                </div>
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="sasi_no" className="form-label">
                    <i className="fas fa-fingerprint"></i> Şasi No
                  </label>
                  <input
                    type="text"
                    id="sasi_no"
                    name="sasi_no"
                    className="form-control"
                    value={formData.arac.sasi_no}
                    onChange={handleAracChange}
                    disabled={loading}
                    placeholder="Şasi numarası (isteğe bağlı)"
                  />
                </div>
              </div>
              
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="motor_no" className="form-label">
                    <i className="fas fa-engine"></i> Motor No
                  </label>
                  <input
                    type="text"
                    id="motor_no"
                    name="motor_no"
                    className="form-control"
                    value={formData.arac.motor_no}
                    onChange={handleAracChange}
                    disabled={loading}
                    placeholder="Motor numarası (isteğe bağlı)"
                  />
                </div>
              </div>
            </div>
            
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={handleCancel}
                disabled={loading}
              >
                <i className="fas fa-arrow-left"></i> Geri Dön
              </button>
              
              <button
                type="button"
                className="btn btn-primary"
                onClick={nextStep}
                disabled={loading}
              >
                <i className="fas fa-arrow-right"></i> Devam Et
              </button>
            </div>
          </div>
        )}
        
        {step === 2 && (
          <div className="form-step fade-in">
            <div className="form-card-header">
              <h3>Müşteri Bilgileri</h3>
              <p className="form-subtitle">Araç sahibinin iletişim bilgilerini girin</p>
            </div>
            
            <div className="form-row">
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="ad_soyad" className="form-label">
                    <i className="fas fa-user"></i> Ad Soyad <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="ad_soyad"
                    name="ad_soyad"
                    className="form-control"
                    value={formData.musteri.ad_soyad}
                    onChange={handleMusteriChange}
                    disabled={loading}
                    placeholder="Müşteri ad soyadı"
                  />
                </div>
              </div>
              
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="telefon" className="form-label">
                    <i className="fas fa-phone-alt"></i> Telefon <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="telefon"
                    name="telefon"
                    className="form-control"
                    value={formData.musteri.telefon}
                    onChange={handleMusteriChange}
                    disabled={loading}
                    placeholder="0555 123 4567"
                  />
                </div>
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="email" className="form-label">
                    <i className="fas fa-envelope"></i> E-posta
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    className="form-control"
                    value={formData.musteri.email}
                    onChange={handleMusteriChange}
                    disabled={loading}
                    placeholder="ornek@email.com"
                  />
                </div>
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-col">
                <div className="form-group">
                  <label htmlFor="adres" className="form-label">
                    <i className="fas fa-map-marker-alt"></i> Adres
                  </label>
                  <textarea
                    id="adres"
                    name="adres"
                    className="form-control"
                    value={formData.musteri.adres}
                    onChange={handleMusteriChange}
                    disabled={loading}
                    placeholder="Müşteri adresi"
                    rows="3"
                  />
                </div>
              </div>
            </div>
            
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={prevStep}
                disabled={loading}
              >
                <i className="fas fa-arrow-left"></i> Geri
              </button>
              
              <button
                type="button"
                className="btn btn-success"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <><i className="fas fa-spinner fa-spin"></i> İşleniyor...</>
                ) : (
                  <><i className="fas fa-save"></i> {plakaId ? 'Güncelle' : 'Kaydet'}</>
                )}
              </button>
            </div>
          </div>
        )}
        
        {step === 3 && (
          <div className="form-step fade-in">
            <div className="success-container">
              <div className="success-icon">
                <i className="fas fa-check-circle"></i>
              </div>
              <h3>İşlem Başarılı!</h3>
              <p>{success || (plakaId ? 'Araç bilgileri başarıyla güncellendi.' : 'Araç kaydı başarıyla oluşturuldu.')}</p>
              
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={() => navigate('/arac-sorgula')}
                >
                  <i className="fas fa-search"></i> Araçları Görüntüle
                </button>
                
                {!plakaId && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleNewRecord}
                  >
                    <i className="fas fa-plus"></i> Yeni Kayıt
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AracKayit;
