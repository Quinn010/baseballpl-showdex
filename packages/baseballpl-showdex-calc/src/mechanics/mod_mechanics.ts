import type {Generation, StatID, TypeName} from '../data/interface';
import {toID} from '../util';
import type {RawDesc} from '../desc';
import type {Field} from '../field';
import type {Move} from '../move';
import type {Pokemon} from '../pokemon';

function countPositiveBoosts(pokemon: Pokemon): number {
  let total = 0;
  for (const stat of ['atk', 'def', 'spa', 'spd', 'spe'] as StatID[]) {
    if (pokemon.boosts[stat] > 0) total += pokemon.boosts[stat];
  }
  return total;
}

function getBestStatIgnoringBoosts(pokemon: Pokemon): StatID {
  let best: StatID = 'atk';
  for (const stat of ['def', 'spa', 'spd', 'spe'] as StatID[]) {
    if (pokemon.rawStats[stat] > pokemon.rawStats[best]) best = stat;
  }
  return best;
}

function isKnockOffResistedMod(gen: Generation, defender: Pokemon, field: Field): boolean {
  const defenderItem = (defender.item && defender.item !== '')
    ? defender.item : defender.disabledItem;
  if (!defenderItem || (isModQPActive(defender, field, gen) && defenderItem === 'Booster Energy')) {
    return true;
  }
  const item = gen.items.get(toID(defenderItem));
  return !!(item?.megaStone &&
    (item.megaStone[defender.name] || Object.values(item.megaStone).includes(defender.name)));
}

export function isModQPActive(pokemon: Pokemon, field: Field, gen: Generation): boolean {
  if (!gen.modId || !pokemon.boostedStat) return false;
  const weather = field.weather || '';
  const terrain = field.terrain;

  if (gen.modId === 'toho' && pokemon.hasAbility('Cactus Drive')) {
    return (
      terrain === 'Grassy' ||
      pokemon.hasItem('Booster Energy') ||
      pokemon.boostedStat !== 'auto'
    );
  }
  if (gen.modId === 'deltamon' && pokemon.hasAbility('Blossom Boost')) {
    return (
      terrain === 'Grassy' ||
      pokemon.hasItem('Booster Energy') ||
      pokemon.boostedStat !== 'auto'
    );
  }
  if ((gen.modId === 'publicdomain' || gen.modId === 'deltamon') &&
    pokemon.hasAbility('Protosandthesis')) {
    return (
      weather === 'Sand' ||
      pokemon.hasItem('Booster Energy') ||
      pokemon.boostedStat !== 'auto'
    );
  }
  if (gen.modId === 'gen9fevgc') {
    if (pokemon.hasAbility('Protopyre')) {
      return weather.includes('Sun') ||
        pokemon.hasItem('Booster Energy') ||
        pokemon.curHP() <= pokemon.maxHP() / 3 ||
        pokemon.boostedStat !== 'auto';
    }
    if (pokemon.hasAbility('Prototoxin')) {
      return weather.includes('Sun') ||
        pokemon.hasItem('Booster Energy') ||
        pokemon.hasStatus('psn', 'tox') ||
        pokemon.boostedStat !== 'auto';
    }
    if (pokemon.hasAbility('Protoavian')) {
      return (
        weather.includes('Sun') ||
        pokemon.hasItem('Booster Energy') ||
        pokemon.boostedStat !== 'auto'
      );
    }
    if (pokemon.hasAbility('Jelly-Filled Drive')) {
      return terrain === 'Electric' ||
        pokemon.hasItem('Booster Energy') ||
        !!pokemon.abilityOn ||
        pokemon.boostedStat !== 'auto';
    }
    if (pokemon.hasAbility('Wind Drive')) {
      return terrain === 'Electric' ||
        pokemon.hasItem('Booster Energy') ||
        !!pokemon.abilityOn ||
        pokemon.boostedStat !== 'auto';
    }
    if (pokemon.hasAbility('Jade Drive')) {
      return (
        terrain === 'Electric' ||
        pokemon.hasItem('Booster Energy') ||
        pokemon.boostedStat !== 'auto'
      );
    }
  }
  return false;
}

