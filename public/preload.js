const { contextBridge, ipcRenderer } = require('electron');

// IPC API'sini güvenli bir şekilde expose et
contextBridge.exposeInMainWorld('electron', {
  aracSorgula: async (plaka) => await ipcRenderer.invoke('arac-sorgula', plaka),
  aracGelismisArama: async (searchData) => await ipcRenderer.invoke('arac-gelismis-arama', searchData),
  aracKaydet: async (data) => await ipcRenderer.invoke('arac-kaydet', data),
  bakimKaydet: async (data) => await ipcRenderer.invoke('bakim-kaydet', data),
  bakimSil: async (bakimId) => await ipcRenderer.invoke('bakim-sil', bakimId),
  musteriGetir: async (musteriId) => await ipcRenderer.invoke('musteriGetir', musteriId),
  kullaniciGiris: async (data) => await ipcRenderer.invoke('kullanici-giris', data),
  kullaniciEkle: async (data) => await ipcRenderer.invoke('kullanici-ekle', data),
  getDashboardData: async () => await ipcRenderer.invoke('getDashboardData'),
  musteriListele: () => ipcRenderer.invoke('musteri-listele'),
  aracListele: () => ipcRenderer.invoke('arac-listele'),
  stokListele: () => ipcRenderer.invoke('stok-listele'),
  stokEkle: (data) => ipcRenderer.invoke('stok-ekle', data),
  stokGuncelle: (data) => ipcRenderer.invoke('stok-guncelle', data),
  stokSil: (itemId) => ipcRenderer.invoke('stok-sil', itemId),
  faturaListele: (filtre) => ipcRenderer.invoke('faturaListele', filtre),
  faturaOlustur: (faturaData) => ipcRenderer.invoke('faturaOlustur', faturaData),
  faturaGuncelle: (faturaId, odemeDurumu) => ipcRenderer.invoke('faturaGuncelle', faturaId, odemeDurumu),
  faturaSil: (faturaId) => ipcRenderer.invoke('fatura-sil', faturaId),
  hatirlatmaEkle: (data) => ipcRenderer.invoke('hatirlatma-ekle', data),
  hatirlatmaListele: (filtre) => ipcRenderer.invoke('hatirlatma-listele', filtre),
  kullaniciListele: () => ipcRenderer.invoke('kullanici-listele'),
  kullaniciGuncelle: (data) => ipcRenderer.invoke('kullanici-guncelle', data),
  kullaniciSil: (kullaniciId) => ipcRenderer.invoke('kullanici-sil', kullaniciId),
  aracBakimGecmisi: async (aracId) => await ipcRenderer.invoke('arac-bakim-gecmisi', aracId)
});
