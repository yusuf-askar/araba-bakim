# Araba Bakım ve Ekspertiz Takip Sistemi

Bu belge, Araba Bakım ve Ekspertiz Takip Sistemi'nin geliştirme sürecini, yapısını ve özelliklerini detaylı olarak açıklamaktadır.

## Proje Özeti

Araba Bakım ve Ekspertiz Takip Sistemi, araç servis ve ekspertiz merkezlerinin günlük operasyonlarını kolaylaştırmak için geliştirilmiş bir masaüstü uygulamasıdır. Bu uygulama, araç kayıtları, müşteri bilgileri, bakım işlemleri, ekspertiz raporları, stok takibi ve fatura yönetimi gibi temel işlevleri içerir.

## Teknoloji Yığını

- **Frontend**: React.js
- **Backend**: Electron.js
- **Veritabanı**: NeDB (JavaScript tabanlı, dosya sistemi üzerinde çalışan NoSQL veritabanı)
- **Yapı Araçları**: Webpack, Babel
- **Bağlantı Protokolü**: Electron IPC (Inter-Process Communication)

## Proje Yapısı

```
araba-bakim/
├── .babelrc                 # Babel yapılandırması
├── package.json             # Proje bağımlılıkları ve scriptleri
├── webpack.config.js        # Webpack yapılandırması
├── public/                  # Statik dosyalar
│   ├── electron.js          # Electron main process
│   ├── index.html           # Ana HTML şablonu
│   └── preload.js           # Electron preload script (IPC köprüsü)
└── src/                     # Kaynak kodları
    ├── App.js               # Ana React uygulaması
    ├── index.js             # Uygulama giriş noktası
    ├── components/          # Ortak bileşenler
    │   ├── Header.js        # Üst navigasyon çubuğu
    │   └── Sidebar.js       # Yan menü
    ├── context/
    │   └── AuthContext.js   # Kimlik doğrulama context'i
    ├── pages/               # Uygulama sayfaları
    │   ├── Login.js         # Giriş sayfası
    │   ├── Dashboard.js     # Ana panel
    │   ├── AracSorgula.js   # Araç sorgulama
    │   ├── AracKayit.js     # Araç kayıt
    │   ├── BakimKayit.js    # Bakım kayıt
    │   ├── EkspertizRaporu.js # Ekspertiz raporu
    │   ├── MusteriYonetimi.js # Müşteri yönetimi
    │   ├── StokYonetimi.js  # Stok yönetimi
    │   ├── FaturaYonetimi.js # Fatura yönetimi
    │   ├── Hatirlatmalar.js # Hatırlatmalar
    │   └── KullaniciYonetimi.js # Kullanıcı yönetimi
    ├── styles/
    │   ├── index.css        # Global stil tanımlamaları
    │   └── App.css          # Uygulama stilleri
    └── utils/               # Yardımcı fonksiyonlar
```

## Veritabanı Yapısı

NeDB kullanarak aşağıdaki koleksiyonlar (tablolar) oluşturulmuştur:

