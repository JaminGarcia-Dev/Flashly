import React from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export type PixelIconName =
  | 'heart'
  | 'flame'
  | 'bolt'
  | 'cap'
  | 'crown'
  | 'rocket'
  | 'spark'
  | 'radar';

export type PixelIconProps = {
  size?: number;
  style?: StyleProp<ViewStyle>;
};

type SvgPathLayer = {
  color: string;
  d: string;
};

/**
 * Biblioteca de Glifos Pixel Art Artesanales (16x16)
 * Generados en cuadrícula estricta de píxeles sin anti-aliasing borroso,
 * con paletas retro-modernas de alto contraste y acentos Signal Volt.
 * Reemplaza los emojis genéricos del sistema por una identidad visual única.
 */
const PIXEL_DATA: Record<PixelIconName, SvgPathLayer[]> = {
  heart: [
    {
      color: '#880028',
      d: 'M3,1h2v1h-2Z M9,1h2v1h-2Z M2,2h1v1h-1Z M5,2h2v1h-2Z M9,2h1v1h-1Z M12,2h2v1h-2Z M1,3h1v1h-1Z M7,3h2v1h-2Z M13,3h2v1h-2Z M1,4h1v1h-1Z M14,4h1v1h-1Z M1,5h1v1h-1Z M14,5h1v1h-1Z M2,6h1v1h-1Z M13,6h1v1h-1Z M2,7h1v1h-1Z M13,7h1v1h-1Z M3,8h1v1h-1Z M12,8h1v1h-1Z M4,9h1v1h-1Z M11,9h1v1h-1Z M5,10h1v1h-1Z M10,10h1v1h-1Z M6,11h1v1h-1Z M9,11h1v1h-1Z M7,12h2v1h-2Z',
    },
    {
      color: '#FF2A55',
      d: 'M3,2h2v1h-2Z M10,2h2v1h-2Z M2,3h1v1h-1Z M5,3h2v1h-2Z M9,3h4v1h-4Z M2,4h1v1h-1Z M6,4h8v1h-8Z M2,5h12v1h-12Z M3,6h10v1h-10Z M3,7h10v1h-10Z M4,8h8v1h-8Z M5,9h6v1h-6Z M6,10h4v1h-4Z M7,11h2v1h-2Z',
    },
    {
      color: '#FF7597',
      d: 'M5,4h1v1h-1Z',
    },
    {
      color: '#FFFFFF',
      d: 'M3,3h2v1h-2Z M3,4h2v1h-2Z',
    },
  ],
  flame: [
    {
      color: '#7F1D1D',
      d: 'M8,0h1v1h-1Z M7,1h1v1h-1Z M9,1h1v1h-1Z M6,2h1v1h-1Z M10,2h1v1h-1Z M5,3h1v1h-1Z M11,3h1v1h-1Z M4,4h1v1h-1Z M12,4h1v1h-1Z M3,5h1v1h-1Z M12,5h1v1h-1Z M2,6h1v1h-1Z M12,6h1v1h-1Z M2,7h1v1h-1Z M12,7h1v1h-1Z M1,8h2v1h-2Z M12,8h2v1h-2Z M1,9h1v1h-1Z M12,9h2v1h-2Z M1,10h1v1h-1Z M12,10h2v1h-2Z M2,11h1v1h-1Z M11,11h2v1h-2Z M2,12h2v1h-2Z M10,12h2v1h-2Z M3,13h4v1h-4Z M9,13h3v1h-3Z M5,14h5v1h-5Z',
    },
    {
      color: '#DC2626',
      d: 'M8,2h1v1h-1Z M10,3h1v1h-1Z M11,4h1v1h-1Z M4,6h1v1h-1Z M4,7h1v1h-1Z M11,7h1v1h-1Z M11,8h1v1h-1Z M3,9h1v1h-1Z M11,9h1v1h-1Z M3,10h1v1h-1Z M11,10h1v1h-1Z M4,11h2v1h-2Z M10,11h1v1h-1Z M5,12h2v1h-2Z M9,12h1v1h-1Z M7,13h2v1h-2Z',
    },
    {
      color: '#F97316',
      d: 'M8,1h1v1h-1Z M7,2h1v1h-1Z M9,2h1v1h-1Z M6,3h1v1h-1Z M9,3h1v1h-1Z M5,4h1v1h-1Z M10,4h1v1h-1Z M4,5h1v1h-1Z M9,5h1v1h-1Z M11,5h1v1h-1Z M3,6h1v1h-1Z M11,6h1v1h-1Z M3,7h1v1h-1Z M3,8h1v1h-1Z M2,9h1v1h-1Z M2,10h1v1h-1Z M3,11h1v1h-1Z M6,11h1v1h-1Z M9,11h1v1h-1Z M4,12h1v1h-1Z M7,12h2v1h-2Z',
    },
    {
      color: '#FACC15',
      d: 'M7,3h2v1h-2Z M6,4h4v1h-4Z M5,5h2v1h-2Z M8,5h1v1h-1Z M10,5h1v1h-1Z M5,6h1v1h-1Z M9,6h2v1h-2Z M9,7h2v1h-2Z M4,8h1v1h-1Z M9,8h2v1h-2Z M4,9h7v1h-7Z M4,10h7v1h-7Z M7,11h2v1h-2Z',
    },
    {
      color: '#D4FF00',
      d: 'M5,7h1v1h-1Z M5,8h1v1h-1Z',
    },
    {
      color: '#FFFFFF',
      d: 'M7,5h1v1h-1Z M6,6h3v1h-3Z M6,7h3v1h-3Z M6,8h3v1h-3Z',
    },
  ],
  bolt: [
    {
      color: '#713F12',
      d: 'M9,0h2v1h-2Z M8,1h1v1h-1Z M11,1h1v1h-1Z M7,2h1v1h-1Z M11,2h1v1h-1Z M6,3h1v1h-1Z M11,3h1v1h-1Z M5,4h1v1h-1Z M11,4h1v1h-1Z M4,5h1v1h-1Z M10,5h1v1h-1Z M3,6h1v1h-1Z M9,6h5v1h-5Z M2,7h1v1h-1Z M13,7h1v1h-1Z M2,8h5v1h-5Z M12,8h1v1h-1Z M6,9h1v1h-1Z M11,9h1v1h-1Z M5,10h1v1h-1Z M10,10h1v1h-1Z M4,11h1v1h-1Z M9,11h1v1h-1Z M3,12h1v1h-1Z M8,12h1v1h-1Z M2,13h1v1h-1Z M6,13h1v1h-1Z M2,14h1v1h-1Z M4,14h1v1h-1Z M3,15h1v1h-1Z',
    },
    {
      color: '#EAB308',
      d: 'M10,4h1v1h-1Z M9,5h1v1h-1Z M8,6h1v1h-1Z M7,7h6v1h-6Z M11,8h1v1h-1Z M10,9h1v1h-1Z M9,10h1v1h-1Z M8,11h1v1h-1Z M7,12h1v1h-1Z M5,13h1v1h-1Z',
    },
    {
      color: '#D4FF00',
      d: 'M9,1h1v1h-1Z M8,2h2v1h-2Z M7,3h3v1h-3Z M6,4h3v1h-3Z M5,5h3v1h-3Z M4,6h3v1h-3Z M3,7h3v1h-3Z M7,8h3v1h-3Z M7,9h2v1h-2Z M6,10h2v1h-2Z M5,11h2v1h-2Z M4,12h2v1h-2Z M3,13h1v1h-1Z',
    },
    {
      color: '#FFFFFF',
      d: 'M10,1h1v1h-1Z M10,2h1v1h-1Z M10,3h1v1h-1Z M9,4h1v1h-1Z M8,5h1v1h-1Z M7,6h1v1h-1Z M6,7h1v1h-1Z M10,8h1v1h-1Z M9,9h1v1h-1Z M8,10h1v1h-1Z M7,11h1v1h-1Z M6,12h1v1h-1Z M4,13h1v1h-1Z M3,14h1v1h-1Z',
    },
  ],
  cap: [
    {
      color: '#090D16',
      d: 'M7,1h2v1h-2Z M5,2h2v1h-2Z M9,2h2v1h-2Z M3,3h2v1h-2Z M10,3h2v1h-2Z M1,4h2v1h-2Z M12,4h2v1h-2Z M0,5h2v1h-2Z M14,5h1v1h-1Z M1,6h2v1h-2Z M12,6h1v1h-1Z M14,6h1v1h-1Z M3,7h2v1h-2Z M10,7h2v1h-2Z M13,7h1v1h-1Z M4,8h1v1h-1Z M10,8h1v1h-1Z M14,8h1v1h-1Z M4,9h1v1h-1Z M10,9h1v1h-1Z M15,9h1v1h-1Z M4,10h1v1h-1Z M10,10h1v1h-1Z M4,11h7v1h-7Z',
    },
    {
      color: '#1E293B',
      d: 'M2,5h11v1h-11Z M5,7h5v1h-5Z M5,8h5v1h-5Z M5,9h5v1h-5Z M5,10h5v1h-5Z',
    },
    {
      color: '#475569',
      d: 'M7,2h2v1h-2Z M5,3h5v1h-5Z M3,4h9v1h-9Z M3,6h9v1h-9Z',
    },
    {
      color: '#D4FF00',
      d: 'M13,5h1v1h-1Z M13,6h1v1h-1Z M14,7h1v1h-1Z M15,8h1v1h-1Z',
    },
    {
      color: '#84CC16',
      d: 'M15,7h1v1h-1Z',
    },
  ],
  crown: [
    {
      color: '#713F12',
      d: 'M2,2h1v1h-1Z M4,2h1v1h-1Z M7,2h1v1h-1Z M9,2h1v1h-1Z M12,2h1v1h-1Z M14,2h1v1h-1Z M2,3h1v1h-1Z M4,3h1v1h-1Z M7,3h1v1h-1Z M9,3h1v1h-1Z M12,3h1v1h-1Z M14,3h1v1h-1Z M1,4h1v1h-1Z M4,4h1v1h-1Z M7,4h1v1h-1Z M9,4h1v1h-1Z M12,4h1v1h-1Z M15,4h1v1h-1Z M1,5h1v1h-1Z M4,5h4v1h-4Z M9,5h4v1h-4Z M15,5h1v1h-1Z M1,6h1v1h-1Z M4,6h1v1h-1Z M6,6h1v1h-1Z M10,6h1v1h-1Z M13,6h1v1h-1Z M15,6h1v1h-1Z M1,7h1v1h-1Z M15,7h1v1h-1Z M1,8h1v1h-1Z M15,8h1v1h-1Z M1,9h1v1h-1Z M15,9h1v1h-1Z M1,10h15v1h-15Z',
    },
    {
      color: '#F59E0B',
      d: 'M3,2h1v1h-1Z M8,2h1v1h-1Z M13,2h1v1h-1Z M2,4h1v1h-1Z M14,4h1v1h-1Z M2,5h1v1h-1Z M14,5h1v1h-1Z M2,6h1v1h-1Z M14,6h1v1h-1Z M2,7h13v1h-13Z M2,9h13v1h-13Z',
    },
    {
      color: '#FDE047',
      d: 'M3,3h1v1h-1Z M8,3h1v1h-1Z M13,3h1v1h-1Z M3,4h1v1h-1Z M8,4h1v1h-1Z M13,4h1v1h-1Z M3,5h1v1h-1Z M8,5h1v1h-1Z M13,5h1v1h-1Z M3,6h1v1h-1Z M7,6h1v1h-1Z M9,6h1v1h-1Z M12,6h1v1h-1Z M2,8h13v1h-13Z',
    },
    {
      color: '#EF4444',
      d: 'M8,6h1v1h-1Z',
    },
    {
      color: '#06B6D4',
      d: 'M5,6h1v1h-1Z M11,6h1v1h-1Z',
    },
    {
      color: '#FFFFFF',
      d: 'M3,1h1v1h-1Z M8,1h1v1h-1Z M13,1h1v1h-1Z',
    },
  ],
  rocket: [
    {
      color: '#090D16',
      d: 'M11,0h3v1h-3Z M10,1h1v1h-1Z M13,1h1v1h-1Z M9,2h1v1h-1Z M13,2h1v1h-1Z M8,3h1v1h-1Z M13,3h1v1h-1Z M7,4h1v1h-1Z M13,4h1v1h-1Z M6,5h1v1h-1Z M13,5h1v1h-1Z M5,6h1v1h-1Z M13,6h1v1h-1Z M3,7h2v1h-2Z M13,7h2v1h-2Z M2,8h1v1h-1Z M15,8h1v1h-1Z M2,9h1v1h-1Z M5,9h1v1h-1Z M11,9h2v1h-2Z M15,9h1v1h-1Z M2,10h2v1h-2Z M6,10h1v1h-1Z M10,10h1v1h-1Z M14,10h2v1h-2Z M5,11h1v1h-1Z M9,11h1v1h-1Z M5,12h1v1h-1Z M9,12h1v1h-1Z M6,13h1v1h-1Z M9,13h1v1h-1Z M7,14h2v1h-2Z',
    },
    {
      color: '#F8FAFC',
      d: 'M12,2h1v1h-1Z M10,3h3v1h-3Z M9,4h1v1h-1Z M11,4h1v1h-1Z M8,5h3v1h-3Z M7,6h4v1h-4Z M6,7h5v1h-5Z M6,8h4v1h-4Z M6,9h4v1h-4Z',
    },
    {
      color: '#94A3B8',
      d: 'M12,4h1v1h-1Z M11,5h2v1h-2Z M11,6h2v1h-2Z M11,7h2v1h-2Z M10,8h2v1h-2Z M10,9h1v1h-1Z M9,10h1v1h-1Z',
    },
    {
      color: '#EF4444',
      d: 'M11,1h2v1h-2Z M10,2h2v1h-2Z M9,3h1v1h-1Z M8,4h1v1h-1Z M7,5h1v1h-1Z M6,6h1v1h-1Z M5,7h1v1h-1Z M3,8h3v1h-3Z M12,8h3v1h-3Z M3,9h2v1h-2Z M13,9h2v1h-2Z',
    },
    {
      color: '#38BDF8',
      d: 'M10,4h1v1h-1Z',
    },
    {
      color: '#FACC15',
      d: 'M7,10h2v1h-2Z M6,11h2v1h-2Z M6,12h1v1h-1Z',
    },
    {
      color: '#F97316',
      d: 'M8,11h1v1h-1Z M7,12h2v1h-2Z M7,13h2v1h-2Z',
    },
  ],
  spark: [
    {
      color: '#334155',
      d: 'M7,0h2v1h-2Z M7,1h1v1h-1Z M7,2h1v1h-1Z M6,3h1v1h-1Z M10,3h1v1h-1Z M6,4h1v1h-1Z M10,4h1v1h-1Z M2,5h4v1h-4Z M10,5h5v1h-5Z M2,6h1v1h-1Z M14,6h1v1h-1Z M2,7h4v1h-4Z M10,7h5v1h-5Z M6,8h1v1h-1Z M10,8h1v1h-1Z M6,9h1v1h-1Z M10,9h1v1h-1Z M7,10h1v1h-1Z M7,11h1v1h-1Z M7,12h2v1h-2Z',
    },
    {
      color: '#94A3B8',
      d: 'M7,3h1v1h-1Z M9,3h1v1h-1Z M7,4h1v1h-1Z M9,4h1v1h-1Z M6,5h1v1h-1Z M6,7h1v1h-1Z M7,8h1v1h-1Z M9,8h1v1h-1Z M7,9h1v1h-1Z M9,9h1v1h-1Z',
    },
    {
      color: '#D4FF00',
      d: 'M8,3h1v1h-1Z M8,4h1v1h-1Z M7,5h1v1h-1Z M9,5h1v1h-1Z M4,6h3v1h-3Z M11,6h2v1h-2Z M7,7h1v1h-1Z M9,7h1v1h-1Z M8,8h1v1h-1Z M8,9h1v1h-1Z',
    },
    {
      color: '#FFFFFF',
      d: 'M8,1h1v1h-1Z M8,2h1v1h-1Z M8,5h1v1h-1Z M3,6h1v1h-1Z M7,6h4v1h-4Z M13,6h1v1h-1Z M8,7h1v1h-1Z M8,10h1v1h-1Z M8,11h1v1h-1Z',
    },
  ],
  radar: [
    {
      color: '#090D16',
      d: 'M7,4h2v1h-2Z M5,5h6v1h-6Z M4,6h8v1h-8Z M4,7h1v1h-1Z M11,7h1v1h-1Z M5,8h6v1h-6Z M6,9h4v1h-4Z M7,10h2v1h-2Z M7,11h2v1h-2Z M6,12h4v1h-4Z M5,13h6v1h-6Z',
    },
    {
      color: '#64748B',
      d: 'M4,5h1v1h-1Z M11,5h1v1h-1Z M3,6h1v1h-1Z M12,6h1v1h-1Z M3,7h1v1h-1Z M5,7h6v1h-6Z M12,7h1v1h-1Z M4,8h1v1h-1Z M11,8h1v1h-1Z',
    },
    {
      color: '#D4FF00',
      d: 'M7,0h2v1h-2Z M4,1h1v1h-1Z M11,1h1v1h-1Z M3,2h1v1h-1Z M6,2h4v1h-4Z M12,2h1v1h-1Z M2,3h1v1h-1Z M5,3h1v1h-1Z M10,3h1v1h-1Z M13,3h1v1h-1Z M4,4h1v1h-1Z M11,4h1v1h-1Z',
    },
    {
      color: '#FFFFFF',
      d: 'M6,3h4v1h-4Z M5,4h2v1h-2Z M9,4h2v1h-2Z',
    },
  ],
};

/**
 * Componente genérico para renderizar cualquier icono pixel art de Flashly
 */
export const PixelIcon = ({ name, size = 16, style }: PixelIconProps & { name: PixelIconName }) => {
  const layers = PIXEL_DATA[name] ?? PIXEL_DATA.spark;
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" style={style}>
      {layers.map((layer, idx) => (
        <Path key={idx} d={layer.d} fill={layer.color} />
      ))}
    </Svg>
  );
};

export const PixelHeart = (props: PixelIconProps) => <PixelIcon name="heart" {...props} />;
export const PixelFlame = (props: PixelIconProps) => <PixelIcon name="flame" {...props} />;
export const PixelBolt = (props: PixelIconProps) => <PixelIcon name="bolt" {...props} />;
export const PixelCap = (props: PixelIconProps) => <PixelIcon name="cap" {...props} />;
export const PixelCrown = (props: PixelIconProps) => <PixelIcon name="crown" {...props} />;
export const PixelRocket = (props: PixelIconProps) => <PixelIcon name="rocket" {...props} />;
export const PixelSpark = (props: PixelIconProps) => <PixelIcon name="spark" {...props} />;
export const PixelRadar = (props: PixelIconProps) => <PixelIcon name="radar" {...props} />;
