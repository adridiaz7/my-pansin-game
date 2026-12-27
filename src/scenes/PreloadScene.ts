import * as Phaser from 'phaser';
import bathroomUrl from '../../assets/backgrounds/historia_bano.webp';
import storyWallUrl from '../../assets/backgrounds/historia_pared.webp';
import emptyShopUrl from '../../assets/backgrounds/historia_tienda.webp';
import panel1Url from '../../assets/backgrounds/historia_vineta_1.webp';
import panel2Url from '../../assets/backgrounds/historia_vineta_2.webp';
import panel3Url from '../../assets/backgrounds/historia_vineta_3.webp';
import shopCounterUrl from '../../assets/backgrounds/tienda_mostrador.webp';
import shopWallUrl from '../../assets/backgrounds/tienda_pared.webp';
import { BOSS_GAMES } from '../bossgames/registry';
import type { PreviewClient } from '../dev/clientFromUrl';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { es } from '../i18n/es';
import { DENT_TEXTURE, KEY_TEXTURE, LOCK_TEXTURE, SHUTTER_TEXTURE } from '../ui/boss/ShutterView';
import { BOSS_SPRITES, BOSS_TABLES, BOSS_WORLDS } from '../ui/boss/bosses';
import { CLIENT_ART } from '../ui/client/clients';
import { PANSIN_TEXTURE } from '../ui/day/IntroPanel';
import { ROLL_TEXTURE } from '../ui/day/reputationRoll';
import { followSafeZone } from '../ui/safeZone';
import type { GameSave } from '../ui/save/gameSave';
import { ANOCHE_SILHOUETTES, ART } from '../ui/story/anocheLayout';
import {
  BATHROOM_TEXTURE,
  CRUMPLED_LETTER_TEXTURE,
  EMPTY_SHOP_TEXTURE,
  LETTER_TEXTURE,
  PANSIN_POSES,
  STORY_PANEL_TEXTURES,
  STORY_WALL_TEXTURE,
} from '../ui/story/storySteps';
import { addText } from '../ui/text';
import { MenuScene } from './MenuScene';
import { SaveNoticeScene } from './SaveNoticeScene';
import { SoundButtonScene } from './SoundButtonScene';
import { SHOP_COUNTER, SHOP_WALL } from './ShopScene';
import { FONT_FILES, TEXT } from '../ui/fonts';

const BAR = { width: 320, height: 16 };

/** Sprites de la tienda: los de cada cliente y los de cada producto. */
const SPRITES = import.meta.glob<string>(
  [
    '../../assets/sprites/{abuela,monja,luchador,bailarina,gallina,hamster,rana,vater,alcalde,enanos}_*.png',
    '../../assets/sprites/{funcionaria,abuelo_radio,opera,caballero,momia,mago}_*.png',
    '../../assets/sprites/{buzo,medio_senor,alien,dibujo,centauro}_*.png',
    '../../assets/sprites/pansin_tranquilo.png',
    '../../assets/sprites/{producto,alcalde}_*.webp',
    '../../assets/sprites/*_grande{,_mania,_gana,_pierde}.webp',
    '../../assets/backgrounds/{jefe,mesa,noche,final,persiana}_*.webp',
    '../../assets/sprites/pansin_historia.webp',
    '../../assets/sprites/historia_*.webp',
    '../../assets/sprites/{anoche,menu,final,persiana}_*.webp',
    '../../assets/sprites/rollo.webp',
  ],
  { eager: true, query: '?url', import: 'default' },
);
const URLS = new Map(
  Object.entries(SPRITES).map(([path, url]) => [
    path
      .split('/')
      .pop()!
      .replace(/\.\w+$/, ''),
    url,
  ]),
);

/** Carga los assets comunes y muestra el progreso. */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('preload');
  }

  preload(): void {
    followSafeZone(this);
    const x = (GAME_WIDTH - BAR.width) / 2;
    const y = GAME_HEIGHT / 2;
    addText(this, GAME_WIDTH / 2, y - 24, es.loading, {
      ...TEXT,
      fontSize: '20px',
      color: COLORS.text,
    }).setOrigin(0.5);
    const bar = this.add.graphics();
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      bar
        .clear()
        .fillStyle(COLORS.counterEdge)
        .fillRect(x, y, BAR.width * progress, BAR.height);
    });
    for (const { family, url, weight } of FONT_FILES) {
      this.load.font(family, url, 'woff2', { weight });
    }
    this.load.image(SHOP_WALL, shopWallUrl);
    this.load.image(SHOP_COUNTER, shopCounterUrl);
    this.load.image(STORY_WALL_TEXTURE, storyWallUrl);
    this.load.image(EMPTY_SHOP_TEXTURE, emptyShopUrl);
    this.load.image(BATHROOM_TEXTURE, bathroomUrl);
    const panelUrls = [panel1Url, panel2Url, panel3Url];
    STORY_PANEL_TEXTURES.forEach((key, i) => this.load.image(key, panelUrls[i]!));
    const clients = Object.values(CLIENT_ART).flatMap(({ sprites }) => Object.values(sprites));
    const startingWith = (prefix: string) =>
      [...URLS.keys()].filter((key) => key.startsWith(prefix));
    for (const key of [
      ...clients,
      ...startingWith('producto_'),
      ...startingWith('alcalde_'),
      ...startingWith('final_'),
      ...BOSS_SPRITES.filter((key) => !key.startsWith('alcalde_')),
      ...BOSS_WORLDS,
      ...BOSS_TABLES,
      SHUTTER_TEXTURE,
      LOCK_TEXTURE,
      KEY_TEXTURE,
      DENT_TEXTURE,
      PANSIN_TEXTURE,
      ...Object.values(PANSIN_POSES),
      LETTER_TEXTURE,
      CRUMPLED_LETTER_TEXTURE,
      ROLL_TEXTURE,
      ANOCHE_SILHOUETTES.amada,
      ART.facade,
      ART.shoe,
      ART.book,
      ...Object.values(ART.bedroom),
      ...Object.values(ART.bathroom),
      ...ART.fight,
      ...ART.dwarf.steps,
      ART.dwarf.peek,
      ART.carried,
      ...Object.values(ART.planks),
      ...Object.values(ART.signs),
    ])
      this.load.image(key, URLS.get(key)!);
    for (const game of Object.values(BOSS_GAMES)) game.preload?.(this);
    const preview = this.registry.get('previewClient') as PreviewClient | undefined;
    for (const { key, url } of preview?.images ?? []) this.load.image(key, url);
  }

  create(): void {
    const save = this.registry.get('save') as GameSave;
    if (save.enabled) this.scene.launch(SaveNoticeScene.KEY);
    this.scene.launch(SoundButtonScene.KEY);
    // Con partida guardada siempre se pregunta antes de abrir la tienda, pida o no el menú la dirección.
    const menu = this.registry.get('menuWanted') === true || save.saved !== null;
    this.scene.start(menu ? MenuScene.KEY : 'shop');
  }
}
