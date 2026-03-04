const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const Datastore = require('nedb');
const fs = require('fs');

// Development vs Production kontrolü
const isDev = process.env.NODE_ENV === 'development' || process.defaultApp || /[\\/]electron-prebuilt[\\/]/.test(process.execPath) || /[\\/]electron[\\/]/.test(process.execPath);

// Database klasörü yolunu oluştur - Production'da kullanıcı AppData klasörüne taşı
const dbPath = isDev
  ? path.join(__dirname, '..', 'database')
  : path.join(app.getPath('userData'), 'database');

// Database klasörü yoksa oluştur
if (!fs.existsSync(dbPath)) {
  fs.mkdirSync(dbPath, { recursive: true });
}

// NeDB veritabanları (artık proje dizini içinde database klasöründe)
const db = {
  kullanicilar: new Datastore({ filename: path.join(dbPath, 'kullanicilar.db'), autoload: true }),
  musteriler: new Datastore({ filename: path.join(dbPath, 'musteriler.db'), autoload: true }),
  araclar: new Datastore({ filename: path.join(dbPath, 'araclar.db'), autoload: true }),
  bakim: new Datastore({ filename: path.join(dbPath, 'bakim.db'), autoload: true }), 
  bakimDetay: new Datastore({ filename: path.join(dbPath, 'bakim_detay.db'), autoload: true }),
  faturalar: new Datastore({ filename: path.join(dbPath, 'faturalar.db'), autoload: true }),
  stok: new Datastore({ filename: path.join(dbPath, 'stok.db'), autoload: true }),
  hatirlatmalar: new Datastore({ filename: path.join(dbPath, 'hatirlatmalar.db'), autoload: true }),
};

// Geliştirme ortamında otomatik yeniden yükleme
if (isDev) {
  try {
    require('electron-reload')(__dirname, {
      electron: path.join(__dirname, '..', 'node_modules', '.bin', 'electron'),
      hardResetMethod: 'exit'
    });
  } catch (error) {
    console.log('electron-reload modülü yüklenemedi (production build için normal)');
  }
}

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(__dirname, 'icon.png'), // Uygulama ikonu
    title: 'Araba Bakım Takip', // Uygulama başlığı
    titleBarStyle: 'default', // Native title bar göster
    frame: true, // Window frame'i göster
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: true,
      preload: path.join(__dirname, 'preload.js')
    },
    autoHideMenuBar: true  // Menü çubuğunu gizle
  });

  // CSP'yi tamamen devre dışı bırak
  mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    const headers = {...details.responseHeaders};
    delete headers['Content-Security-Policy'];
    delete headers['content-security-policy'];
    callback({
      responseHeaders: headers
    });
  });

  // Üretim veya geliştirme ortamına göre URL yükleme
  const startUrl = isDev
    ? 'http://localhost:3001'
    : `file://${path.join(__dirname, '../build/index.html')}`;

  console.log('Loading URL:', startUrl);
  console.log('isDev:', isDev);
  console.log('__dirname:', __dirname);

  mainWindow.loadURL(startUrl);

  // DevTools sadece development modunda aç
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => (mainWindow = null));
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  // Her platformda tüm pencereler kapandığında uygulamayı kapat
  app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// IPC Haberleşme - Veritabanı İşlemleri

// Araç Sorgulama
ipcMain.handle('arac-sorgula', async (event, plaka) => {
  try {
    const arac = await new Promise((resolve, reject) => {
      db.araclar.findOne({ plaka: plaka.toUpperCase() }, (err, doc) => {
        if (err) reject(err);
        resolve(doc);
      });
    });

    if (!arac) {
      return { success: false, message: 'Araç sistemde bulunamadı', arac: null };
    }

    // Araç sahibi bilgileri
    const musteri = await new Promise((resolve, reject) => {
      db.musteriler.findOne({ _id: arac.musteri_id }, (err, doc) => {
        if (err) reject(err);
        resolve(doc);
      });
    });

    // Bakım geçmişi
    const bakimGecmisi = await new Promise((resolve, reject) => {
      db.bakim.find({ arac_id: arac._id }).sort({ tarih: -1 }).exec((err, docs) => {
        if (err) reject(err);
        resolve(docs);
      });
    });

    return {
      success: true,
      arac,
      musteri,
      bakimGecmisi
    };
  } catch (error) {
    console.error('Araç sorgulama hatası:', error);
    return { success: false, message: 'Sorgulama sırasında bir hata oluştu', error: error.message };
  }
});

