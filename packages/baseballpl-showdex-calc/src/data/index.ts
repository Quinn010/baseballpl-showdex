import type * as I from './interface';
import {assignWithout, toID} from '../util';

import {Abilities} from './abilities';
import {Items, BERRIES, MEGA_STONES} from './items';
import {Moves, type MoveData} from './moves';
import {Species, type SpeciesData} from './species';
import {Types} from './types';
import {Natures} from './natures';
import {
  MOD_ABILITIES,
  MOD_ABILITY_COMPONENTS,
  MOD_ITEMS,
  MOD_MEGA_STONES,
  MOD_MOVES,
  MOD_SPECIES,
} from './mods_data';

const MOD_GEN_CACHE: Partial<Record<I.ModId, ModGeneration>> = {};

export const Generations: I.Generations = new (class {
  get(gen: I.GenerationNum) {
    return new Generation(gen);
  }

  getMod(modId: I.ModId): I.Generation {
    if (!MOD_GEN_CACHE[modId]) {
      MOD_GEN_CACHE[modId] = new ModGeneration(modId);
    }
    return MOD_GEN_CACHE[modId]!;
  }
})();

class Generation implements I.Generation {
  num: I.GenerationNum;

  abilities: Abilities;
  items: Items;
  moves: Moves;
  species: Species;
  types: Types;
  natures: Natures;

  constructor(num: I.GenerationNum) {
    this.num = num;

    this.abilities = new Abilities(num);
    this.items = new Items(num);
    this.moves = new Moves(num);
    this.species = new Species(num);
    this.types = new Types(num);
    this.natures = new Natures();
  }
}

class ModSpecie implements I.Specie {
  readonly kind: 'Species';
  readonly id: I.ID;
  readonly name: I.SpeciesName;
  readonly types!: [I.TypeName] | [I.TypeName, I.TypeName] | [I.TypeName, I.TypeName, I.TypeName];
  readonly baseStats: Readonly<I.StatsTable>;
  readonly weightkg!: number;
  readonly gender?: I.GenderName;
  readonly nfe?: boolean;
  readonly abilities?: {0: I.AbilityName | ''};
  readonly canGigantamax?: I.MoveName;
  readonly otherFormes?: I.SpeciesName[];
  readonly baseSpecies?: I.SpeciesName;

  private static readonly EXCLUDE = new Set(['bs']);

  constructor(name: string, data: SpeciesData) {
    this.kind = 'Species';
    this.id = toID(name);
    this.name = name as I.SpeciesName;
    this.baseStats = {
      hp: data.bs.hp,
      atk: data.bs.at,
      def: data.bs.df,
      spa: data.bs.sa ?? 0,
      spd: data.bs.sd ?? 0,
      spe: data.bs.sp,
    };
    assignWithout(this, data, ModSpecie.EXCLUDE);
  }
}

class ModSpecies implements I.Species {
  private readonly map: {[id: string]: I.Specie} = {};

  constructor(modId: I.ModId) {
    const raw = MOD_SPECIES[modId] || {};
    for (const name in raw) {
      const s = new ModSpecie(name, raw[name]);
      this.map[s.id] = s;
    }
  }

  get(id: I.ID) {
    return this.map[id];
  }

  *[Symbol.iterator]() {
    for (const id in this.map) {
      yield this.map[id];
    }
  }
}

class ModMove implements I.Move {
  readonly kind: 'Move';
  readonly id: I.ID;
  readonly name: I.MoveName;
  readonly basePower!: number;
  readonly type!: I.TypeName;
  readonly category?: I.MoveCategory;
  readonly flags: I.MoveFlags;
  readonly secondaries?: any;
  readonly target?: I.MoveTarget;
  readonly recoil?: [number, number];
  readonly hasCrashDamage?: boolean;
  readonly mindBlownRecoil?: boolean;
  readonly struggleRecoil?: boolean;
  readonly willCrit?: boolean;
  readonly drain?: [number, number];
  readonly priority?: number;
  readonly self?: I.SelfOrSecondaryEffect | null;
  readonly ignoreDefensive?: boolean;
  readonly overrideOffensiveStat?: I.StatIDExceptHP;
  readonly overrideDefensiveStat?: I.StatIDExceptHP;
  readonly overrideOffensivePokemon?: 'target' | 'source';
  readonly overrideDefensivePokemon?: 'target' | 'source';
  readonly breaksProtect?: boolean;
  readonly isZ?: boolean;
  readonly zMove?: {basePower?: number};
  readonly isMax?: boolean;
  readonly maxMove?: {basePower: number};
  readonly multihit?: number | number[];
  readonly multiaccuracy?: boolean;

