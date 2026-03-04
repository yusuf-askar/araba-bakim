import React, { createContext, useContext, useReducer, useEffect, useMemo } from 'react';

// Initial state
const initialState = {
  // Fatura yönetimi state
  faturalar: [],
  faturaSearchTerm: '',
  faturaOdemeDurumuFiltre: { value: 'Tümü', label: 'Tümü' },
  
  // Kullanıcı yönetimi state
  kullanicilar: [],
  kullaniciSearchTerm: '',
  
  // Araç sorgula state
  aracSorgulaPlaka: '',
  aracSorguSonuc: null,
  
  // Global loading states
  loadingStates: {},
  
  // Cache timestamps
  cacheTimestamps: {}
};

// Action types
const actionTypes = {
  // Fatura actions
  SET_FATURALAR: 'SET_FATURALAR',
  SET_FATURA_SEARCH_TERM: 'SET_FATURA_SEARCH_TERM',
  SET_FATURA_ODEME_DURUMU_FILTRE: 'SET_FATURA_ODEME_DURUMU_FILTRE',
  UPDATE_FATURA_ODEME_DURUMU: 'UPDATE_FATURA_ODEME_DURUMU',
  DELETE_FATURA: 'DELETE_FATURA',
  
  // Kullanıcı actions
  SET_KULLANICILAR: 'SET_KULLANICILAR',
  SET_KULLANICI_SEARCH_TERM: 'SET_KULLANICI_SEARCH_TERM',
  UPDATE_KULLANICI: 'UPDATE_KULLANICI',
  DELETE_KULLANICI: 'DELETE_KULLANICI',
  
  // Araç sorgula actions
  SET_ARAC_SORGULA_PLAKA: 'SET_ARAC_SORGULA_PLAKA',
  SET_ARAC_SORGU_SONUC: 'SET_ARAC_SORGU_SONUC',
  
  // Loading actions
  SET_LOADING: 'SET_LOADING'
};

// Reducer function
const appReducer = (state, action) => {
  switch (action.type) {
    // Fatura cases
    case actionTypes.SET_FATURALAR:
      return {
        ...state,
        faturalar: action.payload,
        cacheTimestamps: {
          ...state.cacheTimestamps,
          faturalar: Date.now()
        }
      };
      
    case actionTypes.SET_FATURA_SEARCH_TERM:
      return {
        ...state,
        faturaSearchTerm: action.payload
      };
      
    case actionTypes.SET_FATURA_ODEME_DURUMU_FILTRE:
      return {
        ...state,
        faturaOdemeDurumuFiltre: action.payload
      };
      
    case actionTypes.UPDATE_FATURA_ODEME_DURUMU:
      return {
        ...state,
        faturalar: state.faturalar.map(fatura =>
          fatura._id === action.payload.faturaId
            ? { ...fatura, odeme_durumu: action.payload.yeniDurum }
            : fatura
        )
      };

    case actionTypes.DELETE_FATURA:
      return {
        ...state,
        faturalar: state.faturalar.filter(
          fatura => fatura._id !== action.payload
        )
      };

    // Kullanıcı cases
    case actionTypes.SET_KULLANICILAR:
      return {
        ...state,
        kullanicilar: action.payload,
        cacheTimestamps: {
          ...state.cacheTimestamps,
          kullanicilar: Date.now()
        }
      };
      
    case actionTypes.SET_KULLANICI_SEARCH_TERM:
      return {
        ...state,
        kullaniciSearchTerm: action.payload
      };
      
    case actionTypes.UPDATE_KULLANICI:
      return {
        ...state,
        kullanicilar: state.kullanicilar.map(kullanici =>
          kullanici._id === action.payload._id
            ? { ...kullanici, ...action.payload }
            : kullanici
        )
      };
      
    case actionTypes.DELETE_KULLANICI:
      return {
        ...state,
        kullanicilar: state.kullanicilar.filter(
          kullanici => kullanici._id !== action.payload
        )
      };

    // Araç sorgula cases
    case actionTypes.SET_ARAC_SORGULA_PLAKA:
      return {
        ...state,
        aracSorgulaPlaka: action.payload
      };
      
    case actionTypes.SET_ARAC_SORGU_SONUC:
      return {
        ...state,
        aracSorguSonuc: action.payload
      };

    // Loading cases
    case actionTypes.SET_LOADING:
      return {
        ...state,
        loadingStates: {
          ...state.loadingStates,
          [action.payload.key]: action.payload.loading
        }
      };

    default:
      return state;
  }
};

// Context
const AppContext = createContext();

// Hook to use context
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
};