// Gelişmiş Araç Arama (Plaka veya Müşteri Adı)
ipcMain.handle('arac-gelismis-arama', async (event, { searchTerm, searchType }) => {
  try {
    let araclar = [];
    
    if (searchType === 'plaka') {
      // Plaka ile arama - LIKE sorgusu
      araclar = await new Promise((resolve, reject) => {
        const regex = new RegExp(searchTerm.toUpperCase(), 'i');
        db.araclar.find({ plaka: regex }, (err, docs) => {
          if (err) reject(err);
          resolve(docs);
        });
      });
    } else if (searchType === 'musteri') {
      // Önce müşteri adından müşteri ID'lerini bul
      const musteriler = await new Promise((resolve, reject) => {
        const regex = new RegExp(searchTerm, 'i');
        db.musteriler.find({ ad_soyad: regex }, (err, docs) => {
          if (err) reject(err);
          resolve(docs);
        });
      });
      
      if (musteriler.length > 0) {
        const musteriIds = musteriler.map(m => m._id);
        // Bu müşterilerin araçlarını bul
        araclar = await new Promise((resolve, reject) => {
          db.araclar.find({ musteri_id: { $in: musteriIds } }, (err, docs) => {
            if (err) reject(err);
            resolve(docs);
          });
        });
      }
    } else {
      // Her ikisinde de ara
      const [plakaAraclar, musteriAraclar] = await Promise.all([
        // Plaka araması
        new Promise((resolve, reject) => {
          const regex = new RegExp(searchTerm.toUpperCase(), 'i');
          db.araclar.find({ plaka: regex }, (err, docs) => {
            if (err) reject(err);
            resolve(docs);
          });
        }),
        // Müşteri adı araması
        new Promise(async (resolve, reject) => {
          try {
            const regex = new RegExp(searchTerm, 'i');
            const musteriler = await new Promise((resolve, reject) => {
              db.musteriler.find({ ad_soyad: regex }, (err, docs) => {
                if (err) reject(err);
                resolve(docs);
              });
            });
            
            if (musteriler.length > 0) {
              const musteriIds = musteriler.map(m => m._id);
              db.araclar.find({ musteri_id: { $in: musteriIds } }, (err, docs) => {
                if (err) reject(err);
                resolve(docs);
              });
            } else {
              resolve([]);
            }
          } catch (error) {
            reject(error);
          }
        })
      ]);
      
      // Benzersiz araçları birleştir
      const tumAraclar = [...plakaAraclar, ...musteriAraclar];
      araclar = tumAraclar.filter((arac, index, self) =>
        index === self.findIndex(a => a._id === arac._id)
      );
    }

    if (araclar.length === 0) {
      return { success: false, message: 'Arama kriterlerine uygun araç bulunamadı', araclar: [] };
    }

    // Her araç için müşteri bilgisini ekle
    const sonuclar = await Promise.all(araclar.map(async (arac) => {
      const musteri = await new Promise((resolve, reject) => {
        db.musteriler.findOne({ _id: arac.musteri_id }, (err, doc) => {
          if (err) reject(err);
          resolve(doc);
        });
      });

      // Son bakım bilgisini al
      const sonBakim = await new Promise((resolve, reject) => {
        db.bakim.findOne({ arac_id: arac._id }, { sort: { tarih: -1 } }, (err, doc) => {
          if (err) reject(err);
          resolve(doc);
        });
      });

      return {
        arac,
        musteri,
        sonBakim
      };
    }));

    return {
      success: true,
      araclar: sonuclar,
      message: `${sonuclar.length} araç bulundu`
    };
  } catch (error) {
    console.error('Gelişmiş araç arama hatası:', error);
    return { success: false, message: 'Arama sırasında bir hata oluştu', error: error.message };
  }
});

// Araç Kaydetme
ipcMain.handle('arac-kaydet', async (event, data) => {
  try {
    // Plaka benzersizlik kontrolü
    const existingArac = await new Promise((resolve, reject) => {
      db.araclar.findOne({ 
        plaka: data.arac.plaka.toUpperCase(),
        _id: { $ne: data.arac._id } // Kendi ID'si hariç kontrol et
      }, (err, doc) => {
        if (err) reject(err);
        resolve(doc);
      });
    });

    if (existingArac) {
      return { 
        success: false, 
        message: 'Bu plaka numarası başka bir araç için zaten kayıtlı',
        error: 'DUPLICATE_PLATE'
      };
    }

    // Müşteri kaydı (yeni veya mevcut)
    let musteri_id = data.musteri._id;
    
    if (!musteri_id) {
      // Yeni müşteri oluştur
      const yeniMusteri = await new Promise((resolve, reject) => {
        db.musteriler.insert({
          ad_soyad: data.musteri.ad_soyad,
          telefon: data.musteri.telefon,
          email: data.musteri.email || '',
          adres: data.musteri.adres || '',
          olusturma_tarihi: new Date()
        }, (err, newDoc) => {
          if (err) reject(err);
          resolve(newDoc);
        });
      });
      
      musteri_id = yeniMusteri._id;
    }
    
    // Araç kaydı (yeni veya güncelleme)
    if (data.arac._id) {
      // Mevcut aracı güncelle
      await new Promise((resolve, reject) => {
        db.araclar.update(
          { _id: data.arac._id },
          { 
            $set: {
              musteri_id,
              plaka: data.arac.plaka.toUpperCase(),
              marka: data.arac.marka,
              model: data.arac.model,
              yil: data.arac.yil,
              sasi_no: data.arac.sasi_no || '',
              motor_no: data.arac.motor_no || ''
            } 
          },
          {},
          (err, numReplaced) => {
            if (err) reject(err);
            resolve(numReplaced);
          }
        );
      });
      
      return { success: true, message: 'Araç bilgileri güncellendi', arac_id: data.arac._id };
    } else {
      // Yeni araç oluştur
      const yeniArac = await new Promise((resolve, reject) => {
        db.araclar.insert({
          musteri_id,
          plaka: data.arac.plaka.toUpperCase(),
          marka: data.arac.marka,
          model: data.arac.model,
          yil: data.arac.yil,
          sasi_no: data.arac.sasi_no || '',
          motor_no: data.arac.motor_no || '',
          olusturma_tarihi: new Date()
        }, (err, newDoc) => {
          if (err) reject(err);
          resolve(newDoc);
        });
      });
      
      return { success: true, message: 'Yeni araç kaydedildi', arac_id: yeniArac._id };
    }
  } catch (error) {
    console.error('Araç kaydetme hatası:', error);
    return { success: false, message: 'Kayıt sırasında bir hata oluştu', error: error.message };
  }
});