1. **kullanicilar.db**: Uygulama kullanıcıları
   - _id: Benzersiz tanımlayıcı
   - kullanici_adi: Kullanıcı adı
   - sifre: Şifre (gerçek uygulamada hash'lenmeli)
   - ad_soyad: Ad soyad
   - rol: Kullanıcı rolü (admin, user vb.)
   - olusturma_tarihi: Kayıt tarihi

2. **musteriler.db**: Müşteri kayıtları
   - _id: Benzersiz tanımlayıcı
   - ad_soyad: Müşteri adı soyadı
   - telefon: Telefon numarası
   - email: E-posta adresi
   - adres: Adres bilgisi
   - olusturma_tarihi: Kayıt tarihi

3. **araclar.db**: Araç kayıtları
   - _id: Benzersiz tanımlayıcı
   - musteri_id: Araç sahibi müşteri ID'si
   - plaka: Araç plakası
   - marka: Araç markası
   - model: Araç modeli
   - yil: Üretim yılı
   - sasi_no: Şasi numarası
   - motor_no: Motor numarası
   - olusturma_tarihi: Kayıt tarihi

4. **ekspertiz.db**: Ekspertiz raporları
   - _id: Benzersiz tanımlayıcı
   - arac_id: İlgili araç ID'si
   - kullanici_id: Raporu oluşturan kullanıcı ID'si
   - tarih: Ekspertiz tarihi
   - motor_durumu: Motor değerlendirmesi
   - kaporta_durumu: Kaporta değerlendirmesi
   - ic_donanim: İç donanım değerlendirmesi
   - elektronik: Elektronik aksam değerlendirmesi
   - lastik_durumu: Lastik durumu değerlendirmesi
   - fren_sistemi: Fren sistemi değerlendirmesi
   - yurur_aksamlar: Yürür aksam değerlendirmesi
   - notlar: Ek notlar
   - olusturma_tarihi: Kayıt tarihi

5. **bakim.db**: Bakım kayıtları
   - _id: Benzersiz tanımlayıcı
   - arac_id: İlgili araç ID'si
   - kullanici_id: Bakımı yapan kullanıcı ID'si
   - tarih: Bakım tarihi
   - km: Aracın kilometresi
   - yapilan_islemler: Yapılan işlemler
   - olusturma_tarihi: Kayıt tarihi

6. **bakimDetay.db**: Bakımda kullanılan parçalar
   - _id: Benzersiz tanımlayıcı
   - bakim_id: İlgili bakım ID'si
   - parca_id: Kullanılan parça ID'si
   - miktar: Kullanılan miktar
   - birim_fiyat: Birim fiyat

7. **stok.db**: Stok takibi
   - _id: Benzersiz tanımlayıcı
   - parca_kodu: Parça kodu
   - parca_adi: Parça adı
   - miktar: Stok miktarı
   - birim_fiyat: Birim fiyat
   - kritik_seviye: Kritik stok seviyesi
   - son_guncelleme: Son güncelleme tarihi

8. **faturalar.db**: Fatura kayıtları
   - _id: Benzersiz tanımlayıcı
   - bakim_id: İlgili bakım ID'si
   - musteri_id: Müşteri ID'si
   - tarih: Fatura tarihi
   - toplam_tutar: Toplam tutar
   - odeme_durumu: Ödeme durumu (Ödendi, Ödenmedi vb.)
   - olusturma_tarihi: Kayıt tarihi

9. **hatirlatmalar.db**: Bakım hatırlatmaları
   - _id: Benzersiz tanımlayıcı
   - arac_id: İlgili araç ID'si
   - musteri_id: Müşteri ID'si
   - tarih: Hatırlatma tarihi
   - tip: Hatırlatma tipi (Bakım, Randevu vb.)
   - mesaj: Hatırlatma mesajı
   - durum: Hatırlatma durumu (Aktif, Tamamlandı vb.)

## Uygulama Mimarisi ve Veri Akışı

1. **Kullanıcı Arayüzü (UI Layer - React)**: 
   - React bileşenleri uygulama görünümünü oluşturur
   - React Router ile sayfa gezinme yönetilir
   - Context API ile durum yönetimi yapılır

2. **Veri İletişim Katmanı (Electron IPC)**:
   - `window.electron` nesnesi üzerinden IPC çağrıları yapılır
   - Preload script ile main process ve renderer process arasında güvenli iletişim sağlanır

3. **Veri İşleme Katmanı (Electron Main Process)**:
   - IPC olaylarını işler
   - NeDB veritabanı ile etkileşime geçer
   - İşlem sonuçlarını renderer process'e döndürür

4. **Veritabanı Katmanı (NeDB)**:
   - Dosya tabanlı veritabanı (user dizininde saklanır)
   - CRUD operasyonları için Promise tabanlı metotlar kullanılır

## Önemli Geliştirme Notları

### Electron Yapılandırması

Electron, web teknolojileri ile masaüstü uygulamaları geliştirmeyi sağlayan bir frameworktür. Bu projede:

- Main Process (public/electron.js): Uygulama penceresini yönetir, veritabanı bağlantısını kurar ve IPC olaylarını dinler.
- Renderer Process (React uygulaması): Kullanıcı arayüzünü oluşturur ve main process ile IPC üzerinden iletişim kurar.
- Preload Script (public/preload.js): Main process ve renderer process arasında güvenli bir köprü görevi görür.

```javascript
// Main Process'te IPC event handler örneği
ipcMain.handle('arac-sorgula', async (event, plaka) => {
  try {
    const arac = await new Promise((resolve, reject) => {
      db.araclar.findOne({ plaka: plaka.toUpperCase() }, (err, doc) => {
        if (err) reject(err);
        resolve(doc);
      });
    });
    
    // Diğer ilişkili veriler...
    
    return {
      success: true,
      arac,
      // Diğer veriler...
    };
  } catch (error) {
    console.error('Araç sorgulama hatası:', error);
    return { success: false, message: 'Sorgulama sırasında bir hata oluştu' };
  }
});
```

```javascript
// Preload script örneği
window.electron = {
  aracSorgula: (plaka) => ipcRenderer.invoke('arac-sorgula', plaka),
  // Diğer metodlar...
};
```

```javascript
// Renderer Process'te (React) kullanım örneği
const handleSearch = async () => {
  const response = await window.electron.aracSorgula(plaka);
  if (response.success) {
    setArac(response.arac);
    // Diğer işlemler...
  } else {
    setError(response.message);
  }
};
```

### Güvenlik Önlemleri

1. **Content Security Policy (CSP)**: Electron uygulamaları için önemli bir güvenlik mekanizmasıdır. Geliştirme ortamında bazı esneklikler sağlanmıştır, ancak üretim ortamında daha sıkı politikalar uygulanmalıdır.

```javascript
mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
  callback({
    responseHeaders: {
      ...details.responseHeaders,
      'Content-Security-Policy': ["default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; font-src 'self' https://cdnjs.cloudflare.com; connect-src 'self' ws:"]
    }
  });
});
```

2. **Node Integration ve Context Isolation**: Geliştirme kolaylığı için nodeIntegration etkinleştirilmiş, ancak güvenlik nedeniyle üretim ortamında devre dışı bırakılması ve preload script aracılığıyla gerekli API'lerin expose edilmesi önerilir.

### Stil ve Responsive Tasarım

Uygulama, farklı ekran boyutlarına uyarlanabilir bir tasarıma sahiptir:

```css
/* Responsive medya sorguları */
@media (max-width: 992px) {
  .sidebar {
    position: fixed;
    z-index: 99;
    transform: translateX(-100%);
  }
  
  .sidebar.open {
    transform: translateX(0);
  }
  
  .content {
    margin-left: 0 !important;
    width: 100%;
  }
  
  /* Diğer değişiklikler... */
}

@media (max-width: 768px) {
  .dashboard-stats {
    grid-template-columns: 1fr;
  }
  
  /* Diğer değişiklikler... */
}

@media (max-width: 576px) {
  /* Küçük ekranlar için özel stillemeler... */
}
```

### Kimlik Doğrulama

AuthContext ile merkezi olarak yönetilen kimlik doğrulama sistemi:

```javascript
// Giriş işlemi
const login = async (username, password) => {
  try {
    const response = await window.electron.kullaniciGiris({ username, password });
    
    if (response.success) {
      setCurrentUser(response.user);
      setIsAuthenticated(true);
      localStorage.setItem('currentUser', JSON.stringify(response.user));
      return { success: true };
    } else {
      return { success: false, message: response.message };
    }
  } catch (error) {
    console.error('Giriş hatası:', error);
    return { success: false, message: 'Bağlantı hatası oluştu' };
  }
};
```

### Çözülen Sorunlar

1. **Electron Uygulamasının Kapanma Sorunu**: Tüm platformlarda uygulamanın tam olarak kapatılması sağlandı.

```javascript
app.on('window-all-closed', () => {
  // Her platformda uygulamayı kapat
  app.quit();
});
```

2. **Login Sayfası Test Yönetici Oluşturma Sorunu**: Test yönetici oluşturma işlemi sonrasında input alanlarının erişilebilir olması sağlandı.

```javascript
// Login.js - Test Admin oluşturma
const createInitialAdmin = async () => {
  try {
    // Input alanlarının disabled kalmasını engellemek için
    setLoading(false);
    
    const response = await window.electron.kullaniciEkle({
      kullanici_adi: 'admin',
      sifre: 'admin123',
      ad_soyad: 'Sistem Yöneticisi',
      rol: 'admin',
    });
    
    if (response.success) {
      alert('Test admin kullanıcısı oluşturuldu!\nKullanıcı adı: admin\nŞifre: admin123');
      
      // Formu doldur
      setUsername('admin');
      setPassword('admin123');
      
      // Input alanlarının etkin olmasını sağla
      setTimeout(() => {
        const usernameInput = document.getElementById('username');
        if (usernameInput) {
          usernameInput.disabled = false;
          usernameInput.focus();
        }
        
        const passwordInput = document.getElementById('password');
        if (passwordInput) {
          passwordInput.disabled = false;
        }
      }, 100);
    } else {
      alert('Test kullanıcı oluşturma başarısız: ' + response.message);
    }
  } catch (error) {
    console.error('Kullanıcı oluşturma hatası:', error);
    alert('Beklenmeyen bir hata oluştu');
  }
};
```

3. **Tarayıcı Otomatik Açılma Sorunu**: Webpack Dev Server'ın tarayıcı otomatik açma özelliği devre dışı bırakıldı.

```javascript
// webpack.config.js
devServer: {
  static: path.join(__dirname, 'build'),
  historyApiFallback: true,
  port: 3000,
  hot: true,
  open: false // Tarayıcı otomatik açılmayacak
}
```

```json
// package.json
"scripts": {
  "react-start": "cross-env BROWSER=none webpack serve --mode development",
  ...
}
```

## Gelecek Geliştirmeler İçin Öneriler

1. **Güvenlik İyileştirmeleri**:
   - Şifrelerin hash'lenmesi
   - Daha sıkı CSP kuralları
   - Context Isolation kullanımı

2. **Veri Yedekleme ve Geri Yükleme**:
   - Veritabanı yedekleme/geri yükleme mekanizması
   - Otomatik yedekleme seçeneği

3. **Raporlama Özellikleri**:
   - Bakım ve ekspertiz raporlarının PDF olarak çıktı alınabilmesi
   - Detaylı istatistik raporları

4. **Müşteri İletişim Modülü**:
   - SMS/E-posta gönderimi
   - Otomatik hatırlatma bildirimleri

5. **Çoklu Dil Desteği**:
   - i18n kütüphanesi eklenerek çoklu dil desteği

6. **Online Senkronizasyon**:
   - Bulut depolama ile senkronizasyon
   - Çoklu cihaz desteği

## Kurulum ve Çalıştırma

### Gereksinimler

- Node.js (v14 veya üstü)
- npm veya yarn

### Kurulum Adımları

1. Repo'yu klonlayın
```
git clone [repo-url]
cd araba-bakim
```

2. Bağımlılıkları yükleyin
```
npm install
```

3. Geliştirme modunda çalıştırın
```
npm run start
```

4. Uygulama paketlemek için
```
npm run build
```

### Giriş Bilgileri (Test)

- Kullanıcı Adı: admin
- Şifre: admin123

## Sorun Giderme

- **Webpack Hot Reload Sorunları**: webpack-dev-server yapılandırmasında `hot: true` olduğundan emin olun.
- **Electron Çalışma Sorunları**: Electron sürümünün Node.js sürümü ile uyumlu olduğundan emin olun.
- **Veritabanı Erişim Sorunları**: Uygulama dizininde yazma izinlerinin olup olmadığını kontrol edin.
- **Preload Script Sorunları**: Doğru yoldaki preload.js dosyasının tanımlandığından emin olun.
- **Font Awesome veya Harici Kaynak Sorunları**: CSP ayarlarını kontrol edin.

## Lisans

Bu proje MIT lisansı altında lisanslanmıştır.