export function isModParadoxSuppressed(gen: Generation, opponent: Pokemon): boolean {
  return gen.modId === 'gen9fevgc' && opponent.hasAbility('Protodyschronometria');
}

export function getModSpeedMods(
  gen: Generation,
  pokemon: Pokemon,
  field: Field
): number[] {
  const mods: number[] = [];
  if (!gen.modId) return mods;
  const weather = field.weather || '';
  const terrain = field.terrain;

  if (gen.modId === 'toho') {
    if (pokemon.hasAbility('Misty Step') && terrain === 'Misty') mods.push(8192);
    if (pokemon.hasAbility('Demon Parade') && pokemon.abilityOn) mods.push(8192);
  } else if (gen.modId === 'publicdomain') {
    if (pokemon.hasAbility('Starwalker') && weather === 'Meteor Shower') mods.push(8192);
  } else if (gen.modId === 'gen9fevgc') {
    if ((pokemon.hasAbility('Sun Bathe', 'Sun Away', 'Summer Bugs')) && weather.includes('Sun')) {
      mods.push(8192);
    }
    if (pokemon.hasAbility('Quickstart', 'Germinate') && pokemon.abilityOn) {
      mods.push(8192);
    }
  }
  return mods;
}

export function applyModPreMoveAdjustments(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  field: Field,
  desc: RawDesc,
  noTypeChange: boolean
): TypeName {
  let type = move.type;
  if (!gen.modId) return type;

  if (move.originalName === 'Weather Ball' && gen.modId === 'publicdomain' &&
    field.hasWeather('Meteor Shower')) {
    type = 'Dragon';
    desc.weather = field.weather;
    desc.moveType = type;
  } else if (move.named('Ivy Cudgel') && gen.modId === 'gen9fevgc') {
    if (attacker.name.includes('Ogereena-Cornerstone')) type = 'Rock';
    else if (attacker.name.includes('Ogereena-Hearthflame')) type = 'Fire';
    else if (attacker.name.includes('Ogereena-Wellspring')) type = 'Water';
  }

  if (!move.isZ && !noTypeChange) {
    if (gen.modId === 'toho' && attacker.hasAbility('Night Song') && move.flags.sound) {
      type = 'Dark';
      desc.attackerAbility = attacker.ability;
    } else if (gen.modId === 'deltamon' &&
      attacker.hasAbility('Ghostly Groove') && move.flags.sound) {
      type = 'Ghost';
      desc.attackerAbility = attacker.ability;
    } else if (gen.modId === 'publicdomain' &&
      attacker.hasAbility('Intoxicate') && type === 'Normal') {
      type = 'Poison';
      desc.attackerAbility = attacker.ability;
    } else if (gen.modId === 'gen9fevgc' && attacker.hasAbility('Excavate') && type === 'Normal') {
      type = 'Ground';
      desc.attackerAbility = attacker.ability;
    }
  }

  if (gen.modId === 'toho' && attacker.hasAbility('Vampirism') && move.flags.bite && !move.drain) {
    move.drain = [1, 4];
  }
  if (gen.modId === 'publicdomain') {
    if (attacker.hasAbility('Utau') && move.category === 'Physical' && type === 'Normal') {
      move.flags.sound = 1;
    }
    if (attacker.hasAbility('Magic Worms') && move.category === 'Physical' && type === 'Bug') {
      move.overrideOffensiveStat = 'spa';
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Ligma') && move.flags.bullet) {
      move.overrideOffensiveStat = getBestStatIgnoringBoosts(attacker) as any;
      desc.attackerAbility = attacker.ability;
    }
    if (move.named('Falling Star') && attacker.stats.atk > attacker.stats.spa) {
      move.category = 'Physical';
    }
  }
  if (gen.modId === 'gen9crossoverchaosc') {
    if (attacker.hasAbility('Launched Fist') && move.flags.punch) {
      move.category = 'Special';
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Pandemonic Feast') && move.hits > 1) {
      move.overrideOffensiveStat = attacker.stats.atk > attacker.stats.spa ? 'atk' : 'spa';
      desc.attackerAbility = attacker.ability;
    }
    if (move.named('Frostbite Breath')) {
      move.overrideDefensiveStat = defender.stats.spd < defender.stats.def ? 'spd' : 'def';
    }
    if (move.named('Splat Bomb') && attacker.stats.atk < attacker.stats.spa) {
      move.category = 'Special';
    }
  }

  return type;
}

