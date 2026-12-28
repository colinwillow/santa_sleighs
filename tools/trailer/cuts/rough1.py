#!/usr/bin/env python3
# The first rough cut: writes rough1.json. The insane parts are counted in beats of mu_brawl, so a shot can be swapped without counting again.
import json, os
B = .5064; shots, music, t = [], [], 0.0
def put(n, a, d, **o):
    global t; a = round(a * 30) / 30; d = round(d * 30) / 30; shots.append([n, round(a, 3), round(a + d, 3), o]); t += d
def beats(first, drop, L):
    # the song starts half a second before its big entry; every cut lands on a beat of the song, not on the sum of rounded lengths
    global t; t0 = t; hit = t0 + .5; n = 0; put(L[0][0], L[0][1], .5 + L[0][2] * B, db=first); n = L[0][2]
    for s, a, b in L[1:]: n += b; put(s, a, hit + n * B - t, db=-3)
    music.append(['mu_brawl', round(t0, 3), drop - .5, round(t - t0, 3), 2, 0, .12])
put('bag_drag', 0, 2.7, db=2, black=1.3, **{'in': .4}); put('calm_lamp', .5, 3.4, db=4); put('santa_look', .2, 1.6, db=4)
c = t; put('cookie', .7, 3.0, db=2); music.append(['mu_lounge', round(c, 3), 8.6, 3.0, -9, .05, .08])
put('santa_karen', 0, 3.4, db=0); put('santa_gnome', 0, 1.7); put('santa_look', 1.9, 1.1, db=0)
beats(-3, 56.35, [('fight_slam', .13, 3), ('santa_army_shotgun', .28, 3), ('truck_bag', .55, 2), ('truck_go', .5, 3), ('santa_nog', .85, 3), ('santa_army_cane', .2, 2), ('santa_army_pistols', 1.12, 1), ('car_drift', .55, 3), ('car_jump', .25, 2), ('santa_chute', 1.7, 3), ('sleigh_unfold', 1.0, 4)])
c = t; put('santa_bar', 1.6, 2.7, db=0); put('santa_gloria', .8, 1.7, db=0); music.append(['mu_club', round(c, 3), 38.7, 4.4, -7, .01, .02])
beats(-3, 100.95, [('coupe_up', .9, 3), ('sleigh_over', 0, 2.9), ('santa_blast', .1, 5.1)])
put('house_light', .2, 7.2, db=3); put('sign', .6, 5.6, db=14, out=.3)
json.dump({'shots': shots, 'music': music, 'crf': 23, 'preset': 'veryfast'}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rough1.json'), 'w'), indent=1); print(round(t, 2))