// Bakım Kaydı Oluşturma
ipcMain.handle('bakim-kaydet', async (event, data) => {
  try {
    // Bakım ana kaydı için temel veriler
    const bakimAnaData = {
      arac_id: data.arac_id,
      kullanici_id: data.kullanici_id,
      musteri_id: data.musteri_id, // Müşteri ID'sinin doğru şekilde alındığından emin ol
      tarih: new Date(data.tarih),
      km: data.km,
      yapilan_islemler: data.yapilan_islemler,
      sonraki_bakim_tarihi: data.sonraki_bakim_tarihi ? new Date(data.sonraki_bakim_tarihi) : null,
      sonraki_bakim_km: data.sonraki_bakim_km || null,
      notlar: data.notlar || '',
      toplam_tutar: data.toplam_tutar || 0,
      olusturma_tarihi: new Date()
    };

    const bakim = await new Promise((resolve, reject) => {
      db.bakim.insert(bakimAnaData, (err, newDoc) => {
        if (err) reject(err);
        resolve(newDoc);
      });
    });
    
    // Bakım detayları (kullanılan parçalar)
    if (data.parcalar && data.parcalar.length > 0) {
      for (const parca of data.parcalar) {
        await new Promise((resolve, reject) => {
          db.bakimDetay.insert({
            bakim_id: bakim._id,
            parca_id: parca.parca_id, // Stoktaki parçanın ID'si
            miktar: parca.miktar,
            birim_fiyat: parca.birim_fiyat,
            toplam_fiyat: parca.miktar * parca.birim_fiyat
          }, (err) => {
            if (err) reject(err);
            resolve();
          });
        });
        
        // Stoktan düşme
        await new Promise((resolve, reject) => {
          db.stok.update(
            { _id: parca.parca_id },
            { $inc: { miktar: -parca.miktar } },
            {},
            (err) => {
              if (err) reject(err);
              resolve();
            }
          );
        });
      }
    }

    // Ek hizmetler (işçilik vb.)
    if (data.ek_hizmetler && data.ek_hizmetler.length > 0) {
      for (const hizmet of data.ek_hizmetler) {
        await new Promise((resolve, reject) => {
          db.bakimDetay.insert({
            bakim_id: bakim._id,
            aciklama: hizmet.aciklama, // Parça ID yerine açıklama
            birim_fiyat: hizmet.tutar, // Tek kalem olarak tutar
            miktar: 1, // Miktar 1 olarak kabul edilebilir
            toplam_fiyat: hizmet.tutar,
            tip: 'hizmet' // Parçadan ayırmak için tip bilgisi
          }, (err) => {
            if (err) reject(err);
            resolve();
          });
        });
      }
    }
    
    // Fatura oluşturma (opsiyonel, eğer toplam_tutar > 0 ise ve fatura isteniyorsa)
    if (data.toplam_tutar > 0 && data.faturaIsteniyor) {
      const fatura = await new Promise((resolve, reject) => {
        db.faturalar.insert({
          bakim_id: bakim._id,
          musteri_id: data.musteri_id,
          tarih: new Date(data.tarih),
          toplam_tutar: data.toplam_tutar,
          odeme_durumu: 'Ödenmedi', // Varsayılan
          olusturma_tarihi: new Date()
        }, (err, newDoc) => {
          if (err) reject(err);
          resolve(newDoc);
        });
      });
      
      return { 
        success: true, 
        message: 'Bakım kaydı ve fatura başarıyla oluşturuldu', 
        bakim_id: bakim._id,
        fatura_id: fatura._id
      };
    }
    
    return { success: true, message: 'Bakım kaydı başarıyla oluşturuldu', bakim_id: bakim._id };
  } catch (error) {
    console.error('Bakım kaydetme hatası:', error);
    return { success: false, message: 'Bakım kaydı sırasında bir hata oluştu', error: error.message };
  }
});

// Araç Listesi Getirme
ipcMain.handle('arac-listele', async () => {
  try {
    const araclar = await new Promise((resolve, reject) => {
      db.araclar.find({}).sort({ plaka: 1 }).exec((err, docs) => {
        if (err) {
          console.error('Araç listesi getirme hatası (db):', err);
          reject(err);
          return;
        }
        resolve(docs);
      });
    });
    return { success: true, araclar };
  } catch (error) {
    console.error('Araç listesi getirme hatası (catch):', error);
    return { success: false, message: 'Araç listesi alınırken bir hata oluştu.', error: error.message };
  }
});

// Müşteri bilgilerini getirme
ipcMain.handle('musteriGetir', async (event, musteriId) => {
  try {
    const musteri = await new Promise((resolve, reject) => {
      db.musteriler.findOne({ _id: musteriId }, (err, doc) => {
        if (err) reject(err);
        resolve(doc);
      });
    });

    if (!musteri) {
      return { success: false, message: 'Müşteri bulunamadı' };
    }

    return { success: true, musteri };
  } catch (error) {
    console.error('Müşteri getirme hatası:', error);
    return { success: false, message: 'Müşteri bilgisi alınırken bir hata oluştu', error: error.message };
  }
});