  private static readonly FLAGS = new Set([
    'bp', 'makesContact', 'isPunch', 'isBite', 'isBullet',
    'isSound', 'isPulse', 'zp', 'maxPower', 'isSlicing', 'isWind',
  ]);

  constructor(name: string, data: MoveData) {
    this.kind = 'Move';
    this.id = toID(name);
    this.name = name as I.MoveName;
    this.flags = {};
    if (data.makesContact) this.flags.contact = 1;
    if (data.isPunch) this.flags.punch = 1;
    if (data.isBite) this.flags.bite = 1;
    if (data.isBullet) this.flags.bullet = 1;
    if (data.isSound) this.flags.sound = 1;
    if (data.isPulse) this.flags.pulse = 1;
    if (data.isSlicing) this.flags.slicing = 1;
    if (data.isWind) this.flags.wind = 1;

    assignWithout(this, data, ModMove.FLAGS);
    this.basePower = data.bp;
    if (data.zp) this.zMove = {basePower: data.zp};
    if (data.maxPower) this.maxMove = {basePower: data.maxPower};
    if (!this.category) this.category = 'Status';
  }
}

class ModMoves implements I.Moves {
  private readonly map: {[id: string]: I.Move} = {};

  constructor(modId: I.ModId) {
    const raw = MOD_MOVES[modId] || {};
    for (const name in raw) {
      const m = new ModMove(name, raw[name]);
      this.map[m.id] = m;
    }
  }

  get(id: I.ID) {
    return this.map[id];
  }

  *[Symbol.iterator]() {
    for (const id in this.map) {
      yield this.map[id];
    }
  }
}

class ModAbilities implements I.Abilities {
  private readonly map: {[id: string]: I.Ability} = {};

  constructor(modId: I.ModId) {
    const raw = MOD_ABILITIES[modId] || [];
    for (const name of raw) {
      const id = toID(name);
      this.map[id] = {kind: 'Ability', id, name: name as I.AbilityName};
    }
  }

  get(id: I.ID) {
    return this.map[id];
  }

  *[Symbol.iterator]() {
    for (const id in this.map) {
      yield this.map[id];
    }
  }
}

class ModItems implements I.Items {
  private readonly map: {[id: string]: I.Item} = {};

  constructor(modId: I.ModId) {
    const raw = MOD_ITEMS[modId] || [];
    const modMegas = MOD_MEGA_STONES[modId] || {};
    for (const name of raw) {
      const id = toID(name);
      const megaStone = (modMegas[name] || MEGA_STONES[name]) as
        Readonly<{[megaEvolves: I.SpeciesName]: I.SpeciesName}> | undefined;
      const berry = BERRIES[name];
      this.map[id] = {
        kind: 'Item',
        id,
        name: name as I.ItemName,
        megaStone,
        ...(berry ? {isBerry: true, naturalGift: {basePower: berry.p, type: berry.t}} : {}),
      };
    }
  }

  get(id: I.ID) {
    return this.map[id];
  }

  *[Symbol.iterator]() {
    for (const id in this.map) {
      yield this.map[id];
    }
  }
}

class ModGeneration implements I.Generation {
  readonly num: I.GenerationNum = 9;
  readonly modId: I.ModId;
  readonly abilityComponents = MOD_ABILITY_COMPONENTS;

  abilities: I.Abilities;
  items: I.Items;
  moves: I.Moves;
  species: I.Species;
  types: Types;
  natures: Natures;

  constructor(modId: I.ModId) {
    this.modId = modId;
    this.abilities = new ModAbilities(modId);
    this.items = new ModItems(modId);
    this.moves = new ModMoves(modId);
    this.species = new ModSpecies(modId);
    this.types = new Types(9);
    this.natures = new Natures();
  }
}
