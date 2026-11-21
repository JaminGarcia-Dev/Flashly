/**
 * Modelo de Dominio: FlashStamps (Sellos / Calcomanías Universitarias)
 * El equivalente a los stickers de WhatsApp con identidad propia de Flashly y la UTSV.
 * Utilizables en: Chats de Campus, Mensajes Privados (DMs) y Comentarios.
 */

export type StampCategory = 'campus' | 'examenes' | 'reacciones';

export type FlashStamp = {
  id: string;
  name: string;
  category: StampCategory;
  caption: string;
  badgeColor: string;
  iconName: 'flame' | 'bolt' | 'cap' | 'heart' | 'crown' | 'rocket' | 'spark' | 'radar';
  bgGradient: [string, string];
};

export const FLASH_STAMPS: FlashStamp[] = [
  // Pack 1: Campus UTSV
  {
    id: 'stamp-halcon-fuego',
    name: 'Halcón en Llamas',
    category: 'campus',
    caption: '¡Modo Halcón Fiera!',
    badgeColor: '#FF3D00',
    iconName: 'flame',
    bgGradient: ['#FF5722', '#D50000'],
  },
  {
    id: 'stamp-cafe-utsv',
    name: 'Fuga a la Cafe',
    category: 'campus',
    caption: '¿Unos chilaquiles o qué?',
    badgeColor: '#F59E0B',
    iconName: 'spark',
    bgGradient: ['#F59E0B', '#D97706'],
  },
  {
    id: 'stamp-casi-inge',
    name: 'Casi Ingeniero',
    category: 'campus',
    caption: 'Ya huele a título',
    badgeColor: '#0066FF',
    iconName: 'cap',
    bgGradient: ['#0066FF', '#0044BB'],
  },
  {
    id: 'stamp-radar-campus',
    name: '¿Dónde Andas?',
    category: 'campus',
    caption: 'Reportándose en campus',
    badgeColor: '#10B981',
    iconName: 'radar',
    bgGradient: ['#10B981', '#059669'],
  },

  // Pack 2: Exámenes & Integradora
  {
    id: 'stamp-integradora-god',
    name: 'Integradora God',
    category: 'examenes',
    caption: 'Proyecto terminado a tiempo',
    badgeColor: '#00E599',
    iconName: 'rocket',
    bgGradient: ['#00E599', '#059669'],
  },
  {
    id: 'stamp-sin-dormir',
    name: '0 Horas de Sueño',
    category: 'examenes',
    caption: 'Puro café y fe',
    badgeColor: '#D4FF00',
    iconName: 'bolt',
    bgGradient: ['#FACC15', '#CA8A04'],
  },
  {
    id: 'stamp-aprobado',
    name: '10 Absoluto',
    category: 'examenes',
    caption: '¡Exentamos la materia!',
    badgeColor: '#FFC700',
    iconName: 'crown',
    bgGradient: ['#F59E0B', '#B45309'],
  },

  // Pack 3: Reacciones & Moods
  {
    id: 'stamp-te-rifaste',
    name: 'Te Rifaste',
    category: 'reacciones',
    caption: '¡Tremendo aporte!',
    badgeColor: '#FF2A55',
    iconName: 'heart',
    bgGradient: ['#FF2A55', '#C2185B'],
  },
  {
    id: 'stamp-legend',
    name: 'Leyenda Viviente',
    category: 'reacciones',
    caption: 'Respeto total',
    badgeColor: '#D4FF00',
    iconName: 'crown',
    bgGradient: ['#D4FF00', '#15803D'],
  },
  {
    id: 'stamp-volt-energy',
    name: 'Energía Volt',
    category: 'reacciones',
    caption: '¡A darle con todo!',
    badgeColor: '#D4FF00',
    iconName: 'bolt',
    bgGradient: ['#D4FF00', '#84CC16'],
  },
];

export const getStampById = (id: string): FlashStamp | undefined => {
  return FLASH_STAMPS.find((s) => s.id === id);
};

export const filterStampsByCategory = (category: StampCategory | 'all'): FlashStamp[] => {
  if (category === 'all') return FLASH_STAMPS;
  return FLASH_STAMPS.filter((s) => s.category === category);
};

export const isStampMessage = (text: string): boolean => {
  return text.startsWith('stamp:');
};

export const getStampIdFromText = (text: string): string => {
  return text.replace('stamp:', '').trim();
};