// Kullanıcı girişi
ipcMain.handle('kullanici-giris', async (event, data) => {
  const callId = Math.random().toString(36).substring(7); // Benzersiz çağrı ID'si
  console.log(`[${callId}] IPC kullanici-giris çağrıldı. Ham veri:`, JSON.stringify(data));

  // Veri ve özelliklerin varlığını kontrol et
  if (!data || typeof data.kullanici_adi === 'undefined') {
    console.log(`[${callId}] IPC kullanici-giris: Alınan veride kullanici_adi tanımsız. İşlem durduruluyor.`);
    // Kullanıcı arayüzünde bir hata göstermek için Login.js'deki setError'a uygun bir mesaj döndür
    return { success: false, message: 'Kullanıcı adı sağlanmadı.' };
  }

  const { kullanici_adi, sifre } = data; // Doğrulamadan sonra ayrıştır

  console.log(`[${callId}] Giriş denemesi için alınan kullanıcı adı: '${kullanici_adi}', Şifre: '${sifre ? "******" : "YOK"}'`);
  try {
    console.log(`[${callId}] Veritabanı sorgusu başlıyor: findOne({ kullanici_adi: '${kullanici_adi}' })`);
    const kullanici = await new Promise((resolve, reject) => {
      db.kullanicilar.findOne({ kullanici_adi: kullanici_adi }, (err, doc) => {
        if (err) {
          console.error(`[${callId}] NeDB findOne hatası ('${kullanici_adi}' için):`, err);
          reject(err);
          return;
        }
        console.log(`[${callId}] NeDB findOne sonucu ('${kullanici_adi}' için):`, doc ? `Kullanıcı bulundu (_id: ${doc._id})` : "Kullanıcı bulunamadı (doc null)");
        resolve(doc);
      });
    });

    if (!kullanici) {
      console.log(`[${callId}] Veritabanında '${kullanici_adi}' kullanıcısı bulunamadı (kullanici nesnesi null/tanımsız).`);
      return { success: false, message: 'Kullanıcı adı bulunamadı' };
    }

    console.log(`[${callId}] Kullanıcı bulundu: ${kullanici.kullanici_adi}. Şifre kontrol ediliyor.`);
    if (kullanici.sifre !== sifre) {
      console.log(`[${callId}] Şifre yanlış. Kullanıcı: ${kullanici_adi}. DB şifresi: '${kullanici.sifre}', Gelen şifre: '${sifre}'`);
      return { success: false, message: 'Şifre yanlış' };
    }

    console.log(`[${callId}] Kullanıcı ${kullanici_adi} başarıyla doğrulandı.`);
    return {
      success: true,
      user: {
        _id: kullanici._id,
        kullanici_adi: kullanici.kullanici_adi,
        ad_soyad: kullanici.ad_soyad,
        rol: kullanici.rol
      }
    };
  } catch (error) {
    console.error(`[${callId}] IPC kullanici-giris işleyici hatası ('${kullanici_adi}' için):`, error);
    return { success: false, message: 'Giriş sırasında bir hata oluştu', error: error.message };
  }
});

// Kullanıcı ekleme (test için)
ipcMain.handle('kullanici-ekle', async (event, kullaniciData) => {
  try {
    // Kullanıcı adı kontrolü
    const existingUser = await new Promise((resolve, reject) => {
      db.kullanicilar.findOne({ kullanici_adi: kullaniciData.kullanici_adi }, (err, doc) => {
        if (err) reject(err);
        resolve(doc);
      });
    });

    if (existingUser) {
      return { success: false, message: 'Bu kullanıcı adı zaten kullanılmakta' };
    }

    // Yeni kullanıcı oluştur
    const yeniKullanici = await new Promise((resolve, reject) => {
      db.kullanicilar.insert({
        kullanici_adi: kullaniciData.kullanici_adi,
        sifre: kullaniciData.sifre, // Gerçek uygulamada hash'lenmeli
        ad_soyad: kullaniciData.ad_soyad,
        rol: kullaniciData.rol || 'user',
        olusturma_tarihi: new Date()
      }, (err, newDoc) => {
        if (err) reject(err);
        resolve(newDoc);
      });
    });

    return { 
      success: true, 
      message: 'Kullanıcı başarıyla oluşturuldu',
      kullanici_id: yeniKullanici._id
    };
  } catch (error) {
    console.error('Kullanıcı ekleme hatası:', error);
    return { success: false, message: 'Kullanıcı oluşturulurken bir hata oluştu', error: error.message };
  }
});

