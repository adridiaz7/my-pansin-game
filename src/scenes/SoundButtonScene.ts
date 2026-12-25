import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS } from '../audio/moments';
import { COLORS } from '../config';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';
import { MUTE_BUTTON, MUTE_ICON } from '../ui/sound/muteLayout';

/** El botón de silencio, por encima de cualquier pantalla. */
export class SoundButtonScene extends Phaser.Scene {
  static readonly KEY = 'soundButton';

  private icon!: Phaser.GameObjects.Graphics;
  private drawnMuted = false;

  constructor() {
    super(SoundButtonScene.KEY);
  }

  create(): void {
    followSafeZone(this);
    const audio = this.registry.get('audio') as GameAudio;
    const input = this.registry.get('input') as InputManager;
    this.icon = this.add.graphics().setPosition(MUTE_ICON.x, MUTE_ICON.y);
    this.redraw();
    // La zona se queda con el toque: si no, también abriría el día o pasaría la historia.
    const off = input.addTapZone(MUTE_BUTTON, () => {
      audio.toggleMuted();
      audio.play(MOMENTS.button);
      this.redraw();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
  }

  /** El silencio también se cambia desde los ajustes del menú. */
  update(): void {
    if ((this.registry.get('audio') as GameAudio).muted !== this.drawnMuted) this.redraw();
  }

  private redraw(): void {
    this.drawnMuted = (this.registry.get('audio') as GameAudio).muted;
    drawSpeaker(this.icon, this.drawnMuted);
  }
}

/** Un altavoz con sus ondas o, en silencio, con un aspa. Centrado en (0, 0). */
function drawSpeaker(g: Phaser.GameObjects.Graphics, muted: boolean): void {
  g.clear();
  g.fillStyle(COLORS.ink).fillCircle(0, 0, MUTE_ICON.radius);
  g.fillStyle(COLORS.bubble).fillCircle(0, 0, MUTE_ICON.radius - 2);
  g.fillStyle(COLORS.ink).fillRect(-9, -3, 4, 6).fillTriangle(-7, 0, 0, -8, 0, 8);
  if (muted) {
    g.lineStyle(3, COLORS.timerLow).lineBetween(3, -4, 10, 4).lineBetween(3, 4, 10, -4);
    return;
  }
  g.lineStyle(2, COLORS.ink);
  for (const radius of [4, 8]) {
    g.beginPath();
    g.arc(1, 0, radius, -0.9, 0.9);
    g.strokePath();
  }
}
