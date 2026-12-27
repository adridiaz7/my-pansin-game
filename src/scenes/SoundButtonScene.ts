import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS } from '../audio/moments';
import { COLORS } from '../config';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';
import { drawDisc, ICON } from '../ui/sound/disc';
import { MUTE_BUTTON, MUTE_ICON } from '../ui/sound/muteLayout';
import { controlsPlace } from '../ui/story/controls';
import { CONTROL_RADIUS, STORY_CONTROLS, type ControlsPlace } from '../ui/story/storyLayout';

/** El botón de silencio, por encima de cualquier pantalla. En la historia, junto al de saltar. */
export class SoundButtonScene extends Phaser.Scene {
  static readonly KEY = 'soundButton';

  private icon!: Phaser.GameObjects.Graphics;
  private drawnMuted = false;
  private place: ControlsPlace | undefined;
  private removeZone: (() => void) | undefined;

  constructor() {
    super(SoundButtonScene.KEY);
  }

  create(): void {
    followSafeZone(this);
    this.icon = this.add.graphics();
    this.redraw();
    this.moveTo(controlsPlace(this));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.removeZone?.());
  }

  /** Pone el dibujo y su zona donde toca en esta pantalla. */
  private moveTo(place: ControlsPlace | undefined): void {
    this.place = place;
    const { zone, icon } = place
      ? STORY_CONTROLS[place].mute
      : { zone: MUTE_BUTTON, icon: MUTE_ICON };
    this.icon.setPosition(icon.x, icon.y).setScale(place ? CONTROL_RADIUS / MUTE_ICON.radius : 1);
    this.removeZone?.();
    // La zona se queda con el toque: si no, también abriría el día o pasaría la historia.
    this.removeZone = (this.registry.get('input') as InputManager).addTapZone(zone, () => {
      const audio = this.registry.get('audio') as GameAudio;
      audio.toggleMuted();
      audio.play(MOMENTS.button);
      this.redraw();
    });
  }

  /** El silencio también se cambia desde los ajustes del menú. */
  update(): void {
    if ((this.registry.get('audio') as GameAudio).muted !== this.drawnMuted) this.redraw();
    const place = controlsPlace(this);
    if (place !== this.place) this.moveTo(place);
  }

  private redraw(): void {
    this.drawnMuted = (this.registry.get('audio') as GameAudio).muted;
    drawSpeaker(this.icon, this.drawnMuted);
  }
}

/** Un altavoz con sus ondas o, en silencio, con un aspa. Centrado en (0, 0). */
function drawSpeaker(g: Phaser.GameObjects.Graphics, muted: boolean): void {
  g.clear();
  drawDisc(g, MUTE_ICON.radius);
  g.fillStyle(ICON.color, ICON.alpha).fillRect(-9, -3, 4, 6).fillTriangle(-7, 0, 0, -8, 0, 8);
  if (muted) {
    g.lineStyle(2.5, COLORS.timerLow).lineBetween(3, -4, 10, 4).lineBetween(3, 4, 10, -4);
    return;
  }
  g.lineStyle(2, ICON.color, ICON.alpha);
  for (const radius of [4, 8]) {
    g.beginPath();
    g.arc(1, 0, radius, -0.9, 0.9);
    g.strokePath();
  }
}
