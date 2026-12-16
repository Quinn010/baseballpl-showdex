import {
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {
  type AbilityName,
  type ItemName,
  type ModId,
  type MoveName,
  toID,
} from '@smogon/calc';
import { type DropdownOption, type DropdownSingleValue } from '@showdex/components/form';
import { type CalcdexBattleState, type CalcdexPokemon } from '@showdex/interfaces/calc';
import { sanitizeField, sanitizePlayerSide, sanitizePokemon } from '@showdex/utils/battle';
import { calcPokemonSpreadStats, calcSmogonMatchup } from '@showdex/utils/calc';
import {
  buildAbilityOptions,
  buildFormatOptions,
  buildFormeOptions,
  buildItemOptions,
  buildMoveOptions,
} from '@showdex/utils/ui';
import {
  BASEBALLPL_FORMATS,
  detectBaseballMod,
  getBaseballModAbilitiesPool,
  getBaseballModItemsPool,
  getBaseballModMovesPool,
  getBaseballModPresets,
  getBaseballModSpeciesPool,
} from './baseballplMods';
import { determineDefaultLevel } from './determineDefaultLevel';
import { determineSpeciesForme } from './determineSpeciesForme';
import { determineTerrain } from './determineTerrain';
import { determineWeather } from './determineWeather';
import { detectDoublesFormat } from './detectDoublesFormat';
import { getDexForFormat } from './getDexForFormat';
import { getGenDexForFormat } from './getGenDexForFormat';
import { getWeatherConditions } from './getWeatherConditions';
import { isMegaStone } from './isMegaStone';

vi.mock('@showdex/redux/store', () => ({
  useShowdexSettings: () => ({}),
}));

const collectOptionValues = <T extends DropdownSingleValue>(options: DropdownOption<T>[]): T[] => (
  options.flatMap((opt) => (
    'options' in opt && Array.isArray(opt.options)
      ? collectOptionValues(opt.options)
      : [opt.value]
  ))
);

const makePokemon = (
  format: string,
  overrides: Partial<CalcdexPokemon> & { speciesForme: string },
): CalcdexPokemon => {
  const dex = getGenDexForFormat(format);
  const species = dex?.species.get(toID(overrides.speciesForme));
  const level = overrides.level ?? determineDefaultLevel(format) ?? 100;
  const base = sanitizePokemon({
    details: `${overrides.speciesForme}, L${level}`,
    ident: `p1a: ${overrides.speciesForme}`,
  }, format);

  const combined: CalcdexPokemon = {
    ...base,
    ...overrides,
    level,
    nature: overrides.nature || ('Serious' as Showdown.PokemonNature),
    dirtyAbility: overrides.dirtyAbility ?? (overrides.ability ? null : base.dirtyAbility),
    dirtyItem: overrides.dirtyItem ?? (overrides.item ? null : base.dirtyItem),
    baseStats: overrides.baseStats || species?.baseStats || base.baseStats,
    evs: {
      hp: 0,
      atk: 0,
      def: 0,
      spa: 0,
      spd: 0,
      spe: 0,
      ...base.evs,
      ...overrides.evs,
    },
    ivs: {
      hp: 31,
      atk: 31,
      def: 31,
      spa: 31,
      spd: 31,
      spe: 31,
      ...base.ivs,
      ...overrides.ivs,
    },
  };

  combined.spreadStats = calcPokemonSpreadStats(format, combined);

  return combined;
};

const makeState = (
  format: string,
  attacker: CalcdexPokemon,
  defender: CalcdexPokemon,
  fieldOverrides?: Partial<CalcdexBattleState['field']>,
  p1SideOverrides?: Partial<CalcdexBattleState['p1']['side']>,
  p2SideOverrides?: Partial<CalcdexBattleState['p2']['side']>,
): CalcdexBattleState => {
  const field = {
    ...sanitizeField(),
    ...fieldOverrides,
  };
  const p1Side = {
    ...sanitizePlayerSide(9, {}),
    ...p1SideOverrides,
  };
  const p2Side = {
    ...sanitizePlayerSide(9, {}),
    ...p2SideOverrides,
  };

  return {
    operatingMode: 'standalone',
    battleId: `test-${format}`,
    gen: 9,
    format,
    legacy: false,
    defaultLevel: determineDefaultLevel(format),
    gameType: detectDoublesFormat(format) ? 'Doubles' : 'Singles',
    playerCount: 2,
    playerKey: 'p1',
    opponentKey: 'p2',
    field,
    sheetsNonce: '',
    sheets: [],
    p1: {
      active: true,
      selectionIndex: 0,
      pokemon: [attacker],
      side: p1Side,
    },
    p2: {
      active: true,
      selectionIndex: 0,
      pokemon: [defender],
      side: p2Side,
    },
  };
};

describe('BaseballPL Mods Showdex Integration', () => {
  it('detects all 7 BaseballPL mods and ignores standard formats', () => {
    const cases: [string, ModId][] = [
      ['gen9touhoumons', 'toho'],
      ['touhoumons', 'toho'],
      ['[Gen 9] Touhoumons OU', 'toho'],
      ['gen9deltamonou', 'deltamon'],
      ['deltamonsou', 'deltamon'],
      ['gen9fusionevolutionvgcregc', 'gen9fevgc'],
      ['fevgcregc', 'gen9fevgc'],
      ['gen9ndperfectvisiond2', 'perfectd2'],
      ['perfectvisiond2', 'perfectd2'],
      ['gen9publicdomain', 'publicdomain'],
      ['gen9sixbysix', 'sixbysix'],
      ['gen9crossoverchaosverc', 'gen9crossoverchaosc'],
    ];

    cases.forEach(([format, expected]) => {
      expect(detectBaseballMod(format)).toBe(expected);
    });

    expect(detectBaseballMod('gen9ou')).toBeNull();
    expect(detectBaseballMod('gen9vgc2026')).toBeNull();
    expect(detectBaseballMod('')).toBeNull();
    expect(detectBaseballMod(9)).toBeNull();
  });

  it('resolves mod dexes, default levels, doubles rules, weather, terrain, and megas', () => {
    expect(determineDefaultLevel('gen9fusionevolutionvgcregc')).toBe(50);
    expect(determineDefaultLevel('gen9touhoumons')).toBe(100);
    expect(detectDoublesFormat('gen9fusionevolutionvgcregc')).toBe(true);
    expect(detectDoublesFormat('gen9publicdomain')).toBe(false);

    expect(getWeatherConditions('gen9publicdomain')).toContain('Meteor Shower');
    expect(getWeatherConditions('gen9touhoumons')).not.toContain('Meteor Shower');

    const sandMon = makePokemon('gen9touhoumons', {
      speciesForme: 'Reimu Hakurei',
      ability: 'Sand Stream' as AbilityName,
    });
    expect(determineWeather(sandMon, 'gen9touhoumons')).toBe('Sand');

    const grassyMon = makePokemon('gen9touhoumons', {
      speciesForme: 'Reimu Hakurei',
      ability: 'Grassy Surge' as AbilityName,
    });
    expect(determineTerrain(grassyMon)).toBe('Grassy');

    expect(isMegaStone('Sligma Ball')).toBe(true);
    expect(isMegaStone('Imperial Chip')).toBe(true);
    expect(isMegaStone('Queenite')).toBe(true);
    expect(isMegaStone('Eviolite')).toBe(false);

    const cirno = makePokemon('gen9touhoumons', {
      speciesForme: 'Cirno',
      item: 'Summer Backdoor' as ItemName,
    });
    const queen = makePokemon('gen9deltamonou', {
      speciesForme: 'Queen-Delta',
      item: 'Queenite' as ItemName,
    });
    expect(determineSpeciesForme(cirno)).toBe('Cirno-Tanned');
    expect(determineSpeciesForme(queen)).toBe('Queen-Mega');

    const pdDex = getDexForFormat('gen9ndperfectvisiond2');
    expect(pdDex.moves.get('Bouncy Bubble').name).toBe('Bouncy Bubble');
    expect(pdDex.items.get('Eviolite').exists).toBe(false);
    expect(pdDex.abilities.get('Hustle').exists).toBe(false);

    BASEBALLPL_FORMATS.forEach(({ modId, format }) => {
      expect(getBaseballModSpeciesPool(modId).length).toBeGreaterThan(20);
      expect(getBaseballModAbilitiesPool(modId).length).toBeGreaterThan(5);
      expect(getBaseballModMovesPool(modId).length).toBeGreaterThan(20);
      expect(getBaseballModItemsPool(modId).length).toBeGreaterThan(10);
      const presets = getBaseballModPresets(modId, format);
      expect(presets.length).toBeGreaterThan(0);
    });
  });

  it('builds UI format, forme, ability, move, and item dropdown options for mods', () => {
    const formatOpts = collectOptionValues(buildFormatOptions(9));
    BASEBALLPL_FORMATS.forEach(({ format }) => {
      expect(formatOpts).toContain(format);
    });

    const tohoFormat = 'gen9touhoumons';
    const marisa = makePokemon(tohoFormat, {
      speciesForme: 'Marisa Kirisame',
      ability: 'Hakkero' as AbilityName,
    });

    expect(collectOptionValues(buildFormeOptions(tohoFormat))).toContain('Marisa Kirisame');
    expect(collectOptionValues(buildAbilityOptions(tohoFormat, marisa))).toContain('Hakkero');
    expect(collectOptionValues(buildMoveOptions(tohoFormat, marisa))).toContain('Silver Dagger');
    expect(collectOptionValues(buildItemOptions(tohoFormat, marisa))).toContain('Jeweled Pagoda');
  });

  it('calculates end-to-end matchups via calcSmogonMatchup across all 7 BaseballPL mods', () => {
    // 1. Touhoumons OU: Hakkero boost + Silver Dagger dynamic BP
    const sakuya = makePokemon('gen9touhoumons', {
      speciesForme: 'Sakuya Izayoi',
      evs: { atk: 252, spe: 252 },
      nature: 'Jolly',
    });
    const slowReimu = makePokemon('gen9touhoumons', {
      speciesForme: 'Reimu Hakurei',
      evs: { spe: 0 },
      nature: 'Brave',
    });
    const tohoRes = calcSmogonMatchup(
      makeState('gen9touhoumons', sakuya, slowReimu),
      'Silver Dagger' as MoveName,
    );
    expect(tohoRes.description?.raw).toContain('(112 BP)');
    expect(tohoRes.damageRange).not.toBe('N/A');

    // 2. Deltamons OU: Maketh the Rules hits Ground target with Electric move
    const rouxls = makePokemon('gen9deltamonou', {
      speciesForme: 'Rouxls Kaard',
      ability: 'Maketh the Rules' as AbilityName,
      evs: { spa: 252 },
    });
    const charles = makePokemon('gen9deltamonou', { speciesForme: 'Charles' });
    const deltaRes = calcSmogonMatchup(
      makeState('gen9deltamonou', rouxls, charles),
      'Thunderbolt' as MoveName,
    );
    expect(deltaRes.damageRange).not.toBe('N/A');

    // 3. Fusion Evolution VGC Reg C: Lv.50 Doubles + Wellspring Mask Ivy Cudgel & Water Absorb fusion
    const ogerW = makePokemon('gen9fusionevolutionvgcregc', {
      speciesForme: 'Ogereena-Wellspring',
      item: 'Wellspring Mask' as ItemName,
      level: 50,
    });
    const torklod = makePokemon('gen9fusionevolutionvgcregc', {
      speciesForme: 'Torklod',
      level: 50,
    });
    const fevgcRes = calcSmogonMatchup(
      makeState('gen9fusionevolutionvgcregc', ogerW, torklod),
      'Ivy Cudgel' as MoveName,
    );
    expect(fevgcRes.move?.type).toBe('Water');
    expect(fevgcRes.damageRange).not.toBe('N/A');

    // 4. Perfect Vision D2: Mountaineer blocks Rock-type move even with Stealth Rock up
    const geodude = makePokemon('gen9ndperfectvisiond2', {
      speciesForme: 'Geodude-Alola',
      evs: { atk: 252 },
    });
    const delibird = makePokemon('gen9ndperfectvisiond2', {
      speciesForme: 'Delibird',
      ability: 'Mountaineer' as AbilityName,
    });
    const pvRes = calcSmogonMatchup(
      makeState('gen9ndperfectvisiond2', geodude, delibird, {}, {}, { isSR: true }),
      'Stone Edge' as MoveName,
    );
    expect(pvRes.damageRange).toBeNull();

    const delibirdVuln = makePokemon('gen9ndperfectvisiond2', {
      speciesForme: 'Delibird',
      ability: 'Vital Spirit' as AbilityName,
    });
    const pvVulnRes = calcSmogonMatchup(
      makeState('gen9ndperfectvisiond2', geodude, delibirdVuln),
      'Stone Edge' as MoveName,
    );
    expect(pvVulnRes.damageRange).not.toBeNull();

    // 5. Public Domain: Wonder Guard 1 HP + Meteor Shower Dragon Weather Ball vs 3-type Goodra
    const minior = makePokemon('gen9publicdomain', {
      speciesForme: 'Minior Swarm',
      evs: { spa: 252 },
    });
    const akyuu = makePokemon('gen9publicdomain', {
      speciesForme: 'Assist Akyuu',
      ability: 'Wonder Guard' as AbilityName,
    });
    expect(akyuu.spreadStats?.hp).toBe(1);

    const goodra = makePokemon('gen9publicdomain', {
      speciesForme: 'Goodra-Hisui-Real Life',
    });
    const pdRes = calcSmogonMatchup(
      makeState('gen9publicdomain', minior, goodra, { weather: 'Meteor Shower' }),
      'Weather Ball' as MoveName,
    );
    expect(pdRes.move?.type).toBe('Dragon');
    expect(pdRes.description?.raw).toContain('(100 BP Dragon)');
    expect(pdRes.damageRange).not.toBe('N/A');

    // 6. Six by Six: Punk Rock boosts sound moves
    const bard = makePokemon('gen9sixbysix', {
      speciesForme: 'Kingdra-Bard',
      ability: 'Punk Rock' as AbilityName,
      evs: { spa: 252 },
    });
    const nidoqueen = makePokemon('gen9sixbysix', {
      speciesForme: 'Nidoqueen-Classic',
      ability: 'Regenerator' as AbilityName,
    });
    const sxsRes = calcSmogonMatchup(
      makeState('gen9sixbysix', bard, nidoqueen),
      'Alluring Voice' as MoveName,
    );
    expect(sxsRes.damageRange).not.toBe('N/A');

    // 7. Crossover Chaos (Version C): Coral Strike boosted with Stealth Rock & Young Lion 2-hit
    const metaKnight = makePokemon('gen9crossoverchaosverc', {
      speciesForme: 'Meta Knight',
      evs: { spa: 252 },
    });
    const svarog = makePokemon('gen9crossoverchaosverc', {
      speciesForme: 'Svarog',
    });
    const ccRes = calcSmogonMatchup(
      makeState('gen9crossoverchaosverc', metaKnight, svarog, {}, {}, { isSR: true }),
      'Coral Strike' as MoveName,
    );
    expect(ccRes.damageRange).not.toBe('N/A');
  });
});
