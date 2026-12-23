/** El rescate y los tres finales (GDD §2.1): lo decide el bote al acabar el día 7. */
import { RANSOM } from '../config';

export type Ending = 'full' | 'partial' | 'failed';

/** Con la pista de los enanos se sabe dónde regatear. */
export const ransomPrice = (clue: boolean): number =>
  Math.round(RANSOM.total * (clue ? 1 - RANSOM.clueDiscount : 1));

export function endingFor(pot: number, clue: boolean): Ending {
  const price = ransomPrice(clue);
  if (pot >= price) return 'full';
  return pot >= price * RANSOM.partialFrom ? 'partial' : 'failed';
}