export function adjustModTypeEffectiveness(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  type: TypeName,
  effectiveness: number
): number {
  if (!gen.modId) return effectiveness;

  if (gen.modId === 'deltamon' &&
    (attacker.hasAbility('Maketh the Rules') || defender.hasAbility('Maketh the Rules'))) {
    if (move.named('Freeze-Dry') && type === 'Water') return effectiveness;
    if (effectiveness === 0) return 2;
    if (effectiveness === 2) return 0.5;
    if (effectiveness === 0.5) return 2;
  }

  if (gen.modId === 'publicdomain' && move.named('Bad Apple!!') && type === 'Fairy') {
    return 2;
  }
  if (gen.modId === 'gen9crossoverchaosc' && move.named('Splat Bomb') && type === 'Poison') {
    return 2;
  }
  return effectiveness;
}

export function adjustModCombinedEffectiveness(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  field: Field,
  desc: RawDesc,
  effectiveness: number
): number {
  if (!gen.modId) return effectiveness;

  if (gen.modId === 'perfectd2' && defender.hasAbility('Mountaineer') && move.hasType('Rock')) {
    desc.defenderAbility = defender.ability;
    return 0;
  }
  if (gen.modId === 'publicdomain' && defender.hasAbility('Mimicry')) {
    if ((field.hasTerrain('Electric') && move.hasType('Electric', 'Flying', 'Steel')) ||
        (field.hasTerrain('Grassy') && move.hasType('Grass', 'Ground', 'Water')) ||
        (field.hasTerrain('Psychic') && move.hasType('Psychic', 'Fighting')) ||
        (field.hasTerrain('Misty') && move.hasType('Fairy', 'Dragon'))) {
      desc.defenderAbility = defender.ability;
      return effectiveness / 2;
    }
  }
  if (gen.modId === 'gen9crossoverchaosc' &&
    defender.hasAbility('Stormwing Matriarch') && move.hasType('Rock') && effectiveness > 0) {
    desc.defenderAbility = defender.ability;
    return effectiveness / 2;
  }
  return effectiveness;
}

export function isModAbilityImmune(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  desc: RawDesc
): boolean {
  if (!gen.modId) return false;

  if (gen.modId === 'gen9fevgc' && attacker.hasAbility('Root Snap')) {
    // Ignores ability-based immunities in FE VGC
    return false;
  }

  if (gen.modId === 'toho') {
    if ((move.flags.sound && !move.named('Clangorous Soul') && defender.hasAbility('Echo')) ||
        (move.hasType('Ghost') && defender.hasAbility('Heal by Desire'))) {
      desc.defenderAbility = defender.ability;
      return true;
    }
  } else if (gen.modId === 'deltamon') {
    if ((move.hasType('Bug') && defender.hasAbility('Antivirus')) ||
        (move.hasType('Dark') && defender.hasAbility('Darkspawn'))) {
      desc.defenderAbility = defender.ability;
      return true;
    }
  } else if (gen.modId === 'gen9fevgc') {
    if ((move.flags.slicing && defender.hasAbility('Heatblade')) ||
        (move.hasType('Grass') && defender.hasAbility('Mind Align')) ||
        (move.hasType('Electric') && defender.hasAbility('Zappy Sap', 'Wind Energy')) ||
        (move.flags.wind && defender.hasAbility('Wind Energy', 'Wind Drive')) ||
        (move.hasType('Bug', 'Dark', 'Fire', 'Ghost') && defender.hasAbility('Ghoul Fire')) ||
        (move.flags.sound && defender.hasAbility('Humourless')) ||
        (move.priority > 0 && defender.hasAbility('Sappy Jest', 'Humourless'))) {
      desc.defenderAbility = defender.ability;
      return true;
    }
  } else if (gen.modId === 'gen9crossoverchaosc') {
    if (move.hasType('Bug') && defender.hasAbility('Blinding Light')) {
      desc.defenderAbility = defender.ability;
      return true;
    }
  }
  return false;
}