// Dashboard verilerini getirme
ipcMain.handle('getDashboardData', async () => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Günün başlangıcını al

    // İstatistikleri getir
    const stats = await Promise.all([
      // Toplam araç sayısı
      new Promise((resolve, reject) => {
        db.araclar.count({}, (err, count) => {
          if (err) reject(err);
          resolve(count);
        });
      }),
      // Toplam müşteri sayısı
      new Promise((resolve, reject) => {
        db.musteriler.count({}, (err, count) => {
          if (err) reject(err);
          resolve(count);
        });
      }),
      // Bekleyen bakımlar
      new Promise((resolve, reject) => {
        db.bakim.count({ durum: 'Bekliyor' }, (err, count) => {
          if (err) reject(err);
          resolve(count);
        });
      }),
      // Kritik stoklar (miktar <= 10 olan)
      new Promise((resolve, reject) => {
        db.stok.count({ miktar: { $lte: 10 } }, (err, count) => {
          if (err) reject(err);
          resolve(count);
        });
      })
    ]);

    // Son işlemleri getir (son 5 araç kaydı ve bakım)
    const sonAracKayitlari = await new Promise((resolve, reject) => {
      db.araclar.find({})
        .sort({ olusturma_tarihi: -1 })
        .limit(5)
        .exec(async (err, araclar) => {
          if (err) reject(err);
          
          // Her araç için müşteri bilgisini al
          const islemler = await Promise.all(
            araclar.map(async (arac) => {
              const musteri = await new Promise((resolve, reject) => {
                db.musteriler.findOne({ _id: arac.musteri_id }, (err, doc) => {
                  if (err) reject(err);
                  resolve(doc);
                });
              });

              return {
                id: arac._id,
                plaka: arac.plaka,
                islemTuru: 'Araç Kaydı',
                musteri: musteri ? musteri.ad_soyad : 'Bilinmiyor',
                tarih: new Date(arac.olusturma_tarihi).toLocaleDateString('tr-TR'),
                durum: 'Tamamlandı'
              };
            })
          );
          resolve(islemler);
        });
    });

    const sonBakimlar = await new Promise((resolve, reject) => {
      db.bakim.find({})
        .sort({ olusturma_tarihi: -1 })
        .limit(5)
        .exec(async (err, bakimlar) => {
          if (err) reject(err);

          // Her bakım için araç ve müşteri bilgisini al
          const islemler = await Promise.all(
            bakimlar.map(async (bakim) => {
              const arac = await new Promise((resolve, reject) => {
                db.araclar.findOne({ _id: bakim.arac_id }, (err, doc) => {
                  if (err) reject(err);
                  resolve(doc);
                });
              });

              const musteri = arac ? await new Promise((resolve, reject) => {
                db.musteriler.findOne({ _id: arac.musteri_id }, (err, doc) => {
                  if (err) reject(err);
                  resolve(doc);
                });
              }) : null;

              return {
                id: bakim._id,
                plaka: arac ? arac.plaka : 'Bilinmiyor',
                islemTuru: 'Bakım',
                musteri: musteri ? musteri.ad_soyad : 'Bilinmiyor',
                tarih: new Date(bakim.olusturma_tarihi).toLocaleDateString('tr-TR'),
                durum: bakim.durum || 'Tamamlandı'
              };
            })
          );
          resolve(islemler);
        });
    });

    // Tüm işlemleri birleştir, tarihe göre sırala ve son 5'ini al
    const tumIslemler = [...sonAracKayitlari, ...sonBakimlar]
      .sort((a, b) => new Date(b.tarih) - new Date(a.tarih))
      .slice(0, 5);

    // Yaklaşan Bakım Hatırlatmalarını Getir (sonraki_bakim_tarihi bugünden büyük olanlar)
    const yaklasanBakimlarRaw = await new Promise((resolve, reject) => {
      db.bakim.find({ sonraki_bakim_tarihi: { $gte: today } })
        .sort({ sonraki_bakim_tarihi: 1 })
        .limit(5) // İlk 5 yaklaşan bakımı al
        .exec((err, bakimlar) => {
          if (err) reject(err);
          resolve(bakimlar);
        });
    });

    const yaklasanBakimHatirlatmalari = await Promise.all(
      yaklasanBakimlarRaw.map(async (bakim) => {
        const arac = await new Promise((resolve, reject) => {
          db.araclar.findOne({ _id: bakim.arac_id }, (err, doc) => {
            if (err) reject(err);
            resolve(doc);
          });
        });
        const kalanGun = Math.ceil((new Date(bakim.sonraki_bakim_tarihi) - today) / (1000 * 60 * 60 * 24));
        return {
          id: bakim._id,
          plaka: arac ? arac.plaka : 'Bilinmiyor',
          sonraki_bakim_tarihi: new Date(bakim.sonraki_bakim_tarihi).toLocaleDateString('tr-TR'),
          kalan_gun: kalanGun,
          mesaj: `${arac ? arac.plaka : 'Bilinmeyen araç'} plakalı aracın ${kalanGun > 0 ? `${kalanGun} gün sonra` : 'bugün'} bakımı var.`
        };
      })
    );

    return {
      success: true,
      stats: {
        aracSayisi: stats[0],
        musteriSayisi: stats[1],
        bekleyenBakimlar: stats[2],
        kritikStoklar: stats[3]
      },
      sonIslemler: tumIslemler,
      yaklasanBakimlar: yaklasanBakimHatirlatmalari // Yeni eklenen veri
    };
  } catch (error) {
    console.error('Dashboard veri getirme hatası:', error);
    return { 
      success: false, 
      message: 'Dashboard verileri alınırken bir hata oluştu',
      error: error.message 
    };
  }
});

// Müşteri listesi ve araçlarını getirme
ipcMain.handle('musteri-listele', async () => {
  try {
    const musteriler = await new Promise((resolve, reject) => {
      db.musteriler.find({}).sort({ ad_soyad: 1 }).exec(async (err, docs) => {
        if (err) reject(err);
        resolve(docs);
      });
    });

    // Her müşteri için araçları getir
    const musteriListesi = await Promise.all(musteriler.map(async (musteri) => {
      const araclar = await new Promise((resolve, reject) => {
        db.araclar.find({ musteri_id: musteri._id }).exec((err, docs) => {
          if (err) reject(err);
          resolve(docs);
        });
      });

      return {
        ...musteri,
        araclar: araclar
      };
    }));

    return {
      success: true,
      musteriler: musteriListesi
    };
  } catch (error) {
    console.error('Müşteri listesi getirme hatası:', error);
    return { 
      success: false, 
      message: 'Müşteri listesi alınırken bir hata oluştu', 
      error: error.message 
    };
  }
});

// Stok Listeleme
ipcMain.handle('stok-listele', async () => {
  try {
    const stok = await new Promise((resolve, reject) => {
      db.stok.find({}).sort({ ad: 1 }).exec((err, docs) => {
        if (err) {
          console.error('Stok listeleme hatası (db):', err);
          reject(err);
          return;
        }
        resolve(docs);
      });
    });
    return { success: true, stok };
  } catch (error) {
    console.error('Stok listeleme hatası (catch):', error);
    return { success: false, message: 'Stok listesi alınırken bir hata oluştu.', error: error.message };
  }
});

// Stok Ekleme
ipcMain.handle('stok-ekle', async (event, data) => {
  try {
    // Opsiyonel: Parça kodu benzersizlik kontrolü
    if (data.kod) {
      const existingItem = await new Promise((resolve, reject) => {
        db.stok.findOne({ kod: data.kod }, (err, doc) => {
          if (err) reject(err);
          resolve(doc);
        });
      });
      if (existingItem) {
        return { success: false, message: `Bu parça kodu (${data.kod}) zaten kullanımda.` };
      }
    }

    const newItem = {
      ad: data.ad,
      kod: data.kod || '', // Parça kodu opsiyonel olabilir
      miktar: parseInt(data.miktar, 10) || 0,
      alis_fiyati: parseFloat(data.alis_fiyati) || 0,
      satis_fiyati: parseFloat(data.satis_fiyati) || 0,
      eklenme_tarihi: new Date()
    };

    const doc = await new Promise((resolve, reject) => {
      db.stok.insert(newItem, (err, newDoc) => {
        if (err) reject(err);
        resolve(newDoc);
      });
    });
    return { success: true, message: 'Stok öğesi başarıyla eklendi.', item: doc };
  } catch (error) {
    console.error('Stok ekleme hatası:', error);
    return { success: false, message: 'Stok öğesi eklenirken bir hata oluştu.', error: error.message };
  }
});

