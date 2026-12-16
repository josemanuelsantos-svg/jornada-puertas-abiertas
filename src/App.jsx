import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  getDocs,
  deleteDoc,
  doc,
  setDoc,
  updateDoc,
  increment,
  Timestamp,
} from 'firebase/firestore';
import {
  Calendar, Clock, Users, CheckCircle, Download, Trash2, Search,
  School, ChevronRight, User, Mail, Phone, Baby, Lock, MapPin,
  Globe, BookOpen, Info, Star, ChevronDown, ChevronUp,
  Waves, Utensils, Cpu, Mic, Brain, Languages,
  FlaskConical, Sparkles, Move, GraduationCap,
  Instagram, Printer, CalendarPlus, Coffee,
  FileText, AlertCircle, Map as MapIcon, Sun,
  Ban, Settings, Navigation,
  PlusCircle, X, HeartHandshake, ShieldCheck,
  ClipboardCopy, AlertTriangle, Send,  Check, Copy,
  ChevronLeft, Maximize2, BellRing, MailCheck, SlidersHorizontal,
  ArrowUpRight, Eye, QrCode, UserCheck, CalendarCheck,
  Compass, Ticket, Share2, BarChart3, Filter, RefreshCw, MessageCircle
} from 'lucide-react';

// --- Configuración de Firebase (HÍBRIDA: PREVIEW + PRODUCCIÓN) ---
const getFirebaseConfig = () => {
  if (typeof window !== 'undefined' && window.__firebase_config) {
    return JSON.parse(window.__firebase_config);
  }
  return {
    apiKey: 'AIzaSyAeiZxdEoAhjCxk2jhVOKc_A7Ag7a455QM',
    authDomain: 'inscripciones-jpa.firebaseapp.com',
    projectId: 'inscripciones-jpa',
    storageBucket: 'inscripciones-jpa.firebasestorage.app',
    messagingSenderId: '929100613235',
    appId: '1:929100613235:web:6677b72ffe6d74efa5cc06',
  };
};

const app = initializeApp(getFirebaseConfig());
const auth = getAuth(app);
const db = getFirestore(app);

const appId =
  typeof window !== 'undefined' && window.__app_id
    ? window.__app_id
    : 'inscripciones-web-publica';

// --- Constantes de Colecciones ---
const COLLECTION_NAME = 'open_house_registrations_v2_sanbuenaventura';
const CONFIG_COLLECTION_NAME = 'open_house_slots_config_v1';
const SLOTS_COLLECTION_NAME = 'open_house_slots_data_v1';
const SETTINGS_DOC_ID = 'site_settings_v1';
const OCCUPANCY_DOC_ID = 'slot_occupancy_v1';

// --- Constantes de la App (Clave protegida mediante hash SHA-256, nunca en texto plano) ---
const ADMIN_KEY_SHA256 = '2e5290cc115ba0ad4e26b3958d9bdd58f4c21c2a6355f3139718d624af47f8f3';
const DEFAULT_CONTACT_EMAIL = 'infantil@sanbuenaventura.org';

const verifyAdminKeyHash = async (plainText) => {
  if (!plainText || typeof window === 'undefined' || !window.crypto?.subtle) return false;
  const encoder = new TextEncoder();
  const data = encoder.encode(plainText);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return hashHex === ADMIN_KEY_SHA256;
};
const INSTAGRAM_URL = 'https://www.instagram.com/cs_buenaventura/?hl=es';
const LOGO_URL = 'https://i.ibb.co/FLS9ybLj/cropped-Colegio-1.png';
const MICOLE_URL = 'https://www.micole.net/madrid/madrid/colegio-san-buenaventura';

// Fechas oficiales 2027 (Infantil y Primaria; todas editables, cerrables o eliminables desde el Panel de Administración)
const DEFAULT_EI_EP_SLOTS = [
  { id: 'def27_1', date: '2027-02-11', label: 'Jueves 11 de Febrero', times: ['09:10'], group: 'EI_EP', capacity: 20 },
  { id: 'def27_2', date: '2027-02-17', label: 'Miércoles 17 de Febrero', times: ['14:20'], group: 'EI_EP', capacity: 20 },
  { id: 'def27_3', date: '2027-02-23', label: 'Martes 23 de Febrero', times: ['09:10'], group: 'EI_EP', capacity: 20 },
  { id: 'def27_4', date: '2027-02-26', label: 'Viernes 26 de Febrero', times: ['14:20'], group: 'EI_EP', capacity: 20 },
  { id: 'def27_5', date: '2027-03-01', label: 'Lunes 01 de Marzo', times: ['14:20'], group: 'EI_EP', capacity: 20 },
  { id: 'def27_6', date: '2027-03-03', label: 'Miércoles 03 de Marzo', times: ['09:10'], group: 'EI_EP', capacity: 20 },
];
const DEFAULT_ESO_SLOTS = [];

const HIGH_DEMAND_THRESHOLD = 10;
const DEFAULT_MAX_CAPACITY = 20;

// Reseñas reales 5/5 verificadas online (citas literales con fuente oficial)
const VERIFIED_REVIEWS = [
  {
    author: 'P. P.',
    rating: 5,
    source: 'Google Review · Micole',
    url: MICOLE_URL,
    text: 'Cada día resulta más evidente que los franciscanos conventuales están haciendo una labor memorable en Batán. Es un colegio de referencia para todo Madrid. Siendo tan grande no deja de tener un ambiente cercano y familiar. Se preocupan por cada alumno con una sinceridad y una delicadeza ejemplares. Absolutamente recomendable.',
  },
  {
    author: 'M. M.',
    rating: 5,
    source: 'Google Review · Micole',
    url: MICOLE_URL,
    text: 'Solo tengo buenas palabras para el colegio. Mi hija mayor ya terminó pero guarda maravillosos recuerdos. Con mi hija pequeña, estudiante de ESO, el apoyo de todo el profesorado ha sido increíble. Han conseguido que se sintiera motivada y arropada en momentos muy complicados. Hemos recibido un trato personal magnífico.',
  },
  {
    author: 'F. C.',
    rating: 5,
    source: 'Google Review · Micole',
    url: MICOLE_URL,
    text: 'Fantástico colegio, trato espectacular a los alumnos, ambiente increíble, gran nivel como se puede ver en la nota de selectividad. Trabajo por proyectos, gran nivel en competencia digital. ¡El mejor colegio de la zona!',
  },
  {
    author: 'R. G. T.',
    rating: 5,
    source: 'Google Review · Micole',
    url: MICOLE_URL,
    text: 'Estudié en este colegio y ahora mis hijas también acuden a él y hasta ahora estoy muy satisfecho con la formación que están recibiendo. Además, la variedad de actividades extraescolares y las instalaciones son muy buenas.',
  },
];

const DEFAULT_SETTINGS = {
  bannerText: 'Jornadas de Puertas Abiertas · Colegio San Buenaventura Madrid',
  bannerHighlight: 'Admisión 27-28: Del 3 al 17 de marzo',
  countdownDate: '',
  countdownTitle: 'Cuenta atrás para el inicio de admisión',
  emailProvider: 'webhook',
  webhookUrl:
    'https://script.google.com/macros/s/AKfycbwAsfxepWoaGuG1x6VIM_PocXiRCrikRs7E7AS56NYutZOeu6XkFSk--opK3OcyIHOrYQ/exec',
  emailjsServiceId: '',
  emailjsTemplateId: '',
  emailjsPublicKey: '',
};

const driveImg = (id) => `https://drive.google.com/thumbnail?id=${id}&sz=w800`;

const HERO_SPOTLIGHTS = [
  {
    tag: 'Infantil 3–5 años',
    title: 'Aprender a través del movimiento y la manipulación',
    desc: 'Psicomotricidad vivencial, matemáticas manipulativas (EMAT), rincones y proyectos con las familias.',
    img: '/photos/psicomotricidad.jpg',
    icon: Baby,
  },
  {
    tag: 'Ideario Franciscano',
    title: 'Pastoral y cursos hermanados',
    desc: 'Todos los cursos del colegio están hermanados: mayores y pequeños crecen juntos en un ambiente familiar.',
    img: driveImg('1fxG5TVYOY-UDoY_zzpbZ1TQzYK8QfQVv'),
    icon: Sparkles,
  },
  {
    tag: 'Inglés desde 3 años',
    title: 'Especialistas y Auxiliares Nativos',
    desc: 'Aprendizaje natural de la lengua extranjera desde Infantil con auxiliares de conversación.',
    img: driveImg('1i9ntnOInqsvFdalZa_O0nYdS-ZletCAz'),
    icon: Languages,
  },
  {
    tag: 'Cuidado y Deporte',
    title: 'Cocina Propia y Piscina Cubierta',
    desc: 'Menús elaborados cada día en el centro, Madrugadores desde las 7:00 y natación en el colegio.',
    img: '/photos/piscina.jpg',
    icon: Waves,
  },
];

// Horarios reales y conciliación por etapa
const DAY_IN_LIFE_DATA = [
  {
    id: 'infantil',
    label: 'Infantil (3–5 años)',
    recommendedGrade: 'Infantil 3 años',
    birthHint: 'Nacidos en 2022–2024',
    tagline: 'Jornada partida · Apertura de puertas a las 08:35',
    timeline: [
      { hour: '07:00 – 08:45', title: 'Madrugadores', desc: 'Servicio opcional de acogida temprana antes del comienzo de las clases.' },
      { hour: '08:45 – 12:15', title: 'Clases de mañana', desc: 'Apertura de puertas a las 08:35 para entrar con tranquilidad al aula.' },
      { hour: '12:15 – 14:00', title: 'Comedor escolar', desc: 'Cocina propia en el colegio con menús diarios y dietas adaptadas.' },
      { hour: '14:00 – 16:00', title: 'Clases de tarde', desc: 'Continuación de la jornada escolar hasta la salida de las 16:00.' },
      { hour: 'Desde 16:00', title: 'Extraescolares y ampliaciones', desc: 'Actividades extraescolares y opción de horario ampliado para las familias.' },
    ],
  },
  {
    id: 'primaria',
    label: 'Primaria (6–11 años)',
    recommendedGrade: '1º Primaria',
    birthHint: 'Nacidos en 2016–2021',
    tagline: 'Jornada partida · Comedor propio y extraescolares',
    timeline: [
      { hour: '07:00 – 08:45', title: 'Madrugadores', desc: 'Servicio opcional de acogida temprana para facilitar la conciliación.' },
      { hour: '09:00 – 12:30', title: 'Clases de mañana', desc: 'Bloque lectivo de mañana en Educación Primaria.' },
      { hour: '12:30 – 14:15', title: 'Comedor y patio', desc: 'Comedor con cocina propia en el centro y tiempo de descanso.' },
      { hour: '14:15 – 16:15', title: 'Clases de tarde', desc: 'Bloque lectivo de tarde hasta la salida de las 16:15.' },
      { hour: 'Desde 16:15', title: 'Extraescolares y ampliaciones', desc: 'Oferta de actividades deportivas, culturales y horario ampliado.' },
    ],
  },
  {
    id: 'eso',
    label: 'ESO (12–15 años)',
    recommendedGrade: '1º ESO',
    birthHint: 'Nacidos en 2012–2015',
    tagline: 'Jornada continuada de mañana',
    timeline: [
      { hour: '08:15 – 14:15', title: 'Jornada continuada', desc: 'Horario lectivo seguido de mañana en Educación Secundaria.' },
      { hour: 'Mediodía', title: 'Comedor opcional', desc: 'Posibilidad de quedarse al comedor escolar con cocina propia.' },
      { hour: 'Tarde', title: 'Extraescolares y deporte', desc: 'Actividades deportivas y complementarias al terminar las clases.' },
    ],
  },
  {
    id: 'bachillerato',
    label: 'Bachillerato (16–18 años)',
    recommendedGrade: '1º Bachillerato',
    birthHint: 'Nacidos en 2010–2011',
    tagline: 'Jornada continuada · Visitas individuales por correo',
    timeline: [
      { hour: '08:15 – 14:15', title: 'Jornada continuada', desc: 'Horario lectivo de mañana en Ciencias y Tecnología o Ciencias Sociales.' },
      { hour: 'Mediodía', title: 'Comedor opcional', desc: 'Servicio de comedor disponible para el alumnado que lo necesite.' },
      { hour: 'A concertar', title: 'Visitas individuales', desc: 'Concertadas directamente escribiendo a coordinacion.bachillerato@sanbuenaventura.org.' },
    ],
  },
];

const VISIT_INTEREST_TOPICS = [
  'Cocina propia y alergias',
  'Servicio de Madrugadores',
  'Piscina en Educación Física',
  'Inglés y auxiliares nativos',
  'EMAT / ABP / Robótica',
  'Departamento de Orientación',
  'Admisión (3 al 17 de marzo)',
  'Vengo para varios hermanos',
];

const EDUCATIONAL_STAGES = [
  {
    id: 'infantil',
    name: 'Ed. Infantil',
    ages: '3 a 6 años',
    schedule: '08:45–12:15 y 14:00–16:00 · Puertas 08:35 · Madrugadores 07:00–08:45 · Extraescolares desde 16:00',
    badge: 'EMAT, rincones y estimulación',
    color: 'from-emerald-600 to-teal-600',
    pillBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: Baby,
    photo: driveImg('1i9ntnOInqsvFdalZa_O0nYdS-ZletCAz'),
    photoCaption: 'Infantil disfrutando al aire libre en el patio del colegio',
    defaultGrade: 'Infantil 3 años',
    coordinator: 'Elena Díaz (Coord. Infantil) · coordinacion.infantil@sanbuenaventura.org',
    summary:
      'Una pedagogía viva centrada en el trabajo basado en proyectos con mucha participación de las familias, respetando el ritmo y la curiosidad de cada niño.',
    highlights: [
      {
        title: 'Aprendizaje manipulativo (EMAT) y Rincones',
        desc: 'Aprendizaje por medio de la manipulación, especialmente en matemáticas (EMAT), junto al trabajo por rincones y proyectos con participación familiar.',
      },
      {
        title: 'Aprendizaje por medio del movimiento',
        desc: 'La psicomotricidad vivencial, la movilidad y los bits enciclopédicos son uno de nuestros pilares para estimular el desarrollo motor y neurológico.',
      },
      {
        title: 'Robótica e Inglés con nativos',
        desc: 'Iniciación a la robótica educativa y aprendizaje del inglés con profesorado especialista y auxiliares de conversación.',
      },
      {
        title: 'Pastoral y todos los cursos hermanados',
        desc: 'Todos los cursos del colegio están hermanados entre sí dentro de un proyecto de pastoral que cuida la identidad personal y la apertura a la trascendencia.',
      },
    ],
  },
  {
    id: 'primaria',
    name: 'Ed. Primaria',
    ages: '6 a 12 años',
    schedule: '09:00–12:30 y 14:15–16:15 · Madrugadores 07:00–08:45 · Extraescolares desde 16:15',
    badge: 'ABP, gamificación y robótica',
    color: 'from-blue-600 to-indigo-600',
    pillBg: 'bg-blue-50 text-blue-800 border-blue-200',
    icon: BookOpen,
    photo: driveImg('1h1cPNVg3FFzJmkLeeV223rTuz0mXpJVY'),
    photoCaption: 'Trabajo cooperativo y proyecto digital en las aulas de Primaria',
    defaultGrade: '1º Primaria',
    coordinator: 'José Manuel Santos (Dir. Infantil y Primaria) · Rubén Recio (Coord.) · coordinacion.primaria@sanbuenaventura.org',
    summary:
      'Unimos motivación y solidez académica a través de metodologías activas, deporte diario y un acompañamiento cercano en cada curso.',
    highlights: [
      {
        title: 'ABP y Gamificación',
        desc: 'Aprendizaje Basado en Proyectos y dinámicas de gamificación que despiertan el interés y conectan las materias.',
      },
      {
        title: 'Robótica, Proyecto Digital y Ajedrez',
        desc: 'Competencia digital progresiva, robótica educativa y Ajedrez para entrenar la lógica, la memoria y la concentración.',
      },
      {
        title: 'Piscina integrada en Educación Física',
        desc: 'Natación dentro del horario escolar en nuestra piscina cubierta propia, fomentando hábitos saludables.',
      },
      {
        title: 'Inglés con especialistas y nativos',
        desc: 'Inmersión progresiva en lengua extranjera con profesorado especialista y auxiliares de conversación.',
      },
    ],
  },
  {
    id: 'eso',
    name: 'Ed. Secundaria (ESO)',
    ages: '12 a 16 años',
    schedule: 'Jornada Continuada · 08:15 a 14:15',
    badge: 'ApS, radio/podcast y robótica',
    color: 'from-indigo-700 to-violet-700',
    pillBg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    icon: School,
    photo: driveImg('1XL4Q9WKQoL1jTkRKR_hcs22CG24MtbYK'),
    photoCaption: 'Acompañamiento cercano y proyectos reales en Secundaria',
    defaultGrade: '1º ESO',
    coordinator: 'Luis F. Redruello (Dir. Secundaria y Bachillerato) · secundaria@sanbuenaventura.org',
    summary:
      'Acompañamos la madurez académica y humana del alumnado combinando compromiso social, comunicación, tecnología y deporte.',
    highlights: [
      {
        title: 'Aprendizaje-Servicio (ApS)',
        desc: 'Proyectos solidarios reales donde el alumnado aprende aplicando sus conocimientos al servicio de la comunidad.',
      },
      {
        title: 'Proyecto de Radio y Podcast',
        desc: 'Estudio propio de radio escolar para potenciar la oratoria, el pensamiento crítico y la comunicación audiovisual.',
      },
      {
        title: 'Robótica y Piscina en EF',
        desc: 'Continuidad de la robótica aplicada en el aula y práctica deportiva en nuestra piscina cubierta.',
      },
      {
        title: 'Orientación y acompañamiento cercano',
        desc: 'Seguimiento académico y personal individualizado con el equipo docente y el Departamento de Orientación.',
      },
    ],
  },
  {
    id: 'bachillerato',
    name: 'Bachillerato',
    ages: '16 a 18 años',
    schedule: 'Jornada Continuada · 08:15 a 14:15 · Visitas 100% individuales por correo',
    badge: '100% aprobados en EvAU',
    color: 'from-amber-600 to-orange-600',
    pillBg: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: GraduationCap,
    photo: driveImg('1-2JAttS0y_nNmL9nM3mkNHLEJ3QAta2c'),
    photoCaption: 'Prácticas científicas en el laboratorio de Bachillerato',
    defaultGrade: '1º Bachillerato',
    coordinator: 'Philippe Saint-Nard (Coord.) · coordinacion.bachillerato@sanbuenaventura.org',
    summary:
      'Excelencia académica demostrada con un 100% de aprobados en EvAU, acompañamiento vocacional continuo y visitas completamente individuales.',
    highlights: [
      {
        title: 'Ciencias y Tecnología · Ciencias Sociales',
        desc: 'Impartimos las modalidades de Ciencias y Tecnología y Humanidades y Ciencias Sociales con seguimiento cercano.',
      },
      {
        title: '100% de aprobados en la EvAU',
        desc: 'Preparación rigurosa y personalizada orientada al acceso universitario y a los estudios superiores.',
      },
      {
        title: 'Hermanamientos y Orientación Profesional',
        desc: 'Proyectos de hermanamiento entre etapas y orientación profesional y universitaria adaptada a cada alumno.',
      },
      {
        title: 'Visitas individuales por correo',
        desc: 'Las entrevistas de Bachillerato se conciertan directamente escribiendo a coordinacion.bachillerato@sanbuenaventura.org.',
      },
    ],
  },
];