export function ignoresNormalAbilityImmunities(gen: Generation, attacker: Pokemon): boolean {
  return gen.modId === 'gen9fevgc' && attacker.hasAbility('Root Snap');
}

export function getModCustomBasePower(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  field: Field,
  desc: RawDesc,
  hit: number
): number | undefined {
  if (!gen.modId) return undefined;

  if (gen.modId === 'toho') {
    if (move.named('Silver Dagger')) {
      const first =
        attacker.stats.spe > defender.stats.spe || field.defenderSide.isSwitching === 'out';
      const bp = first ? move.bp * 1.5 : move.bp;
      desc.moveBP = bp;
      return bp;
    }
    if (move.named('Super Scope 3d', 'Super Scope 3D')) {
      const bp = 20 * hit;
      desc.moveBP = move.hits === 2 ? 60 : move.hits === 3 ? 120 : 20;
      return bp;
    }
  } else if (gen.modId === 'deltamon') {
    if (move.named('Tainted Vines')) {
      const bp = move.bp + 20 * countPositiveBoosts(defender);
      desc.moveBP = bp;
      return bp;
    }
    if (move.named('Good Morningstar')) {
      const bp = move.bp * (defender.hasStatus('slp') || defender.hasAbility('Comatose') ? 2 : 1);
      desc.moveBP = bp;
      return bp;
    }
    if (move.named('Tail of Hell')) {
      const bp = move.bp * (attacker.abilityOn ? 1.5 : 1);
      if (bp !== move.bp) desc.moveBP = bp;
      return bp;
    }
  } else if (gen.modId === 'publicdomain') {
    if (move.named('Sovereign Blade')) {
      const stacks = Math.max(0, (move.timesUsed || 1) - 1);
      const bp = move.bp + 40 * stacks;
      desc.moveBP = bp;
      return bp;
    }
    if (move.named('Weather Ball') && field.hasWeather('Meteor Shower')) {
      const bp = attacker.hasItem('Utility Umbrella') ? move.bp : move.bp * 2;
      desc.moveBP = bp;
      return bp;
    }
  } else if (gen.modId === 'gen9crossoverchaosc') {
    if (move.named('Coral Strike')) {
      const bp = field.defenderSide.isSR ? move.bp * 2 : move.bp;
      desc.moveBP = bp;
      return bp;
    }
  }
  return undefined;
}