// Provider component
export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Cache duration in milliseconds (5 minutes)
  const CACHE_DURATION = 5 * 60 * 1000;


  // Action creators - memoized to prevent re-creation
  const actions = useMemo(() => ({
    // Fatura actions
    setFaturalar: (faturalar) => {
      dispatch({ type: actionTypes.SET_FATURALAR, payload: faturalar });
    },
    
    setFaturaSearchTerm: (searchTerm) => {
      dispatch({ type: actionTypes.SET_FATURA_SEARCH_TERM, payload: searchTerm });
    },
    
    setFaturaOdemeDurumuFiltre: (filtre) => {
      dispatch({ type: actionTypes.SET_FATURA_ODEME_DURUMU_FILTRE, payload: filtre });
    },
    
    updateFaturaOdemeDurumu: (faturaId, yeniDurum) => {
      dispatch({
        type: actionTypes.UPDATE_FATURA_ODEME_DURUMU,
        payload: { faturaId, yeniDurum }
      });
    },

    deleteFatura: (faturaId) => {
      dispatch({ type: actionTypes.DELETE_FATURA, payload: faturaId });
    },

    // Kullanıcı actions
    setKullanicilar: (kullanicilar) => {
      dispatch({ type: actionTypes.SET_KULLANICILAR, payload: kullanicilar });
    },
    
    setKullaniciSearchTerm: (searchTerm) => {
      dispatch({ type: actionTypes.SET_KULLANICI_SEARCH_TERM, payload: searchTerm });
    },
    
    updateKullanici: (kullanici) => {
      dispatch({ type: actionTypes.UPDATE_KULLANICI, payload: kullanici });
    },
    
    deleteKullanici: (kullaniciId) => {
      dispatch({ type: actionTypes.DELETE_KULLANICI, payload: kullaniciId });
    },

    // Araç sorgula actions
    setAracSorgulaPlaka: (plaka) => {
      dispatch({ type: actionTypes.SET_ARAC_SORGULA_PLAKA, payload: plaka });
    },
    
    setAracSorguSonuc: (sonuc) => {
      dispatch({ type: actionTypes.SET_ARAC_SORGU_SONUC, payload: sonuc });
    },

    // Loading actions
    setLoading: (key, loading) => {
      dispatch({ type: actionTypes.SET_LOADING, payload: { key, loading } });
    },

    // Utility functions
    isDataFresh: (key) => {
      const timestamp = state.cacheTimestamps[key];
      if (!timestamp) return false;
      return Date.now() - timestamp < CACHE_DURATION;
    }
  }), [state.cacheTimestamps]); // Only depend on cache timestamps

  // Persist state to localStorage
  useEffect(() => {
    const persistData = {
      faturaSearchTerm: state.faturaSearchTerm,
      faturaOdemeDurumuFiltre: state.faturaOdemeDurumuFiltre,
      kullaniciSearchTerm: state.kullaniciSearchTerm,
      aracSorgulaPlaka: state.aracSorgulaPlaka
    };
    
    localStorage.setItem('appPersistState', JSON.stringify(persistData));
  }, [
    state.faturaSearchTerm,
    state.faturaOdemeDurumuFiltre,
    state.kullaniciSearchTerm,
    state.aracSorgulaPlaka
  ]);

  // Load persisted state on mount
  useEffect(() => {
    try {
      const savedState = localStorage.getItem('appPersistState');
      if (savedState) {
        const parsedState = JSON.parse(savedState);
        
        // Restore search terms and filters using dispatch directly
        if (parsedState.faturaSearchTerm) {
          dispatch({ type: actionTypes.SET_FATURA_SEARCH_TERM, payload: parsedState.faturaSearchTerm });
        }
        if (parsedState.faturaOdemeDurumuFiltre) {
          dispatch({ type: actionTypes.SET_FATURA_ODEME_DURUMU_FILTRE, payload: parsedState.faturaOdemeDurumuFiltre });
        }
        if (parsedState.kullaniciSearchTerm) {
          dispatch({ type: actionTypes.SET_KULLANICI_SEARCH_TERM, payload: parsedState.kullaniciSearchTerm });
        }
        if (parsedState.aracSorgulaPlaka) {
          dispatch({ type: actionTypes.SET_ARAC_SORGULA_PLAKA, payload: parsedState.aracSorgulaPlaka });
        }
      }
    } catch (error) {
      console.error('Error loading persisted state:', error);
    }
  }, []); // Empty dependency array - only run on mount

  return (
    <AppContext.Provider value={{ state, actions }}>
      {children}
    </AppContext.Provider>
  );
};

export default AppContext;