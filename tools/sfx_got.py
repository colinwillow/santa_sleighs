# The sounds of collecting and of the buttons (audio/go_*): layered from recordings only, all in audio/ already (or in Cyanide's audio folder), all CC0, sources in audio/CREDITS.txt.
#   python3 tools/sfx_got.py <Cyanide's audio folder>
# Only recordings may go in: Cyanide's audio folder also holds synthesised ones (fc_cock, the sci-fi guns), so look a file up in CREDITS.txt first.
# One recipe per file: how long, then the layers [file, second it begins, volume, speed, how long of it, (from, to) in Hz]. Every layer is brought to the same peak first.
import os, subprocess, sys, numpy as np
CY = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'audio'); R = 32000
def rd(f, rate, sec, band):
    p = next(x for x in (f'{OUT}/{f}.mp3', f'{CY}/{f}.mp3') if os.path.exists(x)); lo, hi = band or (0, 0)
    fl = f'aresample=48000,asetrate={int(48000 * rate)},aresample={R}' + (f',highpass=f={lo}' if lo else '') + (f',lowpass=f={hi}' if hi else '')
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-af', fl, '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
    x = x[max(0, np.argmax(np.abs(x) > .05 * np.abs(x).max()) - 32):]
    if sec: x = x[:int(sec * R)]; n = min(len(x), int(.04 * R)); x[-n:] *= np.linspace(1, 0, n)
    return x / np.abs(x).max()
def mix(name, sec, layers, drive=1.2):
    y = np.zeros(int(sec * R), np.float32)
    for f, at, vol, *o in layers:
        rate, cut, band = (o + [1, None, None][len(o):]); x = rd(f, rate, cut, band); i = int(at * R); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * vol
    y = np.tanh(y * drive); n = int(.06 * R); y[-n:] *= np.linspace(1, 0, n); y *= .9 / np.abs(y).max()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '80k', f'{OUT}/{name}.mp3'], input=y.astype(np.float32).tobytes(), check=True); print(name, sec)
# it comes off the ground and flies to him: a small cork
mix('go_up_1', .20, [('st_cork', 0, 1, 1.45, .16), ('ms_clack_2', .005, .3, 1.5)])
mix('go_up_2', .20, [('st_cork', 0, 1, 1.6, .16), ('ms_clack_2', .01, .3, 1.35)])
# a cookie: one hard snap of a bite with weight under it, and one coin
for i, (b, r, c) in enumerate([('ck_crunch_3', 1.1, 'st_coin_1'), ('ck_crunch_2', 1.25, 'st_coin_2'), ('ck_crunch_3', .95, 'st_coin_1')]): mix(f'go_cookie_{i + 1}', .36, [(b, 0, 1, r, .24), ('sa_fist_1', 0, .55, 1.5, .1), ('ms_clack_1', .012, .55, 1.3), (c, .06, .32, .95 + i * .05)])
# milk: glass on glass, one gulp, the bottle set down
mix('go_milk_1', .55, [('ms_clink_1', 0, .8, .85), ('ms_clack_1', 0, .4, 1.1), ('hm_gulp_1', .11, 1.1, 1), ('ms_clink_3', .33, .5, .8), ('ms_box_2', .335, .5, 1.3, .2)])
mix('go_milk_2', .55, [('ms_clink_2', 0, .8, .85), ('ms_clack_1', 0, .4, 1), ('hm_gulp_1', .12, 1.1, .88), ('ms_clink_1', .36, .5, .8), ('ms_box_2', .365, .5, 1.2, .2)])
# the golden bottles: two of them drop into the belt, and it rings
mix('go_gold_1', .85, [('sa_thump', 0, .7, 1.3, .3), ('ms_clink_1', 0, .9, .8), ('ms_clack_1', .01, .6, .9), ('ms_clink_2', .1, .9, .9), ('ms_clack_1', .11, .5, 1.1), ('st_coin_1', .19, .5, .8), ('st_bell', .2, .7, .62), ('st_coin_2', .28, .3, .9)])
# a weapon: the weight of it lands in his fists, and it locks
mix('go_gun_1', .60, [('sa_thump', 0, .9, 1.15, .35), ('pad_latch_1', 0, .9, 1.25, .3), ('ms_clack_1', .015, .7, .75), ('mech_lever', .15, 1.0, 1.55, .35)], 1.5)
mix('go_gun_2', .60, [('sa_thump', 0, .9, 1.25, .35), ('mk_metal_2', 0, .7, .9, .3), ('ms_clack_1', .01, .8, .65), ('st_lid_2', .14, .9, 1.35, .25), ('fi_cassette', .16, .7, 1.0, .3)], 1.5)
mix('go_gun_3', .60, [('sa_thump', 0, .9, 1.05, .35), ('pad_latch_2', 0, .9, 1.3, .3), ('ms_clack_2', .01, .6, .7), ('mech_lever', .16, .9, 1.3, .4)], 1.5)
# ammunition: a handful of it rattles in, and the lid
def handful(k, seed):
    q = np.random.default_rng(seed); L = [(f'gat_casing_{1 + int(q.integers(3))}', .018 + .034 * i + q.uniform(0, .012), .75 - .05 * i, q.uniform(.75, 1.05)) for i in range(7)]
    mix(f'go_ammo_{k}', .55, L + [('ms_rattle', 0, .6, 1.15, .3), ('ms_clack_1', .29, 1.0, .85), ('st_lid_1', .285, .7, 1.4, .2)])
