import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  runTransaction, 
  onSnapshot,
  setDoc,
  deleteDoc,
  updateDoc,
  Timestamp 
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  Hotel, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  MapPin, 
  Star, 
  ArrowLeft, 
  Trophy, 
  X,
  ChevronLeft,
  Settings,
  Plus,
  Trash2,
  User,
  Phone,
  Mail,
  Save,
  Copy,
  StickyNote,
  CalendarDays,
  Lock,
  Calendar,
  Edit3,
  MapPinned,
  Ban,
  RotateCcw
} from 'lucide-react';

// --- TUS CREDENCIALES REALES DE FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyBxDE9NuiFoXD_fOooTRpgd_OzPOhGiw3Q",
  authDomain: "informa-indipris.firebaseapp.com",
  projectId: "informa-indipris",
  storageBucket: "informa-indipris.firebasestorage.app",
  messagingSenderId: "754598478959",
  appId: "1:754598478959:web:0d376ae263e5474a6d399a"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ID para la colección de base de datos
const appId = 'indipris-travel-v1';

// --- API KEY DE GOOGLE MAPS ---
const GOOGLE_MAPS_API_KEY = ""; 

const COLORS = {
  rosaMexicano: '#E91E63',
  grisFondo: '#F7F7F7',
  grisBorde: '#DDDDDD',
  textoPrincipal: '#222222',
  textoSecundario: '#717171',
  amarilloAcento: '#FFD600'
};

const VENUE_COORDS = { lat: 19.4435, lng: -99.2241 };

// --- VALORES POR DEFECTO ---
const DEFAULT_CONFIG = {
  eventName: "Abastur 2026",
  eventSubtitle: "Hospedaje Oficial",
  eventStart: "2026-06-15",
  eventEnd: "2026-06-19",
  minDate: "2026-06-10",
  maxDate: "2026-06-24",
  venueName: "Centro Banamex"
};

// --- HELPER DE FECHAS SEGURO ---
const getLocalYMD = (dateInput) => {
    if (!dateInput) return '';
    let date = typeof dateInput === 'string' ? new Date(dateInput + 'T12:00:00') : dateInput;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const INITIAL_HOTELS = [
  {
    id: 'hotel-city-express',
    nombre: "City Express Plus Banamex",
    direccion: "Av. Conscripto 311, Lomas de Sotelo",
    precio: 1500,
    imagen: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=800",
    estrellas: 4,
    distancia: "0.3 km",
    lat: 19.4410, 
    lng: -99.2220,
    descripcion: "La opción más cercana al Centro Banamex.",
    nota: "Ideal para expositores."
  },
  {
    id: 'hotel-camino-real',
    nombre: "Camino Real Polanco",
    direccion: "Mariano Escobedo 700, Anzures",
    precio: 3200,
    imagen: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&q=80&w=800",
    estrellas: 5,
    distancia: "4.2 km",
    lat: 19.4310, 
    lng: -99.1850,
    descripcion: "Arquitectura icónica y servicio premium.",
    nota: "Clásico estilo Legorreta."
  }
];

// --- COMPONENTE DE CONFETI ---
const Confetti = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = [];
    const colors = ['#E91E63', '#FFD600', '#0047AB', '#FFFFFF'];
    for (let i = 0; i < 150; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        r: Math.random() * 6 + 2,
        d: Math.random() * 20 + 10,
        color: colors[Math.floor(Math.random() * colors.length)],
        tilt: Math.floor(Math.random() * 10) - 10,
        tiltAngleIncremental: Math.random() * 0.07 + 0.05,
        tiltAngle: 0
      });
    }
    let animationId;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.tiltAngle += p.tiltAngleIncremental;
        p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2;
        p.x += Math.sin(0);
        p.tilt = Math.sin(p.tiltAngle) * 15;
        ctx.beginPath();
        ctx.lineWidth = p.r;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt + p.r / 2, p.y);
        ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 2);
        ctx.stroke();
        if (p.y > canvas.height) {
          p.x = Math.random() * canvas.width;
          p.y = -10;
        }
      });
      animationId = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animationId);
  }, []);
  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-[2000]" />;
};