export function getModBPMods(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  field: Field,
  desc: RawDesc,
  noTypeChange: boolean
): number[] {
  const mods: number[] = [];
  if (!gen.modId) return mods;

  if (gen.modId === 'toho') {
    if (attacker.hasAbility('Anemic') && move.category === 'Special') {
      mods.push(4915);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility("Devil's Recitation") && move.hasType('Dark') &&
      field.hasTerrain('Psychic')) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Dragon Eater') && defender.hasType('Dragon')) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Winter Hearth') && field.hasWeather('Hail', 'Snow') &&
      move.hasType('Fire')) {
      mods.push(8192);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Jealous')) {
      const factor = Math.min(2, 1 + 0.1 * countPositiveBoosts(defender));
      if (factor > 1) {
        mods.push(Math.round(4096 * factor));
        desc.attackerAbility = attacker.ability;
      }
    }
    if (attacker.hasAbility('Wicked Power') && attacker.abilityOn && move.hasType('Dark')) {
      mods.push(8192);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasItem('Jeweled Pagoda') &&
      attacker.named('Nazrin', 'Shou Toramaru') && move.hasType('Fairy')) {
      mods.push(6144);
      desc.attackerItem = attacker.item;
    }
  } else if (gen.modId === 'deltamon') {
    if (attacker.hasAbility('Normal Ability') && move.hasType('Normal')) {
      mods.push(4915);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Big Chomp') && move.flags.bite) {
      mods.push(5325);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Shadowing Bite', 'Darkspawn') && move.flags.bite) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Floral Ambush', 'Floral Symbiont') && move.hasType('Grass')) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Sharpshooter') && move.flags.bullet) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Constricting Darkness') && move.hasType('Dark')) {
      mods.push(5325);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Ghostly Groove') && move.flags.sound && !move.isZ && !noTypeChange) {
      mods.push(4506);
      desc.attackerAbility = attacker.ability;
    }
    if (move.named("Gorgon's Gaze") && defender.hasStatus('par')) {
      mods.push(8192);
    }
    if (move.named('Expel Spell') && !isKnockOffResistedMod(gen, defender, field)) {
      mods.push(6144);
    }
    if ((attacker.hasItem('Hard Hat') && attacker.named('Charles') &&
          move.hasType('Ground', 'Steel')) ||
        (attacker.hasItem('Tall Hat') && attacker.named('Charles-Pancake') &&
          move.hasType('Ground', 'Fairy'))) {
      mods.push(4506);
      desc.attackerItem = attacker.item;
    }
  } else if (gen.modId === 'gen9fevgc') {
    if (attacker.hasAbility('Heatblade') && move.flags.slicing) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Pestilence')) {
      mods.push(defender.hasType('Bug') ? 3072 : 5120);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Tuff Claws') && move.flags.contact) {
      mods.push(4915);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Dusty Bugs') && move.secondaries &&
      attacker.curHP() <= attacker.maxHP() / 3) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Germinate') && attacker.abilityOn && move.hasType('Grass')) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Sand Scatter') && attacker.abilityOn &&
      move.hasType('Ground', 'Rock', 'Steel')) {
      mods.push(5325);
      desc.attackerAbility = attacker.ability;
    }
    if ((attacker.name.includes('Ogereena-Cornerstone') && attacker.hasItem('Cornerstone Mask')) ||
        (attacker.name.includes('Ogereena-Hearthflame') && attacker.hasItem('Hearthflame Mask')) ||
        (attacker.name.includes('Ogereena-Wellspring') && attacker.hasItem('Wellspring Mask'))) {
      mods.push(4915);
      desc.attackerItem = attacker.item;
    }
  } else if (gen.modId === 'publicdomain') {
    if ((attacker.hasAbility('Ligma Aura') || defender.hasAbility('Ligma Aura')) &&
      move.hasType('Fire')) {
      const auraBreak = field.isAuraBreak ||
        attacker.hasAbility('Aura Break') || defender.hasAbility('Aura Break');
      mods.push(auraBreak ? 3072 : 5448);
      if (attacker.hasAbility('Ligma Aura')) desc.attackerAbility = attacker.ability;
      if (defender.hasAbility('Ligma Aura')) desc.defenderAbility = defender.ability;
    }
    if (attacker.hasAbility('The Original') &&
      attacker.types.some(t => defender.hasType(t))) {
      mods.push(5325);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Utau') && move.category === 'Physical' && move.hasType('Normal')) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (move.named('Swift') && field.hasWeather('Meteor Shower')) {
      mods.push(8192);
      desc.weather = field.weather;
    }
    if (move.named('Over Ray') && field.hasWeather('Sun', 'Harsh Sunshine', 'Meteor Shower')) {
      mods.push(6144);
      desc.weather = field.weather;
    }
    if (move.named("St. Elmo's Fire") && !isKnockOffResistedMod(gen, defender, field)) {
      mods.push(6144);
    }
  } else if (gen.modId === 'gen9crossoverchaosc') {
    if (attacker.hasAbility('Launched Fist') && move.flags.punch) {
      mods.push(4915);
      desc.attackerAbility = attacker.ability;
    }
    if (move.named('Infected Dreams') && defender.hasStatus('par')) {
      mods.push(8192);
    }
  }

  return mods;
}

