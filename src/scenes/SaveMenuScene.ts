import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS } from '../audio/moments';
import {
  COLORS,
  COUNTER_TOP,
  DAY_UI,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  RENDER_SCALE,
} from '../config';
import { STORY_FINISHED_DAY } from '../core/save';
import { es } from '../i18n/es';
import { isInside, type Rect } from '../ui/coords';
import { button, drawBox, inkText } from '../ui/day/panelParts';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';
import type { GameSave } from '../ui/save/gameSave';
import { MENU_BUTTONS, MENU_PANEL } from '../ui/save/saveMenuLayout';
import { SHOP_COUNTER, SHOP_WALL } from './ShopScene';

interface Option {
  rect: Rect;
  label: string;
  run(): void;
}

/** Al abrir con una partida guardada: seguir con ella o empezar otra. */
export class SaveMenuScene extends Phaser.Scene {
  static readonly KEY = 'saveMenu';

  private objects: Phaser.GameObjects.GameObject[] = [];
  private options: Option[] = [];
  /** La que lanza el Espacio: nunca la que borra. */
  private safe!: Option;
  private guardMs = 0;

  constructor() {
    super(SaveMenuScene.KEY);
  }

  create(): void {
    followSafeZone(this);
    this.objects = [];
    this.drawBackground();

    const input = this.registry.get('input') as InputManager;
    const offs = [
      input.on('pointerDown', (position) => {
        this.choose(this.options.find(({ rect }) => isInside(position, rect)));
      }),
      // Con una sola tecla no se puede elegir entre dos: el Espacio hace lo que no pierde nada.
      input.on('action', () => this.choose(this.safe)),
    ];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const off of offs) off();
    });
    this.showMenu();
  }

  update(_time: number, delta: number): void {
    this.guardMs = Math.max(0, this.guardMs - delta);
  }

  private get save(): GameSave {
    return this.registry.get('save') as GameSave;
  }

  private choose(option: Option | undefined): void {
    if (!option || this.guardMs > 0) return;
    (this.registry.get('audio') as GameAudio).play(MOMENTS.button);
    option.run();
  }

  private showMenu(): void {
    const { day } = this.save.saved!;
    const finished = day === STORY_FINISHED_DAY;
    this.show(finished ? es.save.finished : es.save.saved, [
      {
        rect: MENU_BUTTONS.left,
        label: finished ? es.save.ending : es.save.continue(day),
        run: () => this.resume(),
      },
      { rect: MENU_BUTTONS.right, label: es.save.newGame, run: () => this.showConfirm() },
    ]);
    this.safe = this.options[0]!;
  }

  private showConfirm(): void {
    this.show(es.save.confirm, [
      { rect: MENU_BUTTONS.left, label: es.save.erase, run: () => this.startOver() },
      { rect: MENU_BUTTONS.right, label: es.save.cancel, run: () => this.showMenu() },
    ]);
    this.safe = this.options[1]!;
  }

  private show(message: string, options: Option[]): void {
    // Que un doble toque no conteste a la pantalla siguiente.
    if (this.objects.length > 0) this.guardMs = DAY_UI.pressGuardMs;
    for (const object of this.objects) object.destroy();
    this.options = options;

    const panel = this.add.graphics();
    drawBox(panel, MENU_PANEL, COLORS.bubble);
    const middle = MENU_PANEL.x + MENU_PANEL.width / 2;
    this.objects = [
      panel,
      inkText(this, middle, MENU_PANEL.y + 46, es.save.title, 30),
      inkText(this, middle, MENU_PANEL.y + 116, message, 20, MENU_PANEL.width - 80),
      ...options.flatMap(({ rect, label }) => {
        const { back, text } = button(this, rect, label);
        return [back, text];
      }),
    ];
  }

  /** Sin historia: ya se vio al empezar esta partida. */
  private resume(): void {
    this.registry.set('campaign', this.save.saved);
    this.registry.set('storyPending', false);
    // Que el doble toque no abra el día sin leer su presentación.
    this.registry.set('panelGuard', true);
    this.scene.start('shop');
  }

  /** La semana que preparó main.ts, con su historia si toca. */
  private startOver(): void {
    this.save.erase();
    this.registry.set('panelGuard', true);
    this.scene.start('shop');
  }

  /** La tienda vacía, oscurecida, detrás del panel. */
  private drawBackground(): void {
    const left = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
    for (const [texture, y] of [
      [SHOP_WALL, 0],
      [SHOP_COUNTER, COUNTER_TOP.normal],
    ] as const) {
      this.add
        .image(left, y, texture)
        .setOrigin(0)
        .setScale(1 / RENDER_SCALE);
    }
    this.add.graphics().fillStyle(COLORS.ink, 0.55).fillRect(left, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
  }
}