const FACILITIES_IMAGES = [
  {
    id: 6,
    cat: 'Infantil y Cuidado',
    title: 'Aulas de Infantil',
    subtitle: 'Espacios cálidos, luminosos y seguros',
    img: '/photos/aulas-infantil.jpg',
    icon: Baby,
  },
  {
    id: 5,
    cat: 'Infantil y Cuidado',
    title: 'Aula de Psicomotricidad',
    subtitle: 'Psicomotricidad vivencial y estimulación temprana',
    img: '/photos/psicomotricidad.jpg',
    icon: Move,
  },
  {
    id: 4,
    cat: 'Infantil y Cuidado',
    title: 'Comedor con Cocina Propia',
    subtitle: 'Menús saludables elaborados cada día',
    img: '/photos/comedor.jpg',
    icon: Utensils,
  },
  {
    id: 8,
    cat: 'Deporte',
    title: 'Piscina Cubierta',
    subtitle: 'Natación integrada en el horario escolar',
    img: '/photos/piscina.jpg',
    icon: Waves,
  },
  {
    id: 1,
    cat: 'Identidad',
    title: 'Capilla · Cristo de San Damián',
    subtitle: 'Espacio de interioridad, pastoral y valores franciscanos',
    img: '/photos/capilla.jpg',
    icon: Sparkles,
  },
  {
    id: 13,
    cat: 'Identidad',
    title: 'Iglesia del Colegio',
    subtitle: 'Encuentros, celebraciones y vida en comunidad',
    img: '/photos/iglesia.jpg',
    icon: Sparkles,
  },
  {
    id: 7,
    cat: 'Deporte',
    title: 'Patios y Zonas Deportivas',
    subtitle: 'Convivencia, deporte y aire libre',
    img: '/photos/patios.jpg',
    icon: Sun,
  },
  {
    id: 9,
    cat: 'Innovación',
    title: 'Laboratorio STEAM',
    subtitle: 'Robótica, programación y diseño 3D',
    img: '/photos/steam.jpg',
    icon: Cpu,
  },
  {
    id: 2,
    cat: 'Innovación',
    title: 'Radio y Podcast Escolar',
    subtitle: 'Oratoria y comunicación en el colegio',
    img: '/photos/radio.jpg',
    icon: Mic,
  },
  {
    id: 3,
    cat: 'Innovación',
    title: 'Lab. de Ciencias',
    subtitle: 'Experimentación práctica y sensores digitales',
    img: '/photos/ciencias.jpg',
    icon: FlaskConical,
  },
  {
    id: 10,
    cat: 'Deporte',
    title: 'Sala de Ocio y Convivencia',
    subtitle: 'Murales, futbolín, ping-pong y encuentro entre alumnos',
    img: driveImg('1TlU2FhPbr-qdKBzLI8fpl9sN3xIuN9E6'),
    icon: Users,
  },
  {
    id: 11,
    cat: 'Identidad',
    title: 'Día de la Paz y Convivencia',
    subtitle: 'Celebraciones compartidas que unen a todo el colegio',
    img: driveImg('1fxG5TVYOY-UDoY_zzpbZ1TQzYK8QfQVv'),
    icon: HeartHandshake,
  },
  {
    id: 12,
    cat: 'Innovación',
    title: 'Prácticas en Laboratorio',
    subtitle: 'Experimentación real en Ciencias y Bachillerato',
    img: driveImg('1-2JAttS0y_nNmL9nM3mkNHLEJ3QAta2c'),
    icon: FlaskConical,
  },
];

const GRADES = [
  'Infantil 3 años',
  'Infantil 4 años',
  'Infantil 5 años',
  '1º Primaria',
  '2º Primaria',
  '3º Primaria',
  '4º Primaria',
  '5º Primaria',
  '6º Primaria',
  '1º ESO',
  '2º ESO',
  '3º ESO',
  '4º ESO',
  '1º Bachillerato',
  '2º Bachillerato',
];

const STAGE_CONTACTS = [
  {
    stage: 'Infantil',
    name: 'Elena Díaz',
    role: 'Coordinadora de Infantil',
    email: 'coordinacion.infantil@sanbuenaventura.org',
    Icon: Baby,
    color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  },
  {
    stage: 'Infantil y Primaria',
    name: 'José Manuel Santos',
    role: 'Director de Infantil y Primaria',
    email: 'primaria@sanbuenaventura.org',
    Icon: BookOpen,
    color: 'text-blue-600 bg-blue-50 border-blue-100',
  },
  {
    stage: 'Primaria',
    name: 'Rubén Recio',
    role: 'Coordinador de Primaria',
    email: 'coordinacion.primaria@sanbuenaventura.org',
    Icon: BookOpen,
    color: 'text-sky-600 bg-sky-50 border-sky-100',
  },
  {
    stage: 'Secundaria y Bachillerato',
    name: 'Luis F. Redruello',
    role: 'Director de Secundaria y Bachillerato',
    email: 'secundaria@sanbuenaventura.org',
    Icon: School,
    color: 'text-indigo-600 bg-indigo-50 border-indigo-100',
  },
  {
    stage: 'Bachillerato',
    name: 'Philippe Saint-Nard',
    role: 'Coordinador de Bachillerato',
    email: 'coordinacion.bachillerato@sanbuenaventura.org',
    Icon: GraduationCap,
    color: 'text-violet-600 bg-violet-50 border-violet-100',
  },
];

const TOUR_STOPS = [
  { name: 'Piscina', icon: Waves },
  { name: 'Infantil', icon: Baby },
  { name: 'Comedor', icon: Utensils },
  { name: 'Psicomotricidad', icon: Move },
  { name: 'STEAM', icon: Cpu },
  { name: 'Radio / TV', icon: Mic },
  { name: 'Pastoral', icon: Sparkles },
];

const formatDateToSpanishLabel = (isoDate) => {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dateObj = new Date(y, m - 1, d);
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const months = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];
  return `${days[dateObj.getDay()]} ${String(d).padStart(2, '0')} de ${months[dateObj.getMonth()]}`;
};

const generateBookingCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'SBV-';
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Sugiere automáticamente el curso según el año de nacimiento (para curso 2027-2028)
const suggestGradeByBirthYear = (yearStr) => {
  const year = parseInt(yearStr, 10);
  if (isNaN(year) || yearStr.length !== 4) return '';
  const map = {
    2024: 'Infantil 3 años',
    2023: 'Infantil 4 años',
    2022: 'Infantil 5 años',
    2021: '1º Primaria',
    2020: '2º Primaria',
    2019: '3º Primaria',
    2018: '4º Primaria',
    2017: '5º Primaria',
    2016: '6º Primaria',
    2015: '1º ESO',
    2014: '2º ESO',
    2013: '3º ESO',
    2012: '4º ESO',
    2011: '1º Bachillerato',
    2010: '2º Bachillerato',
  };
  return map[year] || '';
};

const APPS_SCRIPT_SNIPPET = `var SHEET_NAME = "Inscripciones Puertas Abiertas - San Buenaventura";
function logByDay(data) {
  var files = DriveApp.getFilesByName(SHEET_NAME);
  var ss = files.hasNext() ? SpreadsheetApp.open(files.next()) : SpreadsheetApp.create(SHEET_NAME);
  var tab = String(data.selectedDate || "Sin fecha").replace(/[:\\\\/?*\\[\\]]/g, " ").substring(0, 90);
  var sh = ss.getSheetByName(tab);
  var cols = ["Horario","Código","Familia","¿Viene con hijo/a?","Asistentes","Alumno/a","Año","Curso","Teléfono","Email","Notas"];
  if (!sh) { sh = ss.insertSheet(tab); sh.appendRow(cols); sh.setFrozenRows(1); }
  sh.appendRow([data.selectedTime||"-", data.bookingCode||"-", data.parentName||"", data.comesWithChild||"Sí", data.attendeesCount||1, data.childName||"", data.childAge||"", data.interestedGrade||"", data.phone||"", data.email||"", data.notes||""]);
}
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    try { logByDay(data); } catch (errSheet) {}
    var subject = (data.isReschedule ? "Actualización de su visita · " : "Confirmación de su visita · ") + "Colegio San Buenaventura (" + data.bookingCode + ")";
    var qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=6&data=" + encodeURIComponent("SBV|" + data.bookingCode + "|" + data.parentName + "|" + data.selectedDate);
    var mapsUrl = "https://www.google.com/maps/dir/?api=1&destination=Colegio+San+Buenaventura+Madrid";
    var gcalBtn = data.googleCalendarUrl
      ? "<a href='" + data.googleCalendarUrl + "' style='display:inline-block;background:#1e1b4b;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:13px;margin:0 8px 10px 0'>Añadir a Google Calendar</a>"
      : "";
    var htmlBody =
      "<div style='background:#f8f6f1;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif;color:#1e293b'>" +
      "<table role='presentation' cellpadding='0' cellspacing='0' width='100%' style='max-width:600px;margin:0 auto;background:#fff;border:1px solid #e7e2d8;border-radius:18px;overflow:hidden'>" +
      "<tr><td style='background:#1e1b4b;padding:26px 24px;text-align:center;border-bottom:4px solid #d97706'>" +
      "<div style='display:inline-block;background:#fff;padding:8px 12px;border-radius:12px;margin-bottom:12px'><img src='https://i.ibb.co/FLS9ybLj/cropped-Colegio-1.png' height='42' style='display:block;height:42px;width:auto'/></div>" +
      "<p style='margin:0 0 4px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#fcd34d;font-weight:700'>Jornadas de Puertas Abiertas</p>" +
      "<h1 style='margin:0;font-size:21px;color:#fff'>Colegio San Buenaventura</h1></td></tr>" +
      "<tr><td style='padding:28px 24px;font-size:14px;line-height:1.65;color:#334155'>" +
      "<p style='margin:0 0 14px;color:#0f172a'>Estimada familia <strong>" + data.parentName + "</strong>,</p>" +
      "<p style='margin:0 0 20px'>Muchas gracias por su interés en conocer nuestro proyecto educativo. Les confirmamos su cita para <strong>" + data.childName + "</strong> (" + data.interestedGrade + ").</p>" +
      "<div style='background:#fdfbf7;border:1px solid #ece5d8;border-radius:14px;padding:18px;margin:0 0 20px'>" +
      "<p style='margin:0 0 6px'><strong>Día:</strong> " + data.selectedDate + " · <strong>Hora:</strong> " + data.selectedTime + "</p>" +
      "<p style='margin:0 0 6px'><strong>Asistentes:</strong> " + data.attendeesCount + " (" + (data.comesWithChild || "Con hijo/a") + ")</p>" +
      "<p style='margin:0 0 10px'><strong>Código de acceso:</strong> " + data.bookingCode + "</p>" +
      "<img src='" + qrUrl + "' width='104' height='104' style='border-radius:8px;border:1px solid #e2e8f0'/></div>" +
      "<div style='margin:0 0 18px'>" + gcalBtn + "<a href='" + mapsUrl + "' style='display:inline-block;background:#fef3c7;color:#1e1b4b;border:1px solid #f59e0b;text-decoration:none;padding:11px 20px;border-radius:10px;font-weight:700;font-size:13px'>Cómo llegar (Maps)</a></div>" +
      "<p style='font-size:13px;color:#475569'>Dirección: <strong>C/ de El Greco, 16 · 28011 Madrid</strong>. Adjuntamos el archivo .ics para su calendario. Si necesita modificar su cita, puede hacerlo desde «Mi Reserva» en https://visitas-colegio-5v11.vercel.app/.</p>" +
      "<p style='margin:20px 0 0;color:#0f172a'>Reciban un cordial saludo,<br/><strong>Equipo Directivo y Secretaría · Colegio San Buenaventura</strong></p></td></tr></table></div>";

    var mailOptions = { to: data.email, subject: subject, htmlBody: htmlBody, name: "Colegio San Buenaventura · Puertas Abiertas" };
    if (data.rawDate && data.selectedTime && data.selectedTime.indexOf(":") !== -1) {
      var start = new Date(data.rawDate + "T" + data.selectedTime + ":00");
      var end = new Date(start.getTime() + 90 * 60 * 1000);
      var fmt = function(d) { return Utilities.formatDate(d, "UTC", "yyyyMMdd'T'HHmmss'Z'"); };
      var ics = ["BEGIN:VCALENDAR","VERSION:2.0","METHOD:REQUEST","BEGIN:VEVENT","UID:"+data.bookingCode+"@sanbuenaventura.org","DTSTAMP:"+fmt(new Date()),"DTSTART:"+fmt(start),"DTEND:"+fmt(end),"SUMMARY:Jornada Puertas Abiertas - Colegio San Buenaventura","LOCATION:Colegio San Buenaventura\\, C/ de El Greco 16\\, 28011 Madrid","END:VEVENT","END:VCALENDAR"].join("\\r\\n");
      mailOptions.attachments = [Utilities.newBlob(ics, "text/calendar; charset=utf-8; method=REQUEST", "visita-san-buenaventura.ics")];
    }
    MailApp.sendEmail(mailOptions);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: err.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}`;

// --- Toast posicionado abajo-izquierda para no tapar nunca botones de cabecera ---
const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 4200);
    return () => clearTimeout(timer);
  }, [onClose]);

  const styles = {
    success: 'bg-emerald-950/95 border-emerald-500/40 text-emerald-50',
    error: 'bg-rose-950/95 border-rose-500/40 text-rose-50',
    info: 'bg-slate-900/95 border-indigo-400/40 text-slate-50',
  };

  return (
    <div
      className={`fixed bottom-5 left-5 z-[300] flex items-center gap-3 px-5 py-3.5 rounded-2xl border shadow-2xl backdrop-blur-xl animate-fade-in max-w-md no-print ${styles[type]}`}
    >
      {type === 'success' && <CheckCircle size={19} className="text-emerald-400 shrink-0" />}
      {type === 'error' && <AlertCircle size={19} className="text-rose-400 shrink-0" />}
      {type === 'info' && <Info size={19} className="text-indigo-400 shrink-0" />}
      <span className="font-medium text-sm">{message}</span>
      <button onClick={onClose} className="opacity-60 hover:opacity-100 transition-opacity ml-1">
        <X size={16} />
      </button>
    </div>
  );
};

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, password, setPassword }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm animate-fade-in p-4">
      <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full border border-slate-100">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-rose-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-rose-600">
            <AlertTriangle size={30} />
          </div>
          <h3 className="text-xl font-bold text-slate-900">¿Eliminar registro?</h3>
          <p className="text-slate-500 text-sm mt-2">
            Esta acción es permanente. Introduce la clave de centro para confirmar.
          </p>
        </div>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Clave de administrador"
          className="w-full border border-slate-200 rounded-xl p-3.5 mb-6 focus:ring-2 focus:ring-rose-500 outline-none text-center bg-slate-50"
          autoFocus
        />
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 transition-colors shadow-lg shadow-rose-200"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
};