export function hasModTypeChangerBoost(
  gen: Generation,
  attacker: Pokemon,
  move: Move,
  wasNormal: boolean,
  noTypeChange: boolean
): boolean {
  if (!gen.modId || !wasNormal || move.isZ || noTypeChange) return false;
  return (
    (gen.modId === 'gen9fevgc' && attacker.hasAbility('Excavate')) ||
    (gen.modId === 'publicdomain' && attacker.hasAbility('Intoxicate'))
  );
}

export function getModAtMods(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  field: Field,
  desc: RawDesc
): number[] {
  const mods: number[] = [];
  if (!gen.modId) return mods;

  if (gen.modId === 'toho') {
    if (defender.hasAbility('Dark Border') && move.hasType('Fairy', 'Fire')) {
      mods.push(2048);
      desc.defenderAbility = defender.ability;
    }
    if (defender.hasAbility('Brain of the Moon') && move.hasType('Dark', 'Psychic')) {
      mods.push(2048);
      desc.defenderAbility = defender.ability;
    }
  } else if (gen.modId === 'deltamon') {
    if (defender.hasAbility('Constricting Darkness') &&
      !attacker.hasAbility('Constricting Darkness') && move.category === 'Special') {
      mods.push(3072);
      desc.defenderAbility = defender.ability;
    }
    if (attacker.hasAbility('Full Belly') && move.category === 'Physical') {
      mods.push(attacker.abilityOn ? 6144 : 2867);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasItem('Thorn Ring') && attacker.named('Noelle') && move.category === 'Special') {
      mods.push(6144);
      desc.attackerItem = attacker.item;
    }
  } else if (gen.modId === 'publicdomain') {
    if (defender.hasAbility('Frost Bell') && move.hasType('Ice')) {
      mods.push(2048);
      desc.defenderAbility = defender.ability;
    }
  } else if (gen.modId === 'gen9fevgc') {
    if (defender.hasAbility('Saltwater Sauna') && move.hasType('Ghost', 'Fire', 'Water')) {
      mods.push(2048);
      desc.defenderAbility = defender.ability;
    }
    if (defender.hasAbility('Afatpability') &&
      (attacker.hasType(move.type) || attacker.hasAbility('Protean', 'Libero'))) {
      mods.push(2048);
      desc.defenderAbility = defender.ability;
    }
    if (attacker.hasAbility('Slow Bugs') && move.hasType('Bug')) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Summer Bugs') && move.hasType('Bug') &&
      field.hasWeather('Sun', 'Harsh Sunshine')) {
      mods.push(8192);
      desc.attackerAbility = attacker.ability;
      desc.weather = field.weather;
    }
    if (attacker.hasAbility('Boiling Spot') && move.hasType('Water', 'Fire') &&
      attacker.curHP() <= attacker.maxHP() / 3) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Brilliant Bugs', 'Negative Awareness') &&
      move.category === 'Special' &&
      (attacker.abilityOn || attacker.curHP() <= attacker.maxHP() / 3)) {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Robin') && move.category === 'Physical') {
      mods.push(6144);
      desc.attackerAbility = attacker.ability;
    }
    if (attacker.hasAbility('Quickstart') && attacker.abilityOn && move.category === 'Physical') {
      mods.push(8192);
      desc.attackerAbility = attacker.ability;
    }
  }
  return mods;
}

