/* eslint-env jest */

import {
  calculate,
  Field,
  Generations,
  MOD_ABILITY_COMPONENTS,
  MOD_IDS,
  MOD_SPECIES,
  Move,
  Pokemon,
  Side,
  toID,
  type ModId,
} from '../index';

describe('BaseballPL Mods (Showdex Calc)', () => {
  test('all 7 mods load with expected species counts and zero NaN stats', () => {
    const expectedCounts: Record<ModId, number> = {
      toho: 138,
      deltamon: 173,
      gen9fevgc: 189,
      perfectd2: 38,
      publicdomain: 57,
      sixbysix: 36,
      gen9crossoverchaosc: 50,
    };
    for (const modId of MOD_IDS) {
      const gen = Generations.getMod!(modId);
      expect(gen.modId).toBe(modId);
      const speciesNames = Object.keys(MOD_SPECIES[modId]);
      expect(speciesNames).toHaveLength(expectedCounts[modId]);
      for (const name of speciesNames) {
        const p = new Pokemon(gen, name);
        expect(Number.isNaN(p.rawStats.hp)).toBe(false);
        expect(Number.isNaN(p.rawStats.atk)).toBe(false);
        expect(Number.isNaN(p.rawStats.def)).toBe(false);
        expect(Number.isNaN(p.rawStats.spa)).toBe(false);
        expect(Number.isNaN(p.rawStats.spd)).toBe(false);
        expect(Number.isNaN(p.rawStats.spe)).toBe(false);
        expect(p.maxHP()).toBeGreaterThan(0);
      }
    }
  });

  test('ShowdexCalcMods options work with mod generations', () => {
    const gen = Generations.getMod!('toho');
    const a = new Pokemon(gen, 'Marisa Kirisame', {ability: 'Hakkero'});
    const d = new Pokemon(gen, 'Reimu Hakurei');
    const m = new Move(gen, 'Flamethrower');
    const baseMax = calculate(gen, a, d, m).range()[1];
    const srTarget = new Pokemon(gen, 'Reimu Hakurei', {curHP: baseMax + 10});
    const srField = new Field({defenderSide: new Side({isSR: true})});
    const withHazards = calculate(gen, a, srTarget, m, srField);
    const noHazards = calculate(gen, a, srTarget, m, srField, {excludeHazardsDamage: true});
    expect(withHazards.kochance().n).toBe(1);
    expect(noHazards.kochance().n).toBeGreaterThan(1);
  });

  test('Touhoumons: Hakkero, Jeweled Pagoda, Silver Dagger, Summer Backdoor, Cactus Drive', () => {
    const gen = Generations.getMod!('toho');
    const marisaHakkero = new Pokemon(gen, 'Marisa Kirisame', {ability: 'Hakkero'});
    const marisaMagician = new Pokemon(gen, 'Marisa Kirisame', {ability: 'Magician'});
    const reimu = new Pokemon(gen, 'Reimu Hakurei', {ability: 'Justified'});
    const rainField = new Field({weather: 'Rain'});
    const flamethrower = new Move(gen, 'Flamethrower');
    const rHakkero = calculate(gen, marisaHakkero, reimu, flamethrower, rainField);
    const rMagician = calculate(gen, marisaMagician, reimu, flamethrower, rainField);
    expect(rHakkero.range()[1]).toBeCloseTo(rMagician.range()[1] * 2, -1);

    const nazrinPagoda = new Pokemon(gen, 'Nazrin', {item: 'Jeweled Pagoda'});
    const nazrinPlain = new Pokemon(gen, 'Nazrin');
    const moonblast = new Move(gen, 'Moonblast');
    expect(calculate(gen, nazrinPagoda, reimu, moonblast).range()[1]).toBeGreaterThan(
      calculate(gen, nazrinPlain, reimu, moonblast).range()[1] * 1.4
    );

    const sakuya = new Pokemon(gen, 'Sakuya Izayoi', {evs: {atk: 252, spe: 252}, nature: 'Jolly'});
    const slowTank = new Pokemon(gen, 'Reimu Hakurei', {evs: {spe: 0}, nature: 'Brave'});
    const fastTank = new Pokemon(gen, 'Marisa Kirisame', {evs: {spe: 252}, nature: 'Timid'});
    const sdResFast = calculate(gen, sakuya, slowTank, new Move(gen, 'Silver Dagger'));
    expect(sdResFast.rawDesc.moveBP).toBe(112);
    const sdResSlow = calculate(gen, sakuya, fastTank, new Move(gen, 'Silver Dagger'));
    expect(sdResSlow.rawDesc.moveBP).toBe(75);

    expect(Pokemon.getForme(gen, 'Cirno', 'Summer Backdoor')).toBe('Cirno-Tanned');

    const cactusField = new Field({terrain: 'Grassy'});
    const cactusYukari = new Pokemon(gen, 'Yukari Yakumo', {
      ability: 'Cactus Drive',
      boostedStat: 'auto',
      evs: {spa: 252},
    });
    const plainYukari = new Pokemon(gen, 'Yukari Yakumo', {
      ability: 'Pressure',
      evs: {spa: 252},
    });
    const withCactus = calculate(gen, cactusYukari, reimu, new Move(gen, 'Psychic'), cactusField);
    const noCactus = calculate(gen, plainYukari, reimu, new Move(gen, 'Psychic'), cactusField);
    expect(withCactus.range()[1]).toBeGreaterThan(noCactus.range()[1] * 1.25);
  });

  test('Deltamons: Normal Ability, Thorn Ring, Bramble Arrow, Maketh the Rules, Queenite', () => {
    const gen = Generations.getMod!('deltamon');
    expect(Pokemon.getForme(gen, 'Queen-Delta', 'Queenite')).toBe('Queen-Mega');

    const j1 = new Pokemon(gen, 'Jevil', {ability: 'Normal Ability', evs: {atk: 252}});
    const j2 = new Pokemon(gen, 'Jevil', {ability: 'Prankster', evs: {atk: 252}});
    const target = new Pokemon(gen, 'Queen-Delta');
    expect(calculate(gen, j1, target, new Move(gen, 'Body Slam')).range()[1]).toBeGreaterThan(
      calculate(gen, j2, target, new Move(gen, 'Body Slam')).range()[1] * 1.15
    );

    const noelleRing = new Pokemon(gen, 'Noelle', {item: 'Thorn Ring', evs: {spa: 252}});
    const noellePlain = new Pokemon(gen, 'Noelle', {evs: {spa: 252}});
    const iceBeam = new Move(gen, 'Ice Beam');
    expect(calculate(gen, noelleRing, target, iceBeam).range()[1]).toBeGreaterThan(
      calculate(gen, noellePlain, target, iceBeam).range()[1] * 1.4
    );

    const aerokota = new Pokemon(gen, 'Aerokota', {evs: {atk: 0}});
    const fastFoe = new Pokemon(gen, 'Jevil', {evs: {spe: 252}, nature: 'Jolly'});
    const slowFoe = new Pokemon(gen, 'Jevil', {evs: {spe: 0}, ivs: {spe: 0}, nature: 'Brave'});
    const bramble = new Move(gen, 'Bramble Arrow');
    expect(calculate(gen, aerokota, fastFoe, bramble).range()[1]).toBeGreaterThan(
      calculate(gen, aerokota, slowFoe, bramble).range()[1]
    );

    const rouxls = new Pokemon(gen, 'Rouxls Kaard', {ability: 'Maketh the Rules'});
    const groundFoe = new Pokemon(gen, 'Charles');
    const elecVsGround = calculate(gen, rouxls, groundFoe, new Move(gen, 'Thunderbolt'));
    expect(elecVsGround.range()[1]).toBeGreaterThan(0);
  });

  test('Fusion Evolution VGC Reg C: composites, Afatpability, Excavate, Lv50, Ivy Cudgel', () => {
    const gen = Generations.getMod!('gen9fevgc');
    const compName = Object.keys(MOD_ABILITY_COMPONENTS).find(
      k => MOD_ABILITY_COMPONENTS[k].includes('Water Absorb')
    )!;
    expect(compName).toBeTruthy();

    const absorber = new Pokemon(gen, 'Noctoed', {ability: compName, level: 50});
    expect(absorber.hasAbility('Water Absorb')).toBe(true);
    const neutral = new Pokemon(gen, 'Tyranaught', {level: 50});
    expect(calculate(gen, neutral, absorber, new Move(gen, 'Surf')).range()[1]).toBe(0);

    const stabAttacker = new Pokemon(gen, 'Tyranaught', {level: 50, evs: {atk: 252}});
    const afat = new Pokemon(gen, 'Torklod', {ability: 'Afatpability', level: 50});
    const plain = new Pokemon(gen, 'Torklod', {ability: 'Shell Armor', level: 50});
    const cc = new Move(gen, 'Close Combat');
    expect(calculate(gen, stabAttacker, afat, cc).range()[1]).toBeLessThan(
      calculate(gen, stabAttacker, plain, cc).range()[1] * 0.6
    );

    const excUser = new Pokemon(gen, 'Tyranaught', {
      ability: 'Excavate',
      level: 50,
      evs: {atk: 252},
    });
    const plainUser = new Pokemon(gen, 'Tyranaught', {
      ability: 'Sandproof',
      level: 50,
      evs: {atk: 252},
    });
    const torklod = new Pokemon(gen, 'Torklod', {level: 50});
    const bodySlam = new Move(gen, 'Body Slam');
    expect(calculate(gen, excUser, torklod, bodySlam).range()[1]).toBeGreaterThan(0);
    expect(calculate(gen, excUser, plain, new Move(gen, 'Return')).range()[1]).toBeGreaterThan(
      calculate(gen, plainUser, plain, new Move(gen, 'Return')).range()[1]
    );

    const ogerW = new Pokemon(gen, 'Ogereena-Wellspring', {item: 'Wellspring Mask', level: 50});
    const cudgelRes = calculate(gen, ogerW, neutral, new Move(gen, 'Ivy Cudgel'));
    expect(cudgelRes.move.type).toBe('Water');
    expect(cudgelRes.range()[1]).toBeGreaterThan(0);
  });

  test('Perfect Vision D2: Mountaineer Rock & Stealth Rock immunity, legal pool, banlist', () => {
    const gen = Generations.getMod!('perfectd2');
    const delibird = new Pokemon(gen, 'Delibird', {ability: 'Mountaineer'});
    const rockAtk = new Pokemon(gen, 'Geodude-Alola', {evs: {atk: 252}});
    const srField = new Field({defenderSide: new Side({isSR: true})});
    const rockRes = calculate(gen, rockAtk, delibird, new Move(gen, 'Stone Edge'), srField);
    expect(rockRes.range()[1]).toBe(0);

    const neutralAtk = new Pokemon(gen, 'Geodude-Alola', {evs: {atk: 252}});
    const tackleSr = calculate(gen, neutralAtk, delibird, new Move(gen, 'Tackle'), srField);
    expect(tackleSr.kochance().text).not.toContain('Stealth Rock');

    expect(gen.moves.get(toID('Bouncy Bubble'))).toBeDefined();
    expect(gen.items.get(toID('Eviolite'))).toBeUndefined();
    expect(gen.abilities.get(toID('Hustle'))).toBeUndefined();
  });

  test('Public Domain: Wonder Guard 1 HP, Crazy Smoke, Meteor Shower, 3-type, Snap Trap', () => {
    const gen = Generations.getMod!('publicdomain');
    const akyuu = new Pokemon(gen, 'Assist Akyuu', {ability: 'Wonder Guard'});
    expect(akyuu.maxHP()).toBe(1);

    const hamb = new Pokemon(gen, 'Hamburger-Mega', {ability: 'Crazy Smoke'});
    const hambPlain = new Pokemon(gen, 'Hamburger-Mega', {ability: 'Pressure'});
    const atk = new Pokemon(gen, 'Minior Swarm', {evs: {spa: 252}});
    const rSmoke = calculate(gen, atk, hamb, new Move(gen, 'Draco Meteor'));
    const rPlain = calculate(gen, atk, hambPlain, new Move(gen, 'Draco Meteor'));
    expect(rSmoke.range()[1]).toBeLessThan(rPlain.range()[1] * 0.85);

    const meteorField = new Field({weather: 'Meteor Shower'});
    const wbRes = calculate(gen, atk, hambPlain, new Move(gen, 'Weather Ball'), meteorField);
    expect(wbRes.move.type).toBe('Dragon');
    expect(wbRes.rawDesc.moveBP).toBe(100);
    expect(calculate(gen, atk, hambPlain, new Move(gen, 'Swift'), meteorField).range()[1])
      .toBeCloseTo(
        calculate(gen, atk, hambPlain, new Move(gen, 'Swift')).range()[1] * 2,
        -1
      );

    const goodra = new Pokemon(gen, 'Goodra-Hisui-Real Life');
    expect(goodra.types).toEqual(['Dragon', 'Steel', 'Bug']);
    const iceBeam = calculate(gen, atk, goodra, new Move(gen, 'Ice Beam'));
    expect(iceBeam.rawDesc.attackerAbility).toBeUndefined();
    expect(iceBeam.range()[1]).toBeGreaterThan(0);

    const snapTrap = gen.moves.get(toID('Snap Trap'))!;
    expect(snapTrap.type).toBe('Steel');
    expect(snapTrap.basePower).toBe(90);
  });

  test('Six by Six: 36 forms and Punk Rock damage interaction', () => {
    const gen = Generations.getMod!('sixbysix');
    const bard = new Pokemon(gen, 'Kingdra-Bard', {ability: 'Punk Rock', evs: {spa: 252}});
    const plain = new Pokemon(gen, 'Nidoqueen-Classic', {ability: 'Regenerator'});
    const bardNoPR = new Pokemon(gen, 'Kingdra-Bard', {ability: 'Cute Charm', evs: {spa: 252}});
    const voice = new Move(gen, 'Alluring Voice');
    expect(calculate(gen, bard, plain, voice).range()[1]).toBeGreaterThan(
      calculate(gen, bardNoPR, plain, voice).range()[1] * 1.25
    );
  });

  test('Crossover Chaos Ver C: Halbird, Coral Strike + SR, Young Lion', () => {
    const gen = Generations.getMod!('gen9crossoverchaosc');
    const physWall = new Pokemon(gen, 'Svarog', {evs: {hp: 252, def: 252}, nature: 'Impish'});
    const specWall = new Pokemon(gen, 'Svarog', {evs: {hp: 252, spd: 252}, nature: 'Calm'});
    const atk = new Pokemon(gen, 'Meta Knight', {evs: {spa: 252}});
    expect(calculate(gen, atk, specWall, new Move(gen, 'Halbird')).range()[1]).toBeGreaterThan(
      calculate(gen, atk, physWall, new Move(gen, 'Halbird')).range()[1]
    );

    const srField = new Field({defenderSide: new Side({isSR: true})});
    const coral = new Move(gen, 'Coral Strike');
    expect(calculate(gen, atk, specWall, coral, srField).range()[1]).toBeCloseTo(
      calculate(gen, atk, specWall, coral).range()[1] * 2,
      -1
    );

    const roy = new Pokemon(gen, 'Roy', {
      ability: 'Young Lion',
      evs: {atk: 252, spe: 252},
      nature: 'Jolly',
    });
    const slowTarget = new Pokemon(gen, 'Svarog', {ability: 'Pressure', evs: {spe: 0}});
    const ylRes = calculate(gen, roy, slowTarget, new Move(gen, 'Flare Blitz'));
    expect(Array.isArray(ylRes.damage)).toBe(true);
    const [hit1, hit2] = ylRes.damage as [number[], number[]];
    expect(hit2[15]).toBeLessThan(hit1[15] * 0.35);
    expect(hit2[15]).toBeGreaterThan(hit1[15] * 0.25);
  });
});