const CountdownTimer = ({ targetDate, title }) => {
  const calculateTimeLeft = () => {
    if (!targetDate) return null;
    const difference = +new Date(targetDate) - +new Date();
    if (difference > 0) {
      return {
        días: Math.floor(difference / (1000 * 60 * 60 * 24)),
        horas: Math.floor((difference / (1000 * 60 * 60)) % 24),
        min: Math.floor((difference / 1000 / 60) % 60),
        seg: Math.floor((difference / 1000) % 60),
      };
    }
    return null;
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

  useEffect(() => {
    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => setTimeLeft(calculateTimeLeft()), 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  if (!targetDate || !timeLeft) return null;

  return (
    <div className="inline-flex flex-col items-start mb-4 animate-fade-in">
      <p className="text-[11px] font-bold text-amber-700 uppercase tracking-[0.2em] mb-2">
        {title || 'Próximo inicio de admisión'}
      </p>
      <div className="flex gap-2">
        {Object.entries(timeLeft).map(([interval, val]) => (
          <div
            key={interval}
            className="flex flex-col items-center bg-white rounded-xl px-3 py-2 min-w-[58px] border border-amber-200/80 shadow-sm"
          >
            <span className="text-lg font-extrabold text-indigo-950 tabular-nums">
              {String(val).padStart(2, '0')}
            </span>
            <span className="text-[9px] uppercase text-amber-700 font-bold tracking-widest">
              {interval}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const HeroSpotlightCard = React.memo(() => {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setIdx((prev) => (prev + 1) % HERO_SPOTLIGHTS.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);
  const active = HERO_SPOTLIGHTS[idx];
  const Icon = active.icon;
  const goPrev = () => setIdx((prev) => (prev - 1 + HERO_SPOTLIGHTS.length) % HERO_SPOTLIGHTS.length);
  const goNext = () => setIdx((prev) => (prev + 1) % HERO_SPOTLIGHTS.length);

  return (
    <div className="bg-white rounded-[1.75rem] sm:rounded-[2rem] p-2.5 sm:p-3 border border-amber-200/70 shadow-xl shadow-indigo-950/10">
      <div className="relative h-56 sm:h-80 rounded-[1.35rem] sm:rounded-[1.5rem] overflow-hidden">
        <img
          src={active.img}
          alt={active.title}
          decoding="async"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/85 via-indigo-950/20 to-transparent" />
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 text-[11px] font-bold text-indigo-950 shadow-sm">
            <Icon size={13} className="text-amber-600" />
            {active.tag}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Foto anterior"
              className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-indigo-950 flex items-center justify-center shadow-sm transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Foto siguiente"
              className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-indigo-950 flex items-center justify-center shadow-sm transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-5">
          <h3 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
            {active.title}
          </h3>
          <p className="text-xs text-slate-100 mt-1 leading-relaxed">
            {active.desc}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5 sm:gap-2 mt-2.5 sm:mt-3">
        {HERO_SPOTLIGHTS.map((spot, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setIdx(i)}
            className={`rounded-xl py-2 px-1.5 text-center transition-colors border ${
              idx === i
                ? 'bg-indigo-950 text-white border-indigo-950 font-extrabold shadow-sm'
                : 'bg-[#faf7f0] text-slate-600 border-amber-100 hover:bg-amber-50 font-semibold'
            }`}
          >
            <div className="text-[10px] sm:text-[11px] truncate">{spot.tag.split(' ')[0]}</div>
          </button>
        ))}
      </div>
    </div>
  );
});

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('landing');
  const [registrations, setRegistrations] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [siteSettings, setSiteSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [slotStatus, setSlotStatus] = useState({});
  const [openFaq, setOpenFaq] = useState(0);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState(null);

  // Interactive showcase states
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [galleryFilter, setGalleryFilter] = useState('Todas');
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [qrFailed, setQrFailed] = useState(false);

  // Portal "Mi Reserva" para familias
  const [showLookupModal, setShowLookupModal] = useState(false);
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupSearched, setLookupSearched] = useState(false);
  const [rescheduleMode, setRescheduleMode] = useState(false);
  const [rescheduleSaving, setRescheduleSaving] = useState(false);
  const [autoDetectedGrade, setAutoDetectedGrade] = useState(false);

  const [formData, setFormData] = useState({
    parentName: '',
    email: '',
    phone: '',
    childName: '',
    childAge: '',
    interestedGrade: '',
    selectedDate: '',
    selectedTime: '',
    selectedSlotRawDate: '',
    attendeesCount: 2,
    comesWithChild: 'Sí, con nuestro/a hijo/a',
    notes: '',
    acceptPrivacy: false,
  });

  const [lastBooking, setLastBooking] = useState(null);

  // Admin states
  const [isAdminSession, setIsAdminSession] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminPassInput, setAdminPassInput] = useState('');
  const [publicOccupancy, setPublicOccupancy] = useState({});
  const [adminTab, setAdminTab] = useState('registrations');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStage, setFilterStage] = useState('ALL');
  const [filterDateLabel, setFilterDateLabel] = useState('ALL');

  const [newSlotDate, setNewSlotDate] = useState('');
  const [newSlotTime, setNewSlotTime] = useState('09:10');
  const [newSlotLabel, setNewSlotLabel] = useState('');
  const [newSlotGroup, setNewSlotGroup] = useState('EI_EP');
  const [newSlotCapacity, setNewSlotCapacity] = useState(15);
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [slotOverrides, setSlotOverrides] = useState({});
  const [hiddenDefaultSlots, setHiddenDefaultSlots] = useState({});

  const [settingsDraft, setSettingsDraft] = useState(DEFAULT_SETTINGS);
  const [testingEmail, setTestingEmail] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedDeleteId, setSelectedDeleteId] = useState(null);
  const [deletePassword, setDeletePassword] = useState('');

  const getPublicDataRef = (colName) =>
    collection(db, 'artifacts', appId, 'public', 'data', colName);
  const getPublicDocRef = (colName, docId) =>
    doc(db, 'artifacts', appId, 'public', 'data', colName, docId);

  // Ocupación blindada: en público usa solo contadores agregados; en Admin usa el conteo exacto
  const slotOccupancy = useMemo(() => {
    if (!isAdminSession) return publicOccupancy;
    const counts = {};
    registrations.forEach((reg) => {
      if (reg.selectedDate && reg.selectedTime && !reg.isWaitlist && reg.status !== 'cancelled') {
        const key = `${reg.selectedDate}_${reg.selectedTime}`;
        counts[key] = (counts[key] || 0) + 1;
      }
    });
    return counts;
  }, [isAdminSession, publicOccupancy, registrations]);

  const displaySlots = useMemo(() => {
    const activeDefaults = [...DEFAULT_EI_EP_SLOTS, ...DEFAULT_ESO_SLOTS]
      .filter((s) => !hiddenDefaultSlots[s.id])
      .map((s) => (slotOverrides[s.id] ? { ...s, ...slotOverrides[s.id], id: s.id } : s));
    const combined = [...activeDefaults, ...availableSlots];
    return combined.sort((a, b) => {
      if (a.date < b.date) return -1;
      if (a.date > b.date) return 1;
      return (a.times?.[0] || '').localeCompare(b.times?.[0] || '');
    });
  }, [availableSlots, hiddenDefaultSlots, slotOverrides]);

  const slotsEI_EP = useMemo(() => displaySlots.filter((s) => s.group === 'EI_EP'), [displaySlots]);
  const slotsESO = useMemo(() => displaySlots.filter((s) => s.group === 'ESO'), [displaySlots]);

  const isBachillerato = formData.interestedGrade.includes('Bachillerato');

  const relevantSlots = useMemo(() => {
    if (!formData.interestedGrade || isBachillerato) return [];
    const isESO = ['1º ESO', '2º ESO', '3º ESO', '4º ESO'].includes(formData.interestedGrade);
    return isESO ? slotsESO : slotsEI_EP;
  }, [formData.interestedGrade, isBachillerato, slotsESO, slotsEI_EP]);

  // Verifica si hay al menos 1 horario realmente abierto y con plazas libres
  const hasAnyAvailableSlot = useMemo(() => {
    return relevantSlots.some((slot) => {
      if (slotStatus[slot.id] === false) return false;
      const maxCap = slot.capacity || DEFAULT_MAX_CAPACITY;
      return slot.times.some((time) => {
        const count = slotOccupancy[`${slot.label}_${time}`] || 0;
        return count < maxCap;
      });
    });
  }, [relevantSlots, slotStatus, slotOccupancy]);

  // Lista Prioritaria inteligente: se activa si no hay fechas O si todas están completas/cerradas
  const isWaitlistMode = Boolean(
    formData.interestedGrade && !isBachillerato && !hasAnyAvailableSlot
  );

  const filteredGallery = useMemo(() => {
    if (galleryFilter === 'Todas') return FACILITIES_IMAGES;
    return FACILITIES_IMAGES.filter((f) => f.cat === galleryFilter);
  }, [galleryFilter]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [view]);

  // Soporte de teclado para Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i === null ? null : (i + 1) % FACILITIES_IMAGES.length));
      if (e.key === 'ArrowLeft')
        setLightboxIndex((i) => (i === null ? null : (i - 1 + FACILITIES_IMAGES.length) % FACILITIES_IMAGES.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex]);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof window !== 'undefined' && window.__initial_auth_token) {
          await signInWithCustomToken(auth, window.__initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error('Auth error:', error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // Suscripciones PÚBLICAS (cero datos personales de familias expuestos en el navegador)
  useEffect(() => {
    if (!user) return;

    const unsubConfig = onSnapshot(
      query(getPublicDataRef(CONFIG_COLLECTION_NAME)),
      (snap) => {
        const config = {};
        const overrides = {};
        const hidden = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          if (d.id === SETTINGS_DOC_ID) {
            const loaded = { ...DEFAULT_SETTINGS, ...data };
            setSiteSettings(loaded);
            setSettingsDraft(loaded);
          } else if (d.id === OCCUPANCY_DOC_ID) {
            setPublicOccupancy(data.counts || {});
          } else {
            if (data.isOpen !== undefined) config[d.id] = data.isOpen;
            if (data.hidden) hidden[d.id] = true;
            if (data.override) overrides[d.id] = data.override;
          }
        });
        setSlotStatus(config);
        setHiddenDefaultSlots(hidden);
        setSlotOverrides(overrides);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching config', error);
        setLoading(false);
      }
    );

    const unsubSlots = onSnapshot(
      query(getPublicDataRef(SLOTS_COLLECTION_NAME)),
      (snap) => {
        const slots = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        slots.sort((a, b) => (a.date > b.date ? 1 : -1));
        setAvailableSlots(slots);
      },
      (error) => console.error('Error fetching slots', error)
    );

    return () => {
      unsubConfig();
      unsubSlots();
    };
  }, [user]);

  // Suscripción PRIVADA a inscripciones: SOLO se activa tras iniciar sesión en Centro
  useEffect(() => {
    if (!user || !isAdminSession) {
      setRegistrations([]);
      return;
    }

    const unsubReg = onSnapshot(
      query(getPublicDataRef(COLLECTION_NAME)),
      (snapshot) => {
        const data = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          createdAt: d.data().createdAt?.toDate() || new Date(),
        }));
        data.sort((a, b) => b.createdAt - a.createdAt);
        setRegistrations(data);

        // Sincronizar contadores agregados públicos sin exponer ningún dato personal
        const syncedCounts = {};
        data.forEach((reg) => {
          if (reg.selectedDate && reg.selectedTime && !reg.isWaitlist && reg.status !== 'cancelled') {
            const key = `${reg.selectedDate}_${reg.selectedTime}`;
            syncedCounts[key] = (syncedCounts[key] || 0) + 1;
          }
        });
        setDoc(
          getPublicDocRef(CONFIG_COLLECTION_NAME, OCCUPANCY_DOC_ID),
          { counts: syncedCounts },
          { merge: false }
        ).catch((e) => console.error('Sync occupancy error:', e));
      },
      (error) => console.error('Error fetching registrations', error)
    );

    return () => unsubReg();
  }, [user, isAdminSession]);

  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
  };

  const scrollToSection = (id) => {
    if (view !== 'landing') {
      setView('landing');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const goToBookingWithGrade = (grade) => {
    if (grade) {
      setLastBooking(null);
      setFormData((prev) => ({
        ...prev,
        interestedGrade: grade,
        selectedDate: '',
        selectedTime: '',
        selectedSlotRawDate: '',
      }));
    }
    scrollToSection('inscripcion');
  };

  const toggleVisitTopic = (topic) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const buildGoogleCalendarUrl = (data, code = '') => {
    if (!data || data.selectedDate === 'Visita Individual' || data.isWaitlist) return '';
    const slot = displaySlots.find((s) => s.label === data.selectedDate);
    const rawDate = data.selectedSlotRawDate || data.rawDate || slot?.date;
    let datesParam = '';
    if (rawDate && data.selectedTime && String(data.selectedTime).includes(':')) {
      try {
        const startDate = new Date(`${rawDate}T${data.selectedTime}:00`);
        const endDate = new Date(startDate.getTime() + 90 * 60 * 1000);
        const formatGCal = (date) => date.toISOString().replace(/-|:|\.\d+/g, '');
        datesParam = `&dates=${formatGCal(startDate)}/${formatGCal(endDate)}`;
      } catch (e) {
        console.error('Error parsing date', e);
      }
    }
    const title = encodeURIComponent('Jornada Puertas Abiertas · Colegio San Buenaventura');
    const details = encodeURIComponent(
      `Reserva ${code}\nAlumno/a: ${data.childName} (${data.interestedGrade})\nAsistentes: ${data.attendeesCount || 1}`
    );
    const location = encodeURIComponent(
      'Colegio San Buenaventura, C/ de El Greco 16, 28011 Madrid'
    );
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}${datesParam}`;
  };

  const adjustPublicOccupancy = async (slotKey, delta) => {
    if (!slotKey || slotKey.includes('Visita Individual') || slotKey.includes('Lista de Aviso')) return;
    try {
      await setDoc(
        getPublicDocRef(CONFIG_COLLECTION_NAME, OCCUPANCY_DOC_ID),
        { counts: { [slotKey]: increment(delta) } },
        { merge: true }
      );
    } catch (e) {
      console.error('Occupancy update error:', e);
    }
  };

  // Búsqueda puntual en Firestore para "Mi Reserva" (sin descargar la lista global)
  const handleLookupBooking = async (e) => {
    e.preventDefault();
    const raw = lookupQuery.trim();
    if (!raw) return;
    setLookupSearched(false);
    try {
      let snap;
      if (raw.includes('@')) {
        snap = await getDocs(
          query(getPublicDataRef(COLLECTION_NAME), where('email', '==', raw))
        );
        if (snap.empty && raw !== raw.toLowerCase()) {
          snap = await getDocs(
            query(getPublicDataRef(COLLECTION_NAME), where('email', '==', raw.toLowerCase()))
          );
        }
      } else {
        snap = await getDocs(
          query(getPublicDataRef(COLLECTION_NAME), where('bookingCode', '==', raw.toUpperCase()))
        );
      }
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const activeFirst = docs.find((d) => d.status !== 'cancelled') || docs[0] || null;
      setLookupResult(activeFirst);
    } catch (err) {
      console.error('Lookup error:', err);
      setLookupResult(null);
    } finally {
      setLookupSearched(true);
      setRescheduleMode(false);
    }
  };

  const handleRescheduleFromLookup = async (slot, time) => {
    if (!lookupResult) return;
    setRescheduleSaving(true);
    try {
      const oldKey =
        lookupResult.selectedDate && lookupResult.selectedTime && !lookupResult.isWaitlist
          ? `${lookupResult.selectedDate}_${lookupResult.selectedTime}`
          : '';
      const newKey = `${slot.label}_${time}`;
      const updatedFields = {
        selectedDate: slot.label,
        selectedTime: time,
        selectedSlotRawDate: slot.date,
        isWaitlist: false,
        status: 'confirmed',
      };
      await updateDoc(getPublicDocRef(COLLECTION_NAME, lookupResult.id), updatedFields);
      if (oldKey) await adjustPublicOccupancy(oldKey, -1);
      await adjustPublicOccupancy(newKey, 1);
      const updatedBooking = { ...lookupResult, ...updatedFields };
      const gcalUrl = buildGoogleCalendarUrl(updatedBooking, updatedBooking.bookingCode || '');
      const emailSent = await sendConfirmationEmail({
        bookingCode: updatedBooking.bookingCode || '',
        parentName: updatedBooking.parentName,
        email: updatedBooking.email,
        phone: updatedBooking.phone,
        childName: updatedBooking.childName,
        childAge: updatedBooking.childAge,
        interestedGrade: updatedBooking.interestedGrade,
        selectedDate: slot.label,
        selectedTime: time,
        rawDate: slot.date,
        googleCalendarUrl: gcalUrl,
        attendeesCount: Number(updatedBooking.attendeesCount) || 1,
        isReschedule: true,
      });
      setLookupResult({ ...updatedBooking, emailSent });
      setRescheduleMode(false);
      showToast(
        emailSent
          ? 'Fecha cambiada y nueva confirmación enviada por correo'
          : 'Fecha actualizada correctamente en tu pase digital',
        'success'
      );
    } catch (err) {
      console.error(err);
      showToast('No se pudo cambiar la fecha. Inténtalo de nuevo.', 'error');
    } finally {
      setRescheduleSaving(false);
    }
  };

  const handleCancelFromLookup = async (regId) => {
    if (!confirm('¿Seguro que deseas anular tu asistencia para liberar la plaza?')) return;
    try {
      const oldKey =
        lookupResult?.selectedDate && lookupResult?.selectedTime && !lookupResult?.isWaitlist
          ? `${lookupResult.selectedDate}_${lookupResult.selectedTime}`
          : '';
      await updateDoc(getPublicDocRef(COLLECTION_NAME, regId), {
        status: 'cancelled',
      });
      if (oldKey) await adjustPublicOccupancy(oldKey, -1);
      setLookupResult((prev) => (prev ? { ...prev, status: 'cancelled' } : null));
      setRescheduleMode(false);
      showToast('Plaza liberada correctamente. ¡Gracias por avisar!', 'info');
    } catch (err) {
      console.error(err);
      showToast('No se pudo actualizar la reserva', 'error');
    }
  };

  const sendConfirmationEmail = async (payload) => {
    if (siteSettings.emailProvider === 'webhook' && siteSettings.webhookUrl) {
      try {
        await fetch(siteSettings.webhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
        });
        return true;
      } catch (err) {
        console.error('Webhook email error:', err);
        return false;
      }
    }

    if (
      siteSettings.emailProvider === 'emailjs' &&
      siteSettings.emailjsServiceId &&
      siteSettings.emailjsTemplateId &&
      siteSettings.emailjsPublicKey
    ) {
      try {
        const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: siteSettings.emailjsServiceId,
            template_id: siteSettings.emailjsTemplateId,
            user_id: siteSettings.emailjsPublicKey,
            template_params: {
              to_email: payload.email,
              parent_name: payload.parentName,
              child_name: payload.childName,
              interested_grade: payload.interestedGrade,
              visit_date: payload.selectedDate,
              visit_time: payload.selectedTime,
              attendees_count: payload.attendeesCount,
              booking_code: payload.bookingCode,
              google_calendar_url: payload.googleCalendarUrl || '',
            },
          }),
        });
        return res.ok;
      } catch (err) {
        console.error('EmailJS error:', err);
        return false;
      }
    }
    return false;
  };

  const handleInputChange = (
    e
  ) => {
    const target = e.target;
    const { name, value, type, checked } = target;

    if (name === 'childAge') {
      const suggested = suggestGradeByBirthYear(value);
      setFormData((prev) => ({
        ...prev,
        childAge: value,
        ...(suggested
          ? {
              interestedGrade: suggested,
              selectedDate: '',
              selectedTime: '',
              selectedSlotRawDate: '',
            }
          : {}),
      }));
      setAutoDetectedGrade(Boolean(suggested));
      if (formError) setFormError('');
      return;
    }

    if (name === 'interestedGrade') {
      setAutoDetectedGrade(false);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'interestedGrade'
        ? { selectedDate: '', selectedTime: '', selectedSlotRawDate: '' }
        : {}),
    }));
    if (formError) setFormError('');
  };

  const handleSlotSelect = (label, time, rawDate) => {
    setFormData((prev) => ({
      ...prev,
      selectedDate: label,
      selectedTime: time,
      selectedSlotRawDate: rawDate,
    }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (!formData.parentName || !formData.email || !formData.phone) {
      return setFormError('Por favor, completa los datos de contacto de la familia.');
    }
    if (!formData.childName || !formData.childAge) {
      return setFormError('Por favor, indica el nombre y año de nacimiento del alumno/a.');
    }
    if (!formData.interestedGrade) {
      return setFormError('Selecciona el curso de interés para continuar.');
    }
    if (!isBachillerato && !isWaitlistMode && !formData.selectedDate) {
      return setFormError('Elige una fecha y horario disponible para tu visita.');
    }
    if (!formData.acceptPrivacy) {
      return setFormError('Debes aceptar la política de privacidad para confirmar.');
    }

    const finalDate = isBachillerato
      ? 'Visita Individual'
      : isWaitlistMode
      ? 'Lista de Aviso Prioritario'
      : formData.selectedDate;
    const finalTime = isBachillerato
      ? 'A concertar'
      : isWaitlistMode
      ? 'Pendiente de fechas'
      : formData.selectedTime;

    const normalizedChild = formData.childName.trim().toLowerCase();
    const combinedNotes = [
      selectedTopics.length > 0 ? `Intereses: ${selectedTopics.join(', ')}` : '',
      formData.notes.trim(),
    ]
      .filter(Boolean)
      .join(' · ');

    setLoading(true);
    try {
      // Comprobación puntual de duplicado en Firestore por email (sin exponer otros registros)
      const existingSnap = await getDocs(
        query(getPublicDataRef(COLLECTION_NAME), where('email', '==', formData.email.trim()))
      );
      const isDuplicate = existingSnap.docs.some((d) => {
        const r = d.data();
        return (
          r.status !== 'cancelled' &&
          (r.childName || '').trim().toLowerCase() === normalizedChild &&
          r.selectedDate === finalDate
        );
      });
      if (isDuplicate) {
        setLoading(false);
        return setFormError(
          'Ya existe una inscripción activa con este correo para el mismo alumno/a. Puedes consultarla en "Mi Reserva".'
        );
      }

      const bookingCode = generateBookingCode();
      const gcalUrl = buildGoogleCalendarUrl(
        {
          ...formData,
          selectedDate: finalDate,
          selectedTime: finalTime,
          isWaitlist: isWaitlistMode,
        },
        bookingCode
      );
      const emailPayload = {
        bookingCode,
        parentName: formData.parentName,
        email: formData.email,
        phone: formData.phone,
        childName: formData.childName,
        childAge: formData.childAge,
        interestedGrade: formData.interestedGrade,
        selectedDate: finalDate,
        selectedTime: finalTime,
        rawDate: isBachillerato || isWaitlistMode ? '' : formData.selectedSlotRawDate,
        googleCalendarUrl: gcalUrl,
        attendeesCount: Number(formData.attendeesCount),
        comesWithChild: formData.comesWithChild,
        notes: combinedNotes,
        isReschedule: false,
      };

      const emailSent = await sendConfirmationEmail(emailPayload);

      const dataToSave = {
        ...formData,
        notes: combinedNotes,
        attendeesCount: Number(formData.attendeesCount),
        selectedDate: finalDate,
        selectedTime: finalTime,
        bookingCode,
        isWaitlist: isWaitlistMode,
        emailSent,
        checkedIn: false,
        createdAt: Timestamp.now(),
        status: isWaitlistMode ? 'waitlist' : 'confirmed',
      };

      await addDoc(getPublicDataRef(COLLECTION_NAME), dataToSave);
      if (!isBachillerato && !isWaitlistMode) {
        await adjustPublicOccupancy(`${finalDate}_${finalTime}`, 1);
      }
      setQrFailed(false);
      setLastBooking({ bookingCode, emailSent, isWaitlist: isWaitlistMode });
      showToast('¡Inscripción confirmada!', 'success');
    } catch (error) {
      console.error(error);
      setFormError('No se pudo guardar la reserva. Inténtalo de nuevo en unos segundos.');
    } finally {
      setLoading(false);
    }
  };

  const toggleCheckIn = async (regId, currentCheckedIn) => {
    try {
      await updateDoc(getPublicDocRef(COLLECTION_NAME, regId), {
        checkedIn: !currentCheckedIn,
      });
      showToast(!currentCheckedIn ? 'Asistencia confirmada en puerta' : 'Check-in desmarcado', 'success');
    } catch (err) {
      console.error(err);
      showToast('No se pudo actualizar la asistencia', 'error');
    }
  };

  const copyFilteredEmails = (onlyWaitlist = false) => {
    const source = onlyWaitlist
      ? registrations.filter((r) => r.isWaitlist && r.status !== 'cancelled')
      : filteredRegistrations.filter((r) => r.status !== 'cancelled');
    const emails = Array.from(new Set(source.map((r) => (r.email || '').trim()).filter(Boolean)));
    if (emails.length === 0) {
      showToast('No hay correos para copiar en esta selección', 'info');
      return;
    }
    navigator.clipboard
      ?.writeText(emails.join(', '))
      .then(() =>
        showToast(
          `Copiados ${emails.length} correos (${onlyWaitlist ? 'Lista Prioritaria' : 'vista actual'})`,
          'success'
        )
      )
      .catch(() => showToast('No se pudo copiar al portapapeles', 'error'));
  };

  const handleDeleteClick = (id) => {
    setSelectedDeleteId(id);
    setDeletePassword('');
    setShowDeleteModal(true);
  };

  // Recordatorios 24h anti-plantones (WhatsApp y Email en 1 clic desde Secretaría)
  const sendWhatsAppReminder = async (reg) => {
    const digits = String(reg.phone || '').replace(/\D/g, '');
    if (!digits) {
      showToast('Esta familia no indicó un teléfono válido', 'error');
      return;
    }
    const cleanPhone = digits.length === 9 ? `34${digits}` : digits;
    const msg =
      `*COLEGIO SAN BUENAVENTURA · MADRID*\n` +
      `_Jornadas de Puertas Abiertas_\n\n` +
      `Estimada familia ${reg.parentName},\n\n` +
      `Les recordamos su cita para conocer nuestro colegio:\n\n` +
      `• *Fecha:* ${reg.selectedDate}\n` +
      `• *Hora:* ${reg.selectedTime}\n` +
      `• *Alumno/a:* ${reg.childName} (${reg.interestedGrade})\n` +
      `• *Código de acceso:* ${reg.bookingCode || '-'}\n\n` +
      `*Dirección:* C/ de El Greco, 16 · 28011 Madrid (Distrito Latina)\n` +
      `*Cómo llegar:* https://www.google.com/maps/dir/?api=1&destination=Colegio+San+Buenaventura+Madrid\n\n` +
      `Les recomendamos llegar unos minutos antes del inicio. Si surgiera cualquier imprevisto, pueden avisarnos por este medio o gestionar su cita desde «Mi Reserva» en https://visitas-colegio-5v11.vercel.app/.\n\n` +
      `Reciban un cordial saludo,\n` +
      `*Dirección y Secretaría · Colegio San Buenaventura*`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    try {
      await updateDoc(getPublicDocRef(COLLECTION_NAME, reg.id), { reminderSent: true });
    } catch (e) {
      console.error(e);
    }
  };

  const sendEmailReminder = async (reg) => {
    if (!reg.email) return;
    const subject = encodeURIComponent(
      `Recordatorio de su visita · Colegio San Buenaventura (${reg.selectedDate})`
    );
    const body = encodeURIComponent(
      `Estimada familia ${reg.parentName},\n\n` +
      `Les escribimos desde el Colegio San Buenaventura para recordarles su cita en nuestras Jornadas de Puertas Abiertas:\n\n` +
      `  • Fecha: ${reg.selectedDate}\n` +
      `  • Hora: ${reg.selectedTime}\n` +
      `  • Alumno/a: ${reg.childName} (${reg.interestedGrade})\n` +
      `  • Código de acceso: ${reg.bookingCode || '-'}\n` +
      `  • Dirección: C/ de El Greco, 16 · 28011 Madrid (Distrito Latina)\n\n` +
      `La visita tiene una duración aproximada de 90 minutos; les recomendamos acudir 5–10 minutos antes del inicio.\n\n` +
      `Si por cualquier motivo necesitaran cambiar la fecha o liberar su plaza, pueden hacerlo directamente desde el apartado «Mi Reserva» en:\n` +
      `https://visitas-colegio-5v11.vercel.app/\n\n` +
      `Será un placer recibirles en nuestro centro.\n\n` +
      `Reciban un cordial saludo,\n` +
      `Equipo Directivo y Secretaría\n` +
      `Colegio San Buenaventura · Franciscanos Conventuales\n` +
      `C/ de El Greco, 16 · 28011 Madrid`
    );
    window.open(`mailto:${reg.email}?subject=${subject}&body=${body}`, '_self');
    try {
      await updateDoc(getPublicDocRef(COLLECTION_NAME, reg.id), { reminderSent: true });
    } catch (e) {
      console.error(e);
    }
  };

  const confirmDelete = async () => {
    const isValid = await verifyAdminKeyHash(deletePassword);
    if (!isValid && (!auth.currentUser || auth.currentUser.isAnonymous)) {
      showToast('Contraseña incorrecta', 'error');
      return;
    }
    if (selectedDeleteId) {
      try {
        await deleteDoc(getPublicDocRef(COLLECTION_NAME, selectedDeleteId));
        showToast('Registro eliminado correctamente', 'info');
        setShowDeleteModal(false);
        setDeletePassword('');
        setSelectedDeleteId(null);
      } catch (error) {
        console.error('Error deleting:', error);
        showToast('Error al eliminar el registro', 'error');
      }
    }
  };

  const toggleSlotStatus = async (slotId, currentStatus) => {
    const newStatus = currentStatus === undefined ? false : !currentStatus;
    try {
      await setDoc(getPublicDocRef(CONFIG_COLLECTION_NAME, slotId), { isOpen: newStatus });
      showToast(newStatus ? 'Fecha abierta al público' : 'Fecha cerrada temporalmente', 'success');
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    try {
      if (adminEmailInput.trim()) {
        await signInWithEmailAndPassword(auth, adminEmailInput.trim(), adminPassInput);
        setIsAdminSession(true);
        setView('admin');
        setAdminPassInput('');
        showToast('Sesión iniciada con cuenta oficial del centro', 'success');
        return;
      }
      const validHash = await verifyAdminKeyHash(adminPassInput);
      if (validHash) {
        setIsAdminSession(true);
        setView('admin');
        setAdminPassInput('');
        showToast('Sesión de administrador iniciada', 'success');
      } else {
        showToast('Credenciales incorrectas', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('No se pudo iniciar sesión. Revisa el correo y la contraseña.', 'error');
    }
  };

  const handleNewSlotDateChange = (val) => {
    setNewSlotDate(val);
    const autoLabel = formatDateToSpanishLabel(val);
    if (autoLabel) setNewSlotLabel(autoLabel);
  };

  const startEditSlot = (slot) => {
    setEditingSlotId(slot.id);
    setNewSlotDate(slot.date || '');
    setNewSlotTime((slot.times || []).join(', '));
    setNewSlotLabel(slot.label || '');
    setNewSlotGroup(slot.group || 'EI_EP');
    setNewSlotCapacity(slot.capacity || DEFAULT_MAX_CAPACITY);
  };

  const cancelEditSlot = () => {
    setEditingSlotId(null);
    setNewSlotDate('');
    setNewSlotTime('09:10');
    setNewSlotLabel('');
    setNewSlotGroup('EI_EP');
    setNewSlotCapacity(15);
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    if (!newSlotDate || !newSlotTime || !newSlotLabel) return;
    try {
      const parsedTimes = newSlotTime
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const slotPayload = {
        date: newSlotDate,
        times: parsedTimes.length > 0 ? parsedTimes : [newSlotTime],
        label: newSlotLabel,
        group: newSlotGroup,
        capacity: Number(newSlotCapacity) || DEFAULT_MAX_CAPACITY,
      };

      if (editingSlotId) {
        if (String(editingSlotId).startsWith('def27_')) {
          await setDoc(
            getPublicDocRef(CONFIG_COLLECTION_NAME, editingSlotId),
            { override: slotPayload },
            { merge: true }
          );
        } else {
          await updateDoc(getPublicDocRef(SLOTS_COLLECTION_NAME, editingSlotId), slotPayload);
        }
        cancelEditSlot();
        showToast('Fecha actualizada correctamente', 'success');
      } else {
        await addDoc(getPublicDataRef(SLOTS_COLLECTION_NAME), slotPayload);
        setNewSlotDate('');
        setNewSlotLabel('');
        showToast('Fecha publicada correctamente', 'success');
      }
    } catch (err) {
      console.error(err);
      showToast('Error al guardar la fecha', 'error');
    }
  };

  const handleDeleteSlot = async (id) => {
    if (!confirm('¿Eliminar esta fecha de Jornada de Puertas Abiertas?')) return;
    try {
      if (String(id).startsWith('def27_')) {
        await setDoc(
          getPublicDocRef(CONFIG_COLLECTION_NAME, id),
          { hidden: true },
          { merge: true }
        );
      } else {
        await deleteDoc(getPublicDocRef(SLOTS_COLLECTION_NAME, id));
      }
      if (editingSlotId === id) cancelEditSlot();
      showToast('Fecha eliminada', 'info');
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await setDoc(getPublicDocRef(CONFIG_COLLECTION_NAME, SETTINGS_DOC_ID), settingsDraft);
      showToast('Configuración guardada y aplicada en tiempo real', 'success');
    } catch (err) {
      console.error(err);
      showToast('Error al guardar la configuración', 'error');
    }
  };

  const handleTestEmail = async () => {
    if (settingsDraft.emailProvider === 'none') {
      showToast('Selecciona un proveedor de correo primero', 'info');
      return;
    }
    setTestingEmail(true);
    try {
      const testPayload = {
        bookingCode: 'SBV-TEST1',
        parentName: 'Familia de Prueba',
        email: DEFAULT_CONTACT_EMAIL,
        phone: '600000000',
        childName: 'Alumno Prueba',
        childAge: '2023',
        interestedGrade: 'Infantil 3 años',
        selectedDate: 'Martes de Prueba',
        selectedTime: '09:10',
        attendeesCount: 2,
      };
      if (settingsDraft.emailProvider === 'webhook' && settingsDraft.webhookUrl) {
        await fetch(settingsDraft.webhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(testPayload),
        });
        showToast(`Petición de prueba enviada a ${DEFAULT_CONTACT_EMAIL}`, 'success');
      } else if (
        settingsDraft.emailProvider === 'emailjs' &&
        settingsDraft.emailjsServiceId &&
        settingsDraft.emailjsTemplateId &&
        settingsDraft.emailjsPublicKey
      ) {
        const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: settingsDraft.emailjsServiceId,
            template_id: settingsDraft.emailjsTemplateId,
            user_id: settingsDraft.emailjsPublicKey,
            template_params: {
              to_email: DEFAULT_CONTACT_EMAIL,
              parent_name: testPayload.parentName,
              child_name: testPayload.childName,
              interested_grade: testPayload.interestedGrade,
              visit_date: testPayload.selectedDate,
              visit_time: testPayload.selectedTime,
              attendees_count: testPayload.attendeesCount,
              booking_code: testPayload.bookingCode,
            },
          }),
        });
        if (res.ok) {
          showToast('EmailJS respondió OK. Revisa la bandeja de entrada.', 'success');
        } else {
          showToast('EmailJS devolvió un error. Revisa tus IDs.', 'error');
        }
      } else {
        showToast('Completa los campos del proveedor seleccionado', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error al probar el envío', 'error');
    } finally {
      setTestingEmail(false);
    }
  };

  const toggleFaq = (index) => setOpenFaq(openFaq === index ? null : index);

  // Exporta un Libro Excel real (.xls SpreadsheetML) con UNA PESTAÑA POR CADA DÍA DE VISITA ordenada por horario
  const exportExcelByDay = () => {
    if (registrations.length === 0) {
      showToast('No hay registros para generar el Excel por días', 'info');
      return;
    }

    const escapeXml = (val) =>
      String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    const sanitizeSheetName = (raw, used) => {
      let base = (raw || 'Sin fecha').replace(/[:\\/?*[\]]/g, ' ').trim().slice(0, 28) || 'Día';
      let candidate = base;
      let idx = 2;
      while (used.has(candidate.toLowerCase())) {
        candidate = `${base.slice(0, 24)} (${idx++})`;
      }
      used.add(candidate.toLowerCase());
      return candidate;
    };

    const activeRegs = registrations.filter((r) => r.status !== 'cancelled');
    const grouped = {};
    activeRegs.forEach((r) => {
      const dayKey = r.selectedDate || 'Sin fecha asignada';
      if (!grouped[dayKey]) grouped[dayKey] = [];
      grouped[dayKey].push(r);
    });

    const headers = [
      'Horario',
      'Código',
      'Familia (Tutor)',
      '¿Viene con hijo/a?',
      'Total Asistentes',
      'Alumno/a',
      'Año Nac.',
      'Curso Interés',
      'Teléfono',
      'Email',
      'Check-in Puerta',
      'Notas / Intereses',
    ];

    const buildSheetXml = (sheetTitle, rows) => {
      const sorted = [...rows].sort((a, b) =>
        String(a.selectedTime || '').localeCompare(String(b.selectedTime || ''))
      );
      const headerXml = `<Row ss:StyleID="Header">${headers
        .map((h) => `<Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`)
        .join('')}</Row>`;

      const rowsXml = sorted
        .map((r) => {
          const withChild =
            r.comesWithChild || (Number(r.attendeesCount) >= 2 ? 'No especificado' : 'Solo adulto');
          const cells = [
            { t: 'String', v: r.selectedTime || '-' },
            { t: 'String', v: r.bookingCode || '-' },
            { t: 'String', v: r.parentName || '' },
            { t: 'String', v: withChild },
            { t: 'Number', v: Number(r.attendeesCount) || 1 },
            { t: 'String', v: r.childName || '' },
            { t: 'String', v: r.childAge || '' },
            { t: 'String', v: r.interestedGrade || '' },
            { t: 'String', v: r.phone || '' },
            { t: 'String', v: r.email || '' },
            { t: 'String', v: r.checkedIn ? 'Asistió' : 'Pendiente' },
            { t: 'String', v: r.notes || '' },
          ];
          return `<Row>${cells
            .map((c) => `<Cell><Data ss:Type="${c.t}">${escapeXml(c.v)}</Data></Cell>`)
            .join('')}</Row>`;
        })
        .join('');

      return `<Worksheet ss:Name="${escapeXml(sheetTitle)}"><Table>${headerXml}${rowsXml}</Table></Worksheet>`;
    };

    const usedNames = new Set();
    const sheetsXml = [];

    // 1. Pestaña Resumen General
    sheetsXml.push(buildSheetXml(sanitizeSheetName('Todas las visitas', usedNames), activeRegs));

    // 2. Una pestaña independiente por cada día de Puertas Abiertas
    Object.keys(grouped)
      .sort()
      .forEach((dayLabel) => {
        const tabName = sanitizeSheetName(dayLabel, usedNames);
        sheetsXml.push(buildSheetXml(tabName, grouped[dayLabel]));
      });

    const workbookXml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1E1B4B" ss:Pattern="Solid"/>
  </Style>
 </Styles>
 ${sheetsXml.join('\n')}
</Workbook>`;

    const blob = new Blob([workbookXml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `Puertas_Abiertas_Por_Dias_${new Date().toISOString().slice(0, 10)}.xls`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(
      `Excel generado con ${Object.keys(grouped).length} pestañas por día`,
      'success'
    );
  };

  const exportToCSV = () => {
    if (registrations.length === 0) {
      showToast('No hay registros para exportar', 'info');
      return;
    }
    const headers = [
      'Código',
      'Fecha Registro',
      'Estado',
      'Asistencia',
      'Nombre Tutor',
      'Email',
      'Teléfono',
      'Nombre Alumno',
      'Año Nacimiento',
      'Curso Interés',
      'Fecha Visita',
      'Hora Visita',
      'Asistentes',
      'Notas',
    ];
    const csvRows = [
      headers.join(','),
      ...registrations.map((row) => {
        const fechaReg =
          row.createdAt instanceof Date
            ? row.createdAt.toLocaleString('es-ES')
            : new Date(row.createdAt.seconds * 1000).toLocaleString('es-ES');
        return [
          `"${row.bookingCode || '-'}"`,
          `"${fechaReg}"`,
          `"${row.status || 'confirmed'}"`,
          `"${row.checkedIn ? 'Asistió' : 'Pendiente'}"`,
          `"${row.parentName || ''}"`,
          `"${row.email || ''}"`,
          `"${row.phone || ''}"`,
          `"${row.childName || ''}"`,
          `"${row.childAge || ''}"`,
          `"${row.interestedGrade || ''}"`,
          `"${row.selectedDate || ''}"`,
          `"${row.selectedTime || ''}"`,
          `"${row.attendeesCount || ''}"`,
          `"${(row.notes || '').replace(/"/g, '""')}"`,
        ].join(',');
      }),
    ];
    const csvContent = csvRows.join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `inscripciones_JPA_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Archivo CSV descargado correctamente', 'success');
  };

  const copyToClipboard = () => {
    if (registrations.length === 0) {
      showToast('No hay registros para copiar', 'info');
      return;
    }
    const headers = [
      'Código',
      'Fecha Registro',
      'Asistencia',
      'Nombre Tutor',
      'Email',
      'Teléfono',
      'Nombre Alumno',
      'Año Nacimiento',
      'Curso Interés',
      'Fecha Visita',
      'Hora Visita',
      'Asistentes',
    ];
    const rows = registrations.map((row) => {
      const fechaReg =
        row.createdAt instanceof Date
          ? row.createdAt.toLocaleString('es-ES')
          : new Date(row.createdAt.seconds * 1000).toLocaleString('es-ES');
      return [
        row.bookingCode || '-',
        fechaReg,
        row.checkedIn ? 'Asistió' : 'Pendiente',
        row.parentName,
        row.email,
        row.phone,
        row.childName,
        row.childAge,
        row.interestedGrade,
        row.selectedDate,
        row.selectedTime,
        row.attendeesCount,
      ].join('\t');
    });
    const clipboardText = [headers.join('\t'), ...rows].join('\n');
    navigator.clipboard
      ?.writeText(clipboardText)
      .then(() => showToast('¡Datos copiados! Pégalos en Excel o Google Sheets', 'success'))
      .catch(() => showToast('Usa "Descargar CSV" si tu navegador bloquea el portapapeles.', 'info'));
  };

  const uniqueRegisteredDates = useMemo(() => {
    return Array.from(new Set(registrations.map((r) => r.selectedDate).filter(Boolean)));
  }, [registrations]);

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((r) => {
      const matchesSearch =
        (r.parentName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.childName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.bookingCode || '').toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;
      if (filterStage === 'WAITLIST' && !r.isWaitlist) return false;
      if (filterStage === 'INDIVIDUAL' && r.selectedDate !== 'Visita Individual') return false;
      if (filterDateLabel !== 'ALL' && r.selectedDate !== filterDateLabel) return false;
      return true;
    });
  }, [registrations, searchTerm, filterStage, filterDateLabel]);

  const totalAttendees = useMemo(
    () =>
      registrations
        .filter((r) => r.status !== 'cancelled')
        .reduce((acc, r) => acc + (Number(r.attendeesCount) || 1), 0),
    [registrations]
  );

  const checkedInCount = useMemo(
    () => registrations.filter((r) => r.checkedIn).length,
    [registrations]
  );

  // Analítica por etapa para Admin
  const stageBreakdown = useMemo(() => {
    const counts = { Infantil: 0, Primaria: 0, ESO: 0, Bachillerato: 0 };
    registrations.forEach((r) => {
      const g = r.interestedGrade || '';
      if (g.includes('Infantil')) counts.Infantil++;
      else if (g.includes('Primaria')) counts.Primaria++;
      else if (g.includes('ESO')) counts.ESO++;
      else if (g.includes('Bachillerato')) counts.Bachillerato++;
    });
    return counts;
  }, [registrations]);

  const addToGoogleCalendar = (override) => {
    const data = override || formData;
    const code = override?.bookingCode || lastBooking?.bookingCode || '';
    if (data.selectedDate === 'Visita Individual' || data.isWaitlist) {
      showToast('Esta modalidad se agenda de forma personalizada.', 'info');
      return;
    }
    const slot = displaySlots.find((s) => s.label === data.selectedDate);
    let datesParam = '';
    const rawDate = data.selectedSlotRawDate || slot?.date;
    if (rawDate && data.selectedTime) {
      try {
        const startDate = new Date(`${rawDate}T${data.selectedTime}:00`);
        const endDate = new Date(startDate.getTime() + 90 * 60 * 1000);
        const formatGCal = (date) => date.toISOString().replace(/-|:|\.\d+/g, '');
        datesParam = `&dates=${formatGCal(startDate)}/${formatGCal(endDate)}`;
      } catch (e) {
        console.error('Error parsing date', e);
      }
    }
    const title = encodeURIComponent('Jornada Puertas Abiertas · Colegio San Buenaventura');
    const details = encodeURIComponent(
      `Reserva ${code}\nAlumno/a: ${data.childName} (${data.interestedGrade})\nAsistentes: ${data.attendeesCount}`
    );
    const location = encodeURIComponent(
      'Colegio San Buenaventura, C/ de El Greco 16, 28011 Madrid'
    );
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}${datesParam}`;
    window.open(url, '_blank');
  };

  const downloadIcsFile = (override) => {
    const data = override || formData;
    const code = override?.bookingCode || lastBooking?.bookingCode || 'cita';
    const slot = displaySlots.find((s) => s.label === data.selectedDate);
    const rawDate = data.selectedSlotRawDate || slot?.date;
    if (!rawDate || !data.selectedTime) {
      showToast('No hay una fecha fija para exportar en calendario.', 'info');
      return;
    }
    const start = new Date(`${rawDate}T${data.selectedTime}:00`);
    const end = new Date(start.getTime() + 90 * 60 * 1000);
    const fmt = (d) => d.toISOString().replace(/-|:|\.\d+/g, '');

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Colegio San Buenaventura//Puertas Abiertas//ES',
      'BEGIN:VEVENT',
      `UID:${code}@sanbuenaventura.org`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      'SUMMARY:Jornada Puertas Abiertas - Colegio San Buenaventura',
      `DESCRIPTION:Reserva ${code} · Alumno/a: ${data.childName} (${data.interestedGrade})`,
      'LOCATION:Colegio San Buenaventura\\, C/ de El Greco 16\\, 28011 Madrid',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `visita-san-buenaventura-${code}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Evento de calendario (.ics) descargado', 'success');
  };

  const shareViaWhatsApp = () => {
    const dateLabel = isBachillerato
      ? 'Visita Individual'
      : lastBooking?.isWaitlist
      ? 'Lista Prioritaria'
      : formData.selectedDate;
    const timeLabel = isBachillerato
      ? 'A concertar'
      : lastBooking?.isWaitlist
      ? 'Pendiente de confirmación'
      : formData.selectedTime;
    const text =
      `*COLEGIO SAN BUENAVENTURA · MADRID*\n` +
      `_Jornadas de Puertas Abiertas_\n\n` +
      `Resguardo de reserva confirmada:\n\n` +
      `• *Fecha:* ${dateLabel}\n` +
      `• *Hora:* ${timeLabel}\n` +
      `• *Alumno/a:* ${formData.childName} (${formData.interestedGrade})\n` +
      `• *Código de acceso:* ${lastBooking?.bookingCode || '-'}\n\n` +
      `*Dirección:* C/ de El Greco, 16 · 28011 Madrid (Distrito Latina)\n` +
      `*Cómo llegar:* https://www.google.com/maps/dir/?api=1&destination=Colegio+San+Buenaventura+Madrid\n\n` +
      `_Para consultar o modificar esta cita, acceda a «Mi Reserva» en https://visitas-colegio-5v11.vercel.app/_`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const copySummaryText = () => {
    const summary =
      `COLEGIO SAN BUENAVENTURA · MADRID\n` +
      `Jornadas de Puertas Abiertas — Resguardo de Reserva\n` +
      `────────────────────────────────────\n` +
      `• Código de acceso: ${lastBooking?.bookingCode || '-'}\n` +
      `• Familia: ${formData.parentName}\n` +
      `• Alumno/a: ${formData.childName} (${formData.interestedGrade})\n` +
      `• Fecha y hora: ${formData.selectedDate} · ${formData.selectedTime}\n` +
      `• Asistentes: ${formData.attendeesCount}\n` +
      `• Dirección: C/ de El Greco, 16 · 28011 Madrid (Distrito Latina)\n` +
      `────────────────────────────────────\n` +
      `Gestión de cita («Mi Reserva»): https://visitas-colegio-5v11.vercel.app/`;
    navigator.clipboard
      ?.writeText(summary)
      .then(() => showToast('Resumen copiado al portapapeles', 'success'))
      .catch(() => showToast('No se pudo copiar automáticamente', 'error'));
  };

  const activeStage = EDUCATIONAL_STAGES[activeStageIdx];
  const ActiveStageIcon = activeStage.icon;
  const activeDay = DAY_IN_LIFE_DATA[activeDayIdx];

  if (!user && loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-400 flex items-center justify-center animate-pulse shadow-xl">
          <School className="text-indigo-950" size={24} />
        </div>
        <p className="text-white font-semibold text-sm tracking-wide">
          Preparando Colegio San Buenaventura...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f7f4] font-sans text-slate-800 selection:bg-amber-200/70 selection:text-indigo-950 flex flex-col">
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      <DeleteConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        password={deletePassword}
        setPassword={setDeletePassword}
      />

      {/* MODAL PORTAL "MI RESERVA" PARA FAMILIAS */}
      {showLookupModal && (
        <div
          className="fixed inset-0 z-[240] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in no-print"
          onClick={() => setShowLookupModal(false)}
        >
          <div
            className="bg-white rounded-[2rem] max-w-md w-full p-7 sm:p-8 shadow-2xl border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-950 text-amber-400 flex items-center justify-center">
                  <Ticket size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-950 leading-tight">Mi Reserva</h3>
                  <p className="text-xs text-slate-500">Recupera tu pase QR o gestiona tu cita</p>
                </div>
              </div>
              <button
                onClick={() => setShowLookupModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleLookupBooking} className="flex gap-2 mb-5">
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="Código (SBV-...) o tu email"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                autoFocus
              />
              <button
                type="submit"
                className="bg-indigo-950 hover:bg-indigo-900 text-white px-4 py-3 rounded-xl font-bold text-sm"
              >
                Buscar
              </button>
            </form>

            {lookupSearched && !lookupResult && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-600">
                No hemos encontrado ninguna inscripción con ese código o email.
              </div>
            )}

            {lookupResult && (
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-extrabold bg-indigo-950 text-amber-300 px-3 py-1 rounded-full">
                    {lookupResult.bookingCode || 'SIN CÓDIGO'}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      lookupResult.status === 'cancelled'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {lookupResult.status === 'cancelled' ? 'Anulada' : 'Activa'}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=96x96&data=${encodeURIComponent(
                      `SBV|${lookupResult.bookingCode || lookupResult.id}|${lookupResult.parentName}|${lookupResult.selectedDate}`
                    )}`}
                    alt="QR"
                    className="w-20 h-20 rounded-xl border border-slate-200 bg-white p-1 shrink-0"
                  />
                  <div className="text-xs space-y-1">
                    <div className="font-extrabold text-slate-900 text-sm">{lookupResult.parentName}</div>
                    <div className="text-slate-600">
                      Alumno/a: <strong>{lookupResult.childName}</strong> ({lookupResult.interestedGrade})
                    </div>
                    <div className="text-indigo-800 font-bold">
                      {lookupResult.selectedDate} · {lookupResult.selectedTime}
                    </div>
                    <div className="text-slate-500">Asistentes: {lookupResult.attendeesCount || 1}</div>
                  </div>
                </div>

                {lookupResult.status !== 'cancelled' && (
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    {lookupResult.selectedDate !== 'Visita Individual' && !lookupResult.isWaitlist && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => addToGoogleCalendar(lookupResult)}
                          className="py-2.5 bg-indigo-950 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-indigo-900"
                        >
                          <CalendarPlus size={14} /> Google Calendar
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadIcsFile(lookupResult)}
                          className="py-2.5 bg-indigo-50 text-indigo-950 border border-indigo-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-indigo-100"
                        >
                          <CalendarCheck size={14} /> iPhone / Outlook
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      {!(lookupResult.interestedGrade || '').includes('Bachillerato') && (
                        <button
                          type="button"
                          onClick={() => setRescheduleMode((v) => !v)}
                          className="py-2.5 bg-amber-100 text-amber-950 border border-amber-200 rounded-xl text-xs font-bold hover:bg-amber-200 flex items-center justify-center gap-1.5"
                        >
                          <RefreshCw size={13} /> {rescheduleMode ? 'Cerrar fechas' : 'Cambiar de fecha'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCancelFromLookup(lookupResult.id)}
                        className={`py-2.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100 ${
                          (lookupResult.interestedGrade || '').includes('Bachillerato') ? 'col-span-2' : ''
                        }`}
                      >
                        Anular plaza
                      </button>
                    </div>

                    {rescheduleMode && (
                      <div className="bg-white rounded-xl p-3.5 border border-indigo-100 space-y-2.5 max-h-52 overflow-y-auto">
                        <p className="text-[11px] font-bold text-slate-600">
                          Elige un nuevo turno disponible:
                        </p>
                        {(() => {
                          const isLookupESO = ['1º ESO', '2º ESO', '3º ESO', '4º ESO'].includes(
                            lookupResult.interestedGrade || ''
                          );
                          const stageSlots = (isLookupESO ? slotsESO : slotsEI_EP).filter(
                            (s) => slotStatus[s.id] !== false
                          );
                          const openOptions = stageSlots.flatMap((slot) => {
                            const maxCap = slot.capacity || DEFAULT_MAX_CAPACITY;
                            return slot.times
                              .filter((t) => {
                                const used = slotOccupancy[`${slot.label}_${t}`] || 0;
                                const isCurrent =
                                  lookupResult.selectedDate === slot.label &&
                                  lookupResult.selectedTime === t;
                                return used < maxCap && !isCurrent;
                              })
                              .map((time) => ({ slot, time }));
                          });

                          if (openOptions.length === 0) {
                            return (
                              <p className="text-xs text-slate-500 italic">
                                No hay otros turnos con plazas libres en este momento.
                              </p>
                            );
                          }

                          return openOptions.map(({ slot, time }) => (
                            <button
                              key={`${slot.id}_${time}`}
                              type="button"
                              disabled={rescheduleSaving}
                              onClick={() => handleRescheduleFromLookup(slot, time)}
                              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-800 transition-colors disabled:opacity-50"
                            >
                              <span>{slot.label}</span>
                              <span className="text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-100">
                                {time}
                              </span>
                            </button>
                          ));
                        })()}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Lightbox Modal para Instalaciones */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[250] bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in no-print"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            onClick={() => setLightboxIndex(null)}
            className="absolute top-6 right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X size={22} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(
                (lightboxIndex - 1 + FACILITIES_IMAGES.length) % FACILITIES_IMAGES.length
              );
            }}
            className="absolute left-4 md:left-8 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <ChevronLeft size={24} />
          </button>
          <div
            className="max-w-4xl w-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={FACILITIES_IMAGES[lightboxIndex].img}
              alt={FACILITIES_IMAGES[lightboxIndex].title}
              className="w-full max-h-[70vh] object-cover"
            />
            <div className="p-6 flex items-center justify-between text-white">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                  {FACILITIES_IMAGES[lightboxIndex].cat}
                </span>
                <h4 className="text-xl font-bold">{FACILITIES_IMAGES[lightboxIndex].title}</h4>
                <p className="text-slate-300 text-sm mt-0.5">
                  {FACILITIES_IMAGES[lightboxIndex].subtitle}
                </p>
              </div>
              <span className="text-xs font-bold text-amber-400 bg-amber-400/10 px-3 py-1.5 rounded-full">
                {lightboxIndex + 1} / {FACILITIES_IMAGES.length}
              </span>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((lightboxIndex + 1) % FACILITIES_IMAGES.length);
            }}
            className="absolute right-4 md:right-8 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      )}

      {/* Header luminoso y familiar */}
      <header className="sticky top-0 left-0 w-full z-40 no-print bg-white text-slate-900 border-b border-amber-100 shadow-sm shadow-indigo-950/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 sm:py-3 flex justify-between items-center gap-2.5">
          <div
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer group min-w-0"
            onClick={() => setView('landing')}
          >
            <div className="p-1.5 rounded-xl bg-amber-50/80 border border-amber-100 shrink-0">
              <img
                src={LOGO_URL}
                alt="Logo Colegio San Buenaventura"
                className="h-8 sm:h-9 w-auto"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold leading-none tracking-tight text-sm sm:text-lg text-indigo-950 truncate">
                Colegio San Buenaventura
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] sm:tracking-[0.2em] mt-1 text-amber-700 truncate">
                Franciscanos Conventuales · Madrid
              </p>
            </div>
          </div>

          {view === 'landing' && (
            <nav className="hidden xl:flex items-center gap-6 text-sm font-semibold text-slate-600">
              <button onClick={() => scrollToSection('dia-en-el-cole')} className="hover:text-indigo-950 transition-colors">
                Horarios
              </button>
              <button onClick={() => scrollToSection('experiencia')} className="hover:text-indigo-950 transition-colors">
                Campus
              </button>
              <button onClick={() => scrollToSection('etapas')} className="hover:text-indigo-950 transition-colors">
                Etapas
              </button>
              <button onClick={() => scrollToSection('visita')} className="hover:text-indigo-950 transition-colors">
                La Visita
              </button>
              <button onClick={() => scrollToSection('inscripcion')} className="hover:text-indigo-950 transition-colors">
                Inscripción
              </button>
              <button onClick={() => scrollToSection('faq')} className="hover:text-indigo-950 transition-colors">
                Dudas
              </button>
            </nav>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {view === 'landing' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setLookupQuery('');
                    setLookupResult(null);
                    setLookupSearched(false);
                    setShowLookupModal(true);
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2.5 rounded-full border text-indigo-950 bg-indigo-50 border-indigo-200 hover:bg-indigo-100 transition-colors"
                >
                  <Ticket size={14} /> Mi Reserva
                </button>
                <button
                  type="button"
                  onClick={() => goToBookingWithGrade()}
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-extrabold bg-indigo-950 hover:bg-indigo-900 text-white px-4 py-2.5 rounded-full transition-colors shadow-sm whitespace-nowrap"
                >
                  {displaySlots.length > 0 ? 'Reservar visita' : 'Quiero conoceros'} <ArrowUpRight size={14} />
                </button>
              </>
            )}
            {view !== 'admin' && view !== 'adminLogin' && (
              <button
                type="button"
                onClick={() => setView('adminLogin')}
                className="text-[11px] sm:text-xs font-bold transition-colors uppercase tracking-wider px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-full border text-slate-600 bg-[#faf7f0] border-amber-200/80 hover:border-indigo-300 hover:text-indigo-950"
              >
                Centro
              </button>
            )}
            {(view === 'admin' || view === 'adminLogin') && (
              <button
                type="button"
                onClick={() => setView('landing')}
                className="text-xs font-bold text-indigo-950 bg-amber-400 hover:bg-amber-300 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full transition-colors flex items-center gap-1.5"
              >
                <ChevronLeft size={14} /> Volver a la Web
              </button>
            )}
          </div>
        </div>

        {/* Navegación rápida por secciones en móvil y tablet */}
        {view === 'landing' && (
          <div className="xl:hidden border-t border-slate-100 bg-[#fffdf8]">
            <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'dia-en-el-cole', label: 'Horarios' },
                { id: 'experiencia', label: 'Campus' },
                { id: 'etapas', label: 'Etapas' },
                { id: 'visita', label: 'La Visita' },
                { id: 'inscripcion', label: 'Inscripción' },
                { id: 'faq', label: 'Dudas' },
              ].map((navItem) => (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => scrollToSection(navItem.id)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 bg-white border border-slate-200/80 hover:border-indigo-300 hover:text-indigo-950 whitespace-nowrap shrink-0"
                >
                  {navItem.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* ==================== LANDING ==================== */}
      {view === 'landing' && (
        <>
          {/* HERO CÁLIDO Y LUMINOSO PARA FAMILIAS */}
          <section className="relative bg-gradient-to-br from-[#fffdf8] via-[#fdf6e7] to-[#eef2ff] text-slate-900 overflow-hidden border-b border-amber-100">
            <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-200/30 pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-indigo-200/25 pointer-events-none" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-16 lg:py-20 relative z-10">
              <div className="grid lg:grid-cols-12 gap-7 lg:gap-12 items-center">
                <div className="lg:col-span-7 space-y-4 sm:space-y-6 min-w-0">
                  <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-amber-200/80 shadow-sm text-[11px] sm:text-xs font-semibold text-indigo-950 max-w-full">
                    <Sparkles size={13} className="shrink-0 text-amber-500" />
                    <span className="truncate">{siteSettings.bannerText}</span>
                    {siteSettings.bannerHighlight && (
                      <span className="bg-amber-400 text-indigo-950 px-2.5 py-0.5 rounded-full font-extrabold text-[10px]">
                        {siteSettings.bannerHighlight}
                      </span>
                    )}
                  </div>

                  <h2 className="text-[1.9rem] sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-indigo-950 break-words">
                    El colegio donde{' '}
                    <span className="font-serif-display italic font-semibold text-amber-600">
                      descubro quién quiero ser
                    </span>
                  </h2>

                  <p className="text-slate-600 text-sm sm:text-lg max-w-xl leading-relaxed">
                    Si buscáis colegio para vuestro hijo o hija de{' '}
                    <strong className="text-indigo-950">3 o 4 años</strong>, en San Buenaventura encontrará un entorno cercano y familiar en Latina: aulas de Infantil luminosas, cocina propia, inglés desde el primer día y continuidad hasta Bachillerato.
                  </p>

                  <CountdownTimer
                    targetDate={siteSettings.countdownDate}
                    title={siteSettings.countdownTitle}
                  />

                  <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => goToBookingWithGrade()}
                      className="w-full sm:w-auto bg-indigo-950 hover:bg-indigo-900 text-white px-6 sm:px-7 py-3.5 sm:py-4 rounded-2xl font-extrabold text-sm sm:text-base shadow-lg shadow-indigo-950/15 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                    >
                      {displaySlots.length > 0
                        ? 'Abre la puerta a su futuro'
                        : 'Quiero venir a conoceros'}
                      <ChevronRight size={19} className="text-amber-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('dia-en-el-cole')}
                      className="w-full sm:w-auto bg-white hover:bg-amber-50 border border-amber-200 text-indigo-950 px-6 sm:px-7 py-3.5 sm:py-4 rounded-2xl font-bold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Clock size={18} className="text-amber-600" /> Ver horarios y conciliación
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-4 sm:pt-6 border-t border-amber-200/70 max-w-xl">
                    <div>
                      <div className="text-base sm:text-2xl font-extrabold text-amber-600 leading-tight">Desde 1966</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Tradición en Madrid</div>
                    </div>
                    <div>
                      <div className="text-base sm:text-2xl font-extrabold text-indigo-950 leading-tight">De 3 a 18 años</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Infantil a Bachillerato</div>
                    </div>
                    <div>
                      <div className="text-base sm:text-2xl font-extrabold text-indigo-950 leading-tight">En familia</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Trato cercano</div>
                    </div>
                  </div>
                </div>

                {/* Tarjeta Interactiva "Vistazo al Campus" */}
                <div className="lg:col-span-5 min-w-0">
                  <HeroSpotlightCard />
                </div>
              </div>
            </div>
          </section>

          {/* BLOQUE HORARIOS Y CONCILIACIÓN */}
          <section id="dia-en-el-cole" className="py-12 sm:py-20 bg-white border-b border-slate-200/60">
            <div className="max-w-7xl mx-auto px-5 sm:px-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8 sm:mb-10">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">
                    Organización del día
                  </span>
                  <h3 className="text-2xl sm:text-4xl font-extrabold text-slate-950 mt-1.5">
                    Horarios y conciliación familiar
                  </h3>
                  <p className="text-slate-500 text-xs sm:text-base mt-1.5 max-w-xl">
                    Consulta el horario real de cada etapa, el servicio de Madrugadores, el comedor y las extraescolares.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                  {DAY_IN_LIFE_DATA.map((d, idx) => (
                    <button
                      key={d.id}
                      onClick={() => setActiveDayIdx(idx)}
                      className={`px-3 sm:px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-center transition-colors ${
                        activeDayIdx === idx
                          ? 'bg-indigo-950 text-white shadow-md'
                          : 'bg-[#f8f7f4] text-slate-600 border border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#f8f7f4] rounded-[2rem] p-5 sm:p-8 border border-slate-200/80">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-200/80">
                  <div>
                    <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
                      {activeDay.birthHint}
                    </span>
                    <h4 className="text-lg sm:text-xl font-extrabold text-slate-950 mt-2">
                      {activeDay.tagline}
                    </h4>
                  </div>
                  <button
                    onClick={() => goToBookingWithGrade(activeDay.recommendedGrade)}
                    className="inline-flex items-center gap-2 bg-indigo-950 hover:bg-indigo-900 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl transition-colors self-start sm:self-auto shadow-md"
                  >
                    Reservar visita para {activeDay.label.split(' ')[0]} <ArrowUpRight size={15} />
                  </button>
                </div>

                <div
                  className={`flex flex-col gap-2.5 sm:grid sm:grid-cols-2 sm:gap-4 ${
                    activeDay.timeline.length <= 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-5'
                  }`}
                >
                  {activeDay.timeline.map((step, i) => (
                    <div
                      key={i}
                      className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-sm flex flex-col justify-between hover:border-indigo-300 transition-colors"
                    >
                      <div>
                        <span className="inline-block text-xs font-extrabold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg mb-2">
                          {step.hour}
                        </span>
                        <h5 className="font-extrabold text-slate-900 text-sm mb-1">
                          {step.title}
                        </h5>
                        <p className="text-xs sm:text-xs text-slate-600 leading-relaxed">{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* BLOQUE 1: REVISTA + GALERÍA FILTRABLE (Compacto táctil en móvil) */}
          <section id="experiencia" className="py-12 sm:py-24 bg-[#f8f7f4]">
            <div className="max-w-7xl mx-auto px-5 sm:px-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-12">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">
                    Un vistazo por dentro
                  </span>
                  <h3 className="text-2xl sm:text-5xl font-extrabold text-slate-950 mt-1.5 tracking-tight">
                    Lo que hace único a nuestro colegio
                  </h3>
                </div>
                <p className="text-slate-600 max-w-md text-xs sm:text-base leading-relaxed">
                  Pensado para acompañar a vuestros hijos <strong>desde sus primeros pasos en Infantil</strong> hasta que terminan su etapa escolar.
                </p>
              </div>

              <div className="flex items-center justify-between mb-3 lg:hidden">
                <span className="text-xs font-bold text-indigo-900 bg-indigo-50 px-3 py-1 rounded-full">
                  4 pilares del colegio
                </span>
                <span className="text-xs font-semibold text-amber-700 flex items-center gap-1">
                  Desliza para ver más <ChevronRight size={14} />
                </span>
              </div>
              <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-3 no-scrollbar lg:grid lg:grid-cols-2 xl:grid-cols-4 lg:gap-5 lg:overflow-visible mb-8 sm:mb-12">
                <div className="min-w-[82vw] sm:min-w-[340px] lg:min-w-0 snap-center shrink-0 bg-white rounded-[2rem] overflow-hidden border border-slate-200/70 shadow-lg shadow-slate-900/5 flex flex-col group">
                  <div className="relative h-44 sm:h-48 overflow-hidden">
                    <img
                      src="/photos/psicomotricidad.jpg"
                      alt="Sala de psicomotricidad: aprendizaje por medio del movimiento"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3.5 left-3.5 bg-emerald-900/90 text-emerald-100 text-[11px] font-extrabold px-3 py-1 rounded-full">
                      01 · Educación Infantil
                    </span>
                  </div>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-base sm:text-lg font-extrabold text-slate-950 mb-2 leading-snug">
                        Aprender a través del movimiento y la manipulación
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                        Uno de nuestros pilares es el <strong>aprendizaje por medio del movimiento</strong> (psicomotricidad vivencial y estimulación temprana) y el <strong>aprendizaje manipulativo, especialmente en matemáticas (EMAT)</strong>, junto a los rincones, la robótica y los proyectos en familia.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
                      {['Movimiento', 'Matemáticas EMAT', 'Manipulación', 'Rincones'].map((tag) => (
                        <span key={tag} className="text-[11px] font-bold bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="min-w-[82vw] sm:min-w-[340px] lg:min-w-0 snap-center shrink-0 bg-white rounded-[2rem] overflow-hidden border border-slate-200/70 shadow-lg shadow-slate-900/5 flex flex-col group">
                  <div className="relative h-44 sm:h-48 overflow-hidden">
                    <img
                      src="/photos/capilla.jpg"
                      alt="Capilla Cristo de San Damián · Ideario Franciscano y Pastoral"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3.5 left-3.5 bg-amber-500 text-indigo-950 text-[11px] font-extrabold px-3 py-1 rounded-full">
                      02 · Ideario y Pastoral
                    </span>
                  </div>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-base sm:text-lg font-extrabold text-slate-950 mb-2 leading-snug">
                        Valores franciscanos y todos los cursos hermanados
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                        En nuestro proyecto de pastoral <strong>todos los cursos del colegio están hermanados</strong>: mayores y pequeños comparten actividades y cuidado mutuo, acompañando la identidad personal, la trascendencia y la vida en familia.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
                      {['Cursos hermanados', 'Pastoral', 'Franciscanos', 'Cercanía'].map((tag) => (
                        <span key={tag} className="text-[11px] font-bold bg-amber-50 text-amber-800 px-2.5 py-1 rounded-lg">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="min-w-[82vw] sm:min-w-[340px] lg:min-w-0 snap-center shrink-0 bg-white rounded-[2rem] overflow-hidden border border-slate-200/70 shadow-lg shadow-slate-900/5 flex flex-col group">
                  <div className="relative h-44 sm:h-48 overflow-hidden">
                    <img
                      src={driveImg('1i9ntnOInqsvFdalZa_O0nYdS-ZletCAz')}
                      alt="Idiomas desde Infantil"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3.5 left-3.5 bg-indigo-950/90 text-amber-300 text-[11px] font-extrabold px-3 py-1 rounded-full">
                      03 · Idiomas
                    </span>
                  </div>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-base sm:text-lg font-extrabold text-slate-950 mb-2 leading-snug">
                        Inglés desde los 3 años con especialistas y auxiliares
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                        Aprendizaje natural de la lengua extranjera desde Infantil con <strong>profesores especialistas y auxiliares de conversación</strong>, continuando su progreso en Primaria, ESO y Bachillerato.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
                      {['Desde 3 años', 'Especialistas', 'Auxiliares nativos', 'BEDA'].map((tag) => (
                        <span key={tag} className="text-[11px] font-bold bg-indigo-50 text-indigo-800 px-2.5 py-1 rounded-lg">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="min-w-[82vw] sm:min-w-[340px] lg:min-w-0 snap-center shrink-0 bg-white rounded-[2rem] overflow-hidden border border-slate-200/70 shadow-lg shadow-slate-900/5 flex flex-col group">
                  <div className="relative h-44 sm:h-48 overflow-hidden">
                    <img
                      src="/photos/comedor.jpg"
                      alt="Cocina propia, Madrugadores y piscina cubierta"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3.5 left-3.5 bg-sky-900/90 text-sky-100 text-[11px] font-extrabold px-3 py-1 rounded-full">
                      04 · Cuidado y Conciliación
                    </span>
                  </div>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-base sm:text-lg font-extrabold text-slate-950 mb-2 leading-snug">
                        Cocina propia, Madrugadores y piscina cubierta
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                        Menús cocinados cada mañana en el colegio, servicio de <strong>Madrugadores desde las 7:00</strong>, extraescolares y piscina cubierta propia integrada en Educación Física.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
                      {['Cocina Propia', 'Madrugadores', 'Piscina', 'Extraescolares'].map((tag) => (
                        <span key={tag} className="text-[11px] font-bold bg-sky-50 text-sky-800 px-2.5 py-1 rounded-lg">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Galería Filtrable de Instalaciones */}
              <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/70 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <Maximize2 size={17} className="text-indigo-700 shrink-0" />
                    <span className="text-sm sm:text-base font-extrabold text-slate-900">
                      Instalaciones (pulsa para ampliar)
                    </span>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {['Todas', 'Infantil y Cuidado', 'Identidad', 'Deporte', 'Innovación'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setGalleryFilter(cat)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                          galleryFilter === cat
                            ? 'bg-indigo-950 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-2 no-scrollbar sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:gap-3 sm:overflow-visible">
                  {filteredGallery.map((item) => {
                    const realIdx = FACILITIES_IMAGES.findIndex((f) => f.id === item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setLightboxIndex(realIdx)}
                        className="min-w-[155px] sm:min-w-0 snap-start shrink-0 group relative h-28 sm:h-32 rounded-2xl overflow-hidden shadow-sm ring-1 ring-slate-900/10"
                      >
                        <img
                          src={item.img}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                        <div className="absolute bottom-2.5 left-3 right-3 text-left">
                          <span className="block text-[9px] uppercase tracking-wider font-bold text-amber-300">
                            {item.cat}
                          </span>
                          <span className="block text-xs font-extrabold text-white leading-tight">
                            {item.title}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* BLOQUE 2: ETAPAS EDUCATIVAS */}
          <section id="etapas" className="py-20 sm:py-24 bg-white border-y border-slate-200/60">
            <div className="max-w-6xl mx-auto px-5 sm:px-6">
              <div className="text-center mb-12">
                <span className="text-xs font-extrabold text-amber-600 uppercase tracking-[0.2em]">
                  Proyecto Educativo por Etapas
                </span>
                <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-950 mt-2">
                  Un itinerario sólido desde los 3 a los 18 años
                </h3>
                <p className="text-slate-500 mt-3 max-w-xl mx-auto text-sm sm:text-base">
                  Explora la etapa de tu hijo/a para conocer cómo trabajamos y reservar visita directamente.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-center gap-2 sm:gap-2.5 mb-6 sm:mb-8">
                {EDUCATIONAL_STAGES.map((stage, idx) => {
                  const IconS = stage.icon;
                  const isActive = activeStageIdx === idx;
                  return (
                    <button
                      key={stage.id}
                      onClick={() => setActiveStageIdx(idx)}
                      className={`px-3.5 sm:px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
                        isActive
                          ? 'bg-indigo-950 text-white shadow-lg shadow-indigo-950/15'
                          : 'bg-[#f8f7f4] text-slate-600 border border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <IconS size={16} className={isActive ? 'text-amber-400 shrink-0' : 'text-slate-400 shrink-0'} />
                      <span className="truncate">{stage.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="bg-[#f8f7f4] rounded-[1.75rem] sm:rounded-[2rem] p-5 sm:p-10 border border-slate-200/80 shadow-lg shadow-slate-900/5 overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 items-center pb-6 sm:pb-8 mb-6 sm:mb-8 border-b border-slate-200/80">
                  <div className="lg:col-span-7 space-y-4 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-extrabold px-3 py-1 rounded-full border ${activeStage.pillBg}`}
                      >
                        {activeStage.ages}
                      </span>
                      <span className="text-xs font-bold text-slate-600 bg-white px-3 py-1 rounded-full border border-slate-200">
                        {activeStage.badge}
                      </span>
                    </div>

                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div
                        className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br ${activeStage.color} text-white flex items-center justify-center shadow-lg shrink-0`}
                      >
                        <ActiveStageIcon size={22} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xl sm:text-3xl font-extrabold text-slate-950">
                          {activeStage.name}
                        </h4>
                        <p className="text-xs text-slate-500 font-medium mt-0.5 break-words">
                          {activeStage.schedule}
                        </p>
                      </div>
                    </div>

                    <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
                      {activeStage.summary}
                    </p>

                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 pt-1 min-w-0">
                      <button
                        onClick={() => goToBookingWithGrade(activeStage.defaultGrade)}
                        className="w-full sm:w-auto py-3 px-5 sm:px-6 bg-indigo-950 hover:bg-indigo-900 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-md"
                      >
                        Solicitar visita de {activeStage.name} <ArrowUpRight size={16} />
                      </button>
                      <div className="text-xs font-semibold text-indigo-900 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 flex items-start sm:items-center gap-2 max-w-full min-w-0">
                        <Mail size={14} className="text-indigo-700 shrink-0 mt-0.5 sm:mt-0" />
                        <span className="break-words min-w-0">{activeStage.coordinator}</span>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 min-w-0">
                    <div className="relative h-56 sm:h-64 rounded-3xl overflow-hidden shadow-lg ring-1 ring-slate-900/10">
                      <img
                        src={activeStage.photo}
                        alt={activeStage.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                      <span className="absolute bottom-3 left-4 right-4 text-xs font-semibold text-white/95">
                        {activeStage.photoCaption}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {activeStage.highlights.map((h, i) => (
                    <div
                      key={i}
                      className="p-5 rounded-2xl bg-white border border-slate-200/70 hover:border-indigo-300 transition-colors flex items-start gap-3.5 shadow-sm"
                    >
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle size={17} />
                      </div>
                      <div>
                        <h5 className="font-extrabold text-slate-900 text-sm sm:text-base mb-1">
                          {h.title}
                        </h5>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {h.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* BLOQUE 3: TU VISITA EN 90 MINUTOS + PERSONALIZADOR DE INTERESES */}
          <section id="visita" className="py-12 sm:py-20 bg-[#f8f7f4]">
            <div className="max-w-7xl mx-auto px-5 sm:px-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">
                    La visita paso a paso
                  </span>
                  <h3 className="text-2xl sm:text-4xl font-extrabold text-slate-950 mt-1.5">
                    Qué haremos cuando vengáis a vernos
                  </h3>
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {TOUR_STOPS.map((stop, i) => {
                    const StopIcon = stop.icon;
                    return (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 text-xs font-bold bg-white px-3 py-1.5 rounded-full border border-slate-200 text-slate-700 shrink-0"
                      >
                        <StopIcon size={13} className="text-indigo-700" /> {stop.name}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 mb-8 sm:mb-10">
                {[
                  {
                    step: '01',
                    time: "10'",
                    title: 'Os recibimos',
                    desc: 'Os damos la bienvenida en el colegio y os contamos quiénes somos y cómo trabajamos en el día a día.',
                    icon: User,
                  },
                  {
                    step: '02',
                    time: "50'",
                    title: 'Recorremos el colegio',
                    desc: 'Visitamos las aulas de Infantil, la piscina, los patios, el comedor, el aula de robótica y la radio con el cole en marcha.',
                    icon: MapIcon,
                  },
                  {
                    step: '03',
                    time: "10'",
                    title: 'Solicitud de plaza',
                    desc: 'Os contamos cómo funciona el proceso de admisión, las fechas clave y qué documentación hace falta, sin rodeos.',
                    icon: FileText,
                  },
                  {
                    step: '04',
                    time: "20'",
                    title: 'Un café y vuestras preguntas',
                    desc: 'Nos sentamos con calma con dirección y los coordinadores para resolver cualquier duda que traigáis.',
                    icon: Coffee,
                  },
                ].map((item) => {
                  const StepIcon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-lg transition-all"
                    >
                      <div className="flex items-center justify-between mb-3 sm:mb-5">
                        <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-indigo-950 text-amber-300 flex items-center justify-center">
                          <StepIcon size={18} />
                        </span>
                        <span className="text-[11px] sm:text-xs font-extrabold bg-amber-100 text-amber-900 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full">
                          {item.time}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Paso {item.step}
                      </span>
                      <h4 className="text-base sm:text-lg font-extrabold text-slate-950 mt-0.5 mb-1.5">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Checklist interactivo "Prepara tu visita" que alimenta el formulario */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-md">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                    Personaliza tu visita
                  </span>
                  <h4 className="text-lg sm:text-xl font-extrabold text-slate-950 mt-1">
                    ¿Qué te gustaría preguntar o ver con más detalle?
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Marca los temas que te interesen y los incluiremos automáticamente en tu inscripción.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 flex-1 justify-start lg:justify-end">
                  {VISIT_INTEREST_TOPICS.map((topic) => {
                    const active = selectedTopics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleVisitTopic(topic)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                          active
                            ? 'bg-indigo-950 text-white border-indigo-950 shadow-sm'
                            : 'bg-[#f8f7f4] text-slate-700 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        {active && <Check size={13} className="text-amber-400" />}
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>
              {/* Reseñas verificadas online con cita y fuente */}
              <div className="mt-10 sm:mt-14">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">
                      Opiniones Reales Online
                    </span>
                    <h4 className="text-2xl sm:text-3xl font-extrabold text-slate-950 mt-1">
                      Lo que cuentan familias y antiguos alumnos
                    </h4>
                  </div>
                  <a
                    href={MICOLE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-indigo-800 hover:text-amber-600 inline-flex items-center gap-1 self-start sm:self-auto"
                  >
                    Ver ficha en Micole <ArrowUpRight size={14} />
                  </a>
                </div>
                <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 no-scrollbar md:grid md:grid-cols-2 lg:grid-cols-4 md:overflow-visible">
                  {VERIFIED_REVIEWS.map((rev, idx) => (
                    <article
                      key={idx}
                      className="min-w-[82vw] sm:min-w-[320px] md:min-w-0 snap-center shrink-0 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex text-amber-400">
                            {[...Array(rev.rating)].map((_, i) => (
                              <Star key={i} fill="currentColor" size={14} />
                            ))}
                          </div>
                          <span className="text-[10px] font-bold text-slate-400">5 / 5</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed italic mb-4">
                          "{rev.text}"
                        </p>
                      </div>
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                        <span className="font-extrabold text-slate-900">{rev.author}</span>
                        <a
                          href={rev.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-bold text-indigo-700 hover:underline truncate"
                        >
                          {rev.source}
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* BLOQUE 4: HUB INTEGRADO DE INSCRIPCIÓN + FECHAS EN VIVO */}
          <section id="inscripcion" className="py-14 sm:py-24 bg-indigo-950 text-white relative overflow-hidden">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_left,#f59e0b,transparent_45%)]" />
            <div className="max-w-7xl mx-auto px-5 sm:px-6 relative z-10">
              <div className="grid lg:grid-cols-12 gap-10 items-start">
                <div className="lg:col-span-5 space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                        Acceso para Familias
                      </span>
                      <h3 className="text-3xl sm:text-4xl font-extrabold mt-2 tracking-tight">
                        Reserva tu visita en 1 minuto
                      </h3>
                    </div>
                    <img
                      src="/photos/san-buenaventura.png"
                      alt="San Buenaventura"
                      loading="lazy"
                      decoding="async"
                      className="w-20 sm:w-24 h-auto shrink-0 drop-shadow-lg select-none"
                    />
                  </div>
                  <p className="text-indigo-200 text-sm sm:text-base leading-relaxed">
                    Al completar el formulario recibirás tu <strong>pase digital con código QR</strong> al instante, listo para guardar en tu calendario o compartir por WhatsApp.
                  </p>

                  {/* Tarjeta de Fechas Publicadas */}
                  <div className="bg-indigo-900/75 rounded-3xl p-6 border border-white/15 space-y-5">
                    <div>
                      <h4 className="font-bold text-sm text-amber-300 flex items-center gap-2 mb-3">
                        <Baby size={16} /> Ed. Infantil y Primaria
                      </h4>
                      {slotsEI_EP.length > 0 ? (
                        <div className="space-y-2">
                          {slotsEI_EP.map((slot) => (
                            <div
                              key={slot.id}
                              className="flex justify-between items-center text-xs bg-white/10 px-3.5 py-2.5 rounded-xl"
                            >
                              <span className="font-semibold text-white">{slot.label}</span>
                              <span className="font-bold text-amber-300">
                                {slotStatus[slot.id] === false ? 'Cerrada' : slot.times.join(' · ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-indigo-100 bg-white/5 p-3.5 rounded-xl border border-dashed border-white/20 flex items-start gap-2.5">
                          <BellRing size={16} className="text-amber-300 shrink-0 mt-0.5" />
                          <span>
                            <strong>Fechas en preparación.</strong> Apúntate en el formulario y te avisaremos en primicia en cuanto se publiquen.
                          </span>
                        </div>
                      )}
                    </div>

                    <div>
                      <h4 className="font-bold text-sm text-amber-300 flex items-center gap-2 mb-3">
                        <School size={16} /> Ed. Secundaria (ESO)
                      </h4>
                      {slotsESO.length > 0 ? (
                        <div className="space-y-2">
                          {slotsESO.map((slot) => (
                            <div
                              key={slot.id}
                              className="flex justify-between items-center text-xs bg-white/10 px-3.5 py-2.5 rounded-xl"
                            >
                              <span className="font-semibold text-white">{slot.label}</span>
                              <span className="font-bold text-amber-300">
                                {slotStatus[slot.id] === false ? 'Cerrada' : slot.times.join(' · ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-indigo-100 bg-white/5 p-3.5 rounded-xl border border-dashed border-white/20 flex items-start gap-2.5">
                          <BellRing size={16} className="text-amber-300 shrink-0 mt-0.5" />
                          <span>
                            <strong>Fechas en preparación.</strong> Solicita tu aviso prioritario en el formulario adjunto.
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-400/15 border border-amber-400/30 text-xs text-amber-100 flex items-start gap-2.5">
                      <GraduationCap size={18} className="text-amber-300 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-white">Bachillerato (Ciencias y Tecnología / Ciencias Sociales):</strong> visitas 100% individuales concertadas por correo en{' '}
                        <a
                          href="mailto:coordinacion.bachillerato@sanbuenaventura.org?subject=Solicitud%20visita%20individual%20Bachillerato"
                          className="underline font-bold text-amber-300"
                        >
                          coordinacion.bachillerato@sanbuenaventura.org
                        </a>.
                      </div>
                    </div>
                  </div>

                  {/* Testimonio real */}
                  <div className="bg-white/5 rounded-2xl p-5 border border-white/10">
                    <div className="flex text-amber-400 mb-2">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} fill="currentColor" size={14} />
                      ))}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200 italic leading-relaxed">
                      "Es un colegio de referencia para todo Madrid. Siendo tan grande no deja de tener un ambiente cercano y familiar. Se preocupan por cada alumno con sinceridad."
                    </p>
                    <p className="text-[11px] font-bold text-amber-300 mt-2">
                      P. P. · Reseña verificada Google (5/5)
                    </p>
                  </div>
                </div>

                {/* Columna Derecha: Formulario o Boarding Pass */}
                <div className="lg:col-span-7">
                  {!lastBooking ? (
                    <form
                      onSubmit={handleSubmit}
                      className="bg-white text-slate-800 rounded-[2rem] p-6 sm:p-9 shadow-2xl space-y-6"
                    >
                      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                        <div>
                          <h4 className="text-xl font-extrabold text-slate-950">
                            Formulario de Inscripción
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Todos los campos marcados con * son obligatorios
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setLookupQuery('');
                            setLookupResult(null);
                            setLookupSearched(false);
                            setShowLookupModal(true);
                          }}
                          className="text-xs font-bold text-indigo-700 hover:underline flex items-center gap-1"
                        >
                          <Ticket size={14} /> ¿Ya tienes reserva?
                        </button>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            Nombre y Apellidos del Padre / Madre / Tutor *
                          </label>
                          <input
                            required
                            type="text"
                            name="parentName"
                            value={formData.parentName}
                            onChange={handleInputChange}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="Ej. María García López"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            Correo Electrónico *
                          </label>
                          <input
                            required
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="familia@ejemplo.com"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            Teléfono Móvil *
                          </label>
                          <input
                            required
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleInputChange}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="600 000 000"
                          />
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            Nombre Alumno/a *
                          </label>
                          <input
                            required
                            type="text"
                            name="childName"
                            value={formData.childName}
                            onChange={handleInputChange}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="Ej. Sofía"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            Año Nacimiento *
                          </label>
                          <input
                            required
                            type="number"
                            min="2005"
                            max="2027"
                            name="childAge"
                            value={formData.childAge}
                            onChange={handleInputChange}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="2023"
                          />
                        </div>
                        <div>
                          <label className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            <span>Curso de Interés *</span>
                            {autoDetectedGrade && (
                              <span className="text-[10px] normal-case font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                Auto
                              </span>
                            )}
                          </label>
                          <select
                            name="interestedGrade"
                            value={formData.interestedGrade}
                            onChange={handleInputChange}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                          >
                            <option value="">Selecciona...</option>
                            {GRADES.map((grade) => (
                              <option key={grade} value={grade}>
                                {grade}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {formData.interestedGrade && isBachillerato && (
                        <div className="p-5 bg-indigo-50 rounded-2xl border border-indigo-200 space-y-3 text-xs text-indigo-950">
                          <div className="flex items-start gap-3">
                            <GraduationCap size={22} className="text-indigo-700 shrink-0 mt-0.5" />
                            <div>
                              <strong className="text-sm block mb-1">
                                Visitas de Bachillerato (concertadas por correo)
                              </strong>
                              En Bachillerato (modalidades de <strong>Ciencias y Tecnología</strong> y <strong>Ciencias Sociales</strong>, con un <strong>100% de aprobados en EvAU</strong>) realizamos visitas completamente individuales que no se reservan por formulario, sino directamente con coordinación.
                            </div>
                          </div>
                          <a
                            href={`mailto:coordinacion.bachillerato@sanbuenaventura.org?subject=${encodeURIComponent(
                              `Solicitud visita individual Bachillerato - ${formData.childName || 'Familia'}`
                            )}&body=${encodeURIComponent(
                              `Hola Philippe,\n\nSomos la familia ${formData.parentName || ''} y nos gustaría concertar una visita individual para conocer ${formData.interestedGrade}.\nTeléfono de contacto: ${formData.phone || ''}\n\nUn saludo.`
                            )}`}
                            className="w-full py-3 px-4 bg-indigo-950 hover:bg-indigo-900 text-white rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-colors"
                          >
                            <Mail size={15} /> Escribir a coordinacion.bachillerato@sanbuenaventura.org
                          </a>
                        </div>
                      )}

                      {formData.interestedGrade && isWaitlistMode && (
                        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex items-start gap-3 text-xs text-amber-950">
                          <BellRing size={20} className="text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <strong>Lista de Aviso Prioritario ({formData.interestedGrade}):</strong>{' '}
                            {relevantSlots.length === 0
                              ? 'todavía no hay fechas publicadas para esta etapa.'
                              : 'los turnos actuales están completos o cerrados.'}{' '}
                            Te avisaremos con prioridad en cuanto se abran nuevas plazas.
                          </div>
                        </div>
                      )}

                      {formData.interestedGrade && !isBachillerato && hasAnyAvailableSlot && (
                        <div className="space-y-3">
                          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            Elige tu fecha y horario *
                          </label>
                          <div className="grid gap-3">
                            {relevantSlots.map((slot) => {
                              const maxCap = slot.capacity || DEFAULT_MAX_CAPACITY;
                              const isClosedByAdmin = slotStatus[slot.id] === false;
                              return (
                                <div
                                  key={slot.id}
                                  className={`p-4 rounded-2xl border transition-all ${
                                    formData.selectedDate === slot.label
                                      ? 'border-indigo-600 bg-indigo-50/40'
                                      : 'border-slate-200 bg-slate-50/50'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-2.5 text-sm font-bold text-slate-900">
                                    <span className="flex items-center gap-2">
                                      <Calendar size={15} className="text-indigo-700" />
                                      {slot.label}
                                    </span>
                                    {isClosedByAdmin && (
                                      <span className="text-[11px] bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full">
                                        Cerrado
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {slot.times.map((time) => {
                                      const count = slotOccupancy[`${slot.label}_${time}`] || 0;
                                      const remaining = Math.max(0, maxCap - count);
                                      const isFull = count >= maxCap;
                                      const isHighDemand = count >= HIGH_DEMAND_THRESHOLD && !isFull;
                                      const isBlocked = isFull || isClosedByAdmin;
                                      const isSelected =
                                        formData.selectedDate === slot.label &&
                                        formData.selectedTime === time;

                                      return (
                                        <button
                                          key={time}
                                          type="button"
                                          disabled={isBlocked}
                                          onClick={() => handleSlotSelect(slot.label, time, slot.date)}
                                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                            isBlocked
                                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                              : isSelected
                                              ? 'bg-indigo-950 text-white shadow-md'
                                              : 'bg-white text-slate-700 border border-slate-200 hover:border-indigo-400'
                                          }`}
                                        >
                                          <Clock size={13} />
                                          <span>{time}</span>
                                          {isFull ? (
                                            <span>(Completo)</span>
                                          ) : isHighDemand ? (
                                            <span className="text-[10px] text-amber-600">
                                              · Quedan {remaining}
                                            </span>
                                          ) : null}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {selectedTopics.length > 0 && (
                        <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 text-xs text-indigo-900">
                          <span className="font-bold">Temas seleccionados:</span>{' '}
                          {selectedTopics.join(', ')}
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                          Comentarios o consultas adicionales (opcional)
                        </label>
                        <input
                          type="text"
                          name="notes"
                          value={formData.notes}
                          onChange={handleInputChange}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="Ej. Alergias, hermanos, horario preferido..."
                        />
                      </div>

                      <label className="flex items-start gap-2.5 p-3.5 bg-slate-50 rounded-xl cursor-pointer">
                        <input
                          type="checkbox"
                          name="acceptPrivacy"
                          checked={formData.acceptPrivacy}
                          onChange={handleInputChange}
                          className="mt-0.5 w-4 h-4 text-indigo-900 border-slate-300 rounded focus:ring-indigo-500"
                        />
                        <span className="text-xs text-slate-600 leading-relaxed">
                          Acepto la política de privacidad para gestionar mi visita y recibir la confirmación por parte del Colegio San Buenaventura.
                        </span>
                      </label>

                      {formError && (
                        <div className="p-3.5 bg-rose-50 text-rose-800 rounded-xl font-semibold text-xs flex items-center gap-2 border border-rose-200">
                          <AlertCircle size={16} className="shrink-0" /> {formError}
                        </div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-3 pt-1">
                        <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 px-3.5 py-2.5 rounded-xl">
                          <span className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                            <Users size={14} /> Asistentes:
                          </span>
                          <select
                            name="attendeesCount"
                            value={formData.attendeesCount}
                            onChange={handleInputChange}
                            className="bg-transparent font-extrabold text-slate-900 text-sm outline-none cursor-pointer"
                          >
                            {[1, 2, 3, 4].map((n) => (
                              <option key={n} value={n}>
                                {n} {n === 1 ? 'persona' : 'personas'}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 px-3.5 py-2.5 rounded-xl">
                          <span className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                            <Baby size={14} /> ¿Con hijo/a?:
                          </span>
                          <select
                            name="comesWithChild"
                            value={formData.comesWithChild}
                            onChange={handleInputChange}
                            className="bg-transparent font-extrabold text-indigo-950 text-xs sm:text-sm outline-none cursor-pointer"
                          >
                            <option value="Sí, con nuestro/a hijo/a">Sí, viene</option>
                            <option value="No, solo adultos">Solo adultos</option>
                          </select>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading || isBachillerato}
                        className="w-full bg-indigo-950 hover:bg-indigo-900 text-white px-7 py-4 rounded-xl font-extrabold text-sm shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Send size={15} />
                        {loading
                          ? 'Confirmando...'
                          : isBachillerato
                          ? 'Concertar Bachillerato por correo arriba'
                          : isWaitlistMode
                          ? 'Unirme a Lista Prioritaria'
                          : 'Confirmar Inscripción'}
                      </button>
                    </form>
                  ) : (
                    /* BOARDING PASS DIGITAL DE CONFIRMACIÓN */
                    <div className="bg-white text-slate-800 rounded-[2rem] shadow-2xl overflow-hidden print-only-card animate-fade-in">
                      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-7 text-white flex items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 text-emerald-100 text-xs font-bold uppercase tracking-wider">
                            <CheckCircle size={15} /> Pase Digital Confirmado
                          </div>
                          <h4 className="text-2xl font-extrabold mt-1">
                            {lastBooking.isWaitlist
                              ? '¡Solicitud Registrada!'
                              : '¡Os esperamos en el Colegio!'}
                          </h4>
                          <p className="text-emerald-50 text-xs mt-1">
                            Familia <strong>{formData.parentName}</strong>
                          </p>
                        </div>
                        <span className="bg-white/20 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-mono font-extrabold">
                          {lastBooking.bookingCode}
                        </span>
                      </div>

                      <div className="p-7 space-y-5">
                        <div
                          className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                            lastBooking.emailSent
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : 'bg-indigo-50 border-indigo-100 text-indigo-900'
                          }`}
                        >
                          <MailCheck size={17} className="shrink-0 mt-0.5" />
                          <div>
                            {lastBooking.emailSent ? (
                              <>
                                <strong>Email de confirmación enviado</strong> a{' '}
                                <strong>{formData.email}</strong>.
                              </>
                            ) : (
                              <>
                                <strong>Pase digital listo.</strong> Puedes recuperarlo cuando quieras en <em>"Mi Reserva"</em> con tu código <strong>{lastBooking.bookingCode}</strong>.
                              </>
                            )}
                          </div>
                        </div>

                        <div className="bg-slate-50 rounded-2xl p-5 border-2 border-dashed border-slate-200 flex flex-col sm:flex-row gap-5 items-center">
                          <div className="bg-white p-2.5 rounded-xl border border-slate-200 shrink-0 flex flex-col items-center">
                            {!qrFailed ? (
                              <img
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=104x104&data=${encodeURIComponent(
                                  `SBV|${lastBooking.bookingCode}|${formData.parentName}|${formData.selectedDate}`
                                )}`}
                                alt="Código QR de reserva"
                                className="w-24 h-24 rounded-lg"
                                onError={() => setQrFailed(true)}
                              />
                            ) : (
                              <div className="w-24 h-24 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-900">
                                <QrCode size={40} />
                              </div>
                            )}
                            <span className="text-[10px] font-mono font-bold text-slate-500 mt-1">
                              {lastBooking.bookingCode}
                            </span>
                          </div>

                          <div className="flex-1 w-full space-y-2 text-xs">
                            <div className="flex justify-between border-b border-slate-200/70 pb-1.5">
                              <span className="text-slate-500">Día / Modalidad</span>
                              <span className="font-bold text-slate-900">
                                {isBachillerato
                                  ? 'Visita Individual'
                                  : lastBooking.isWaitlist
                                  ? 'Lista Prioritaria'
                                  : formData.selectedDate}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-slate-200/70 pb-1.5">
                              <span className="text-slate-500">Hora</span>
                              <span className="font-bold text-indigo-800">
                                {isBachillerato
                                  ? 'A concertar'
                                  : lastBooking.isWaitlist
                                  ? 'Pendiente'
                                  : formData.selectedTime}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-slate-200/70 pb-1.5">
                              <span className="text-slate-500">Alumno/a</span>
                              <span className="font-bold text-slate-900">
                                {formData.childName} ({formData.interestedGrade})
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Asistentes</span>
                              <span className="font-bold text-slate-900">
                                {formData.attendeesCount}{' '}
                                {Number(formData.attendeesCount) === 1 ? 'persona' : 'personas'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-2.5 no-print">
                          {!isBachillerato && !lastBooking.isWaitlist && (
                            <>
                              <button
                                onClick={() => addToGoogleCalendar()}
                                className="py-3 bg-indigo-950 text-white rounded-xl font-bold hover:bg-indigo-900 text-xs flex items-center justify-center gap-1.5"
                              >
                                <CalendarPlus size={15} /> Google Calendar
                              </button>
                              <button
                                onClick={() => downloadIcsFile()}
                                className="py-3 bg-indigo-50 text-indigo-950 border border-indigo-200 rounded-xl font-bold hover:bg-indigo-100 text-xs flex items-center justify-center gap-1.5"
                              >
                                <CalendarCheck size={15} /> iPhone / Outlook (.ics)
                              </button>
                            </>
                          )}
                          <button
                            onClick={shareViaWhatsApp}
                            className="py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 text-xs flex items-center justify-center gap-1.5"
                          >
                            <MessageCircle size={15} /> Enviar por WhatsApp
                          </button>
                          <button
                            onClick={() => window.print()}
                            className="py-3 bg-slate-100 text-slate-800 rounded-xl font-bold hover:bg-slate-200 text-xs flex items-center justify-center gap-1.5"
                          >
                            <Printer size={15} /> Imprimir / PDF
                          </button>
                          <button
                            onClick={copySummaryText}
                            className="py-3 bg-slate-100 text-slate-800 rounded-xl font-bold hover:bg-slate-200 text-xs flex items-center justify-center gap-1.5 sm:col-span-2"
                          >
                            <Copy size={14} /> Copiar resumen de reserva
                          </button>
                        </div>

                        <button
                          onClick={() => {
                            setFormData({
                              parentName: '',
                              email: '',
                              phone: '',
                              childName: '',
                              childAge: '',
                              interestedGrade: '',
                              selectedDate: '',
                              selectedTime: '',
                              selectedSlotRawDate: '',
                              attendeesCount: 1,
                              notes: '',
                              acceptPrivacy: false,
                            });
                            setSelectedTopics([]);
                            setLastBooking(null);
                          }}
                          className="w-full py-2 text-xs font-bold text-indigo-700 hover:underline no-print"
                        >
                          Realizar otra inscripción
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* BLOQUE 5: FAQ Y CONTACTO DIRECTO */}
          <section id="faq" className="py-20 bg-[#f8f7f4]">
            <div className="max-w-7xl mx-auto px-5 sm:px-6 grid lg:grid-cols-12 gap-12">
              <div className="lg:col-span-7">
                <span className="text-xs font-extrabold text-amber-600 uppercase tracking-[0.2em]">
                  Resolvemos tus dudas
                </span>
                <h3 className="text-3xl font-extrabold text-slate-950 mt-2 mb-8">
                  Preguntas Frecuentes
                </h3>
                <div className="space-y-3">
                  {[
                    {
                      q: '¿Cuándo es el periodo oficial de admisión para el curso 2027-2028?',
                      a: 'El plazo oficial de presentación de solicitudes en la Comunidad de Madrid para el curso 2027-2028 es del 3 al 17 de marzo de 2027 (ambos inclusive). Durante la visita os explicaremos todo el proceso paso a paso.',
                    },
                    {
                      q: '¿Cuáles son los horarios lectivos y servicios de conciliación?',
                      a: 'Infantil: apertura de puertas a las 08:35, clases de 08:45 a 12:15 y de 14:00 a 16:00 (comedor de 12:15 a 14:00). Primaria: de 09:00 a 12:30 y de 14:15 a 16:15. Disponemos de Madrugadores de 07:00 a 08:45, cocina propia diaria y extraescolares/ampliaciones de horario a partir de la salida. ESO y Bachillerato: jornada continuada de 08:15 a 14:15.',
                    },
                    {
                      q: '¿Cómo trabajáis el inglés (Programa BEDA)?',
                      a: 'Potenciamos el idioma con más horas lectivas, auxiliares nativos de conversación, inmersiones lingüísticas, teatro y cine en VOSE, preparando al alumnado para los exámenes oficiales de Cambridge desde Primaria hasta Bachillerato.',
                    },
                    {
                      q: '¿Puedo acudir con mi hijo/a a la Jornada de Puertas Abiertas?',
                      a: '¡Por supuesto! La visita está pensada también para que los futuros alumnos recorran las instalaciones y se ilusionen con su nuevo colegio.',
                    },
                    {
                      q: '¿Es obligatorio el uniforme escolar?',
                      a: 'Sí, el uniforme escolar y la equipación deportiva son obligatorios en Infantil, Primaria y ESO. En Bachillerato no es necesario.',
                    },
                    {
                      q: '¿Cómo funciona el Departamento de Orientación?',
                      a: 'Realiza un seguimiento cercano e individualizado en coordinación con familias y tutores para atender la diversidad, acompañar el talento y orientar académicamente hacia la universidad en ESO y Bachillerato.',
                    },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden"
                    >
                      <button
                        onClick={() => toggleFaq(idx)}
                        className="w-full flex justify-between items-center p-5 text-left font-bold text-slate-900 text-sm sm:text-base"
                      >
                        <span className="pr-4">{item.q}</span>
                        {openFaq === idx ? (
                          <ChevronUp size={18} className="text-indigo-700 shrink-0" />
                        ) : (
                          <ChevronDown size={18} className="text-slate-400 shrink-0" />
                        )}
                      </button>
                      {openFaq === idx && (
                        <div className="px-5 pb-5 text-slate-600 text-xs sm:text-sm leading-relaxed">
                          {item.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-5">
                <div className="bg-white rounded-3xl p-7 border border-slate-200/80 shadow-sm">
                  <span className="text-xs font-extrabold text-amber-600 uppercase tracking-[0.2em]">
                    Trato Directo
                  </span>
                  <h4 className="text-xl font-extrabold text-slate-950 mt-1 mb-5">
                    Coordinación por Etapas
                  </h4>
                  <div className="space-y-3">
                    {STAGE_CONTACTS.map((c, idx) => {
                      const IconC = c.Icon;
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#f8f7f4] border border-slate-200/60"
                        >
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${c.color}`}
                          >
                            <IconC size={18} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-slate-900">
                              {c.stage} · {c.name}
                            </div>
                            <div className="text-[11px] text-indigo-700 truncate">{c.email}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* ==================== ADMIN LOGIN ==================== */}
      {view === 'adminLogin' && (
        <main className="max-w-md mx-auto w-full px-4 py-20 animate-fade-in">
          <div className="bg-white p-9 rounded-[2rem] shadow-2xl border border-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-900 flex items-center justify-center mx-auto mb-5">
              <Lock size={22} />
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 mb-2 text-center">
              Acceso Dirección y Secretaría
            </h2>
            <p className="text-slate-500 text-xs text-center mb-7">
              Gestiona las fechas de puertas abiertas, check-in, analítica y confirmaciones.
            </p>
            <form onSubmit={handleAdminLogin} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Correo oficial (opcional · Firebase Auth)
                </label>
                <input
                  type="email"
                  value={adminEmailInput}
                  onChange={(e) => setAdminEmailInput(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-3.5 text-sm text-slate-900 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="direccion@sanbuenaventura.org"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Clave de acceso *
                </label>
                <input
                  type="password"
                  value={adminPassInput}
                  onChange={(e) => setAdminPassInput(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-3.5 text-sm text-slate-900 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="Contraseña de centro"
                  autoFocus
                  required
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setView('landing')}
                  className="w-1/2 py-3.5 bg-slate-100 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-3.5 bg-indigo-950 text-white font-bold rounded-xl hover:bg-indigo-900 transition-colors"
                >
                  Entrar
                </button>
              </div>
            </form>
          </div>
        </main>
      )}

      {/* ==================== PANEL DE ADMINISTRACIÓN PRO ==================== */}
      {view === 'admin' && (
        <main className="max-w-7xl mx-auto w-full px-5 sm:px-6 py-8 animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 no-print">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950">
                Centro de Mando · Puertas Abiertas
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Check-in en puerta, analítica de demanda, gestor de fechas y confirmaciones automáticas.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => copyFilteredEmails(true)}
                className="bg-amber-100 hover:bg-amber-200 text-amber-950 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <BellRing size={15} /> Emails Lista Prioritaria
              </button>
              <button
                onClick={() => window.print()}
                className="bg-slate-200 hover:bg-slate-300 text-slate-900 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <Printer size={15} /> Imprimir Lista
              </button>
              <button
                onClick={exportExcelByDay}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-extrabold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <Download size={15} /> Excel por Días (.xls)
              </button>
              <button
                onClick={copyToClipboard}
                className="bg-indigo-950 hover:bg-indigo-900 text-white px-3.5 py-2.5 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <ClipboardCopy size={15} /> Copiar Tabla
              </button>
              <button
                onClick={exportToCSV}
                className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <Download size={15} /> CSV
              </button>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 no-print">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase">Familias Inscritas</span>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">
                {registrations.length}
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase">Asistentes Activos</span>
              <div className="text-3xl font-extrabold text-indigo-900 mt-1">{totalAttendees}</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase">Check-in en Puerta</span>
              <div className="text-3xl font-extrabold text-emerald-700 mt-1">
                {checkedInCount}{' '}
                <span className="text-sm text-slate-400 font-semibold">/ {registrations.length}</span>
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase">Fechas Publicadas</span>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">
                {displaySlots.length}
              </div>
            </div>
          </div>

          {/* Tabs Admin */}
          <div className="flex gap-2 mb-6 overflow-x-auto pb-1 no-print">
            {[
              { id: 'registrations', label: 'Inscripciones y Check-in', icon: Users },
              { id: 'slots', label: 'Crear y Gestionar Fechas', icon: Calendar },
              { id: 'analytics', label: 'Analítica y Ocupación', icon: BarChart3 },
              { id: 'settings', label: 'Email Confirmación y Web', icon: SlidersHorizontal },
            ].map((tab) => {
              const IconT = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setAdminTab(tab.id)}
                  className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-all ${
                    adminTab === tab.id
                      ? 'bg-indigo-950 text-white shadow-md'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <IconT size={16} /> {tab.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1: INSCRIPCIONES */}
          {adminTab === 'registrations' && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row justify-between lg:items-center gap-4 bg-slate-50/60 no-print">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-lg text-slate-900 mr-2">
                    Registros ({filteredRegistrations.length})
                  </h3>
                  {(['ALL', 'WAITLIST', 'INDIVIDUAL']).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilterStage(f)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-full transition-colors ${
                        filterStage === f
                          ? 'bg-indigo-950 text-white'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {f === 'ALL'
                        ? 'Todos'
                        : f === 'WAITLIST'
                        ? 'Lista Prioritaria'
                        : 'Bachillerato'}
                    </button>
                  ))}
                  <select
                    value={filterDateLabel}
                    onChange={(e) => setFilterDateLabel(e.target.value)}
                    className="text-xs font-bold bg-white border border-slate-200 rounded-full px-3 py-1.5 text-slate-700 outline-none"
                  >
                    <option value="ALL">Todas las fechas</option>
                    {uniqueRegisteredDates.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => copyFilteredEmails(false)}
                    className="text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-full"
                  >
                    Copiar emails de esta vista
                  </button>
                </div>
                <div className="relative">
                  <Search
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                  <input
                    type="text"
                    placeholder="Buscar familia, alumno o SBV-..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-full sm:w-72 bg-white"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b text-[11px] uppercase text-slate-500 font-bold tracking-wider">
                    <tr>
                      <th className="p-4">Fecha / Código</th>
                      <th className="p-4">Familia</th>
                      <th className="p-4">Alumno/a</th>
                      <th className="p-4 text-center">Curso</th>
                      <th className="p-4 text-center">Asist.</th>
                      <th className="p-4 text-center no-print">Recordatorio 24h</th>
                      <th className="p-4 text-center">Check-in</th>
                      <th className="p-4 text-right no-print">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredRegistrations.map((reg) => (
                      <tr
                        key={reg.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          reg.status === 'cancelled' ? 'opacity-50 line-through' : ''
                        }`}
                      >
                        <td className="p-4">
                          <div className="font-bold text-indigo-950">{reg.selectedDate}</div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded font-semibold">
                              {reg.selectedTime}
                            </span>
                            {reg.bookingCode && (
                              <span className="text-[11px] font-mono text-slate-500">
                                {reg.bookingCode}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-slate-900">{reg.parentName}</div>
                          <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <Phone size={11} /> {reg.phone}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-1">
                            <Mail size={11} /> {reg.email}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-slate-900">{reg.childName}</div>
                          <div className="text-xs text-slate-500">Año: {reg.childAge}</div>
                          {reg.notes && (
                            <div className="text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded mt-1 max-w-xs truncate">
                              {reg.notes}
                            </div>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
                            {reg.interestedGrade}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <div className="font-bold text-slate-800">{reg.attendeesCount || 1}</div>
                          {reg.comesWithChild && (
                            <div className="text-[10px] text-indigo-700 font-semibold mt-0.5">
                              {String(reg.comesWithChild).startsWith('Sí') ? 'Con hijo/a' : 'Solo adultos'}
                            </div>
                          )}
                        </td>
                        <td className="p-4 text-center no-print">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => sendWhatsAppReminder(reg)}
                              title="Enviar recordatorio 24h por WhatsApp"
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <MessageCircle size={13} /> WA
                            </button>
                            <button
                              type="button"
                              onClick={() => sendEmailReminder(reg)}
                              title="Enviar recordatorio 24h por Email"
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <Mail size={13} />
                            </button>
                            {reg.reminderSent && (
                              <span
                                title="Recordatorio enviado"
                                className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 inline-flex items-center justify-center"
                              >
                                <Check size={11} />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          <button
                            onClick={() => toggleCheckIn(reg.id, Boolean(reg.checkedIn))}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                              reg.checkedIn
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-800'
                            }`}
                          >
                            <UserCheck size={14} />
                            {reg.checkedIn ? 'Asistió' : 'Marcar'}
                          </button>
                        </td>
                        <td className="p-4 text-right no-print">
                          <button
                            onClick={() => handleDeleteClick(reg.id)}
                            className="text-slate-400 hover:text-rose-600 p-2 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Eliminar registro"
                          >
                            <Trash2 size={17} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredRegistrations.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-10 text-center text-slate-500 italic">
                          No hay inscripciones que coincidan con el filtro.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: GESTIÓN DE FECHAS */}
          {adminTab === 'slots' && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200">
              <h3 className="font-extrabold text-xl text-slate-900 mb-1 flex items-center gap-2">
                <Calendar size={20} className="text-indigo-700" /> Crear Nueva Fecha de Puertas Abiertas
              </h3>
              <p className="text-xs text-slate-500 mb-6">
                Al elegir la fecha en el calendario, la etiqueta en español se genera automáticamente. Puedes indicar varios horarios separados por coma (ej. 09:10, 14:20).
              </p>

              <form
                onSubmit={handleAddSlot}
                className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4 mb-8 p-5 bg-slate-50 rounded-2xl border border-slate-100 items-end"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Fecha *</label>
                  <input
                    type="date"
                    value={newSlotDate}
                    onChange={(e) => handleNewSlotDateChange(e.target.value)}
                    className="w-full border border-slate-200 p-2.5 rounded-xl bg-white text-slate-900 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Hora(s) *</label>
                  <input
                    type="text"
                    value={newSlotTime}
                    onChange={(e) => setNewSlotTime(e.target.value)}
                    placeholder="09:10 ó 09:10, 14:20"
                    className="w-full border border-slate-200 p-2.5 rounded-xl bg-white text-slate-900 text-sm"
                    required
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Etiqueta visible *
                  </label>
                  <input
                    type="text"
                    value={newSlotLabel}
                    onChange={(e) => setNewSlotLabel(e.target.value)}
                    placeholder="Ej: Jueves 18 de Febrero"
                    className="w-full border border-slate-200 p-2.5 rounded-xl bg-white text-slate-900 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Etapa y Aforo</label>
                  <div className="flex gap-2">
                    <select
                      value={newSlotGroup}
                      onChange={(e) => setNewSlotGroup(e.target.value)}
                      className="flex-1 border border-slate-200 p-2.5 rounded-xl bg-white text-slate-900 text-sm"
                    >
                      <option value="EI_EP">Infantil/Primaria</option>
                      <option value="ESO">Secundaria</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={newSlotCapacity}
                      onChange={(e) => setNewSlotCapacity(Number(e.target.value))}
                      title="Plazas máximas"
                      className="w-16 border border-slate-200 p-2.5 rounded-xl bg-white text-slate-900 text-sm text-center"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 bg-indigo-950 hover:bg-indigo-900 text-white py-2.5 px-4 rounded-xl font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <PlusCircle size={18} /> {editingSlotId ? 'Guardar' : 'Publicar'}
                  </button>
                  {editingSlotId && (
                    <button
                      type="button"
                      onClick={cancelEditSlot}
                      className="px-3 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold text-xs"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </form>

              {displaySlots.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl">
                  <Calendar size={34} className="mx-auto text-slate-300 mb-3" />
                  <p className="font-bold text-slate-700">No hay fechas publicadas todavía</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Usa el formulario superior para añadir las fechas cuando estén confirmadas.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-3">
                  {displaySlots.map((slot) => {
                    const isClosed = slotStatus[slot.id] === false;
                    return (
                      <div
                        key={slot.id}
                        className={`p-4 border rounded-2xl flex justify-between items-center transition-colors ${
                          editingSlotId === slot.id
                            ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-200'
                            : isClosed
                            ? 'bg-rose-50/40 border-rose-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-slate-900">{slot.label}</div>
                          <div className="text-xs text-slate-500 flex flex-wrap gap-2 mt-1">
                            <span className="font-semibold text-indigo-700">
                              {slot.times.join(', ')}
                            </span>
                            <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                              {slot.group === 'EI_EP' ? 'EI/EP' : 'ESO'}
                            </span>
                            <span>Aforo: {slot.capacity || DEFAULT_MAX_CAPACITY}</span>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => startEditSlot(slot)}
                            className="text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 p-2 rounded-lg transition-colors"
                            title="Editar fecha"
                          >
                            <SlidersHorizontal size={16} />
                          </button>
                          <button
                            onClick={() => toggleSlotStatus(slot.id, slotStatus[slot.id])}
                            className={`p-2 rounded-lg transition-colors ${
                              isClosed
                                ? 'text-rose-600 bg-rose-100'
                                : 'text-slate-400 hover:text-indigo-700 hover:bg-indigo-50'
                            }`}
                            title={isClosed ? 'Reabrir fecha' : 'Cerrar fecha'}
                          >
                            {isClosed ? <Ban size={17} /> : <Lock size={17} />}
                          </button>
                          <button
                            onClick={() => handleDeleteSlot(slot.id)}
                            className="text-rose-400 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition-colors"
                            title="Eliminar fecha"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ANALÍTICA VISUAL */}
          {adminTab === 'analytics' && (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200">
                <h3 className="font-extrabold text-lg text-slate-900 mb-5 flex items-center gap-2">
                  <BarChart3 size={20} className="text-indigo-700" /> Demanda por Etapa Educativa
                </h3>
                <div className="space-y-4">
                  {Object.entries(stageBreakdown).map(([stage, count]) => {
                    const pct =
                      registrations.length > 0
                        ? Math.round((count / registrations.length) * 100)
                        : 0;
                    return (
                      <div key={stage}>
                        <div className="flex justify-between text-sm font-bold mb-1.5">
                          <span className="text-slate-700">{stage}</span>
                          <span className="text-indigo-900">
                            {count} familias ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-900 to-amber-500 rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200">
                <h3 className="font-extrabold text-lg text-slate-900 mb-5 flex items-center gap-2">
                  <Calendar size={20} className="text-indigo-700" /> Ocupación de Fechas Publicadas
                </h3>
                {displaySlots.length === 0 ? (
                  <p className="text-sm text-slate-500 italic">No hay fechas publicadas actualmente.</p>
                ) : (
                  <div className="space-y-4">
                    {displaySlots.map((slot) =>
                      slot.times.map((time) => {
                        const used = slotOccupancy[`${slot.label}_${time}`] || 0;
                        const cap = slot.capacity || DEFAULT_MAX_CAPACITY;
                        const pct = Math.min(100, Math.round((used / cap) * 100));
                        return (
                          <div key={`${slot.id}_${time}`}>
                            <div className="flex justify-between text-xs font-bold mb-1">
                              <span className="text-slate-700">
                                {slot.label} · {time} ({slot.group})
                              </span>
                              <span className={pct >= 90 ? 'text-rose-600' : 'text-indigo-900'}>
                                {used} / {cap} plazas ({pct}%)
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 90 ? 'bg-rose-500' : pct >= 50 ? 'bg-amber-500' : 'bg-emerald-500'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: CONFIGURACIÓN DE EMAIL Y WEB */}
          {adminTab === 'settings' && (
            <div className="grid lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleSaveSettings}
                className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 space-y-6"
              >
                <div>
                  <h3 className="font-extrabold text-xl text-slate-900 flex items-center gap-2">
                    <MailCheck size={20} className="text-indigo-700" /> Confirmación Automática por Email
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Configura el envío automático de confirmación a las familias cuando rellenan el formulario.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                    Método de envío
                  </label>
                  <select
                    value={settingsDraft.emailProvider}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, emailProvider: e.target.value }))
                    }
                    className="w-full border border-slate-200 rounded-xl p-3 text-sm bg-slate-50"
                  >
                    <option value="none">Solo Pase Digital con QR en pantalla</option>
                    <option value="webhook">Google Apps Script Webhook (100% Gratuito con Gmail)</option>
                    <option value="emailjs">EmailJS (API directa)</option>
                  </select>
                </div>

                {settingsDraft.emailProvider === 'webhook' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                      URL del Web App de Google Apps Script
                    </label>
                    <input
                      type="url"
                      value={settingsDraft.webhookUrl}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, webhookUrl: e.target.value }))
                      }
                      placeholder="https://script.google.com/macros/s/.../exec"
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm bg-slate-50"
                    />
                  </div>
                )}

                {settingsDraft.emailProvider === 'emailjs' && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={settingsDraft.emailjsServiceId}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, emailjsServiceId: e.target.value }))
                      }
                      placeholder="Service ID (ej. service_xxx)"
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm bg-slate-50"
                    />
                    <input
                      type="text"
                      value={settingsDraft.emailjsTemplateId}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, emailjsTemplateId: e.target.value }))
                      }
                      placeholder="Template ID (ej. template_xxx)"
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm bg-slate-50"
                    />
                    <input
                      type="text"
                      value={settingsDraft.emailjsPublicKey}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, emailjsPublicKey: e.target.value }))
                      }
                      placeholder="Public Key"
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm bg-slate-50"
                    />
                  </div>
                )}

                <hr className="border-slate-100" />

                <div>
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <Settings size={17} /> Banner y Cuenta Atrás
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        Texto del banner superior
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.bannerText}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, bannerText: e.target.value }))
                        }
                        className="w-full border border-slate-200 rounded-xl p-3 text-sm bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        Etiqueta destacada del banner
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.bannerHighlight}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, bannerHighlight: e.target.value }))
                        }
                        placeholder="Ej. Del 11 al 25 de Marzo"
                        className="w-full border border-slate-200 rounded-xl p-3 text-sm bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        Fecha cuenta atrás (dejar vacío para ocultar)
                      </label>
                      <input
                        type="datetime-local"
                        value={settingsDraft.countdownDate}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, countdownDate: e.target.value }))
                        }
                        className="w-full border border-slate-200 rounded-xl p-3 text-sm bg-slate-50"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="submit"
                    className="bg-indigo-950 hover:bg-indigo-900 text-white px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2"
                  >
                    <Check size={16} /> Guardar Configuración
                  </button>
                  {settingsDraft.emailProvider !== 'none' && (
                    <button
                      type="button"
                      disabled={testingEmail}
                      onClick={handleTestEmail}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-5 py-3 rounded-xl font-bold text-sm"
                    >
                      {testingEmail ? 'Enviando...' : 'Enviar correo de prueba'}
                    </button>
                  )}
                </div>
              </form>

              <div className="bg-slate-900 text-slate-100 p-6 sm:p-8 rounded-3xl shadow-sm flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                    Guía Rápida · 2 minutos
                  </span>
                  <h3 className="text-xl font-extrabold mt-1 mb-3">
                    Cómo activar emails automáticos gratis con Google
                  </h3>
                  <ol className="text-xs text-slate-300 space-y-2 list-decimal pl-4 mb-5 leading-relaxed">
                    <li>
                      Entra en <strong>script.google.com</strong> con la cuenta del colegio y crea un proyecto nuevo.
                    </li>
                    <li>Pega el código de abajo y guarda el proyecto.</li>
                    <li>
                      Pulsa <strong>Implementar &gt; Nueva implementación &gt; Aplicación web</strong> (Acceso: <em>Cualquier usuario</em>).
                    </li>
                    <li>
                      Copia la URL generada y pégala en <strong>URL del Web App</strong> en el formulario de la izquierda.
                    </li>
                  </ol>
                  <pre className="bg-slate-950 text-emerald-300 p-4 rounded-2xl text-[11px] overflow-x-auto max-h-64 border border-white/10">
                    {APPS_SCRIPT_SNIPPET}
                  </pre>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(APPS_SCRIPT_SNIPPET);
                    showToast('Código de Google Apps Script copiado', 'success');
                  }}
                  className="mt-5 w-full py-3 bg-amber-400 hover:bg-amber-300 text-indigo-950 font-extrabold rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Copy size={16} /> Copiar código de Apps Script
                </button>
              </div>
            </div>
          )}
        </main>
      )}

      {/* Barra inferior rápida en móvil para llegar al formulario con 1 toque (con safe-area iOS) */}
      {view === 'landing' && (
        <div
          className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-amber-200/80 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] px-3.5 pt-2.5 flex items-center justify-between gap-2.5 no-print"
          style={{ paddingBottom: 'calc(0.65rem + env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            onClick={() => {
              setLookupQuery('');
              setLookupResult(null);
              setLookupSearched(false);
              setShowLookupModal(true);
            }}
            className="px-3.5 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <Ticket size={14} className="text-amber-600" /> Mi Reserva
          </button>
          <button
            type="button"
            onClick={() => goToBookingWithGrade()}
            className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-950 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md"
          >
            {displaySlots.length > 0 ? 'Reservar visita' : 'Quiero conoceros'}
            <ArrowUpRight size={14} className="text-amber-400" />
          </button>
        </div>
      )}

      {/* Footer con Mapa */}
      <footer className="bg-indigo-950 text-indigo-200 py-14 pb-24 sm:pb-14 border-t border-indigo-900 mt-auto no-print">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 grid md:grid-cols-12 gap-10 text-sm items-center">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-white p-2 rounded-xl">
                <img src={LOGO_URL} alt="Logo" className="h-8 w-auto" />
              </div>
              <img
                src="/photos/franciscanos-conventuales.png"
                alt="Escudo Franciscanos Conventuales"
                loading="lazy"
                decoding="async"
                className="h-11 w-11 rounded-full shrink-0"
              />
              <div>
                <h4 className="text-white font-bold text-lg leading-none">
                  Colegio San Buenaventura
                </h4>
                <span className="text-xs text-amber-400 font-semibold">
                  Franciscanos Conventuales · Madrid
                </span>
              </div>
            </div>
            <p className="mb-4 leading-relaxed max-w-sm text-slate-400 text-xs sm:text-sm">
              Innovación pedagógica, plurilingüismo y valores franciscanos desde Infantil hasta Bachillerato.
            </p>
            <p className="flex items-start gap-2.5 mb-5 text-slate-300 text-xs sm:text-sm">
              <MapPin size={17} className="text-amber-400 shrink-0 mt-0.5" />
              <span>C/ de El Greco 16, 28011 Madrid (Distrito Latina)</span>
            </p>
            <div className="flex flex-wrap gap-3 items-center">
              <button
                onClick={() =>
                  window.open(
                    'https://www.google.com/maps/dir/?api=1&destination=Colegio+San+Buenaventura+Madrid',
                    '_blank'
                  )
                }
                className="inline-flex items-center gap-2 bg-indigo-900 hover:bg-indigo-800 text-white px-4 py-2.5 rounded-xl font-bold transition-colors text-xs uppercase tracking-wider"
              >
                <Navigation size={14} /> Cómo llegar
              </button>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center hover:bg-indigo-900 text-white transition-colors"
                aria-label="Instagram"
              >
                <Instagram size={18} />
              </a>
              <a
                href={`mailto:${DEFAULT_CONTACT_EMAIL}`}
                className="w-10 h-10 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center hover:bg-indigo-900 text-white transition-colors"
                aria-label="Email"
              >
                <Mail size={18} />
              </a>
            </div>
          </div>

          <div className="md:col-span-7">
            <div className="rounded-3xl overflow-hidden border border-slate-800 shadow-2xl h-56 bg-slate-800">
              <iframe
                title="Mapa Colegio San Buenaventura Madrid"
                src="https://maps.google.com/maps?q=Colegio+San+Buenaventura+Calle+del+Greco+16+Madrid&t=&z=16&ie=UTF8&iwloc=&output=embed"
                loading="lazy"
                className="w-full h-full border-0"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
        <div className="text-center mt-12 pt-8 border-t border-slate-900 text-xs text-slate-600 px-6">
          © {new Date().getFullYear()} Colegio San Buenaventura Madrid · Todos los derechos reservados.
        </div>
      </footer>
    </div>
  );
}
