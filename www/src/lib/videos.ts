/**
 * Catálogo de videos del canal para el sitio.
 * Fuente de verdad para la sección #videos de la portada y la página /videos.
 * Para agregar uno nuevo: añade una entrada arriba (el primero es el más reciente).
 */
export interface VideoGuia {
  id: string;
  youtubeId: string;
  titulo: string;
  descripcion: string;
  duracion?: string;
}

export const VIDEOS: VideoGuia[] = [
  {
    id: 'capturando-vacas',
    youtubeId: 'Or7F8pXlktk',
    titulo: 'Capturando vacas: arma tu granja de comida',
    descripcion:
      'Gameplay del survival: cómo atraer vacas con trigo, encerrarlas y empezar tu granja para tener comida y cuero sin batallar.',
  },
  {
    id: 'random-teleport',
    youtubeId: '8TmdAAy27d0',
    titulo: 'Random teleport: aparece en un lugar seguro con /rtp',
    descripcion:
      'Cómo usar el teletransporte aleatorio del survival para arrancar lejos del spawn: comando /rtp, qué pasa al caer y cómo guardar tu casa con /sethome al llegar.',
  },
];

/** UTM fija para medir clics salientes a YouTube desde el sitio. */
export const VIDEO_UTM =
  'utm_source=mc.chrislabs.net&utm_medium=website&utm_campaign=videos';

export const videoUrl = (v: VideoGuia): string =>
  `https://youtu.be/${v.youtubeId}?${VIDEO_UTM}`;

export const videoThumb = (v: VideoGuia): string =>
  `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`;
