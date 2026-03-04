# Sistem Desenleri - Araba Bakım ve Ekspertiz Takip Sistemi

## Mimari Desenleri

### 1. Main-Renderer Process Pattern (Electron)
```javascript
// Main Process (electron.js)
const { app, BrowserWindow, ipcMain } = require('electron');

// IPC Handler Pattern
ipcMain.handle('arac-sorgula', async (event, plaka) => {
  // Database operation
  return await aracSorgula(plaka);
});

// Renderer Process (React)
const response = await window.electron.aracSorgula(plaka);
```

**Kullanım Amacı**: Güvenli process izolasyonu ve veri iletişimi

### 2. Context Provider Pattern (React)
```javascript
// AuthContext.js
const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  return (
    <AuthContext.Provider value={{
      currentUser,
      isAuthenticated,
      login,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};
```

**Kullanım Amacı**: Global state yönetimi ve prop drilling'den kaçınma

### 3. Database Abstraction Pattern
```javascript
// Database handler pattern
const handleDatabaseOperation = async (operation, collection, data) => {
  try {
    const result = await operation(collection, data);
    return { success: true, data: result };
  } catch (error) {
    console.error('Database error:', error);
    return { success: false, message: error.message };
  }
};
```

**Kullanım Amacı**: Tutarlı hata yönetimi ve response formatı

## Bileşen Desenleri

### 1. Layout Pattern
```javascript
// Sidebar + Content layout
<div className="app-container">
  <Sidebar />
  <div className="content">
    <Header />
    <main className="main-content">
      {/* Sayfa içeriği */}
    </main>
  </div>
</div>
```

**Özellikler**:
- Responsive tasarım
- Sabit sidebar/header
- Dinamik içerik alanı

### 2. Form Handling Pattern
```javascript
const [formData, setFormData] = useState({
  ad_soyad: '',
  telefon: '',
  email: '',
  adres: ''
});

const handleInputChange = (e) => {
  const { name, value } = e.target;
  setFormData(prev => ({
    ...prev,
    [name]: value
  }));
};

const handleSubmit = async (e) => {
  e.preventDefault();
  // Validation
  // Submit operation
  // Success/Error handling
};
```

**Özellikler**:
- Controlled components
- Validation
- Optimistic updates

### 3. Modal/Dialog Pattern
```javascript
const [showModal, setShowModal] = useState(false);
const [modalData, setModalData] = useState(null);

const openModal = (data) => {
  setModalData(data);
  setShowModal(true);
};

const closeModal = () => {
  setShowModal(false);
  setModalData(null);
};
```

**Kullanım Alanları**:
- Ekspertiz raporu görüntüleme
- Silme onayları
- Form düzenleme

## Veri Akışı Desenleri

### 1. Request-Response Pattern
```javascript
// Standardized API response format
{
  success: boolean,
  data?: any,
  message?: string,
  error?: string
}

// Usage example
const response = await window.electron.musteriEkle(musteriData);
if (response.success) {
  // Handle success
  setMusteriler(prev => [...prev, response.data]);
} else {
  // Handle error
  setError(response.message);
}
```

### 2. Loading State Pattern
```javascript
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);

const fetchData = async () => {
  setLoading(true);
  setError(null);
  
  try {
    const response = await apiCall();
    if (response.success) {
      setData(response.data);
    } else {
      setError(response.message);
    }
  } catch (err) {
    setError('Beklenmeyen bir hata oluştu');
  } finally {
    setLoading(false);
  }
};
```

### 3. Search/Filter Pattern
```javascript
const [searchTerm, setSearchTerm] = useState('');
const [filteredData, setFilteredData] = useState([]);

useEffect(() => {
  const filtered = data.filter(item =>
    item.plaka.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.marka.toLowerCase().includes(searchTerm.toLowerCase())
  );
  setFilteredData(filtered);
}, [data, searchTerm]);
```

## Güvenlik Desenleri

### 1. Authentication Guard Pattern
```javascript
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};
```

### 2. Input Validation Pattern
```javascript
const validateInput = (data, rules) => {
  const errors = {};
  
  Object.keys(rules).forEach(field => {
    const value = data[field];
    const rule = rules[field];
    
    if (rule.required && !value) {
      errors[field] = `${field} alanı zorunludur`;
    }
    
    if (rule.pattern && !rule.pattern.test(value)) {
      errors[field] = rule.message;
    }
  });
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};
```