for k in (1, 2, 3): handful(k, k)
# a present: the ribbon snaps, the paper goes, the box
mix('go_gift_1', .75, [('rs_snap', 0, .7, .8), ('ms_rustle_1', .02, .6, 1.2, .3), ('ms_tear', .05, 1.0, 1.25, .45), ('ms_box_1', .42, 1.0, 1), ('ms_clack_1', .425, .5, .8)])
mix('go_gift_2', .75, [('rs_snap', 0, .7, .9), ('ms_rustle_2', .02, .6, 1.1, .3), ('ms_tear', .05, 1.0, 1.1, .42), ('ms_box_2', .40, 1.0, .9), ('ms_clack_1', .405, .5, .9)])
# something he has never had: a ratchet up, a heavy blow, one ring of a big bell, coins running out
mix('go_rare_1', 1.5, [('st_ratchet', 0, .5, 1.5, .26), ('sa_fistbig', .22, 1.1, .85, .5), ('pad_latch_1', .22, 1.0, .95, .5), ('ms_clack_1', .225, .8, .6), ('st_bell', .24, 1.0, .5), ('mech_lever', .46, .9, 1.1, .45), ('st_bikebell', .46, .28, .6, .9), ('st_coin_1', .60, .35, .8), ('st_coin_2', .70, .28, .9), ('st_coin_1', .79, .2, 1)], 1.5)
# the sack: cloth and what is in it
mix('go_sack_1', .60, [('st_bag_3', 0, 1, .85), ('sa_thump', .16, .9, 1.1, .35), ('ms_box_1', .17, .6, .9)])
mix('go_sack_2', .60, [('st_bag_1', 0, 1, 1.05), ('sa_thump', .17, .9, 1.2, .35), ('ms_box_2', .18, .5, .8)])
# the buttons: a wooden key that is pressed; the next one in a row; a drawer out, a drawer in
mix('go_tap_1', .12, [('ms_clack_1', 0, 1, 1.7, .1), ('hm_switch', .002, .5, 1)])
mix('go_tap_2', .12, [('ms_clack_1', 0, 1, 1.85, .1), ('hm_switch', .004, .5, 1.1)])
mix('go_tick_1', .07, [('hm_switch', 0, 1, 1.5), ('ms_clack_2', 0, .5, 2, .05)])
mix('go_out_1', .32, [('ms_clack_2', 0, .7, 1.3), ('fi_cassette', .02, .8, 1.35, .22), ('ms_clack_1', .16, .8, 1.35)])
mix('go_in_1', .28, [('fi_cassette', 0, .6, 1.6, .16), ('ms_clack_1', .1, 1, 1.05)])
# nothing left in it: a dry click. Full again: it locks
mix('go_dry_1', .16, [('fi_cassette', 0, .7, 1.7, .08), ('ms_clack_2', .01, 1, 1.25, .1)])
mix('go_dry_2', .16, [('fi_cassette', 0, .7, 1.55, .08), ('ms_clack_2', .012, 1, 1.12, .1)])
