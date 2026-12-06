// Música en capas con crossfade, ambiente, efectos y «ducking» cuando Tuga habla.
import Phaser from 'phaser';
import { DB } from './estado';
import { hayAudio } from './recursos';

const VOL = { musica: 0.42, ambiente: 0.5, sfx: 0.85, jingle: 0.8 };
const FACTOR_DUCK = 0.28;   // la música baja a ~28 % mientras habla Tuga

type Snd = Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;

class GestorAudio {
  private game!: Phaser.Game;
  private musica: { key: string; snd: Snd } | null = null;
  private ambiente: { key: string; snd: Snd } | null = null;
  private duck = 1;
  private tw: Phaser.Tweens.TweenManager | null = null;

  iniciar(game: Phaser.Game, tweens: Phaser.Tweens.TweenManager) { this.game = game; this.tw = tweens; }
  private get sound() { return this.game.sound; }

  private fundir(snd: Snd, a: number, ms: number, alTerminar?: () => void) {
    if (!this.tw) { snd.setVolume(a); alTerminar?.(); return; }
    this.tw.killTweensOf(snd);
    this.tw.add({ targets: snd, volume: a, duration: ms, ease: 'Sine.InOut', onComplete: () => alTerminar?.() });
  }

  tocarMusica(key: string | null, ms = 900) {
    if (this.musica?.key === key) { this.aplicar(); return; }
    const vieja = this.musica;
    if (vieja) this.fundir(vieja.snd, 0, ms, () => vieja.snd.destroy());
    this.musica = null;
    if (!key || !hayAudio(key)) return;
    const snd = this.sound.add(key, { loop: true, volume: 0 }) as Snd;
    snd.play();
    this.musica = { key, snd };
    this.fundir(snd, this.volMusica(), ms);
  }

  tocarAmbiente(key: string | null, ms = 1200) {
    if (this.ambiente?.key === key) return;
    const viejo = this.ambiente;
    if (viejo) this.fundir(viejo.snd, 0, ms, () => viejo.snd.destroy());
    this.ambiente = null;
    if (!key || !hayAudio(key)) return;
    const snd = this.sound.add(key, { loop: true, volume: 0 }) as Snd;
    snd.play();
    this.ambiente = { key, snd };
    this.fundir(snd, DB.settings.sound ? VOL.ambiente : 0, ms);
  }

  sfx(key: string, o: { detune?: number; rate?: number; volume?: number } = {}) {
    if (!DB.settings.sound || !hayAudio(key)) return;
    this.sound.play(key, { volume: (o.volume ?? 1) * VOL.sfx, detune: o.detune ?? 0, rate: o.rate ?? 1 });
  }

  jingle(key: string) {
    if (!DB.settings.music || !hayAudio(key)) return;
    this.sound.play(key, { volume: VOL.jingle });
    // la música se aparta mientras suena el jingle
    if (this.musica) this.fundir(this.musica.snd, this.volMusica() * 0.15, 250);
    setTimeout(() => this.aplicar(900), 5500);
  }

  setDuck(hablando: boolean) {
    this.duck = hablando ? FACTOR_DUCK : 1;
    if (this.musica) this.fundir(this.musica.snd, this.volMusica(), hablando ? 220 : 900);
  }

  private volMusica() { return DB.settings.music ? VOL.musica * this.duck : 0; }

  /** Reaplica volúmenes después de cambiar ajustes */
  aplicar(ms = 300) {
    if (this.musica) this.fundir(this.musica.snd, this.volMusica(), ms);
    if (this.ambiente) this.fundir(this.ambiente.snd, DB.settings.sound ? VOL.ambiente : 0, ms);
  }
}

export const Audio = new GestorAudio();
