// Contenido pedagógico. Igual que el juego original (no se modifica en el rediseño).

export interface Habitante { name: string; mean: string | null; }

export const ISLA: Habitante[] = [
  { name: 'Ana', mean: 'Viene del hebreo y significa «gracia».' },
  { name: 'Noé', mean: 'Viene del hebreo y significa «descanso».' },
  { name: 'Luz', mean: 'Significa «luz», la que nos deja ver.' },
  { name: 'Rosa', mean: 'Es el nombre de una flor.' },
  { name: 'Pedro', mean: 'Viene del griego y significa «piedra».' },
  { name: 'Mateo', mean: 'Viene del hebreo y significa «regalo de Dios».' },
  { name: 'Sofía', mean: 'Viene del griego y significa «sabiduría».' },
  { name: 'Xóchitl', mean: 'Viene del náhuatl y significa «flor».' },
  { name: 'Citlali', mean: 'Viene del náhuatl y significa «estrella».' },
  { name: 'Marina', mean: 'Viene del latín y significa «del mar».' },
  { name: 'Paloma', mean: 'Es el nombre de un ave.' },
  { name: 'Tonatiuh', mean: 'Viene del náhuatl y significa «sol».' },
  { name: 'Uriel', mean: 'Viene del hebreo y significa «Dios es mi luz».' },
  { name: 'Yólotl', mean: 'Viene del náhuatl y significa «corazón».' },
  { name: 'Abril', mean: 'Es el mes en que se abren muchas flores.' },
  { name: 'Leonardo', mean: 'Significa «fuerte como un león».' },
];

export interface Nivel { t: string; d: string; }
export interface Mision {
  id: string; nombre: string; lugar: string; fase: string; intro: string; niveles: Nivel[];
  /** posición del claro dentro de mapa_isla (0-1) */
  claro: [number, number];
  musica: string;
  disponible: boolean;
}

export const MISIONES: Mision[] = [
  {
    id: 'm1', nombre: 'Taller de recortes', lugar: 'lugar_taller', fase: 'Identificamos', claro: [0.306, 0.66], musica: 'musica_taller', disponible: true,
    intro: 'El viento de la isla revolvió las letras de los nombres. ¡Recorta y pega las letras para armarlos!',
    niveles: [
      { t: 'Tu nombre y nombres cortos', d: 'Arma tu nombre y dos nombres cortos con ayuda de la guía.' },
      { t: 'Copia el modelo', d: 'Mira el nombre y ármalo sin guía. Hay letras de más.' },
      { t: 'Escucha y arma', d: 'Escucha el nombre y ármalo. Solo verás la primera letra.' },
    ],
  },
  {
    id: 'm2', nombre: 'El muelle', lugar: 'lugar_muelle', fase: 'Recuperamos', claro: [0.739, 0.664], musica: 'musica_muelle', disponible: false,
    intro: 'En el muelle comparamos nombres: cuáles empiezan igual, cuáles terminan igual y cuáles son más largos.',
    niveles: [
      { t: 'Empiezan igual', d: 'Sube al barco a quienes su nombre empieza con la letra de la vela.' },
      { t: 'Terminan igual', d: 'Ahora sube a quienes su nombre termina con la letra de la vela.' },
      { t: '¿Más largo o más corto?', d: 'Compara cada nombre con el tuyo.' },
    ],
  },
  {
    id: 'm3', nombre: 'La oficina de correos', lugar: 'lugar_correos', fase: 'Nos acercamos', claro: [0.689, 0.309], musica: 'musica_correos', disponible: false,
    intro: 'Con el nombre marcamos lo que es nuestro: cartas, cuadernos y útiles.',
    niveles: [
      { t: 'Las iniciales', d: 'Cada sobre trae solo una letra: la inicial. ¿De quién es?' },
      { t: 'Los útiles perdidos', d: 'Devuelve cada útil a su dueño leyendo la etiqueta. Luego marca tu cuaderno.' },
      { t: 'Nombres de cariño', d: 'Memorama: encuentra cada nombre con su forma de cariño.' },
    ],
  },
  {
    id: 'm4', nombre: 'La biblioteca', lugar: 'lugar_biblioteca', fase: 'Integramos y difundimos', claro: [0.294, 0.301], musica: 'musica_biblioteca', disponible: false,
    intro: '¡Vamos a armar el Nombrario de la isla! Un libro con los nombres de todos y lo que significan.',
    niveles: [
      { t: 'Mi página', d: 'Completa tu página: me llamo, significa, me gusta porque y me lo puso.' },
      { t: 'En orden alfabético', d: 'Acomoda los nombres en el estante siguiendo el abecedario.' },
      { t: 'Nuestro Nombrario', d: 'Hojea el libro terminado y preséntalo.' },
    ],
  },
];

export interface Insignia { id: string; nombre: string; d: string; color: number; }
export const INSIGNIAS: Insignia[] = [
  { id: 'primer', nombre: 'Primeras letras', d: 'Armaste tu nombre por primera vez.', color: 0xffa928 },
  { id: 'm1', nombre: 'Maestra o maestro del recorte', d: 'Completaste el Taller de recortes.', color: 0xe5487a },
  { id: 'm2', nombre: 'Capitana o capitán del muelle', d: 'Completaste El muelle.', color: 0x0f7c8a },
  { id: 'm3', nombre: 'Cartera o cartero de la isla', d: 'Completaste La oficina de correos.', color: 0x6c4ab6 },
  { id: 'pagina', nombre: 'Autora o autor', d: 'Escribiste tu página del Nombrario.', color: 0x2fa35a },
  { id: 'm4', nombre: 'Guardiana o guardián del Nombrario', d: 'Terminaste el Nombrario de la isla.', color: 0xe2533b },
  { id: 'todas', nombre: 'Estrella de la isla', d: 'Ganaste 3 estrellas en todos los niveles.', color: 0xffc93c },
];

export const CARINO: [string, string][] = [
  ['Ana', 'Anita'], ['Juan', 'Juanito'], ['Rosa', 'Rosita'], ['Pablo', 'Pablito'],
  ['Paco', 'Paquito'], ['Carmen', 'Carmencita'], ['Lupe', 'Lupita'], ['Beto', 'Betito'],
];