// --- COMPONENTE CALENDARIO ---
const CustomCalendar = ({ minDate, maxDate, eventStart, eventEnd, startDate, endDate, onSelect, hotel }) => {
    const [currentMonth, setCurrentMonth] = useState(() => {
        return eventStart ? new Date(eventStart + 'T12:00:00') : new Date();
    });

    const getDays = () => {
        const start = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
        const end = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
        const days = [];
        for(let i=0; i<start.getDay(); i++) days.push(null);
        for(let i=1; i<=end.getDate(); i++) days.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i));
        return days;
    };

    const getDailyData = (date) => {
        if (!date || !hotel || !hotel.stock_por_dia) return null;
        const dStr = getLocalYMD(date);
        return hotel.stock_por_dia[dStr];
    };

    const isSoldOut = (dailyData) => {
        if (!dailyData) return true; 
        return dailyData.disponible <= 0;
    };

    const isDateDisabled = (date) => {
        if (!date) return true;
        const dStr = getLocalYMD(date);
        const dailyData = getDailyData(date);
        const outOfRange = dStr < minDate || dStr > maxDate;
        const noStock = isSoldOut(dailyData);
        return outOfRange || noStock;
    };

    const handleDateClick = (date) => {
        if (isDateDisabled(date)) return;
        const dStr = getLocalYMD(date);
        if (!startDate || (startDate && endDate)) {
            onSelect(dStr, '');
        } else if (startDate && !endDate) {
            if (dStr < startDate) {
                onSelect(dStr, startDate);
            } else {
                onSelect(startDate, dStr);
            }
        }
    };

    const isEventDay = (date) => {
        if(!date || !eventStart || !eventEnd) return false;
        const dStr = getLocalYMD(date);
        return dStr >= eventStart && dStr <= eventEnd;
    };

    const isInRange = (date) => {
        if (!date || !startDate || !endDate) return false;
        const dStr = getLocalYMD(date);
        return dStr > startDate && dStr < endDate;
    };

    const isSelected = (date) => {
        if (!date) return false;
        const dStr = getLocalYMD(date);
        return dStr === startDate || dStr === endDate;
    };

    return (
        <div className="bg-white p-4 rounded-xl shadow-lg border border-slate-100 select-none">
            <div className="flex justify-between items-center mb-4">
                <button type="button" onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))} className="p-2 hover:bg-slate-100 rounded-full"><ChevronLeft size={20}/></button>
                <span className="font-bold capitalize text-sm">{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
                <button type="button" onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))} className="p-2 hover:bg-slate-100 rounded-full rotate-180"><ChevronLeft size={20}/></button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center mb-2">
                {['D','L','M','M','J','V','S'].map((d, i) => <span key={i} className="text-[10px] font-bold text-slate-400">{d}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
                {getDays().map((date, idx) => {
                    if (!date) return <div key={idx}></div>;
                    const dailyData = getDailyData(date);
                    const soldOut = isSoldOut(dailyData);
                    const disabled = isDateDisabled(date);
                    const selected = isSelected(date);
                    const range = isInRange(date);
                    const eventDay = isEventDay(date);
                    
                    let bgClass = 'bg-white';
                    let textClass = 'text-slate-800';
                    let borderClass = 'border-slate-100';

                    if (selected) {
                        bgClass = '!bg-[#E91E63]';
                        textClass = '!text-white';
                        borderClass = '!border-[#E91E63]';
                    } else if (disabled) {
                         bgClass = 'bg-slate-50';
                         textClass = 'text-slate-300';
                         borderClass = 'border-transparent';
                    } else if (range) {
                        bgClass = '!bg-[#E91E63]/10';
                        borderClass = '!border-transparent';
                    } else if (eventDay) {
                        bgClass = 'bg-[#FFD600]/10';
                        borderClass = 'border-[#FFD600]/30';
                    }

                    return (
                        <div 
                            key={idx} 
                            onClick={() => handleDateClick(date)}
                            className={`
                                relative p-1 h-16 rounded-lg flex flex-col items-center justify-center cursor-pointer transition-all border
                                ${bgClass} ${textClass} ${borderClass}
                                ${!disabled && !selected ? 'hover:border-[#E91E63]' : ''}
                                ${selected ? 'shadow-md z-20' : ''}
                            `}
                        >
                            {eventDay && !disabled && !selected && (
                                <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#FFD600] rounded-full"></div>
                            )}

                            <span className="text-xs font-bold">{date.getDate()}</span>
                            
                            {!disabled && dailyData?.precioSencilla ? (
                                <span className={`text-[9px] mt-1 font-medium ${selected ? 'text-white/90' : 'text-slate-500'}`}>${dailyData.precioSencilla}</span>
                            ) : null}

                            {soldOut && !selected && (
                                <span className="absolute inset-0 flex items-center justify-center text-slate-300">
                                   <Ban size={12} className="opacity-50"/>
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
            
            <div className="mt-4 flex gap-3 flex-wrap items-center justify-center text-[9px] text-slate-400 uppercase font-bold tracking-wider">
                <div className="flex gap-1 items-center"><div className="w-3 h-3 bg-[#E91E63] rounded-full"></div> Tu Selección</div>
                <div className="flex gap-1 items-center"><div className="w-3 h-3 bg-[#FFD600]/30 border border-[#FFD600] rounded-lg"></div> Días Evento</div>
                <div className="flex gap-1 items-center"><Ban size={10}/> Agotado</div>
            </div>
        </div>
    );
};

export default function App() {
  const [user, setUser] = useState(null);
  const [step, setStep] = useState('hotel-selection');
  const [hoveredHotel, setHoveredHotel] = useState(null);
  const [activeMapHotel, setActiveMapHotel] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [confirmationNumber, setConfirmationNumber] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);
  
  // Config State
  const [eventConfig, setEventConfig] = useState(DEFAULT_CONFIG);
  const [showCalendar, setShowCalendar] = useState(false);

  // Admin States
  const [hotels, setHotels] = useState([]);
  const [adminView, setAdminView] = useState('list'); 
  const [selectedAdminHotel, setSelectedAdminHotel] = useState(null);
  const [adminPin, setAdminPin] = useState('');
  
  // Master Card State (Admin)
  const [masterStock, setMasterStock] = useState(10);
  const [masterSingle, setMasterSingle] = useState(2000);
  const [masterDouble, setMasterDouble] = useState(2500);

  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef({});

  const [formData, setFormData] = useState({
    nombre: '', apellido: '', email: '', telefono: '',
    hotelId: '', fechaEntrada: '', fechaSalida: '', 
    habitaciones: 1, 
    desgloseHabitaciones: [{ huesped1: '', huesped2: '', ocupacion: 'sencilla' }]
  });

  const [cardData, setCardData] = useState({ 
    number: '', expiry: '', cvv: '', holderName: '', holderSurname: '' 
  });

  // Auth & Listeners
  useEffect(() => {
    // Escucha de autenticación
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        if (currentUser) {
            setUser(currentUser);
        } else {
            // Si no hay usuario, iniciamos anónimamente
            signInAnonymously(auth).catch((err) => {
                console.error("Auth Error (Check Firebase Console):", err);
            });
        }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    
    // Escuchar Configuración
    const configRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'event');
    const unsubConfig = onSnapshot(configRef, (docSnap) => {
        if (docSnap.exists()) {
            setEventConfig({ ...DEFAULT_CONFIG, ...docSnap.data() });
        } else {
            setDoc(configRef, DEFAULT_CONFIG).catch(err => console.error("Init config error:", err));
        }
    }, (err) => console.error("Config Read Error (Check Firestore Rules):", err));

    // Escuchar Hoteles
    const q = collection(db, 'artifacts', appId, 'public', 'data', 'hoteles');
    const unsubHotels = onSnapshot(q, (snapshot) => {
      const hotelsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setHotels(hotelsData);
      
      if (hotelsData.length === 0) {
        INITIAL_HOTELS.forEach(async (h) => {
          const hotelRef = doc(db, 'artifacts', appId, 'public', 'data', 'hoteles', h.id);
          await setDoc(hotelRef, { ...h, stock_por_dia: {} }).catch(e => console.error("Init Hotel Error", e));
        });
      }
    }, (err) => console.error("Hotels Read Error:", err));

    return () => {
        unsubConfig();
        unsubHotels();
    };
  }, [user]);

  // Google Maps Init - SOLUCIÓN PARA MAPA PERSISTENTE
  const initMap = () => {
    if (!mapRef.current) return;
    if (!window.google) return;
    
    // Solo inicializar si no existe la instancia
    if (!mapInstance.current) {
        mapInstance.current = new window.google.maps.Map(mapRef.current, {
            center: VENUE_COORDS,
            zoom: 14,
            disableDefaultUI: true,
            zoomControl: true,
            styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }]
        });
        
        new window.google.maps.Marker({
            position: VENUE_COORDS,
            map: mapInstance.current,
            title: "Sede",
            icon: {
                path: window.google.maps.SymbolPath.CIRCLE,
                fillColor: '#000',
                fillOpacity: 1,
                strokeColor: '#fff',
                strokeWeight: 2,
                scale: 7,
            }
        });
    }
  };

  useEffect(() => {
    // Si la API ya está cargada y entramos a la vista de selección, aseguramos init
    if (step === 'hotel-selection' && window.google && window.google.maps) {
        initMap();
    } else if (!window.google && GOOGLE_MAPS_API_KEY) {
        // Carga inicial (Solo si hay API Key)
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places`;
        script.async = true;
        script.defer = true;
        script.onload = () => {
            if (step === 'hotel-selection') initMap();
        };
        document.head.appendChild(script);
    }
  }, [step]); // Dependencia clave: step

  // Markers Update
  useEffect(() => {
    if (!window.google || !mapInstance.current) return;
    const google = window.google;

    Object.values(markersRef.current).forEach(m => m.setMap(null));
    markersRef.current = {};

    hotels.forEach(hotel => {
      if (!hotel.lat || !hotel.lng) return;
      const isActive = hoveredHotel === hotel.id || activeMapHotel?.id === hotel.id;
      const displayPrice = hotel.stock_por_dia?.[eventConfig.eventStart]?.precioSencilla || hotel.precio;

      const marker = new google.maps.Marker({
        position: { lat: parseFloat(hotel.lat), lng: parseFloat(hotel.lng) },
        map: mapInstance.current,
        label: { 
            text: `$${displayPrice}`, 
            color: isActive ? "#fff" : "#222", 
            fontWeight: "bold", 
            fontSize: "11px" 
        },
        icon: {
          path: "M-20,0a20,20 0 1,0 40,0a20,20 0 1,0 -40,0",
          fillColor: isActive ? COLORS.rosaMexicano : "#fff",
          fillOpacity: 1, 
          strokeColor: isActive ? "#fff" : "#ddd", 
          strokeWeight: 1, 
          scale: isActive ? 1.4 : 1.1,
          labelOrigin: new google.maps.Point(0, 0)
        }
      });
      marker.addListener('click', () => setActiveMapHotel(hotel));
      markersRef.current[hotel.id] = marker;
    });
  }, [hotels, hoveredHotel, activeMapHotel, step, eventConfig]);

  // Helpers
  const selectHotel = (hotelId) => {
      setFormData({
          ...formData,
          hotelId: hotelId,
          fechaEntrada: eventConfig.eventStart,
          fechaSalida: eventConfig.eventEnd
      });
      setStep('form');
  };

  const getMinAvailability = (hotel) => {
    if (!hotel.stock_por_dia) return 0;
    const startCheck = formData.fechaEntrada || eventConfig.eventStart;
    const endCheck = formData.fechaSalida || eventConfig.eventEnd;
    
    let curr = new Date(startCheck + 'T12:00:00'); 
    const end = new Date(endCheck + 'T12:00:00');
    
    const stocks = [];
    while (curr < end) {
      const dStr = getLocalYMD(curr);
      const dailyStock = hotel.stock_por_dia[dStr]?.disponible ?? 0;
      stocks.push(dailyStock);
      curr.setDate(curr.getDate() + 1);
    }
    return stocks.length > 0 ? Math.min(...stocks) : 0;
  };

  const getDailyBreakdown = () => {
    if (!formData.hotelId || !hotels.length || !formData.fechaEntrada || !formData.fechaSalida) return [];
    const hotel = hotels.find(h => h.id === formData.hotelId);
    if (!hotel || !hotel.stock_por_dia) return [];

    let breakdown = [];
    let curr = new Date(formData.fechaEntrada + 'T12:00:00');
    const end = new Date(formData.fechaSalida + 'T12:00:00');

    while (curr < end) {
      const dStr = getLocalYMD(curr);
      const dailyData = hotel.stock_por_dia[dStr];
      let dailyTotal = 0;
      
      if (dailyData) {
        formData.desgloseHabitaciones.forEach(hab => {
            const pSencilla = Number(dailyData.precioSencilla) || 0;
            const pDoble = Number(dailyData.precioDoble) || 0;
            const precio = hab.ocupacion === 'doble' ? pDoble : pSencilla;
            dailyTotal += precio;
        });
      }
      breakdown.push({ date: dStr, cost: dailyTotal });
      curr.setDate(curr.getDate() + 1);
    }
    return breakdown;
  };

  const calculateTotal = () => {
    const breakdown = getDailyBreakdown();
    return breakdown.reduce((acc, day) => acc + day.cost, 0);
  };

  const calculateNights = () => {
     if(!formData.fechaEntrada || !formData.fechaSalida) return 0;
     const start = new Date(formData.fechaEntrada);
     const end = new Date(formData.fechaSalida);
     const diffTime = Math.abs(end - start);
     return Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
  };

  // --- ADMIN ACTIONS (CORREGIDO PARA EDICIÓN MASIVA REAL) ---

  const getAdminDateRange = () => {
      const dates = [];
      let curr = new Date(eventConfig.minDate + 'T12:00:00');
      const end = new Date(eventConfig.maxDate + 'T12:00:00');
      while(curr <= end) {
          dates.push(getLocalYMD(curr));
          curr.setDate(curr.getDate() + 1);
      }
      return dates;
  };

  const handleApplyMasterSettings = async () => {
    if (!selectedAdminHotel) return;
    
    const stock = parseInt(masterStock);
    const single = parseInt(masterSingle);
    const double = parseInt(masterDouble);

    if (isNaN(stock) || isNaN(single) || isNaN(double)) {
        alert("Por favor ingresa valores numéricos válidos.");
        return;
    }

    if (!window.confirm(`¿Aplicar stock=${stock}, sencilla=$${single}, doble=$${double} a TODOS los días?`)) return;
    
    setLoading(true);
    try {
        const hotelRef = doc(db, 'artifacts', appId, 'public', 'data', 'hoteles', selectedAdminHotel.id);
        
        // CORRECCIÓN CRÍTICA: Usar EXACTAMENTE la misma lista de fechas que se usa para renderizar los campos individuales.
        const datesToUpdate = getAdminDateRange();
        
        const newStock = { ...(selectedAdminHotel.stock_por_dia || {}) };

        datesToUpdate.forEach(dStr => {
             newStock[dStr] = {
                 disponible: stock,
                 precioSencilla: single,
                 precioDoble: double
             };
        });

        await updateDoc(hotelRef, { stock_por_dia: newStock });
        
        // Actualizar visualmente al instante
        const updatedHotel = { ...selectedAdminHotel, stock_por_dia: newStock };
        setSelectedAdminHotel(updatedHotel);
        setHotels(prev => prev.map(h => h.id === selectedAdminHotel.id ? updatedHotel : h));

        alert("¡Actualizado correctamente! Verás los cambios reflejados abajo.");

    } catch (err) {
        console.error("Error aplicando master settings:", err);
        alert("Error: " + err.message);
    } finally {
        setLoading(false);
    }
  };

  const handleUpdateConfig = async (e) => {
      e.preventDefault();
      setLoading(true);
      try {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'config', 'event'), eventConfig);
        alert("Configuración actualizada.");
      } catch(err) { console.error(err); } 
      finally { setLoading(false); }
  };

  const handleAddHotel = async () => {
      const newId = `hotel-${Math.random().toString(36).substr(2, 5)}`;
      const newHotel = { 
        ...INITIAL_HOTELS[0], 
        id: newId, 
        nombre: "Nueva Propiedad", 
        stock_por_dia: {}, 
        lat: VENUE_COORDS.lat,
        lng: VENUE_COORDS.lng,
        nota: "Nueva"
      };
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'hoteles', newId), newHotel);
      setSelectedAdminHotel(newHotel);
      setAdminView('edit-details');
  };

  const handleUpdateDailyData = async (date, field, val) => {
    const hotelRef = doc(db, 'artifacts', appId, 'public', 'data', 'hoteles', selectedAdminHotel.id);
    const newStock = { ...(selectedAdminHotel.stock_por_dia || {}) };
    if (!newStock[date]) newStock[date] = { disponible: 0, precioSencilla: 0, precioDoble: 0 };

    const numVal = val === '' ? 0 : parseInt(val);
    newStock[date] = { ...newStock[date], [field]: isNaN(numVal) ? 0 : numVal };
    
    setSelectedAdminHotel({ ...selectedAdminHotel, stock_por_dia: newStock });
    await updateDoc(hotelRef, { stock_por_dia: newStock });
  };

  const handleDeleteHotel = async () => {
      if(!window.confirm("¿ELIMINAR HOTEL? Esta acción es irreversible.")) return;
      setLoading(true);
      try {
          await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'hoteles', selectedAdminHotel.id));
          setSelectedAdminHotel(null);
          setAdminView('list');
      } catch (err) { console.error(err); } 
      finally { setLoading(false); }
  };

  const handleUpdateHotelDetails = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
        const hotelRef = doc(db, 'artifacts', appId, 'public', 'data', 'hoteles', selectedAdminHotel.id);
        await updateDoc(hotelRef, selectedAdminHotel);
        setAdminView('list');
    } catch(err) { console.error(err); } 
    finally { setLoading(false); }
  };

  const updateHabitacionesCount = (count) => {
    const newDesglose = Array.from({ length: count }, (_, i) => 
      formData.desgloseHabitaciones[i] || { huesped1: '', huesped2: '', ocupacion: 'sencilla' }
    );
    setFormData({ ...formData, habitaciones: count, desgloseHabitaciones: newDesglose });
  };

  const checkAdminPin = (e) => {
    e.preventDefault();
    if (adminPin === '1234') { setStep('admin'); setError(null); } 
    else { setError("PIN Incorrecto"); }
  };

  const maskCardNumber = (num) => {
    if (!num) return '•••• •••• •••• ••••';
    const clean = num.replace(/\D/g, '');
    if (clean.length < 8) return num;
    return `${clean.substring(0, 4)} •••• •••• •${clean.substring(clean.length - 3)}`;
  };

  const handleExpiryChange = (e) => {
    let val = e.target.value.replace(/\D/g, '');
    if (val.length >= 2) val = val.substring(0, 2) + '/' + val.substring(2, 4);
    setCardData({ ...cardData, expiry: val });
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const incomplete = formData.desgloseHabitaciones.some(h => !h.huesped1.trim());
    if (incomplete) {
      setError("Faltan nombres de huéspedes en algunas habitaciones.");
      setLoading(false);
      return;
    }

    try {
      const totalToPay = calculateTotal();
      const confNum = `IND-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
      await runTransaction(db, async (transaction) => {
        const hotelRef = doc(db, 'artifacts', appId, 'public', 'data', 'hoteles', formData.hotelId);
        const hotelDoc = await transaction.get(hotelRef);
        const hotelData = hotelDoc.data();
        let curr = new Date(formData.fechaEntrada + 'T12:00:00');
        const end = new Date(formData.fechaSalida + 'T12:00:00');
        const newStock = { ...hotelData.stock_por_dia };
        
        while (curr < end) {
          const dStr = getLocalYMD(curr);
          if (!newStock[dStr] || newStock[dStr].disponible < formData.habitaciones) {
               throw `Lo sentimos, no hay cupo suficiente para el día ${dStr}.`;
          }
          newStock[dStr].disponible -= formData.habitaciones;
          curr.setDate(curr.getDate() + 1);
        }

        const resRef = doc(collection(db, 'artifacts', appId, 'public', 'data', 'reservas'));
        transaction.set(resRef, { ...formData, total: totalToPay, confirmacion: confNum, timestamp: Timestamp.now(), estatus: 'PAGADO', tarjetaTitular: `${cardData.holderName} ${cardData.holderSurname}` });
        transaction.update(hotelRef, { stock_por_dia: newStock });
      });
      setConfirmationNumber(confNum);
      setStep('success');
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 8000);

    } catch (err) { setError(err.toString()); }
    finally { setLoading(false); }
  };

  if (!user) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin text-[#E91E63]" size={40} /></div>;

  return (
    <div className="h-screen bg-white text-[#222222] font-sans flex flex-col overflow-hidden">
      {showConfetti && <Confetti />}

      {step === 'hotel-selection' ? (
          <header className="bg-[#111] text-white py-12 px-6 shrink-0 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-[50%] h-full bg-[#E91E63]/20 skew-x-12 transform origin-top-right"></div>
             <div className="max-w-[1600px] mx-auto flex justify-between items-end relative z-10">
                <div>
                    <div className="flex items-center gap-2 mb-4 text-[#FFD600]">
                        <Trophy size={20}/>
                        <span className="text-xs font-bold uppercase tracking-widest">{eventConfig.eventSubtitle}</span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-black tracking-tighter mb-2 italic uppercase">
                        {eventConfig.eventName}
                    </h1>
                    <div className="flex items-center gap-6 text-sm font-medium text-slate-400">
                        <span className="flex items-center gap-2"><CalendarDays size={16}/> {eventConfig.eventStart} — {eventConfig.eventEnd}</span>
                        <span className="flex items-center gap-2"><MapPinned size={16}/> {eventConfig.venueName || "Sede Oficial"}</span>
                    </div>
                </div>
                <div onClick={() => setStep('admin-auth')} className="cursor-pointer text-xs font-bold uppercase tracking-widest text-slate-500 hover:text-white transition-colors flex items-center gap-2">
                    <Lock size={12}/> Acceso Socios
                </div>
             </div>
          </header>
      ) : (
          <header className="bg-white border-b border-slate-100 py-4 px-6 z-[1001] shrink-0">
            <div className="max-w-[1600px] mx-auto flex justify-between items-center">
              <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setStep('hotel-selection'); setAdminView('list'); }}>
                <Hotel className="text-[#E91E63]" size={32} />
                <h1 className="text-xl font-bold tracking-tight text-[#E91E63]">Indipris Travel</h1>
              </div>
            </div>
          </header>
      )}

      <main className="flex-1 flex overflow-hidden relative">
        <div className={`flex-1 overflow-y-auto custom-scrollbar ${(step === 'hotel-selection' || step === 'admin' || step === 'admin-auth') ? 'lg:w-[55%]' : 'w-full'}`}>
          
          {step === 'hotel-selection' && (
            <div className="p-8">
              <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
                  <span className="w-2 h-8 bg-[#E91E63] rounded-full"></span>
                  Hoteles Disponibles
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {hotels.map((hotel) => {
                  const avail = getMinAvailability(hotel);
                  const displayPrice = hotel.stock_por_dia?.[eventConfig.eventStart]?.precioSencilla || hotel.precio;
                  
                  return (
                    <div key={hotel.id} onMouseEnter={() => setHoveredHotel(hotel.id)} onMouseLeave={() => setHoveredHotel(null)} className="group cursor-pointer">
                      <div className="aspect-[4/3] overflow-hidden rounded-2xl mb-3 relative bg-slate-100">
                        <img src={hotel.imagen} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                        {avail > 0 && avail <= 3 && (
                          <div className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded-md uppercase animate-pulse">¡Últimas {avail} disponibles!</div>
                        )}
                        {avail === 0 && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-sm rounded-2xl"><span className="text-white font-black text-sm uppercase border-2 border-white px-4 py-2">Agotado</span></div>
                        )}
                      </div>
                      <div className="flex justify-between items-start mb-1">
                        <h3 className="font-bold text-sm">{hotel.nombre}</h3>
                        <div className="flex items-center gap-1 text-xs font-bold"><Star size={12} className="fill-current text-[#FFD600]" /> 4.9</div>
                      </div>
                      <p className="text-xs text-slate-500 mb-1">{hotel.distancia} de {eventConfig.venueName}</p>
                      {hotel.nota && <p className="text-[10px] text-[#E91E63] font-bold uppercase mb-3 flex items-center gap-1"><StickyNote size={10}/> {hotel.nota}</p>}
                      
                      <div className="flex items-center justify-between mt-2">
                         <div className="text-sm font-bold">${displayPrice} <span className="font-normal text-slate-400">/ noche</span></div>
                         <button disabled={avail === 0} onClick={() => selectHotel(hotel.id)} className="bg-[#E91E63] text-white px-5 py-2 rounded-xl text-xs font-bold hover:bg-black transition-colors disabled:opacity-50">Seleccionar</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === 'form' && (
            <div className="p-12 max-w-2xl mx-auto animate-in slide-in-from-left-4">
              <button onClick={() => setStep('hotel-selection')} className="mb-8 flex items-center gap-2 text-slate-800 font-bold text-xs"><ChevronLeft size={16} /> VOLVER A HOTELES</button>
              <h2 className="text-3xl font-bold mb-2">Registro de Titular</h2>
              <p className="text-slate-500 text-sm mb-10 italic">Información para contacto y facturación.</p>
              
              {error && <div className="mb-6 p-4 bg-red-50 text-red-700 text-xs font-bold rounded-xl flex items-center gap-2 animate-bounce"><AlertCircle size={16}/> {error}</div>}

              <form onSubmit={(e) => { e.preventDefault(); setStep('payment'); }} className="space-y-8">
                <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="flex justify-between items-center">
                        <label className="text-xs font-bold uppercase text-slate-500 flex items-center gap-2"><Calendar size={14}/> Fechas de Estancia</label>
                        {formData.fechaEntrada && formData.fechaSalida && (
                             <span className="text-xs font-bold text-[#E91E63] bg-[#E91E63]/10 px-3 py-1 rounded-full">{formData.fechaEntrada} al {formData.fechaSalida} ({calculateNights()} noches)</span>
                        )}
                    </div>
                    
                    <div className="relative">
                        <button 
                            type="button"
                            onClick={() => setShowCalendar(!showCalendar)}
                            className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-left font-bold text-sm hover:border-[#E91E63] transition-colors flex justify-between items-center"
                        >
                            <span>
                                {formData.fechaEntrada ? `Del ${formData.fechaEntrada} al ${formData.fechaSalida || 'Seleccione salida'}` : "Seleccionar Fechas"}
                            </span>
                            <ChevronLeft className={`transform transition-transform ${showCalendar ? '-rotate-90' : 'rotate-0'}`} size={16}/>
                        </button>
                        
                        {showCalendar && (
                            <div className="absolute top-full left-0 w-full mt-2 z-50 animate-in fade-in zoom-in-95">
                                <CustomCalendar 
                                    minDate={eventConfig.minDate}
                                    maxDate={eventConfig.maxDate}
                                    eventStart={eventConfig.eventStart}
                                    eventEnd={eventConfig.eventEnd}
                                    startDate={formData.fechaEntrada}
                                    endDate={formData.fechaSalida}
                                    hotel={hotels.find(h => h.id === formData.hotelId)}
                                    onSelect={(start, end) => {
                                        setFormData({...formData, fechaEntrada: start, fechaSalida: end});
                                        if(start && end) setTimeout(() => setShowCalendar(false), 500);
                                    }}
                                />
                                <div className="text-right mt-2">
                                     <button type="button" onClick={() => setShowCalendar(false)} className="text-[10px] font-bold uppercase text-slate-400 hover:text-[#E91E63]">Cerrar Calendario</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase text-slate-500 ml-1 flex items-center gap-1"><User size={12}/> Nombre</label>
                    <input required className="w-full px-5 py-4 rounded-2xl border border-slate-200 outline-none focus:border-[#E91E63]" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase text-slate-500 ml-1 flex items-center gap-1"><User size={12}/> Apellido</label>
                    <input required className="w-full px-5 py-4 rounded-2xl border border-slate-200 outline-none focus:border-[#E91E63]" value={formData.apellido} onChange={e => setFormData({...formData, apellido: e.target.value})} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase text-slate-500 ml-1 flex items-center gap-1"><Mail size={12}/> Correo Electrónico</label>
                    <input required type="email" className="w-full px-5 py-4 rounded-2xl border border-slate-200 outline-none focus:border-[#E91E63]" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase text-slate-500 ml-1 flex items-center gap-1"><Phone size={12}/> Teléfono</label>
                    <input required type="tel" className="w-full px-5 py-4 rounded-2xl border border-slate-200 outline-none focus:border-[#E91E63]" value={formData.telefono} onChange={e => setFormData({...formData, telefono: e.target.value})} />
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl">
                    <span className="text-xs font-bold uppercase text-slate-500">¿Cuántas habitaciones necesitas?</span>
                    <div className="flex items-center gap-4">
                      <button type="button" onClick={() => updateHabitacionesCount(Math.max(1, formData.habitaciones - 1))} className="w-8 h-8 rounded-full border bg-white flex items-center justify-center font-bold">-</button>
                      <span className="font-bold w-4 text-center">{formData.habitaciones}</span>
                      <button type="button" onClick={() => updateHabitacionesCount(formData.habitaciones + 1)} className="w-8 h-8 rounded-full border bg-white flex items-center justify-center font-bold">+</button>
                    </div>
                  </div>

                  {formData.desgloseHabitaciones.map((hab, idx) => (
                    <div key={idx} className="p-6 border border-slate-100 rounded-[2rem] bg-white shadow-sm space-y-4 animate-in fade-in">
                       <div className="flex justify-between items-center mb-2">
                         <span className="text-[10px] font-black uppercase text-[#E91E63] tracking-widest flex items-center gap-2">Habitación {idx + 1}</span>
                         <div className="flex bg-slate-100 p-1 rounded-lg">
                            <button type="button" onClick={() => {
                              const newDes = [...formData.desgloseHabitaciones];
                              newDes[idx].ocupacion = 'sencilla';
                              newDes[idx].huesped2 = '';
                              setFormData({...formData, desgloseHabitaciones: newDes});
                            }} className={`px-4 py-1 text-[9px] font-bold rounded-md transition-all ${hab.ocupacion === 'sencilla' ? 'bg-white shadow-sm text-[#E91E63]' : 'text-slate-400'}`}>Sencilla</button>
                            <button type="button" onClick={() => {
                              const newDes = [...formData.desgloseHabitaciones];
                              newDes[idx].ocupacion = 'doble';
                              setFormData({...formData, desgloseHabitaciones: newDes});
                            }} className={`px-4 py-1 text-[9px] font-bold rounded-md transition-all ${hab.ocupacion === 'doble' ? 'bg-white shadow-sm text-[#E91E63]' : 'text-slate-400'}`}>Doble</button>
                         </div>
                       </div>
                       <div className="space-y-3">
                        <input required placeholder={`Nombre Huésped 1`} className="w-full px-4 py-3 rounded-xl border border-slate-100 text-sm outline-none focus:border-[#E91E63]" value={hab.huesped1} onChange={e => {
                            const newDes = [...formData.desgloseHabitaciones];
                            newDes[idx].huesped1 = e.target.value;
                            setFormData({...formData, desgloseHabitaciones: newDes});
                        }} />
                        {hab.ocupacion === 'doble' && (
                            <input placeholder={`Nombre Huésped 2 (Opcional)`} className="w-full px-4 py-3 rounded-xl border border-slate-100 text-sm outline-none animate-in slide-in-from-top-2" value={hab.huesped2} onChange={e => {
                                const newDes = [...formData.desgloseHabitaciones];
                                newDes[idx].huesped2 = e.target.value;
                                setFormData({...formData, desgloseHabitaciones: newDes});
                            }} />
                        )}
                       </div>
                    </div>
                  ))}
                </div>
                
                <button disabled={!formData.fechaEntrada || !formData.fechaSalida} type="submit" className="w-full bg-[#E91E63] text-white font-bold py-5 rounded-2xl shadow-xl hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed">Continuar al Pago</button>
              </form>
            </div>
          )}

          {step === 'payment' && (
            <div className="p-12 max-w-xl mx-auto">
               <button onClick={() => setStep('form')} className="mb-10 font-bold text-xs opacity-40 uppercase tracking-widest hover:opacity-100">Regresar</button>
               <h2 className="text-3xl font-bold mb-6 tracking-tight">Confirmación de Pago</h2>
               
               <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 mb-8 space-y-3">
                  <div className="flex justify-between items-center text-sm font-bold text-slate-500">
                    <span>{calculateNights()} noches x {formData.habitaciones} habitación(es)</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-slate-400 border-b border-slate-200 pb-3">
                    <span>{hotels.find(h => h.id === formData.hotelId)?.nombre}</span>
                  </div>
                  
                  {(() => {
                      const breakdown = getDailyBreakdown();
                      const isUniform = breakdown.length > 0 && breakdown.every(d => d.cost === breakdown[0]?.cost);

                      if (isUniform && breakdown.length > 0) {
                          return (
                            <div className="flex justify-between items-center text-sm font-bold text-slate-600">
                                <span>Precio por Noche</span>
                                <span>${breakdown[0].cost.toLocaleString()} MXN</span>
                            </div>
                          );
                      } else if (breakdown.length > 0) {
                          return (
                            <div className="py-2 border-b border-slate-200 border-dashed mb-2">
                                <p className="text-[10px] font-black uppercase text-slate-400 mb-2 flex items-center gap-1"><CalendarDays size={12}/> Detalle de Tarifas</p>
                                <div className="space-y-1">
                                    {breakdown.map((day, idx) => (
                                        <div key={idx} className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-medium">{day.date}</span>
                                            <span className="font-bold text-slate-700">${day.cost.toLocaleString()} MXN</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                          );
                      }
                      return null;
                  })()}

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-lg font-black uppercase">Total a Pagar</span>
                    <span className="text-2xl font-black text-[#E91E63]">${calculateTotal().toLocaleString()} MXN</span>
                  </div>
               </div>

               <div className="bg-[#111] p-10 rounded-[2.5rem] text-white mb-10 shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#E91E63]/20 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                  <div className="flex justify-between items-start mb-16 relative z-10">
                    <div className="w-14 h-10 bg-slate-800 rounded-lg"></div>
                    <div className="text-xl font-bold tracking-tighter italic">Indipris <span className="text-[#E91E63]">Travel</span></div>
                  </div>
                  <div className="text-2xl tracking-[0.3em] mb-10 font-mono font-bold text-center border-b border-white/10 pb-6 relative z-10">
                    {maskCardNumber(cardData.number)}
                  </div>
                  <div className="flex justify-between uppercase text-[10px] font-bold text-slate-500 relative z-10">
                    <span>{cardData.holderName || 'Nombre'} {cardData.holderSurname}</span>
                    <span>{cardData.expiry || 'MM/AA'}</span>
                  </div>
               </div>
               <form onSubmit={handlePaymentSubmit} className="space-y-4">
                  <input required placeholder="Número de Tarjeta" className="w-full px-6 py-5 rounded-2xl border border-slate-200 outline-none" value={cardData.number} onChange={e => setCardData({...cardData, number: e.target.value})} />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <input required placeholder="Nombre Titular" className="w-full px-6 py-5 rounded-2xl border border-slate-200 outline-none" value={cardData.holderName} onChange={e => setCardData({...cardData, holderName: e.target.value})} />
                    <input required placeholder="Apellidos Titular" className="w-full px-6 py-5 rounded-2xl border border-slate-200 outline-none" value={cardData.holderSurname} onChange={e => setCardData({...cardData, holderSurname: e.target.value})} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <input required placeholder="MM / AA" maxLength="5" className="w-full px-6 py-5 rounded-2xl border border-slate-200 outline-none" value={cardData.expiry} onChange={handleExpiryChange} />
                    <input required type="password" placeholder="CVV" maxLength="4" className="w-full px-6 py-5 rounded-2xl border border-slate-200 outline-none" value={cardData.cvv} onChange={e => setCardData({...cardData, cvv: e.target.value})} />
                  </div>
                  <button disabled={loading} type="submit" className="w-full bg-[#E91E63] text-white font-black py-6 rounded-2xl shadow-2xl transition-all flex items-center justify-center gap-2">
                    {loading ? <Loader2 className="animate-spin" /> : "Pagar Ahora"}
                  </button>
               </form>
            </div>
          )}

          {step === 'success' && (
            <div className="p-20 text-center max-w-2xl mx-auto animate-in zoom-in-95 duration-500">
              <div className="w-24 h-24 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-10 shadow-inner"><CheckCircle2 size={56} /></div>
              <h2 className="text-4xl font-black mb-4 uppercase italic tracking-tighter">¡Reserva Exitosa!</h2>
              <p className="text-slate-500 mb-12 italic">Tu estancia para Abastur ha sido confirmada correctamente.</p>
              
              {(() => {
                  const hotelReservado = hotels.find(h => h.id === formData.hotelId);
                  if (hotelReservado) return (
                      <div className="bg-white p-6 rounded-[2rem] shadow-lg border border-slate-100 mb-10 flex items-center gap-6 text-left">
                          <img src={hotelReservado.imagen} className="w-24 h-24 object-cover rounded-2xl" />
                          <div>
                              <h3 className="font-bold text-lg leading-tight">{hotelReservado.nombre}</h3>
                              <p className="text-xs text-slate-400 mb-2">{hotelReservado.direccion}</p>
                              <div className="flex gap-2">
                                <span className="bg-[#E91E63]/10 text-[#E91E63] text-[10px] font-bold px-2 py-1 rounded-md">{formData.habitaciones} Habitaciones</span>
                              </div>
                          </div>
                      </div>
                  );
              })()}

              <div className="bg-slate-50 p-10 rounded-[3rem] text-left space-y-6">
                <div className="flex justify-between items-center"><span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Código de Confirmación</span><span className="text-2xl font-black text-[#E91E63]">{confirmationNumber}</span></div>
                <div className="pt-6 border-t border-slate-200 flex justify-between"><span className="text-xs font-bold uppercase text-slate-400">Titular</span><span className="text-xs font-bold">{formData.nombre} {formData.apellido}</span></div>
              </div>
              <button onClick={() => window.location.reload()} className="mt-12 text-[#E91E63] font-bold border-b-2 border-[#E91E63] pb-1 uppercase text-xs tracking-widest">Nueva Reserva</button>
            </div>
          )}

          {step === 'admin-auth' && (
             <div className="p-20 flex flex-col items-center justify-center h-full animate-in fade-in">
                <div className="bg-slate-50 p-10 rounded-[3rem] w-full max-w-sm text-center border border-slate-100">
                  <div className="bg-[#FFD600] w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"><Lock className="text-[#000]" /></div>
                  <h2 className="text-xl font-bold mb-2 tracking-tight">Acceso Privado</h2>
                  <p className="text-xs text-slate-400 mb-6 uppercase font-bold tracking-widest">Indipris Travel Admin</p>
                  
                  {error && <p className="text-red-500 text-xs font-bold mb-4">{error}</p>}
                  
                  <form onSubmit={checkAdminPin} className="space-y-4">
                     <input type="password" placeholder="••••" maxLength="4" className="w-full text-center text-3xl font-black tracking-[0.5em] py-4 bg-white rounded-2xl outline-none border border-slate-200" value={adminPin} onChange={e => setAdminPin(e.target.value)} />
                     <button type="submit" className="w-full bg-[#222] text-white py-4 rounded-2xl font-bold hover:bg-[#E91E63] transition-colors">Entrar</button>
                     <button type="button" onClick={() => setStep('hotel-selection')} className="text-[10px] text-slate-400 font-bold uppercase tracking-widest pt-2">Regresar al sitio público</button>
                  </form>
                </div>
             </div>
          )}

          {step === 'admin' && (
            <div className="p-8 pb-32 animate-in fade-in">
              {adminView === 'list' && (
                <>
                  <div className="flex justify-between items-center mb-10">
                     <div className="flex items-center gap-4">
                        <button onClick={() => setStep('hotel-selection')} className="bg-slate-100 p-2 rounded-xl hover:bg-slate-200 transition-colors"><ChevronLeft size={20}/></button>
                        <h2 className="text-3xl font-bold italic uppercase text-[#E91E63]">Panel de Control</h2>
                     </div>
                     <div className="flex gap-2">
                        <button onClick={() => setAdminView('config')} className="bg-[#222] text-white px-6 py-3 rounded-2xl text-[10px] font-bold flex items-center gap-2"><Edit3 size={14}/> CONFIGURAR EVENTO</button>
                        <button onClick={handleAddHotel} className="bg-black text-white px-6 py-3 rounded-2xl text-[10px] font-bold"><Plus size={16} /></button>
                     </div>
                  </div>
                  <div className="grid gap-4">
                    {hotels.map(h => (
                      <div key={h.id} className="bg-white border border-slate-100 p-6 rounded-3xl flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-4">
                           <img src={h.imagen} className="w-16 h-16 object-cover rounded-xl" />
                           <div>
                            <h4 className="font-bold text-sm">{h.nombre}</h4>
                            <p className="text-[9px] text-slate-400 uppercase font-black">{h.id}</p>
                           </div>
                        </div>
                        <div className="flex gap-2">
                           <button onClick={() => { setSelectedAdminHotel(h); setAdminView('edit-stock'); }} className="bg-[#E91E63]/10 text-[#E91E63] px-4 py-2 rounded-xl text-[10px] font-bold">STOCK / TARIFAS</button>
                           <button onClick={() => { setSelectedAdminHotel(h); setAdminView('edit-details'); }} className="bg-slate-50 p-3 rounded-xl hover:bg-slate-100 transition-colors"><Settings size={18} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {adminView === 'config' && (
                  <div className="animate-in slide-in-from-left-4 max-w-2xl">
                     <button onClick={() => setAdminView('list')} className="mb-8 font-bold text-xs text-slate-400 uppercase flex items-center gap-2"><ArrowLeft size={14}/> VOLVER AL PANEL</button>
                     <h2 className="text-2xl font-bold mb-8 italic">Configuración del Evento</h2>
                     
                     <form onSubmit={handleUpdateConfig} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase">Nombre del Evento</label>
                            <input className="w-full p-4 rounded-xl border bg-white" value={eventConfig.eventName} onChange={e => setEventConfig({...eventConfig, eventName: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase">Subtítulo</label>
                            <input className="w-full p-4 rounded-xl border bg-white" value={eventConfig.eventSubtitle} onChange={e => setEventConfig({...eventConfig, eventSubtitle: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase">Nombre de la Sede</label>
                            <input className="w-full p-4 rounded-xl border bg-white" value={eventConfig.venueName} onChange={e => setEventConfig({...eventConfig, venueName: e.target.value})} />
                        </div>

                        <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                            <div>
                                <h3 className="text-xs font-bold uppercase mb-4 text-[#E91E63]">Fechas Oficiales del Evento</h3>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-slate-400">Inicio Evento</label>
                                    <input type="date" className="w-full p-4 rounded-xl border bg-white" value={eventConfig.eventStart} onChange={e => setEventConfig({...eventConfig, eventStart: e.target.value})} />
                                    <label className="text-[10px] font-bold uppercase text-slate-400">Fin Evento</label>
                                    <input type="date" className="w-full p-4 rounded-xl border bg-white" value={eventConfig.eventEnd} onChange={e => setEventConfig({...eventConfig, eventEnd: e.target.value})} />
                                </div>
                            </div>
                            <div>
                                <h3 className="text-xs font-bold uppercase mb-4 text-[#E91E63]">Rango Permitido (Reservas)</h3>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-slate-400">Fecha Mínima (Inicio - días)</label>
                                    <input type="date" className="w-full p-4 rounded-xl border bg-white" value={eventConfig.minDate} onChange={e => setEventConfig({...eventConfig, minDate: e.target.value})} />
                                    <label className="text-[10px] font-bold uppercase text-slate-400">Fecha Máxima (Fin + días)</label>
                                    <input type="date" className="w-full p-4 rounded-xl border bg-white" value={eventConfig.maxDate} onChange={e => setEventConfig({...eventConfig, maxDate: e.target.value})} />
                                </div>
                            </div>
                        </div>

                        <button disabled={loading} className="w-full bg-black text-white py-4 rounded-xl font-bold uppercase text-xs tracking-widest flex items-center justify-center gap-2">
                            {loading ? <Loader2 className="animate-spin" /> : <><Save size={16}/> GUARDAR CONFIGURACIÓN</>}
                        </button>
                     </form>
                  </div>
              )}

              {adminView === 'edit-details' && selectedAdminHotel && (
                <div className="animate-in slide-in-from-left-4">
                   <div className="flex justify-between items-center mb-8">
                     <button onClick={() => setAdminView('list')} className="font-bold text-xs text-slate-400 uppercase flex items-center gap-2"><ArrowLeft size={14}/> VOLVER AL PANEL</button>
                     <button onClick={handleDeleteHotel} className="bg-red-50 text-red-500 px-4 py-2 rounded-xl text-[10px] font-bold flex items-center gap-2 hover:bg-red-500 hover:text-white transition-colors"><Trash2 size={14}/> ELIMINAR HOTEL</button>
                   </div>
                   
                   <h2 className="text-2xl font-bold mb-8 italic">Editar Información</h2>
                   
                   <form onSubmit={handleUpdateHotelDetails} className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase">Nombre del Hotel</label>
                        <input className="w-full p-4 rounded-xl border bg-white" value={selectedAdminHotel.nombre} onChange={e => setSelectedAdminHotel({...selectedAdminHotel, nombre: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase">URL Imagen</label>
                        <input className="w-full p-4 rounded-xl border bg-white" value={selectedAdminHotel.imagen} onChange={e => setSelectedAdminHotel({...selectedAdminHotel, imagen: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase text-[#E91E63] flex items-center gap-1"><StickyNote size={12}/> Nota de Estilo (Opcional)</label>
                        <input className="w-full p-4 rounded-xl border bg-white" placeholder="Ej. Arquitectura Legorreta" value={selectedAdminHotel.nota || ''} onChange={e => setSelectedAdminHotel({...selectedAdminHotel, nota: e.target.value})} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase">Latitud</label>
                            <input type="number" step="any" className="w-full p-4 rounded-xl border bg-white" 
                              value={selectedAdminHotel.lat || ''} 
                              onChange={e => {
                                const val = parseFloat(e.target.value);
                                setSelectedAdminHotel({...selectedAdminHotel, lat: isNaN(val) ? 0 : val});
                              }} 
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase">Longitud</label>
                            <input type="number" step="any" className="w-full p-4 rounded-xl border bg-white" 
                              value={selectedAdminHotel.lng || ''} 
                              onChange={e => {
                                const val = parseFloat(e.target.value);
                                setSelectedAdminHotel({...selectedAdminHotel, lng: isNaN(val) ? 0 : val});
                              }}
                            />
                        </div>
                      </div>
                      <button disabled={loading} className="w-full bg-black text-white py-4 rounded-xl font-bold uppercase text-xs tracking-widest flex items-center justify-center gap-2">
                        {loading ? <Loader2 className="animate-spin" /> : <><Save size={16}/> GUARDAR CAMBIOS</>}
                      </button>
                   </form>
                </div>
              )}

              {adminView === 'edit-stock' && selectedAdminHotel && (
                <div className="animate-in slide-in-from-right-4">
                   <button onClick={() => setAdminView('list')} className="mb-8 font-bold text-xs text-slate-400 uppercase flex items-center gap-2"><ArrowLeft size={14}/> VOLVER AL PANEL</button>
                   <div className="flex items-center gap-4 mb-8">
                        <img src={selectedAdminHotel.imagen} className="w-16 h-16 object-cover rounded-xl" />
                        <div>
                            <h2 className="text-2xl font-bold italic uppercase">Gestión de Tarifas</h2>
                            <p className="text-xs text-slate-400">{selectedAdminHotel.nombre}</p>
                        </div>
                   </div>

                   {/* TARJETA MAESTRA (EDICIÓN MASIVA) */}
                   <div className="bg-[#111] text-white p-6 rounded-[2rem] mb-10 shadow-2xl border-l-8 border-[#FFD600] relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-[#FFD600]/10 rounded-full -mr-16 -mt-16 blur-xl"></div>
                        <div className="relative z-10">
                            <div className="flex items-center gap-2 mb-4">
                                <Copy size={16} className="text-[#FFD600]" />
                                <h3 className="font-bold text-sm uppercase tracking-widest text-[#FFD600]">Tarjeta Maestra (Edición Masiva)</h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-6 max-w-md">
                                Esta herramienta <strong>sobrescribirá</strong> el inventario de todos los días del evento ({eventConfig.minDate} al {eventConfig.maxDate}). Úsala para inicializar o resetear valores rápidamente.
                            </p>
                            <div className="grid grid-cols-3 gap-4 mb-6">
                                <div>
                                    <label className="text-[9px] uppercase text-slate-500 block mb-1 font-bold">Stock Diario</label>
                                    <input type="number" className="w-full bg-[#222] border border-[#333] rounded-lg p-3 text-white font-bold text-center focus:border-[#E91E63] outline-none transition-colors" value={masterStock} onChange={(e) => setMasterStock(e.target.value)} />
                                </div>
                                <div>
                                    <label className="text-[9px] uppercase text-slate-500 block mb-1 font-bold">$ Sencilla</label>
                                    <input type="number" className="w-full bg-[#222] border border-[#333] rounded-lg p-3 text-white font-bold text-center focus:border-[#E91E63] outline-none transition-colors" value={masterSingle} onChange={(e) => setMasterSingle(e.target.value)} />
                                </div>
                                <div>
                                    <label className="text-[9px] uppercase text-slate-500 block mb-1 font-bold">$ Doble</label>
                                    <input type="number" className="w-full bg-[#222] border border-[#333] rounded-lg p-3 text-white font-bold text-center focus:border-[#E91E63] outline-none transition-colors" value={masterDouble} onChange={(e) => setMasterDouble(e.target.value)} />
                                </div>
                            </div>
                            <button onClick={handleApplyMasterSettings} className="w-full bg-[#E91E63] hover:bg-white hover:text-black text-white py-4 rounded-xl font-bold text-xs uppercase transition-all flex items-center justify-center gap-2 shadow-lg">
                                <RotateCcw size={14} /> Aplicar y Generar Días
                            </button>
                        </div>
                   </div>

                   {/* GRID DE DÍAS (GENERADO DINÁMICAMENTE) */}
                   <h3 className="text-sm font-bold uppercase mb-4 text-slate-400 flex items-center gap-2"><CalendarDays size={14}/> Edición Individual por Día</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {getAdminDateRange().map(date => {
                          const dayData = selectedAdminHotel.stock_por_dia?.[date] || { disponible: 0, precioSencilla: 0, precioDoble: 0 };
                          return (
                            <div key={date} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:border-[#E91E63] transition-colors group">
                                <p className="text-[10px] font-black text-slate-400 mb-4 border-b border-slate-100 pb-2 flex justify-between uppercase group-hover:text-[#E91E63]">
                                        <span>{date}</span>
                                        <span className="text-[#E91E63]">MXN</span>
                                </p>
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="space-y-1">
                                        <label className="text-[8px] font-bold uppercase text-slate-400">Stock</label>
                                        <input type="number" className="w-full p-2 rounded-lg border bg-slate-50 font-bold text-xs outline-none focus:ring-1 focus:ring-blue-500" value={dayData.disponible} onChange={e => handleUpdateDailyData(date, 'disponible', e.target.value)} />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[8px] font-bold uppercase text-[#E91E63]">Sencilla</label>
                                        <input type="number" className="w-full p-2 rounded-lg border bg-slate-50 font-bold text-xs outline-none focus:ring-1 focus:ring-[#E91E63]" value={dayData.precioSencilla} onChange={e => handleUpdateDailyData(date, 'precioSencilla', e.target.value)} />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[8px] font-bold uppercase text-slate-800">Doble</label>
                                        <input type="number" className="w-full p-2 rounded-lg border bg-slate-50 font-bold text-xs outline-none focus:ring-1 focus:ring-slate-800" value={dayData.precioDoble} onChange={e => handleUpdateDailyData(date, 'precioDoble', e.target.value)} />
                                    </div>
                                </div>
                            </div>
                          );
                      })}
                   </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* MAPA PERSISTENTE (Oculto via CSS en vez de desmontaje) */}
        <div className={`hidden lg:block lg:w-[45%] h-full bg-slate-100 relative border-l border-slate-100 overflow-hidden ${step === 'hotel-selection' ? '' : '!hidden'}`}>
            <div ref={mapRef} className="w-full h-full min-h-[500px]"></div>
            
            {activeMapHotel && step === 'hotel-selection' && (
              <div className="absolute bottom-8 left-8 right-8 z-[1002] bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden animate-in slide-in-from-bottom-6 duration-500">
                <div className="flex h-44">
                  <img src={activeMapHotel.imagen} className="w-[40%] object-cover" />
                  <div className="p-7 flex-1 flex flex-col justify-between">
                      <div className="flex justify-between items-start">
                        <div>
                            <h4 className="font-bold text-sm italic mb-1">{activeMapHotel.nombre}</h4>
                            <div className="flex items-center gap-1 text-[10px] text-slate-400"><MapPin size={10}/> {activeMapHotel.direccion}</div>
                        </div>
                        <X size={20} className="text-slate-300 cursor-pointer hover:text-[#E91E63]" onClick={() => setActiveMapHotel(null)} />
                      </div>
                      <div className="flex justify-between items-end">
                        <div className="space-y-1">
                            <p className="text-[9px] font-black uppercase text-slate-400">Desde</p>
                            <span className="font-bold text-lg text-[#E91E63] tracking-tighter">${activeMapHotel.stock_por_dia?.[eventConfig.eventStart]?.precioSencilla || activeMapHotel.precio}</span>
                        </div>
                        <button onClick={() => selectHotel(activeMapHotel.id)} className="bg-black text-white px-6 py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-[#E91E63] transition-colors">RESERVAR</button>
                      </div>
                  </div>
                </div>
              </div>
            )}
        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 10px; }
        .gm-style-mtc, .gm-svpc, .gm-fullscreen-control { display: none !important; }
        .animate-bounce { animation: bounce 1s infinite; }
        @keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
      `}</style>
    </div>
  );
}