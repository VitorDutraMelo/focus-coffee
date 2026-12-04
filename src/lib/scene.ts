import type { CafeSceneProps } from '../art/CafeScene';
import { cafeStage } from '../domain/evolution';
import type { GameState } from '../domain/types';

/** Everything the café scene needs from the game state (items, looks, stage). */
export function sceneProps(state: GameState): Pick<CafeSceneProps, 'equipped' | 'characterId' | 'look' | 'pet' | 'stage'> {
  return {
    equipped: state.cafe.equipped,
    characterId: state.profile.characterId,
    look: state.profile.style,
    pet: state.profile.pet,
    stage: cafeStage(state),
  };
}