## Database Interaction Patterns

### 1. CRUD Operations Pattern
```javascript
// Create
const create = (collection, data) => {
  return new Promise((resolve, reject) => {
    collection.insert(data, (err, doc) => {
      if (err) reject(err);
      else resolve(doc);
    });
  });
};

// Read with query
const findWithQuery = (collection, query) => {
  return new Promise((resolve, reject) => {
    collection.find(query, (err, docs) => {
      if (err) reject(err);
      else resolve(docs);
    });
  });
};

// Update
const updateById = (collection, id, updateData) => {
  return new Promise((resolve, reject) => {
    collection.update({ _id: id }, { $set: updateData }, {}, (err, numReplaced) => {
      if (err) reject(err);
      else resolve(numReplaced);
    });
  });
};

// Delete
const deleteById = (collection, id) => {
  return new Promise((resolve, reject) => {
    collection.remove({ _id: id }, {}, (err, numRemoved) => {
      if (err) reject(err);
      else resolve(numRemoved);
    });
  });
};
```

### 2. Relationship Pattern (Foreign Key Simulation)
```javascript
// Araç ile müşteri ilişkisi
const getAracWithMusteri = async (aracId) => {
  const arac = await findById(db.araclar, aracId);
  if (arac && arac.musteri_id) {
    const musteri = await findById(db.musteriler, arac.musteri_id);
    return { ...arac, musteri };
  }
  return arac;
};

// Bakım ile parça detayları
const getBakimWithDetails = async (bakimId) => {
  const bakim = await findById(db.bakim, bakimId);
  const details = await findWithQuery(db.bakimDetay, { bakim_id: bakimId });
  
  return {
    ...bakim,
    details: details
  };
};
```

## Error Handling Patterns

### 1. Global Error Boundary
```javascript
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <h2>Bir hata oluştu</h2>
          <button onClick={() => this.setState({ hasError: false, error: null })}>
            Tekrar Dene
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### 2. Try-Catch with User Feedback
```javascript
const handleOperation = async (operation, successMessage) => {
  try {
    setLoading(true);
    const result = await operation();
    
    if (result.success) {
      setSuccess(successMessage);
      return result;
    } else {
      setError(result.message || 'İşlem başarısız');
      return null;
    }
  } catch (error) {
    console.error('Operation failed:', error);
    setError('Beklenmeyen bir hata oluştu');
    return null;
  } finally {
    setLoading(false);
  }
};
```

## Performance Patterns

### 1. Debounced Search
```javascript
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Usage
const debouncedSearchTerm = useDebounce(searchTerm, 300);
```

### 2. Lazy Loading Pattern
```javascript
const LazyComponent = React.lazy(() => import('./ExpensiveComponent'));

// Usage with Suspense
<Suspense fallback={<div>Yükleniyor...</div>}>
  <LazyComponent />
</Suspense>
```

## Navigation Patterns

### 1. Breadcrumb Pattern
```javascript
const breadcrumbMap = {
  '/dashboard': 'Ana Panel',
  '/arac-sorgula': 'Araç Sorgula',
  '/musteri-yonetimi': 'Müşteri Yönetimi'
};

const getBreadcrumbs = (pathname) => {
  return pathname.split('/').filter(Boolean).map((segment, index, array) => {
    const path = '/' + array.slice(0, index + 1).join('/');
    return {
      path,
      label: breadcrumbMap[path] || segment
    };
  });
};
```

### 2. Tab Navigation Pattern
```javascript
const [activeTab, setActiveTab] = useState('bakim-gecmisi');

const tabs = [
  { id: 'bakim-gecmisi', label: 'Bakım Geçmişi' },
  { id: 'ekspertiz-raporlari', label: 'Ekspertiz Raporları' },
  { id: 'faturalar', label: 'Faturalar' }
];

const renderTabContent = () => {
  switch(activeTab) {
    case 'bakim-gecmisi':
      return <BakimGecmisi />;
    case 'ekspertiz-raporlari':
      return <EkspertizRaporlari />;
    case 'faturalar':
      return <Faturalar />;
    default:
      return null;
  }
};
```

Bu desenler, uygulamanın tutarlı, ölçeklenebilir ve bakımı kolay bir şekilde geliştirilmesini sağlar.