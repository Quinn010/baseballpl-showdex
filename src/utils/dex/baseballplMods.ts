import {
  type AbilityName,
  type Generation,
  type GenerationNum,
  type ItemName,
  type ModId,
  type MoveName,
  Generations,
  MOD_ABILITIES,
  MOD_ABILITY_COMPONENTS,
  MOD_DESCRIPTIONS,
  MOD_ITEMS,
  MOD_MEGA_STONES,
  MOD_META,
  MOD_MOVES,
  MOD_SPECIES,
  toID,
} from '@smogon/calc';
import { NIL as NIL_UUID, v5 as uuidv5 } from 'uuid';
import baseballplSets from '@showdex/assets/baseballpl_sets.json';
import { type CalcdexPokemonPreset } from '@showdex/interfaces/calc';
import {
  dedupeArray,
  env,
  formatId,
  nonEmptyObject,
} from '@showdex/utils/core';
import { getGenlessFormat } from './getGenlessFormat';

const stringifyField = (value: unknown): string => {
  if (value === null) {
    return 'null';
  }

  if (value === undefined) {
    return 'undefined';
  }

  if (typeof value === 'object') {
    return JSON.stringify(value);
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  return JSON.stringify(value) ?? '???';
};

const serializePayload = <T>(
  payload: T,
): string => Object.entries(payload || {})
  .map(([key, value]) => `${key}:${stringifyField(value)}`)
  .join('|');

const calcPureCalcdexId = <T>(payload: T): string => {
  let serialized: string = null;

  if (nonEmptyObject(payload)) {
    serialized = serializePayload<T>(payload);
  } else if (['string', 'number', 'boolean'].includes(typeof payload)) {
    serialized = String(payload);
  }

  if (!serialized) {
    return null;
  }

  return uuidv5(
    serialized.replace(/[^A-Z0-9 \x7e`!@#$%^&*()+\-_=\[\]{}<>|:;,.'"\/\\]/gi, ''),
    env('uuid-namespace', NIL_UUID),
  );
};

const calcPurePresetCalcdexId = (
  preset: CalcdexPokemonPreset,
): string => calcPureCalcdexId<Partial<Record<keyof CalcdexPokemonPreset, string>>>({
  source: preset?.source,
  format: preset?.format,
  gen: String(preset?.gen),
  speciesForme: preset?.speciesForme,
  level: String(preset?.level || 100),
  ability: dedupeArray([preset?.ability, ...(preset?.altAbilities || [])]).sort().join(','),
  nature: preset?.nature,
  item: dedupeArray([preset?.item, ...(preset?.altItems || [])]).sort().join(','),
  moves: dedupeArray([...(preset?.moves || []), ...(preset?.altMoves || [])]).sort().join(','),
  ivs: calcPureCalcdexId<Showdown.StatsTable>(preset?.ivs),
  evs: calcPureCalcdexId<Showdown.StatsTable>(preset?.evs),
  teraTypes: [...(preset?.teraTypes || [])].sort().join(','),
});

export interface BaseballModFormatInfo {
  modId: ModId;
  format: string;
  genless: string;
  label: string;
  gameType: 'Singles' | 'Doubles';
  defaultLevel: number;
}

export const BASEBALLPL_FORMATS: BaseballModFormatInfo[] = [
  {
    modId: 'toho',
    format: 'gen9touhoumons',
    genless: 'touhoumons',
    label: MOD_META.toho.name,
    gameType: MOD_META.toho.defaultGameType,
    defaultLevel: MOD_META.toho.defaultLevel,
  },
  {
    modId: 'deltamon',
    format: 'gen9deltamonou',
    genless: 'deltamonou',
    label: MOD_META.deltamon.name,
    gameType: MOD_META.deltamon.defaultGameType,
    defaultLevel: MOD_META.deltamon.defaultLevel,
  },
  {
    modId: 'gen9fevgc',
    format: 'gen9fusionevolutionvgcregc',
    genless: 'fusionevolutionvgcregc',
    label: MOD_META.gen9fevgc.name,
    gameType: MOD_META.gen9fevgc.defaultGameType,
    defaultLevel: MOD_META.gen9fevgc.defaultLevel,
  },
  {
    modId: 'perfectd2',
    format: 'gen9ndperfectvisiond2',
    genless: 'ndperfectvisiond2',
    label: MOD_META.perfectd2.name,
    gameType: MOD_META.perfectd2.defaultGameType,
    defaultLevel: MOD_META.perfectd2.defaultLevel,
  },
  {
    modId: 'publicdomain',
    format: 'gen9publicdomain',
    genless: 'publicdomain',
    label: MOD_META.publicdomain.name,
    gameType: MOD_META.publicdomain.defaultGameType,
    defaultLevel: MOD_META.publicdomain.defaultLevel,
  },
  {
    modId: 'sixbysix',
    format: 'gen9sixbysix',
    genless: 'sixbysix',
    label: MOD_META.sixbysix.name,
    gameType: MOD_META.sixbysix.defaultGameType,
    defaultLevel: MOD_META.sixbysix.defaultLevel,
  },
  {
    modId: 'gen9crossoverchaosc',
    format: 'gen9crossoverchaosverc',
    genless: 'crossoverchaosverc',
    label: MOD_META.gen9crossoverchaosc.name,
    gameType: MOD_META.gen9crossoverchaosc.defaultGameType,
    defaultLevel: MOD_META.gen9crossoverchaosc.defaultLevel,
  },
];

interface RawModSet {
  level?: number;
  ability?: string;
  item?: string;
  nature?: string;
  teraType?: string;
  evs?: Partial<Record<'hp' | 'at' | 'df' | 'sa' | 'sd' | 'sp', number>>;
  ivs?: Partial<Record<'hp' | 'at' | 'df' | 'sa' | 'sd' | 'sp', number>>;
  moves?: string[];
}

const setsData = baseballplSets as Record<string, Record<string, Record<string, RawModSet>>>;
const modDexCache: Partial<Record<ModId, Showdown.ModdedDex>> = {};
const modPresetCache: Record<string, CalcdexPokemonPreset[]> = {};

/**
 * Detects whether the given format identifier corresponds to one of the 7 BaseballPL Pet Mods.
 */
export const detectBaseballMod = (
  format?: string | GenerationNum,
): ModId | null => {
  if (typeof format !== 'string' || !format) {
    return null;
  }

  const id = formatId(format);

  if (!id) {
    return null;
  }

  if (/touhoumons|^toho/.test(id)) {
    return 'toho';
  }

  if (/deltamon/.test(id)) {
    return 'deltamon';
  }

  if (/fusionevolutionvgc|fevgc/.test(id)) {
    return 'gen9fevgc';
  }

  if (/perfectvisiond2|perfectd2/.test(id)) {
    return 'perfectd2';
  }

  if (/publicdomain/.test(id)) {
    return 'publicdomain';
  }

  if (/sixbysix/.test(id)) {
    return 'sixbysix';
  }

  if (/crossoverchaosverc|crossoverchaosc/.test(id)) {
    return 'gen9crossoverchaosc';
  }

  return null;
};

export const detectBaseballModFromObject = (
  format?: string | GenerationNum,
): Generation | null => {
  const modId = detectBaseballMod(format);

  return modId ? Generations.getMod!(modId) : null;
};

/**
 * Checks whether an ability name equals or composes any of the target abilities
 * (e.g. Fusion Evolution composites in MOD_ABILITY_COMPONENTS).
 */
export const hasBaseballModAbility = (
  ability: string | null | undefined,
  ...targets: string[]
): boolean => {
  if (!ability) {
    return false;
  }

  if (targets.includes(ability)) {
    return true;
  }

  const comps = MOD_ABILITY_COMPONENTS[ability];

  return !!comps?.some((c) => targets.includes(c));
};

export const isBaseballModMegaStone = (item?: string | null): boolean => {
  if (!item) {
    return false;
  }

  const id = formatId(item);

  return Object.values(MOD_MEGA_STONES).some((modMap) => (
    Object.keys(modMap).some((stoneName) => formatId(stoneName) === id)
  ));
};

export const getBaseballModCustomMega = (
  modId: ModId | null,
  speciesForme?: string | null,
  item?: string | null,
): string | null => {
  if (!speciesForme || !item) {
    return null;
  }

  if (modId) {
    const modTarget = MOD_MEGA_STONES[modId]?.[item]?.[speciesForme];

    if (modTarget) {
      return modTarget;
    }

    if (modId === 'toho' && speciesForme === 'Cirno' && item === 'Summer Backdoor') {
      return 'Cirno-Tanned';
    }

    return null;
  }

  for (const modMap of Object.values(MOD_MEGA_STONES)) {
    const target = modMap?.[item]?.[speciesForme];

    if (target) {
      return target;
    }
  }

  if (speciesForme === 'Cirno' && item === 'Summer Backdoor') {
    return 'Cirno-Tanned';
  }

  return null;
};

export const getBaseballModSpeciesPool = (modId: ModId): string[] => (
  Object.keys(MOD_SPECIES[modId] || {})
);

export const getBaseballModAbilitiesPool = (modId: ModId): AbilityName[] => (
  (MOD_ABILITIES[modId] || []) as AbilityName[]
);

export const getBaseballModMovesPool = (modId: ModId): MoveName[] => (
  Object.keys(MOD_MOVES[modId] || {}) as MoveName[]
);

export const getBaseballModItemsPool = (modId: ModId): ItemName[] => (
  (MOD_ITEMS[modId] || []) as ItemName[]
);

/**
 * Returns a Showdown `ModdedDex`-compatible facade backed by `@smogon/calc`'s extracted
 * BaseballPL mod data and descriptions, so Dragon Heaven battles and standalone Honkdex
 * sessions resolve custom species, moves, abilities, and items identically client-side.
 */
export const getBaseballModDex = (modId: ModId): Showdown.ModdedDex => {
  if (modDexCache[modId]) {
    return modDexCache[modId];
  }

  const calcGen = Generations.getMod!(modId);
  const modDescs = MOD_DESCRIPTIONS[modId] || { abilities: {}, moves: {}, items: {} };
  const modSets = setsData[modId] || {};

  const abilityMapBySpecies: Record<string, Record<string, string>> = {};

  for (const [speciesName, rawSpec] of Object.entries(MOD_SPECIES[modId] || {})) {
    const unique: string[] = [];
    const primary = rawSpec.abilities?.['0'];

    if (primary) {
      unique.push(primary);
    }

    const sampleSets = modSets[speciesName];

    if (sampleSets) {
      Object.values(sampleSets).forEach((s) => {
        if (s?.ability && !unique.includes(s.ability)) {
          unique.push(s.ability);
        }
      });
    }

    const slotKeys = ['0', '1', 'H', 'S'];
    const abilitiesObj: Record<string, string> = {};

    unique.forEach((ab, idx) => {
      abilitiesObj[slotKeys[idx] || String(idx)] = ab;
    });

    abilityMapBySpecies[speciesName] = abilitiesObj;
  }

  const speciesCache: Record<string, Showdown.Species> = {};
  const moveCache: Record<string, Showdown.Move> = {};
  const abilityCache: Record<string, Showdown.Ability> = {};
  const itemCache: Record<string, Showdown.Item> = {};
  const typeCache: Record<string, Showdown.Type> = {};

  const missingSpecies = {
    effectType: 'Species',
    exists: false,
    id: '' as Showdown.ID,
    name: '',
    gen: 9,
    baseSpecies: '',
    forme: '',
    baseForme: '',
    types: [],
    abilities: {},
    baseStats: {
      hp: 0,
      atk: 0,
      def: 0,
      spa: 0,
      spd: 0,
      spe: 0,
    },
    weightkg: 0,
  } as unknown as Showdown.Species;

  const missingMove = {
    effectType: 'Move',
    exists: false,
    id: '' as Showdown.ID,
    name: '',
    gen: 9,
    basePower: 0,
    type: 'Normal' as Showdown.TypeName,
    category: 'Status' as Showdown.MoveCategory,
    priority: 0,
    target: 'normal' as Showdown.MoveTarget,
    flags: {},
    desc: '',
    shortDesc: '',
  } as unknown as Showdown.Move;

  const missingAbility = {
    effectType: 'Ability',
    exists: false,
    id: '' as Showdown.ID,
    name: '',
    gen: 9,
    desc: '',
    shortDesc: '',
    flags: {},
  } as unknown as Showdown.Ability;

  const missingItem = {
    effectType: 'Item',
    exists: false,
    id: '' as Showdown.ID,
    name: '',
    gen: 9,
    desc: '',
    shortDesc: '',
  } as unknown as Showdown.Item;

  const dex = {
    gen: 9,
    modid: modId,
    cache: {
      Species: speciesCache,
      Moves: moveCache,
      Abilities: abilityCache,
      Items: itemCache,
      Types: typeCache,
    },
    forGen: () => dex,
    mod: () => dex,
    prefs: (prop: string) => (
      typeof Dex !== 'undefined' && typeof Dex.prefs === 'function'
        ? Dex.prefs(prop)
        : null
    ),
    species: {
      get: (nameOrSpecies?: string | Showdown.Species) => {
        if (!nameOrSpecies) {
          return missingSpecies;
        }

        const rawName = typeof nameOrSpecies === 'string'
          ? nameOrSpecies
          : nameOrSpecies.name;

        const id = toID(rawName);

        if (speciesCache[id]) {
          return speciesCache[id];
        }

        const found = calcGen.species.get(id);

        if (!found) {
          return missingSpecies;
        }

        const baseSpecies = found.baseSpecies || found.name;
        const forme = found.baseSpecies && found.name.startsWith(`${found.baseSpecies}-`)
          ? found.name.slice(found.baseSpecies.length + 1)
          : '';

        const result = {
          effectType: 'Species',
          exists: true,
          id: found.id as unknown as Showdown.ID,
          name: found.name,
          gen: 9,
          baseSpecies,
          forme,
          baseForme: forme ? '' : found.name,
          types: [...found.types] as unknown as Showdown.TypeName[],
          abilities: abilityMapBySpecies[found.name] || found.abilities || {},
          baseStats: { ...found.baseStats },
          bst: Object.values(found.baseStats).reduce((a, b) => a + b, 0),
          weightkg: found.weightkg,
          gender: (found.gender || '') as Showdown.GenderName,
          nfe: !!found.nfe,
          otherFormes: found.otherFormes ? [...found.otherFormes] : undefined,
          canGigantamax: found.canGigantamax,
          cannotDynamax: false,
          tier: 'OU',
        } as unknown as Showdown.Species;

        speciesCache[id] = result;

        return result;
      },
    },
    moves: {
      get: (moveOrName?: string | Showdown.Move) => {
        if (!moveOrName) {
          return missingMove;
        }

        const rawName = typeof moveOrName === 'string'
          ? moveOrName
          : moveOrName.name;

        const id = toID(rawName);

        if (moveCache[id]) {
          return moveCache[id];
        }

        const found = calcGen.moves.get(id);

        if (!found) {
          return missingMove;
        }

        const desc = modDescs.moves?.[found.name] || '';

        const result = {
          effectType: 'Move',
          exists: true,
          id: found.id as unknown as Showdown.ID,
          name: found.name,
          gen: 9,
          basePower: found.basePower,
          type: found.type as Showdown.TypeName,
          category: (found.category || 'Status') as Showdown.MoveCategory,
          priority: found.priority || 0,
          target: (found.target || 'normal') as Showdown.MoveTarget,
          flags: { ...found.flags } as Showdown.MoveFlags,
          multihit: found.multihit,
          multiaccuracy: found.multiaccuracy,
          recoil: found.recoil,
          drain: found.drain,
          willCrit: found.willCrit,
          overrideOffensiveStat: found.overrideOffensiveStat,
          overrideDefensiveStat: found.overrideDefensiveStat,
          overrideOffensivePokemon: found.overrideOffensivePokemon,
          overrideDefensivePokemon: found.overrideDefensivePokemon,
          zMove: found.zMove,
          maxMove: found.maxMove,
          shortDesc: desc,
          desc,
        } as unknown as Showdown.Move;

        moveCache[id] = result;

        return result;
      },
    },
    abilities: {
      get: (nameOrAbility?: string | Showdown.Ability) => {
        if (!nameOrAbility) {
          return missingAbility;
        }

        const rawName = typeof nameOrAbility === 'string'
          ? nameOrAbility
          : nameOrAbility.name;

        const id = toID(rawName);

        if (abilityCache[id]) {
          return abilityCache[id];
        }

        const found = calcGen.abilities.get(id);

        if (!found) {
          return missingAbility;
        }

        const desc = modDescs.abilities?.[found.name] || '';

        const result = {
          effectType: 'Ability',
          exists: true,
          id: found.id as unknown as Showdown.ID,
          name: found.name,
          gen: 9,
          desc,
          shortDesc: desc,
          flags: {},
        } as unknown as Showdown.Ability;

        abilityCache[id] = result;

        return result;
      },
    },
    items: {
      get: (nameOrItem?: string | Showdown.Item) => {
        if (!nameOrItem) {
          return missingItem;
        }

        const rawName = typeof nameOrItem === 'string'
          ? nameOrItem
          : nameOrItem.name;

        const id = toID(rawName);

        if (itemCache[id]) {
          return itemCache[id];
        }

        const found = calcGen.items.get(id);

        if (!found) {
          return missingItem;
        }

        const desc = modDescs.items?.[found.name] || '';
        const megaEntries = found.megaStone ? Object.entries(found.megaStone) : [];

        const result = {
          effectType: 'Item',
          exists: true,
          id: found.id as unknown as Showdown.ID,
          name: found.name,
          gen: 9,
          desc,
          shortDesc: desc,
          megaStone: megaEntries[0]?.[1] || '',
          megaEvolves: megaEntries[0]?.[0] || '',
          isBerry: !!found.isBerry,
          naturalGift: found.naturalGift,
        } as unknown as Showdown.Item;

        itemCache[id] = result;

        return result;
      },
    },
    types: {
      get: (type?: string | Showdown.Type) => {
        if (typeof Dex !== 'undefined' && Dex?.types?.get) {
          return Dex.types.get(type);
        }

        const rawName = typeof type === 'string' ? type : type?.name;
        const found = rawName ? calcGen.types.get(toID(rawName)) : null;

        return (found || { exists: false, name: '???', damageTaken: {} }) as unknown as Showdown.Type;
      },
    },
  } as unknown as Showdown.ModdedDex;

  modDexCache[modId] = dex;

  return dex;
};

/**
 * Converts bundled BaseballPL sample sets into `CalcdexPokemonPreset[]` entries.
 */
export const getBaseballModPresets = (
  modId: ModId,
  format?: string,
): CalcdexPokemonPreset[] => {
  const genless = (typeof format === 'string' && getGenlessFormat(format))
    || BASEBALLPL_FORMATS.find((f) => f.modId === modId)?.genless
    || modId;

  const cacheKey = `${modId}:${genless}`;

  if (modPresetCache[cacheKey]) {
    return modPresetCache[cacheKey];
  }

  const meta = MOD_META[modId];
  const modSets = setsData[modId] || {};
  const output: CalcdexPokemonPreset[] = [];

  Object.entries(modSets).forEach(([speciesForme, setMap]) => {
    Object.entries(setMap || {}).forEach(([setName, set], idx) => {
      const evs = {
        hp: set?.evs?.hp ?? 0,
        atk: set?.evs?.at ?? 0,
        def: set?.evs?.df ?? 0,
        spa: set?.evs?.sa ?? 0,
        spd: set?.evs?.sd ?? 0,
        spe: set?.evs?.sp ?? 0,
      };
      const ivs = {
        hp: set?.ivs?.hp ?? 31,
        atk: set?.ivs?.at ?? 31,
        def: set?.ivs?.df ?? 31,
        spa: set?.ivs?.sa ?? 31,
        spd: set?.ivs?.sd ?? 31,
        spe: set?.ivs?.sp ?? 31,
      };

      const draft: CalcdexPokemonPreset = {
        calcdexId: '',
        id: '',
        source: 'bundle',
        bundleId: `baseballpl-${modId}`,
        bundleName: meta.shortName,
        name: setName,
        gen: 9,
        format: genless,
        formatIndex: idx,
        speciesForme,
        level: set?.level || meta.defaultLevel,
        ability: set?.ability as AbilityName,
        item: set?.item as ItemName,
        nature: (set?.nature || 'Serious') as Showdown.PokemonNature,
        moves: (set?.moves || []) as MoveName[],
        evs,
        ivs,
        ...(set?.teraType ? { teraTypes: [set.teraType as Showdown.TypeName] } : {}),
      };

      const cid = calcPurePresetCalcdexId(draft);
      draft.calcdexId = cid;
      draft.id = cid;
      output.push(draft);
    });
  });

  modPresetCache[cacheKey] = output;

  return output;
};
