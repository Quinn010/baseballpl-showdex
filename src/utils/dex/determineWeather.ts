import { type GenerationNum, type Weather } from '@smogon/calc';
import { type CalcdexPokemon } from '@showdex/interfaces/calc';
import { hasBaseballModAbility } from './baseballplMods';
import { detectGenFromFormat } from './detectGenFromFormat';

/**
 * Determines what `Weather` the provided `pokemon` could invoke.
 *
 * * `null` is returned if determined to invoke nothing.
 * * `format` can be optionally provided to make the distinction between `'Hail'` in pre-gen 9 & `'Snow'`.
 *
 * @see https://github.com/smogon/damage-calc/blob/93d84dde21a0ec33a4ec280e896e810182d54cd5/src/js/shared_controls.js#L321-L368
 * @since 1.2.3
 */
export const determineWeather = (
  pokemon: CalcdexPokemon,
  format?: string | GenerationNum,
): Weather => {
  if (!pokemon?.speciesForme) {
    return null;
  }

  const gen = detectGenFromFormat(format);

  const {
    ability: revealedAbility,
    dirtyAbility,
  } = pokemon;

  const ability = dirtyAbility || revealedAbility;

  if (hasBaseballModAbility(ability, 'Delta Stream')) {
    return 'Strong Winds';
  }

  if (hasBaseballModAbility(ability, 'Desolate Land')) {
    return 'Harsh Sunshine';
  }

  if (hasBaseballModAbility(ability, 'Drizzle')) {
    return 'Rain';
  }

  if (hasBaseballModAbility(ability, 'Drought', 'Orichalcum Pulse')) {
    return 'Sun';
  }

  if (hasBaseballModAbility(ability, 'Primordial Sea')) {
    return 'Heavy Rain';
  }

  if (hasBaseballModAbility(ability, 'Sand Stream')) {
    return 'Sand';
  }

  if (hasBaseballModAbility(ability, 'Snow Warning')) {
    return (gen || 0) < 9 ? 'Hail' : 'Snow';
  }

  return null;
};