// Stok Güncelleme
ipcMain.handle('stok-guncelle', async (event, data) => {
  try {
    const { _id, ...updateData } = data;
    if (!_id) {
      return { success: false, message: 'Güncellenecek stok öğesi için ID belirtilmedi.' };
    }

    // Opsiyonel: Parça kodu benzersizlik kontrolü (kendisi hariç)
    if (updateData.kod) {
      const existingItem = await new Promise((resolve, reject) => {
        db.stok.findOne({ kod: updateData.kod, _id: { $ne: _id } }, (err, doc) => {
          if (err) reject(err);
          resolve(doc);
        });
      });
      if (existingItem) {
        return { success: false, message: `Bu parça kodu (${updateData.kod}) zaten başka bir öğeye ait.` };
      }
    }
    
    // Miktar ve fiyatları sayısal değere dönüştür
    if (updateData.miktar !== undefined) updateData.miktar = parseInt(updateData.miktar, 10);
    if (updateData.alis_fiyati !== undefined) updateData.alis_fiyati = parseFloat(updateData.alis_fiyati);
    if (updateData.satis_fiyati !== undefined) updateData.satis_fiyati = parseFloat(updateData.satis_fiyati);


    await new Promise((resolve, reject) => {
      db.stok.update({ _id: _id }, { $set: updateData }, {}, (err, numReplaced) => {
        if (err) reject(err);
        if (numReplaced === 0) reject(new Error('Stok öğesi bulunamadı veya güncellenemedi.'));
        resolve(numReplaced);
      });
    });
    return { success: true, message: 'Stok öğesi başarıyla güncellendi.' };
  } catch (error) {
    console.error('Stok güncelleme hatası:', error);
    return { success: false, message: 'Stok öğesi güncellenirken bir hata oluştu.', error: error.message };
  }
});

// Stok Silme
ipcMain.handle('stok-sil', async (event, itemId) => {
  try {
    if (!itemId) {
      return { success: false, message: 'Silinecek stok öğesi için ID belirtilmedi.' };
    }
    await new Promise((resolve, reject) => {
      db.stok.remove({ _id: itemId }, {}, (err, numRemoved) => {
        if (err) reject(err);
        if (numRemoved === 0) reject(new Error('Stok öğesi bulunamadı veya silinemedi.'));
        resolve(numRemoved);
      });
    });
    return { success: true, message: 'Stok öğesi başarıyla silindi.' };
  } catch (error) {
    console.error('Stok silme hatası:', error);
    return { success: false, message: 'Stok öğesi silinirken bir hata oluştu.', error: error.message };
  }
});

// Araç Bakım Geçmişi Getirme
ipcMain.handle('arac-bakim-gecmisi', async (event, aracId) => {
  try {
    if (!aracId) {
      return { success: false, message: 'Araç ID belirtilmedi.' };
    }

    const bakimKayitlari = await new Promise((resolve, reject) => {
      db.bakim.find({ arac_id: aracId }).sort({ tarih: -1 }).exec((err, bakimlar) => {
        if (err) {
          console.error('Bakım kayıtları getirme hatası (db.bakim):', err);
          reject(err);
          return;
        }
        resolve(bakimlar);
      });
    });

    if (!bakimKayitlari || bakimKayitlari.length === 0) {
      return { success: true, bakimGecmisi: [], arac: null, musteri: null };
    }

    // Araç bilgisini al
    const arac = await new Promise((resolve, reject) => {
      db.araclar.findOne({ _id: aracId }, (err, doc) => {
        if (err) reject(err);
        resolve(doc);
      });
    });

    // Müşteri bilgisini al (araç üzerinden)
    let musteri = null;
    if (arac && arac.musteri_id) {
      musteri = await new Promise((resolve, reject) => {
        db.musteriler.findOne({ _id: arac.musteri_id }, (err, doc) => {
          if (err) reject(err);
          resolve(doc);
        });
      });
    }

    const bakimGecmisiDetayli = await Promise.all(
      bakimKayitlari.map(async (bakim) => {
        const detaylar = await new Promise((resolve, reject) => {
          db.bakimDetay.find({ bakim_id: bakim._id }).exec((err, detaylar) => {
            if (err) {
              console.error('Bakım detayları getirme hatası (db.bakimDetay):', err);
              reject(err);
              return;
            }
            resolve(detaylar);
          });
        });

        // Parça detayları için stoktan parça adlarını çek
        const parcaDetaylari = await Promise.all(
          detaylar.filter(d => d.parca_id).map(async (detay) => {
            const parcaStok = await new Promise((resolve, reject) => {
              db.stok.findOne({ _id: detay.parca_id }, (err, stokDoc) => {
                if (err) reject(err);
                resolve(stokDoc);
              });
            });
            return {
              ...detay,
              parca_adi: parcaStok ? parcaStok.ad : 'Bilinmeyen Parça',
              parca_kodu: parcaStok ? parcaStok.kod : '-'
            };
          })
        );
        
        // Hizmet detaylarını olduğu gibi al
        const hizmetDetaylari = detaylar.filter(d => d.tip === 'hizmet');

        return {
          ...bakim,
          detaylar: [...parcaDetaylari, ...hizmetDetaylari],
        };
      })
    );

    return { success: true, bakimGecmisi: bakimGecmisiDetayli, arac, musteri };
  } catch (error) {
    console.error('Araç bakım geçmişi getirme hatası (catch):', error);
    return { success: false, message: 'Araç bakım geçmişi alınırken bir hata oluştu.', error: error.message };
  }
});

