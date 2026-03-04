# Teknik Bağlam - Araba Bakım ve Ekspertiz Takip Sistemi

## Teknoloji Yığını

### Frontend
- **React.js 19.0.0**: Modern kullanıcı arayüzü framework'ü
- **React Router DOM 7.3.0**: Sayfa yönlendirme
- **React Select 5.10.1**: Gelişmiş dropdown bileşenleri
- **FontAwesome**: İkon sistemi
- **CSS3**: Responsive tasarım ve stillemeler

### Backend/Desktop
- **Electron.js 35.0.2**: Cross-platform desktop uygulama framework'ü
- **Node.js**: JavaScript runtime environment
- **IPC (Inter-Process Communication)**: Renderer ve main process arası iletişim

### Veritabanı
- **NeDB 1.8.0**: JavaScript tabanlı, dosya sistemi üzerinde çalışan NoSQL veritabanı
- **Koleksiyonlar**: 9 adet .db dosyası (kullanicilar, musteriler, araclar, bakim, vb.)

### Geliştirme Araçları
- **Webpack 5.98.0**: Module bundler
- **Babel**: JavaScript transpiler
- **Electron Builder**: Uygulama paketleme
- **Concurrently**: Paralel script çalıştırma

## Mimari Yapı

### Katmanlar

```
┌─────────────────────────────────────┐
│           UI Layer (React)          │
│  - Components, Pages, Context       │
└─────────────────┬───────────────────┘
                  │
┌─────────────────▼───────────────────┐
│      IPC Communication Layer       │
│  - window.electron, preload.js     │
└─────────────────┬───────────────────┘
                  │
┌─────────────────▼───────────────────┐
│     Main Process (Electron)        │
│  - Database operations, IPC handlers│
└─────────────────┬───────────────────┘
                  │
┌─────────────────▼───────────────────┐
│      Data Layer (NeDB)             │
│  - File-based database collections │
└─────────────────────────────────────┘
```

### Veri Akışı

1. **React Component** → kullanıcı etkileşimi
2. **window.electron** → IPC çağrısı
3. **Preload Script** → güvenli köprü
4. **Main Process** → iş mantığı
5. **NeDB** → veri operasyonları
6. **Response** → sonucu geri döndürme

## Dosya Yapısı

```
araba-bakim/
├── public/
│   ├── electron.js          # Main process
│   ├── preload.js          # IPC köprüsü
│   └── index.html          # HTML şablonu
├── src/
│   ├── App.js              # Ana React uygulaması
│   ├── index.js            # Entry point
│   ├── components/         # Paylaşılan bileşenler
│   ├── context/           # React Context (AuthContext)
│   ├── pages/             # Uygulama sayfaları
│   └── styles/            # CSS dosyaları
├── database/              # NeDB veritabanı dosyaları
├── build/                 # Webpack build output
└── dist/                  # Electron builder output
```

## Geliştirme Ortamı

### Kurulum Gereksinimleri
- **Node.js**: v14+ (önerilir v18+)
- **npm**: v6+ veya yarn

### Scriptler
```json
{
  "start": "concurrently \"npm run react-start\" \"npm run electron-start\"",
  "react-start": "cross-env BROWSER=none webpack serve --mode development --port 3001",
  "electron-start": "wait-on http://localhost:3001 && electron .",
  "build": "webpack --mode production && electron-builder",
  "dev": "webpack serve --mode development"
}
```

### Port Yapılandırması
- **Webpack Dev Server**: 3001
- **Electron**: Main process'te web server'a bağlanır

## Güvenlik Yapılandırması

### Content Security Policy (CSP)
```javascript
'Content-Security-Policy': [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com",
  "font-src 'self' https://cdnjs.cloudflare.com",
  "connect-src 'self' ws:"
]
```

### Electron Güvenlik
- **nodeIntegration**: Geliştirme için true (üretimde false önerilir)
- **contextIsolation**: Güvenlik için önerilir
- **preload**: Güvenli API exposure için kullanılır

## Veritabanı Tasarımı

### NeDB Özellikleri
- **Dosya tabanlı**: Her koleksiyon ayrı .db dosyası
- **JSON format**: MongoDB benzeri sorgu yapısı
- **İndekssiz**: Küçük veri setleri için uygun
- **Senkron/Asenkron**: Promise ve callback desteği

### Veri İlişkileri
```javascript
// Örnek: Araç -> Müşteri ilişkisi
{
  "_id": "arac123",
  "musteri_id": "musteri456",  // Foreign key
  "plaka": "34ABC123",
  // diğer alanlar...
}
```

## Performans Optimizasyonları

### Webpack Optimizasyonları
- **Code splitting**: Sayfa bazlı chunk'lar
- **Hot reload**: Geliştirme hızı
- **Minification**: Üretim build optimizasyonu

### React Optimizasyonları
- **Context API**: Global state yönetimi
- **Conditional rendering**: Gereksiz render'ları önleme
- **Event delegation**: Performans iyileştirmeleri

## Bilinen Teknik Kısıtlar

### NeDB Sınırlamaları
- **Büyük veri setleri**: 1M+ kayıt için uygun değil
- **Concurrent access**: Çoklu kullanıcı desteği sınırlı
- **Backup**: Manuel yedekleme gerekli

### Electron Sınırlamaları
- **Memory usage**: React + Electron = yüksek RAM kullanımı
- **Package size**: ~150MB+ uygulama boyutu
- **Update mechanism**: Otomatik güncelleme gerekli

## Test Stratejisi

### Mevcut Test Durumu
- **Unit tests**: Henüz implementasyond yok
- **Integration tests**: Manuel test
- **E2E tests**: Kullanıcı testi

### Önerilen Test Yaklaşımı
- **Jest**: Unit testler için
- **React Testing Library**: Component testleri
- **Spectron**: Electron E2E testleri

## Deployment

### Geliştirme Ortamı
```bash
npm run start  # React + Electron development
```

### Üretim Build
```bash
npm run build  # Webpack build + Electron packaging
```

### Platform Desteği
- **Windows**: NSIS installer
- **macOS**: DMG package (yapılandırma gerekli)
- **Linux**: AppImage/DEB (yapılandırma gerekli)

## Gelecek Teknik İyileştirmeler

### Kısa Vadeli
- TypeScript entegrasyonu
- ESLint/Prettier konfigürasyonu
- Unit test implementasyonu

### Orta Vadeli
- Context Isolation implementasyonu
- Secure IPC patterns
- SQLite geçişi (büyük veri setleri için)

### Uzun Vadeli
- Web versiyon (PWA)
- Real-time senkronizasyon
- Microservice architecture