import { type Terrain } from '@smogon/calc';
import { type CalcdexPokemon } from '@showdex/interfaces/calc';
import { hasBaseballModAbility } from './baseballplMods';

/**
 * Determines what `Terrain` the provided `pokemon` could invoke.
 *
 * * `null` is returned if determined to invoke nothing.
 *
 * @see https://github.com/smogon/damage-calc/blob/93d84dde21a0ec33a4ec280e896e810182d54cd5/src/js/shared_controls.js#L379-L413
 * @since 1.2.3
 */
export const determineTerrain = (
  pokemon: CalcdexPokemon,
): Terrain => {
  if (!pokemon?.speciesForme) {
    return null;
  }

  const {
    ability: revealedAbility,
    dirtyAbility,
  } = pokemon;

  const ability = dirtyAbility || revealedAbility;

  if (hasBaseballModAbility(ability, 'Electric Surge', 'Hadron Engine')) {
    return 'Electric';
  }

  if (hasBaseballModAbility(ability, 'Grassy Surge')) {
    return 'Grassy';
  }

  if (hasBaseballModAbility(ability, 'Misty Surge')) {
    return 'Misty';
  }

  if (hasBaseballModAbility(ability, 'Psychic Surge')) {
    return 'Psychic';
  }

  return null;
};