// Fatura İşlemleri

ipcMain.handle('faturaOlustur', async (event, faturaData) => {
  try {
    const { arac_id, musteri_id, bakim_id, parcalar, iscilik_ucreti, genel_toplam, tarih, odeme_durumu } = faturaData;

    // Fatura numarasını oluştur (örneğin: YYYYMMDD-HHMMSS)
    const now = new Date();
    const fatura_no = `INV-${now.getFullYear()}${('0' + (now.getMonth() + 1)).slice(-2)}${('0' + now.getDate()).slice(-2)}-${('0' + now.getHours()).slice(-2)}${('0' + now.getMinutes()).slice(-2)}${('0' + now.getSeconds()).slice(-2)}`;

    const yeniFatura = {
      fatura_no,
      arac_id,
      musteri_id,
      bakim_id,
      parcalar, // JSON string olarak saklanacak
      iscilik_ucreti,
      toplam_tutar: genel_toplam,
      tarih: tarih || new Date().toISOString().split('T')[0],
      odeme_durumu: odeme_durumu || 'Ödenmedi', // Varsayılan olarak ödenmedi
      olusturma_tarihi: new Date()
    };

    const doc = await new Promise((resolve, reject) => {
      db.faturalar.insert(yeniFatura, (err, newDoc) => {
        if (err) {
          reject(err);
        } else {
          resolve(newDoc);
        }
      });
    });
    return { success: true, fatura: doc, message: 'Fatura başarıyla oluşturuldu.' };
  } catch (error) {
    console.error('Fatura oluşturma hatası:', error);
    return { success: false, message: 'Fatura oluşturulurken bir hata oluştu.', error: error.message };
  }
});

ipcMain.handle('faturaListele', async (event, filtre) => {
  try {
    const faturalar = await new Promise((resolve, reject) => {
      db.faturalar.find({}).sort({ olusturma_tarihi: -1 }).exec((err, docs) => {
        if (err) {
          reject(err);
        } else {
          resolve(docs);
        }
      });
    });

    const faturalarDetayli = await Promise.all(faturalar.map(async (fatura) => {
      const arac = await new Promise((resolve, reject) => {
        db.araclar.findOne({ _id: fatura.arac_id }, (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        });
      });
      const musteri = await new Promise((resolve, reject) => {
        db.musteriler.findOne({ _id: fatura.musteri_id }, (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        });
      });
      return {
        ...fatura,
        plaka: arac ? arac.plaka : 'Bilinmiyor',
        musteri_adi: musteri ? musteri.ad_soyad : 'Bilinmiyor' // ad_soyad olarak düzeltildi
      };
    }));

    if (filtre && filtre.odeme_durumu && filtre.odeme_durumu !== 'Tümü') {
      return { success: true, faturalar: faturalarDetayli.filter(f => f.odeme_durumu === filtre.odeme_durumu) };
    }

    return { success: true, faturalar: faturalarDetayli };
  } catch (error) {
    console.error('Faturaları listeleme hatası:', error);
    return { success: false, message: 'Faturalar listelenirken bir hata oluştu.', error: error.message };
  }
});

ipcMain.handle('faturaGuncelle', async (event, faturaId, odemeDurumu) => {
  try {
    const numAffected = await new Promise((resolve, reject) => {
      db.faturalar.update({ _id: faturaId }, { $set: { odeme_durumu: odemeDurumu } }, {}, (err, numReplaced) => {
        if (err) {
          reject(err);
        } else {
          resolve(numReplaced);
        }
      });
    });

    if (numAffected > 0) {
      // Güncellenen faturayı geri döndür
      const guncellenenFatura = await new Promise((resolve, reject) => {
        db.faturalar.findOne({ _id: faturaId }, (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        });
      });
       const arac = await new Promise((resolve, reject) => {
        db.araclar.findOne({ _id: guncellenenFatura.arac_id }, (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        });
      });
      const musteri = await new Promise((resolve, reject) => {
        db.musteriler.findOne({ _id: guncellenenFatura.musteri_id }, (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        });
      });
      return { 
        success: true, 
        message: 'Fatura durumu başarıyla güncellendi.',
        fatura: {
            ...guncellenenFatura,
            plaka: arac ? arac.plaka : 'Bilinmiyor',
            musteri_adi: musteri ? musteri.ad_soyad : 'Bilinmiyor' // ad_soyad olarak düzeltildi
        }
      };
    } else {
      return { success: false, message: 'Fatura bulunamadı veya güncelleme yapılamadı.' };
    }
  } catch (error) {
    console.error('Fatura güncelleme hatası:', error);
    return { success: false, message: 'Fatura güncellenirken bir hata oluştu.', error: error.message };
  }
});

// Fatura Silme IPC Handler
ipcMain.handle('fatura-sil', async (event, faturaId) => {
  try {
    if (!faturaId) {
      return { success: false, message: 'Fatura ID belirtilmedi' };
    }

    // Faturayı sil
    await new Promise((resolve, reject) => {
      db.faturalar.remove({ _id: faturaId }, {}, (err, numRemoved) => {
        if (err) reject(err);
        if (numRemoved === 0) reject(new Error('Fatura bulunamadı'));
        resolve(numRemoved);
      });
    });

    return { success: true, message: 'Fatura başarıyla silindi' };
  } catch (error) {
    console.error('Fatura silme hatası:', error);
    return { success: false, message: 'Fatura silinirken bir hata oluştu', error: error.message };
  }
});

