#!/usr/bin/env python3
"""The sounds of the things in assets/ (audio/st_*.mp3 street, audio/hm_*.mp3 house): cut, layered and levelled from RECORDED CC0 files. Nothing is synthesised.
  python3 tools/sfx_assets.py PACKS      a third word = only the names that begin with it; PACKS = a folder with the unpacked OpenGameArt packs, named as in SRC below (addresses in audio/CREDITS.txt)
A recipe is a list of takes: (file, start in the result, volume, speed, from, to). hp / lp = filters, db = loudness of the loudest 50 ms, loop = seconds: made seamless, its own first .2 s follows its end."""
import glob, os, subprocess, sys
import numpy as np
R = 32000; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'); P = sys.argv[1]
SRC = {'mw': 'x_100-CC0-wood-metal-SFX', 'sf': 'x_100-CC0-SFX_0', 'v2': 'x_sfx_100_v2', 'lo': 'x_sfx_loops', 'by': 'x_bicycle_sounds', 'sw': 'x_SnowWalk/SnowWalk', 'mo': 'x_MoreSounds', 'me': '.', 'ice': 'x_IceShatters_0/IceShatters', 'here': os.path.abspath(OUT), 'bf': 'x_sfx_breaking_and_falling', 'c1': 'x_80-CC0-creature-SFX_0', 'c2': 'x_80-CC0-creature-sfx-2', 'sk': 'x_corsica_s-snow_shoes', 'sg': 'x_corsica_s-walking_in_snow', 'bk': 'x_book_flips_-_starninjas', 'ca': 'x_car_sound_effects_pack'}
ONLY = sys.argv[2] if len(sys.argv) > 2 else ''
have = {}
def take(f):
    if f not in have:
        k, n = f.split(':', 1); w = os.path.join(P, SRC[k], n); w = w if os.path.exists(w) else glob.glob(os.path.join(P, SRC[k], '**', n), recursive=True)[0]; d = subprocess.run(['ffmpeg', '-v', 'error', '-i', w, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; x = np.frombuffer(d, np.float32).copy()
        a = np.flatnonzero(np.abs(x) > np.abs(x).max() * .02); have[f] = x[max(0, a[0] - 60):a[-1] + 1]
    return have[f]
def filt(x, hp, lp):
    F = np.fft.rfft(x, len(x) + R // 4); f = np.fft.rfftfreq(len(x) + R // 4, 1 / R); g = np.ones_like(f)
    if hp: g *= 1 / np.sqrt(1 + (hp / np.maximum(f, 1)) ** 6)
    if lp: g *= 1 / np.sqrt(1 + (f / lp) ** 6)
    return np.fft.irfft(F * g)[:len(x)]
def make(name, takes, hp=60, lp=0, db=-14, loop=0, tail=.03, length=0):
    if not name.startswith(ONLY): return
    parts = []
    for t in takes:
        f, at, vol, sp, a, b = (list(t) + [0, 1, 1, 0, 9][len(t) - 1:])[:6]; x = take(f)[int(a * R):int(b * R)]
        n = int(len(x) / sp); x = np.interp(np.arange(n) * sp, np.arange(len(x)), x); x = x / max(1e-6, np.abs(x).max()) * vol; q = min(len(x) // 2, int(.012 * R)); x[-q:] *= np.linspace(1, 0, q)
        if a: x[:q] *= np.linspace(0, 1, q)
        parts.append((int(at * R), x))
    if loop:
        n = int(loop * R); y = np.zeros(n)
        for at, x in parts:
            for i in range(0, len(x), n): s = x[i:i + n]; np.add.at(y, (np.arange(len(s)) + at + i) % n, s)
    else: y = np.zeros(max(a + len(x) for a, x in parts)); [y.__setitem__(slice(a, a + len(x)), y[a:a + len(x)] + x) for a, x in parts]
    y = filt(np.concatenate([y, y, y]), hp, lp)[len(y):2 * len(y)] if loop else filt(y, hp, lp)
    if length: y = y[:int(length * R)]
    k = int(.05 * R); e = np.sqrt(np.convolve(y * y, np.ones(k) / k, 'same').max()); y *= 10 ** (db / 20) / e; pk = np.abs(y).max()
    if pk > .9: y = np.tanh(y / pk * 1.4) / np.tanh(1.4) * .9
    if loop: y = np.concatenate([y, y[:int(.2 * R)]])
    else: q = min(len(y), int(tail * R)); y[-q:] *= np.linspace(1, 0, q)
    f = os.path.join(OUT, name + '.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '5', f], input=y.astype(np.float32).tobytes(), check=True); print(f'{name:18s} {len(y) / R:5.2f} s {os.path.getsize(f):6d} bytes')
# ---- street
make('st_lid_up', [('mw:metal_open_01.ogg', 0, .6), ('mw:metal_sheet_06.ogg', .12, .7, .8)], db=-18)
make('st_lid_1', [('mw:metal_slam_01.ogg', 0, 1, .9), ('mw:metal_sheet_01.ogg', .02, .5, .8)], db=-13); make('st_lid_2', [('mw:metal_slam_01.ogg', 0, 1, .82), ('mw:metal_sheet_04.ogg', .03, .5, .75)], db=-13)
for i, (a, s) in enumerate([('mw:metal_hit_01.ogg', .9), ('mw:metal_hit_05.ogg', .85), ('v2:sfx100v2_metal_06.ogg', .8)], 1): make(f'st_tin_{i}', [(a, 0, 1, s)], db=-17)
for i, (a, s) in enumerate([('mw:metal_hit_03.ogg', .75), ('v2:sfx100v2_metal_hit_01.ogg', .9)], 1): make(f'st_post_{i}', [(a, 0, 1, s)], db=-15)
for i, (a, s) in enumerate([('mw:metal_sheet_03.ogg', .9), ('mw:metal_sheet_02.ogg', .85), ('mw:metal_sheet_06.ogg', .9)], 1): make(f'st_sheet_{i}', [(a, 0, 1, s)], db=-15)
for i, (a, b) in enumerate([('mw:metal_sheet_05.ogg', 'mw:keys_02.ogg'), ('mw:metal_sheet_02.ogg', 'mw:keys_03.ogg'), ('mw:metal_hit_05.ogg', 'mw:keys_07.ogg')], 1): make(f'st_cart_hit_{i}', [(a, 0, 1), (b, .02, .55), ('v2:sfx100v2_metal_04.ogg', .05, .3)], db=-13)
make('st_cart_loop', [('lo:rolling.ogg', 0, .8, 1.15), ('lo:rolling.ogg', .92, .8, 1.15), ('lo:rolling.ogg', 1.84, .8, 1.15), ('by:bicycle_spokes-1.wav', .1, .18, 1.3), ('by:bicycle_spokes-1.wav', 1.3, .18, 1.2)] + [(f'mw:keys_0{k}.ogg', t, v, s) for k, t, v, s in [(3, .15, .22, 1), (2, .62, .28, 1.1), (3, .98, .2, .9), (2, 1.42, .25, .95), (7, 1.9, .2, .8), (3, 2.3, .26, 1.05)]] + [('v2:sfx100v2_metal_02.ogg', .4, .16), ('v2:sfx100v2_metal_03.ogg', 1.2, .16), ('v2:sfx100v2_metal_02.ogg', 2.05, .14)], loop=2.76, hp=90, db=-19)
make('st_squeal_1', [('mw:wood_squeak_01.ogg', 0, .5, 1.5), ('mw:metal_open_01.ogg', .05, .7, 1.1)], hp=300, db=-19); make('st_squeal_2', [('sf:door_open.ogg', 0, 1, .9)], hp=300, db=-19)
make('st_cork', [('here:rs_pop.mp3', 0, 1, .8), ('sf:plop_01.ogg', .01, .8)], db=-14)
make('st_water_loop', [('lo:water_flowing.ogg', 0, 1), ('lo:water_flowing.ogg', 1.83, 1), ('v2:sfx100v2_loop_water_01.ogg', 0, .5, 1, 0, 3.66)], loop=3.66, hp=120, db=-20)
make('st_splash_1', [('sf:splash_01.ogg', 0, 1)], db=-16); make('st_splash_2', [('sf:splash_02.ogg', 0, 1)], db=-16)
snow = ['here:br_snowwet_1.mp3', 'sw:SnowWalk.ogg', 'here:br_snowwet_3.mp3', 'sw:SnowWalk2.ogg', 'here:br_snowwet_2.mp3', 'here:br_snowwet_4.mp3']
make('st_snow_slide', [(snow[i % 6], .06 * i, .16 + .84 * (i / 17) ** 1.6, .5 + .02 * (i % 5)) for i in range(18)], hp=180, lp=6500, db=-17, tail=.35)
make('st_snow_crack', [('ice:LedasLuzta2.ogg', 0, .8, .7), ('mw:wood_cracking_03.ogg', .03, .6, .7)], db=-19)
make('st_snow_down', [('here:impact_thud_a_1.mp3', 0, 1, .75), ('here:br_snowwet_2.mp3', 0, .8, .55), ('sw:SnowWalk.ogg', .08, .55, .6), ('here:br_snowwet_4.mp3', .15, .4, .6)], db=-13, tail=.2) if os.path.exists(os.path.join(OUT, 'impact_thud_a_1.mp3')) else make('st_snow_down', [('sf:slam_04.ogg', 0, 1, .6), ('here:br_snowwet_2.mp3', 0, .8, .55), ('sw:SnowWalk.ogg', .08, .55, .6), ('here:br_snowwet_4.mp3', .15, .4, .6)], lp=5000, db=-13, tail=.2)
make('st_snow_plop', [('here:br_snowwet_4.mp3', 0, 1, .7), ('here:br_snow_1.mp3', 0, .6, .7)], db=-16)
for i, (a, s) in enumerate([('mo:Plastic/Plastic_01.wav', .9), ('mo:Plastic/Plastic_03.wav', .9), ('mo:Plastic/Plastic_07.wav', .8)], 1): make(f'st_bag_{i}', [(a, 0, 1, s)], hp=150, db=-20)
make('st_coin_1', [('mo:Money/Money_07.wav', 0, 1), ('mw:metal_hit_02.ogg', .16, .35)], db=-19); make('st_coin_2', [('mo:Money/Money_08.wav', 0, 1), ('mw:metal_hit_04.ogg', .18, .35)], db=-19)
make('st_ratchet', [(f, .11 * i, .8 + .2 * (i % 2), s) for i, (f, s) in enumerate([('mw:metal_hit_04.ogg', 1.5), ('mw:metal_hit_02.ogg', 1.6), ('mw:metal_hit_04.ogg', 1.45), ('mw:metal_hit_02.ogg', 1.55), ('mw:metal_hit_04.ogg', 1.6)])], hp=700, db=-20, length=.62)
make('st_alarm', [('by:rotating_bicycle_bell-1.wav', 1.2 * i, 1 - .12 * i, 1 - .03 * i) for i in range(3)], hp=400, db=-18, tail=.4)
make('st_bell', [('sf:bell_02.ogg', 0, 1)], db=-19); make('st_bikebell', [('by:rotating_bicycle_bell-1.wav', 0, 1)], db=-19)
for i in (1, 2): make(f'st_spring_{i}', [(f'mw:metal_spring_0{i}.ogg', 0, 1, .85)], db=-19)
make('st_wood_1', [('mw:wood_misc_01.ogg', 0, 1)], db=-16); make('st_wood_2', [('mw:wood_hit_04.ogg', 0, 1, .8)], db=-16); make('st_creak', [('mw:wood_squeak_02.ogg', 0, 1, .7)], db=-20)
make('st_chain', [('mw:keys_02.ogg', 0, 1, .8), ('mw:keys_07.ogg', .25, .7, .75)], db=-18); make('st_ice', [('ice:LedasLuzta5.ogg', 0, 1)], db=-18)
make('st_twigs', [('mw:wood_cracking_01.ogg', 0, .7), ('mw:wood_cracking_04.ogg', .12, .6), ('mo:Paper & Stationery/Stationery_07.wav', 0, .7, .8)], db=-20); make('st_china', [('sf:glass_02.ogg', 0, 1, .9)], db=-20)
make('st_iron', [('v2:sfx100v2_stones_03.ogg', 0, .7, .7), ('mw:metal_slam_01.ogg', .1, .8, .7), ('mw:metal_sheet_03.ogg', .1, .3, .6)], db=-15); make('st_paper', [('mo:Paper & Stationery/Stationery_05.wav', 0, 1)], db=-21)
# ---- house (home lane)
make('hm_switch', [('sf:switch_01.ogg', 0, 1)], db=-17); make('hm_fridge_open', [('sf:microwave_door_open.ogg', 0, 1, .8)], db=-17); make('hm_fridge_shut', [('sf:door_close_01.ogg', 0, 1, .85), ('mo:Kitchen/Kitchen_03.wav', .05, .4)], db=-15)
make('hm_fridge_loop', [('lo:machine_11.ogg', 0, 1, 1, 0, 5.6)], loop=5.6, lp=900, db=-26)
make('hm_gulp_1', [('mo:Drink/Drink_03.wav', 0, 1)], hp=90, db=-17); make('hm_gulp_2', [('mo:Drink/Drink_04.wav', 0, 1)], hp=90, db=-17)
make('hm_creak_1', [('mw:wood_squeak_01.ogg', 0, 1, .55)], db=-21); make('hm_creak_2', [('mw:wood_squeak_02.ogg', 0, 1, .5)], db=-21)
make('hm_bauble', [('sf:glass_01.ogg', 0, .7, 1.1), ('sf:glass_05.ogg', .02, 1, 1.1)], hp=300, db=-17)
# ---- monsters
def some(name, takes, **k):
    for i, t in enumerate(takes, 1): make(f'{name}_{i}', t, **k)
hit = 'bf:bfh1_hit_%02d.ogg'; ring = 'bf:bfh1_metal_hit_%02d.ogg'; fall = 'bf:bfh1_falling_%02d.ogg'; rock = 'bf:bfh1_rock_%s.ogg'; glass = 'bf:bfh1_glass_%s.ogg'; wood = 'bf:bfh1_wood_%s.ogg'
# paper, cardboard, little glass, brass toes
some('ms_rustle', [[('bk:book_flip.4.ogg', 0)], [('bk:book_flip.6.ogg', 0)], [('sf:paper_02.ogg', 0)]], hp=150, db=-20); some('ms_box', [[(hit % 7, 0, 1, 1.3), ('bk:book_flip.8.ogg', 0, .4)], [('sf:wooden_01.ogg', 0, 1, 1.1), ('bk:book_flip.4.ogg', 0, .4)]], db=-15)
some('ms_toe', [[(ring % 1, 0, 1, 1.2)], [('mw:metal_hit_04.ogg', 0, 1, 1.9)], [('mw:metal_hit_02.ogg', 0, 1, 2)]], hp=900, db=-24, length=.12); some('ms_clink', [[(glass % 'hit_01', 0)], [(glass % 'hit_02', 0)], [('sf:glass_05.ogg', 0, 1, 1.3)]], hp=500, db=-22)
make('ms_gasp', [('c2:breath_02.ogg', 0, 1, 1.25)], hp=200, db=-17); make('ms_boxsnap', [('sf:wooden_02.ogg', 0, 1, .9), (hit % 7, 0, .9, 1.1), ('c1:eat_04.ogg', .01, .6), (ring % 3, .01, .3)], db=-11); make('ms_tear', [('bk:book_flip.2.ogg', 0, 1, 1.2), ('bk:book_flip.9.ogg', .15, .8, 1.1), (fall % 3, .1, .5)], hp=120, db=-14)
# earthenware
some('ms_pot', [[('sf:pot_01.ogg', 0, .7, .9), (rock % 'hit_01', 0, 1, .7)], [('sf:pot_02.ogg', 0, .7, .9), (rock % 'falling_04', 0, .8, .7)]], db=-17); some('ms_patter', [[(rock % 'hit_01', 0, 1, 1.1)], [(rock % 'falling_04', 0, 1, 1.2)], [('here:deb_tok_2.mp3', 0, 1, 1.3)]], hp=200, db=-22, length=.12)
make('ms_spade', [('mw:metal_sheet_02.ogg', .12, .6, 1.1), ('v2:sfx100v2_stones_02.ogg', 0, 1, .9)], db=-17); make('ms_spadehit', [(ring % 2, 0, .9, 1.1), ('v2:sfx100v2_stones_03.ogg', 0, 1), (rock % 'breaking_03', .01, .6)], db=-11); some('ms_potcrack', [[(rock % 'breaking_03', 0), ('sf:pot_01.ogg', 0, .4, .8)], [(rock % 'breaking_02', 0, 1, 1.15)]], db=-14)
make('ms_potbreak', [(rock % 'breaking_01', 0, .8, .8), (rock % 'breaking_02', 0, 1, .85), (glass % 'breaking_01', .02, .4, .7), ('sf:dishes_02.ogg', .25, .3, .8)], db=-10); some('ms_shard', [[(rock % 'falling_04', 0, 1, 1.1)], [(rock % 'falling_07', 0)], [(rock % 'falling_06', 0)]], hp=200, db=-20)
# wool, nuts, candy
some('ms_sock', [[('c2:slime_02.ogg', 0, .5, .8), ('here:br_snowwet_2.mp3', 0, 1, .8)], [('c2:slime_08.ogg', 0, .4, .8), ('here:br_snowwet_3.mp3', 0, 1, .8)]], lp=3500, db=-19); some('ms_drag', [[('sk:Corsica_S-Snow_Shoes-08.flac', 0, 1, .9)], [('sk:Corsica_S-Snow_Shoes-40.flac', 0, 1, .9)]], hp=200, db=-23); some('ms_nuts', [[(fall % 6, 0, .7, .8), (rock % 'falling_08', 0, .8)], [(rock % 'falling_09', 0, 1, .9)]], db=-20)
make('ms_stretch', [('mw:wood_squeak_01.ogg', 0, 1, .8)], hp=200, db=-21); make('ms_crunch', [('c1:eat_04.ogg', 0, 1, .85), ('here:ck_crunch_2.mp3', 0, .9, .8), (rock % 'breaking_03', 0, .4, 1.2)], db=-11); some('ms_cough', [[('c1:cough_01.ogg', 0, 1, 1.15)], [('c1:cough_02.ogg', 0, 1, 1.1)]], db=-15); make('ms_sockburst', [(fall % 4, 0, .9), ('c2:slime_04.ogg', 0, .5, .8), ('bk:book_flip.7.ogg', 0, .6), (rock % 'falling_09', .2, .6)], db=-12)
# twigs, icicles, wire
make('ms_roll_loop', [('lo:rolling.ogg', 0, .7, .9), ('lo:rolling.ogg', 1.1, .7, .9), ('mw:wood_cracking_04.ogg', .3, .4, 1.1), ('mw:wood_cracking_01.ogg', 1.2, .4, 1.1), ('sf:paper_03.ogg', .8, .3), ('sf:paper_03.ogg', 1.9, .3)], loop=2.2, hp=120, db=-20)
some('ms_twigs', [[('mw:wood_cracking_01.ogg', 0), ('sf:paper_03.ogg', 0, .5)], [('mw:wood_cracking_04.ogg', 0), ('sf:paper_04.ogg', 0, .5)]], hp=200, db=-19); make('ms_trap', [('mw:metal_slam_01.ogg', 0, 1, 1.3), (ring % 6, 0, .8, 1.1), (wood % 'breaking_03', .01, .7), (glass % 'hit_02', .03, .3)], db=-10); some('ms_icicle', [[(glass % 'falling_01', 0, 1, 1.1)], [(glass % 'hit_01', 0, 1, 1.15)]], hp=600, db=-21)
make('ms_spin', [('mw:metal_hit_05.ogg', .0, .9), *[(ring % 6, .30 * (1 - .86 ** i) / .14, .75 * .93 ** i, 1.1 + .035 * i, 0, .16) for i in range(13)]], hp=250, db=-18); make('ms_wire', [('sf:spring_03.ogg', 0)], db=-18); make('ms_wreathburst', [(wood % 'breaking_04', 0), (wood % 'falling_01', .05, .8), (glass % 'falling_02', .1, .4), ('sf:spring_05.ogg', .05, .4)], db=-12)
# the heavy one: rope, ice, brass, a block, boots
make('ms_rope', [('mw:wood_squeak_02.ogg', 0, 1, .45), ('mw:wood_squeak_01.ogg', .5, .7, .4)], db=-18); make('ms_snap', [(wood % 'breaking_01', 0, 1, .7), ('sf:spring_01.ogg', 0, .4, .7)], db=-13); some('ms_ice', [[('ice:LedasLuzta2.ogg', 0, .8, .6), ('here:br_snow_1.mp3', 0, 1, .55)], [('ice:LedasLuzta5.ogg', 0, .8, .6), ('here:br_snowwet_4.mp3', 0, 1, .55)]], db=-13)
make('ms_spring', [('sf:spring_07.ogg', 0, 1, .6), ('sf:spring_02.ogg', .1, .6, .6)], db=-14); some('ms_boot', [[(wood % 'hit_02', 0, 1, .6), ('sk:Corsica_S-Snow_Shoes-17.flac', .02, .7, .6)], [('c2:stomp_01.ogg', 0, 1, .8), ('sk:Corsica_S-Snow_Shoes-23.flac', .02, .7, .6)]], hp=40, db=-12); make('ms_block', [(hit % 2, 0, 1, .8), (rock % 'breaking_02', 0, .9, .7), (rock % 'falling_01', .1, .6, .8)], hp=35, db=-8)
make('ms_growl', [('c1:troll_01.ogg', 0, 1, .6), ('mw:wood_squeak_02.ogg', 0, .3, .5)], hp=50, db=-13); make('ms_collapse', [('here:st_snow_down.mp3', 0, 1, .8), (fall % 1, .1, .7, .7), (rock % 'falling_01', .2, .7, .7), ('mw:metal_slam_01.ogg', .35, .4, .7), ('sf:spring_05.ogg', .5, .3, .7)], hp=40, db=-9)
# wood on wood; needles and baubles; glass and cable; nylon
some('ms_clack', [[('sf:wooden_01.ogg', 0, 1, 1.2)], [('sf:wooden_03.ogg', 0, 1, 1.1)]], db=-16, length=.25); some('ms_woodstep', [[(wood % 'hit_01', 0)], [(wood % 'hit_03', 0, 1, .9)]], db=-15); make('ms_jaw', [('sf:slam_02.ogg', 0, .8, 1.1), ('sf:wooden_02.ogg', 0, 1), ('here:ck_crunch_1.mp3', .02, .6, .7)], db=-10); make('ms_woodbreak', [(wood % 'breaking_03', 0), (wood % 'falling_01', .05, .9, .9), (wood % 'falling_02', .35, .7)], db=-11)
some('ms_bauble', [[(glass % 'hit_02', 0, 1, 1.2), (glass % 'hit_01', .06, .6, 1.3)], [('sf:glass_01.ogg', 0, 1, 1.3)]], hp=500, db=-22); some('ms_root', [[('mw:wood_cracking_03.ogg', 0, .7, .7), ('here:br_snow_2.mp3', 0, 1, .7)], [('mw:wood_cracking_02.ogg', 0, .7, .7), ('here:br_snow_3.mp3', 0, 1, .7)]], db=-16); make('ms_breathin', [('c1:snore.ogg', 0, 1, .55)], db=-16); make('ms_gate', [('sf:slam_05.ogg', 0, 1, .8), (wood % 'breaking_03', 0, .7, .8)], db=-9)
some('ms_pop', [[(glass % 'breaking_02', 0, 1, 1.1)], [(glass % 'breaking_05', 0)]], hp=250, db=-15); make('ms_rattle', [('mw:keys_02.ogg', 0, 1, 1.3), ('mw:keys_03.ogg', .15, .8, 1.3)], hp=300, db=-19); make('ms_glassfall', [(glass % 'breaking_04', 0), (glass % 'falling_02', .1, .7), (glass % 'breaking_03', .2, .6)], hp=200, db=-13)
some('ms_nylon', [[('mo:Plastic/Plastic_01.wav', 0, 1, .7)], [('mo:Plastic/Plastic_03.wav', 0, 1, .7)]], db=-20); make('ms_fan_loop', [('lo:machine_11.ogg', 0, 1, 1.5, 0, 5.6)], loop=3.7, hp=100, lp=3000, db=-23); make('ms_raspberry', [('c1:burp_02.ogg', 0, 1, .75), ('c1:burp_01.ogg', .6, .8, .6)], db=-13); make('ms_belly', [(hit % 2, 0, 1, 1.4), ('mo:Plastic/Plastic_07.wav', 0, .5, .8)], db=-10)
# ---- Santa's boots: every step one real step; the letter; the plough
boots = ['sk:Corsica_S-Snow_Shoes-%02d.flac' % i for i in (8, 28, 36, 40, 10, 38)]; road = ['sg:Corsica_S-Walking_on_snow_covered_gravel_and_ice_%02d.flac' % i for i in (3, 7, 17, 20)]
some('sa_snow', [[(f, 0, 1, .92), ('here:br_snowwet_%d.mp3' % (i % 4 + 1), 0, .35, .8)] for i, f in enumerate(boots)], hp=70, db=-18); some('sa_road', [[(('v2:sfx100v2_footstep_01.ogg', 'v2:sfx100v2_footstep_02.ogg')[i % 2], 0, 1, .82 + .05 * i), (f, 0, .3)] for i, f in enumerate(road)], hp=50, db=-19)
make('sa_land', [(wood % 'hit_02', 0, .8, .8), ('here:br_snowwet_2.mp3', 0, 1, .7), (boots[1], .02, .5, .8)], hp=45, db=-13); make('sa_slide_loop', [(boots[i % 6], .13 * i, .8, .8 + .03 * (i % 4)) for i in range(16)], loop=2.08, hp=200, lp=6000, db=-19)
make('sa_letter_take', [('sf:paper_01.ogg', 0)], hp=150, db=-20); make('sa_letter_turn', [('bk:book_flip.8.ogg', 0)], hp=150, db=-20); make('sa_letter_pocket', [('sf:paper_03.ogg', 0, .7, .9), ('mo:Plastic/Plastic_03.wav', .1, .2, .6)], hp=100, db=-21)
make('pl_engine_loop', [('ca:Car_Engine_Loop.ogg', 0, 1, .62), ('lo:machine_11.ogg', 0, .25, .7, 0, 3.3)], loop=4.5, hp=35, lp=2600, db=-17); make('pl_relay', [('sf:switch_02.ogg', 0, 1, .9)], hp=200, db=-22)
# ---- things to find, the diner, the cars. me:sl_bells.wav = audio/sl_bells_loop.jxa unpacked (unpack in assets/cars/fly/sound.js)
make('fi_slosh', [('here:st_water_loop.mp3', 0, 1, .7, .4, .75), ('here:st_water_loop.mp3', .42, .8, .8, 1.6, 1.9), ('here:st_water_loop.mp3', .8, .5, .75, 2.2, 2.5)], hp=150, lp=2200, db=-20, tail=.2)
make('fi_clockwork', [(('mw:metal_hit_04.ogg', 'mw:metal_hit_02.ogg')[i % 2], .075 * i + .0006 * i * i, .7 + .3 * (i % 3 == 0), 2.1, 0, .06) for i in range(28)], hp=900, db=-23)
some('fi_keys', [[('mw:keys_02.ogg', 0)], [('mw:keys_05.ogg', 0)]], hp=300, db=-19); make('fi_bells', [('me:sl_bells.wav', 0, 1, 1.35, .1, 1.1)], hp=500, db=-22, tail=.3); some('fi_cloth', [[('bk:book_flip.5.ogg', 0, 1, .7)], [('bk:book_flip.6.ogg', 0, 1, .7)]], hp=80, lp=1500, db=-21)
make('fi_cassette', [('sf:switch_02.ogg', 0), ('mw:keys_07.ogg', .03, .2, 1.4), ('sf:switch_01.ogg', .16, .6)], hp=300, db=-20); make('fi_unroll', [('bk:book_flip.9.ogg', 0, 1, .8), ('bk:book_flip.2.ogg', .6, .9, .8)], hp=150, db=-19)
make('di_doorbell', [('sf:bell_03.ogg', 0, 1), ('sf:bell_01.ogg', .13, .6)], hp=300, db=-19); make('di_bearing', [('mw:wood_squeak_01.ogg', a, v, s, 0, .3) for a, v, s in [(0, 1, 1.7), (.3, .8, 1.6), (.66, .6, 1.5), (1.1, .45, 1.35), (1.65, .3, 1.2)]], hp=500, db=-22); make('di_slide', [('lo:rolling.ogg', 0, .4, 1.5), ('sf:glass_05.ogg', 0, .15, .8), ('sf:glass_05.ogg', .62, 1, .9)], hp=250, db=-20)
make('di_pump_loop', [('lo:pump_01.ogg', 0, 1, 1, 0, 2), ('lo:machine_11.ogg', 0, .6, .8, 0, 1.6)], loop=2, hp=60, lp=2500, db=-20); make('di_gumball', [('mw:wood_hit_04.ogg', .13 * i, .5 + .5 * (i % 2), 2.4 + .1 * (i % 3), 0, .05) for i in range(6)] + [('here:deb_tok_2.mp3', .9 + d, v, 1.8) for d, v in ((0, 1), (.28, .6), (.46, .4), (.57, .25))], hp=400, db=-21)
make('di_signfall', [('mw:wood_squeak_02.ogg', 0, .6, .4), ('mw:metal_slam_01.ogg', 1.25, 1, .6), ('mw:metal_sheet_01.ogg', 1.3, .9, .6), (glass % 'breaking_04', 1.32, .5), ('here:st_snow_down.mp3', 1.3, .6), ('mw:keys_07.ogg', 1.9, .3, .7)], hp=40, db=-10); make('di_burst', [('here:hm_static_loop.mp3', 0, .6, 1, .1, .5), ('sf:switch_01.ogg', 0, 1), ('here:hm_static_loop.mp3', .55, .8, 1.3, 1, 1.35), ('sf:switch_02.ogg', .85, .8)], hp=400, lp=4000, db=-19)
make('di_wash', [('sf:switch_02.ogg', 0, .4), ('mw:wood_squeak_01.ogg', .5, .4, .7), ('mw:wood_squeak_02.ogg', .9, .6, .8), ('ice:LedasLuzta2.ogg', 1.15, 1, .7), ('ice:LedasLuzta5.ogg', 1.4, .7, .8)] + [('bk:book_flip.7.ogg', 1.6 + .42 * i, .35, .7) for i in range(6)] + [('here:br_snowwet_3.mp3', 1.9 + .85 * i, .5, .7) for i in range(3)] + [('mw:wood_squeak_01.ogg', 4.1, .7, .55)], hp=70, db=-15)
make('ca_open', [('ca:Car_Door_Open.ogg', 0)], hp=50, db=-15); make('ca_shut', [('ca:Car_Door_Close.ogg', 0)], hp=40, db=-12); make('ca_hood', [('ca:Car_Hood_Open.ogg', 0), ('mw:metal_open_01.ogg', .15, .3, .7)], hp=50, db=-16); make('ca_hood_shut', [('ca:Car_Hood_Close.ogg', 0)], hp=40, db=-13); make('ca_trunk', [('ca:Car_Trunk_Open.ogg', 0)], hp=50, db=-15)
make('ca_rail', [('lo:rolling.ogg', 0, .7, .8), ('mw:metal_sheet_06.ogg', .05, .3, .7), ('mw:metal_slam_01.ogg', .74, 1, .8)], hp=60, db=-13); make('ca_shutter', [('mw:metal_sheet_0%d.ogg' % (1 + i % 3), .06 * i, .5 + .05 * i, 1.2 + .04 * i, 0, .12) for i in range(9)] + [('mw:metal_slam_01.ogg', .56, 1, 1.1)], hp=120, db=-14)
make('ca_letters', [('bk:book_flip.%d.ogg' % (1 + i % 9), .14 * i, .4 + .6 * min(1, i / 4) * (1 - i / 16), .9 + .04 * (i % 5)) for i in range(13)] + [('here:br_snowwet_2.mp3', .5, .4, .6)], hp=90, db=-14, tail=.3); make('ca_salt', [('bf:bfh1_rock_falling_0%d.ogg' % (5, 6, 9)[i % 3], .13 * i, .6, 1.3) for i in range(12)], hp=600, db=-21, tail=.3); make('ca_blade', [('mw:keys_07.ogg', 0, .6, .7), ('mw:keys_02.ogg', .35, .6, .6), ('mw:metal_slam_01.ogg', .9, 1, .6)], hp=45, db=-14); make('ca_hiss', [('me:x_steam_hisses/steam hisses - Marker #1.wav', 0)], hp=300, db=-22, length=1, tail=.3)
# ---- the quiet bed under the whole street. fs: = freesound.org, one folder x_fs, <number>.mp3
SRC['fs'] = 'x_fs'
def bed(name, f, a, n, hp, lp, db, x=1.5):
    if not name.startswith(ONLY): return
    q = int(x * R); y = filt(take(f)[int(a * R):int((a + n) * R) + q], hp, lp); u = np.linspace(0, np.pi / 2, q); y[:q] = y[:q] * np.sin(u) + y[-q:] * np.cos(u); y = y[:-q]
    y *= 10 ** (db / 20) / np.sqrt((y * y).mean()); y = np.concatenate([y, y[:int(.2 * R)]]); pk = np.abs(y).max(); y = y * min(1, .9 / pk); o = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '7', o], input=y.astype(np.float32).tobytes(), check=True); print(f'{name:18s} {len(y) / R:5.2f} s {os.path.getsize(o):6d} bytes, peak {pk:.2f}')
bed('bd_wind_loop', 'here:loop_wind.mp3', 2, 22, 90, 1500, -24, 3); bed('bd_hum_loop', 'fs:641208.mp3', 20, 8, 80, 1600, -24, 1); bed('bd_tube_loop', 'fs:638895.mp3', 5, 7, 90, 5000, -26, 1); bed('bd_factory_loop', 'fs:478650.mp3', 28, 18, 50, 900, -23, 3)
make('bd_dog_1', [('fs:849570.mp3', 0, 1, 1, .7, 2.6)], hp=250, lp=2200, db=-20, tail=.4); make('bd_dog_2', [('fs:849570.mp3', 0, 1, 1, 3.2, 5.9)], hp=250, lp=2200, db=-20, tail=.5)
