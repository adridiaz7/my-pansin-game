import * as Phaser from 'phaser';
import { COLORS, SAVE_UI } from '../config';
import { es } from '../i18n/es';
import type { Rect } from '../ui/coords';
import { drawBox, inkText } from '../ui/day/panelParts';
import { followSafeZone } from '../ui/safeZone';
import type { GameSave } from '../ui/save/gameSave';

/** Arriba, entre el rollo y el marcador: abajo taparía el texto de la historia. No atiende a los toques. */
const BOX: Rect = { x: 160, y: 6, width: 640, height: 56 };

/** Los avisos cortos sobre el guardado, uno detrás de otro y por encima de cualquier pantalla. */
export class SaveNoticeScene extends Phaser.Scene {
  static readonly KEY = 'saveNotice';

  private objects: Phaser.GameObjects.GameObject[] = [];
  private leftMs = 0;

  constructor() {
    super(SaveNoticeScene.KEY);
  }

  create(): void {
    followSafeZone(this);
    this.objects = [];
    this.leftMs = 0;
  }

  update(_time: number, delta: number): void {
    this.leftMs -= delta;
    if (this.leftMs > 0) return;
    for (const object of this.objects) object.destroy();
    this.objects = [];
    const notice = (this.registry.get('save') as GameSave).takeNotice();
    if (!notice) return;
    this.leftMs = SAVE_UI.noticeMs;
    const back = this.add.graphics();
    drawBox(back, BOX, COLORS.timer, 12);
    this.objects = [
      back,
      inkText(
        this,
        BOX.x + BOX.width / 2,
        BOX.y + BOX.height / 2,
        es.save.notices[notice],
        16,
        BOX.width - 30,
      ),
    ];
  }
}