// Bakım Silme (Transaction Rollback için)
ipcMain.handle('bakim-sil', async (event, bakimId) => {
  try {
    if (!bakimId) {
      return { success: false, message: 'Bakım ID belirtilmedi' };
    }

    // Bakım detaylarını sil
    await new Promise((resolve, reject) => {
      db.bakimDetay.remove({ bakim_id: bakimId }, { multi: true }, (err, numRemoved) => {
        if (err) reject(err);
        resolve(numRemoved);
      });
    });

    // Ana bakım kaydını sil
    await new Promise((resolve, reject) => {
      db.bakim.remove({ _id: bakimId }, {}, (err, numRemoved) => {
        if (err) reject(err);
        if (numRemoved === 0) reject(new Error('Bakım kaydı bulunamadı'));
        resolve(numRemoved);
      });
    });

    return { success: true, message: 'Bakım kaydı başarıyla silindi' };
  } catch (error) {
    console.error('Bakım silme hatası:', error);
    return { success: false, message: 'Bakım kaydı silinirken bir hata oluştu', error: error.message };
  }
});

// Kullanıcı Yönetimi IPC Handler'ları

// Kullanıcı listesini getirme
ipcMain.handle('kullanici-listele', async () => {
  try {
    const kullanicilar = await new Promise((resolve, reject) => {
      db.kullanicilar.find({}).sort({ kullanici_adi: 1 }).exec((err, docs) => {
        if (err) reject(err);
        resolve(docs);
      });
    });

    // Şifreleri çıkar (güvenlik için)
    const kullanicilarGuvenli = kullanicilar.map(kullanici => ({
      _id: kullanici._id,
      kullanici_adi: kullanici.kullanici_adi,
      ad_soyad: kullanici.ad_soyad,
      rol: kullanici.rol,
      olusturma_tarihi: kullanici.olusturma_tarihi
    }));

    return { success: true, kullanicilar: kullanicilarGuvenli };
  } catch (error) {
    console.error('Kullanıcı listesi getirme hatası:', error);
    return { success: false, message: 'Kullanıcı listesi alınırken bir hata oluştu', error: error.message };
  }
});

// Kullanıcı güncelleme
ipcMain.handle('kullanici-guncelle', async (event, kullaniciData) => {
  try {
    const { _id, kullanici_adi, ad_soyad, rol, eski_sifre, yeni_sifre } = kullaniciData;

    if (!_id) {
      return { success: false, message: 'Kullanıcı ID belirtilmedi' };
    }

    // Mevcut kullanıcıyı bul
    const mevcutKullanici = await new Promise((resolve, reject) => {
      db.kullanicilar.findOne({ _id: _id }, (err, doc) => {
        if (err) reject(err);
        resolve(doc);
      });
    });

    if (!mevcutKullanici) {
      return { success: false, message: 'Kullanıcı bulunamadı' };
    }

    // Güncellenecek alanları hazırla
    const updateData = {
      ad_soyad: ad_soyad,
      rol: rol
    };

    // Kullanıcı adı değişiyorsa benzersizlik kontrolü yap
    if (kullanici_adi && kullanici_adi !== mevcutKullanici.kullanici_adi) {
      const existingUser = await new Promise((resolve, reject) => {
        db.kullanicilar.findOne({
          kullanici_adi: kullanici_adi,
          _id: { $ne: _id }
        }, (err, doc) => {
          if (err) reject(err);
          resolve(doc);
        });
      });

      if (existingUser) {
        return { success: false, message: 'Bu kullanıcı adı zaten kullanılmakta' };
      }

      updateData.kullanici_adi = kullanici_adi;
    }

    // Şifre değişiyorsa eski şifre kontrolü yap
    if (yeni_sifre) {
      if (!eski_sifre) {
        return { success: false, message: 'Şifre değiştirmek için eski şifre gereklidir' };
      }

      if (mevcutKullanici.sifre !== eski_sifre) {
        return { success: false, message: 'Eski şifre yanlış' };
      }

      if (yeni_sifre.length < 6) {
        return { success: false, message: 'Yeni şifre en az 6 karakter olmalıdır' };
      }

      updateData.sifre = yeni_sifre;
    }

    // Kullanıcıyı güncelle
    await new Promise((resolve, reject) => {
      db.kullanicilar.update(
        { _id: _id },
        { $set: updateData },
        {},
        (err, numReplaced) => {
          if (err) reject(err);
          if (numReplaced === 0) reject(new Error('Kullanıcı güncellenemedi'));
          resolve(numReplaced);
        }
      );
    });

    return { success: true, message: 'Kullanıcı başarıyla güncellendi' };
  } catch (error) {
    console.error('Kullanıcı güncelleme hatası:', error);
    return { success: false, message: 'Kullanıcı güncellenirken bir hata oluştu', error: error.message };
  }
});

// Kullanıcı silme
ipcMain.handle('kullanici-sil', async (event, kullaniciId) => {
  try {
    if (!kullaniciId) {
      return { success: false, message: 'Kullanıcı ID belirtilmedi' };
    }

    // Kullanıcı sayısını kontrol et (en az bir kullanıcı kalmalı)
    const kullaniciSayisi = await new Promise((resolve, reject) => {
      db.kullanicilar.count({}, (err, count) => {
        if (err) reject(err);
        resolve(count);
      });
    });

    if (kullaniciSayisi <= 1) {
      return { success: false, message: 'Son kullanıcı silinemez. En az bir kullanıcı bulunmalı.' };
    }

    // Kullanıcıyı sil
    await new Promise((resolve, reject) => {
      db.kullanicilar.remove({ _id: kullaniciId }, {}, (err, numRemoved) => {
        if (err) reject(err);
        if (numRemoved === 0) reject(new Error('Kullanıcı bulunamadı'));
        resolve(numRemoved);
      });
    });

    return { success: true, message: 'Kullanıcı başarıyla silindi' };
  } catch (error) {
    console.error('Kullanıcı silme hatası:', error);
    return { success: false, message: 'Kullanıcı silinirken bir hata oluştu', error: error.message };
  }
});