export function getModDfMods(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  field: Field,
  desc: RawDesc,
  hitsPhysical: boolean
): number[] {
  const mods: number[] = [];
  if (!gen.modId) return mods;

  if (gen.modId === 'toho' && attacker.hasAbility('Sword of Hisou') &&
    field.weather && hitsPhysical && !defender.hasAbility('Sword of Ruin')) {
    mods.push(3072);
    desc.attackerAbility = attacker.ability;
  }
  return mods;
}

export function getModFinalMods(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  desc: RawDesc,
  typeEffectiveness: number
): number[] {
  const mods: number[] = [];
  if (!gen.modId) return mods;

  if (gen.modId === 'toho') {
    if (attacker.hasAbility('Black and White')) {
      if (typeEffectiveness > 1) {
        mods.push(6144);
        desc.attackerAbility = attacker.ability;
      } else if (typeEffectiveness < 1) {
        mods.push(2048);
        desc.attackerAbility = attacker.ability;
      }
    }
    if (defender.hasAbility('Undefined Defense') && defender.teraType &&
      move.type === defender.teraType) {
      mods.push(2048);
      desc.defenderAbility = defender.ability;
    }
    if (attacker.hasAbility('Pristine Beat') && move.timesUsedWithMetronome! >= 1) {
      const count = Math.min(5, Math.floor(move.timesUsedWithMetronome!));
      mods.push(Math.min(8192, 4096 + count * 819));
      desc.attackerAbility = attacker.ability;
    }
  } else if (gen.modId === 'deltamon') {
    if (defender.hasAbility('Stellar Guard')) {
      mods.push(3686);
      desc.defenderAbility = defender.ability;
    }
    if (defender.hasAbility('Pyromancy') && move.hasType('Fire')) {
      mods.push(2048);
      desc.defenderAbility = defender.ability;
    }
    if (defender.hasAbility('Flame Phase') && defender.abilityOn && move.flags.contact) {
      mods.push(1024);
      desc.defenderAbility = defender.ability;
    }
  } else if (gen.modId === 'publicdomain') {
    if (defender.hasAbility('Crazy Smoke') && attacker.hasType(move.type)) {
      mods.push(3277);
      desc.defenderAbility = defender.ability;
    }
    if (defender.hasAbility("ice cube's my dad??") && move.flags.contact) {
      mods.push(3072);
      desc.defenderAbility = defender.ability;
    }
  } else if (gen.modId === 'gen9fevgc') {
    if (attacker.hasAbility('Move Mastery')) {
      if (typeEffectiveness > 1) {
        mods.push(5120);
        desc.attackerAbility = attacker.ability;
      } else if (typeEffectiveness < 1) {
        mods.push(8192);
        desc.attackerAbility = attacker.ability;
      }
    }
    if (defender.hasAbility('Parroting') && move.flags.sound) {
      mods.push(2048);
      desc.defenderAbility = defender.ability;
    }
  } else if (gen.modId === 'gen9crossoverchaosc') {
    if (attacker.hasAbility('Omagatoki') && typeEffectiveness > 1) {
      mods.push(5120);
      desc.attackerAbility = attacker.ability;
    }
    if (defender.hasAbility('Domain of Ice') && defender.abilityOn) {
      mods.push(move.category === 'Physical' ? 2867 : 2048);
      desc.defenderAbility = defender.ability;
    }
  }
  return mods;
}

export function getModChildAbility(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  isSpread: boolean
): {name: string; multiplier: number} | undefined {
  if (!gen.modId || move.hits !== 1 || isSpread || move.isZ || move.isMax) return undefined;
  if (gen.modId === 'deltamon' && attacker.hasAbility('Reverberate') && move.flags.sound) {
    return {name: 'Reverberate', multiplier: 2048};
  }
  if (gen.modId === 'gen9crossoverchaosc' && attacker.hasAbility('Young Lion') &&
    (attacker.stats.spe > defender.stats.spe || attacker.abilityOn)) {
    return {name: 'Young Lion', multiplier: 1229};
  }
  return undefined;
}
