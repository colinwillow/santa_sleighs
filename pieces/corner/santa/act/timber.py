"""python3 -B timber.py <glb with the clip rest (the elf: calm)> <folder with wound.json> [only these names] -> the blows of the bat and the four-by-four (fight.js, 'timber'), as arcade.py's: ten pictures a blow; u_timber as charge.py's: 25 pictures, held.
Colin, Dec 28: "give him some stuff like a bat, like a big old block of wood". l_crack, l_crackL: short, one hand, out of the hip. l_smash: over his head, both hands. u_timber: a batter's stance, both fists down on the handle, the thing up behind his right shoulder, the front boot lifted when it is full. l_homer: what he lets go of, both hands, all the way round."""
import sys, os; sys.dont_write_bytecode = True
ONLY = sys.argv[3:]; __file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'arcade.py'); _s = open(__file__).read(); exec(_s.split('# HOOK:')[0]); _save = save
def save(name, K, fps=30):
    if not ONLY or name in ONLY: _save(name, K, fps)
_c = open(os.path.join(os.path.dirname(__file__), 'charge.py')).read(); exec('def shake' + _c.split('def shake')[1].split('# --- DOWN')[0])
exec('def cane' + _s.split('def cane')[1].split('# the spin')[0].split("save('c_sweep'")[0].replace("held(", "held("))
# --- down over his head: the cane's, but the left fist under the right one
exec(_s.split('# both hands, from far behind his head')[1].split("save('c_smash'")[0].split('\n', 1)[1])
save('l_smash', [d(k, both=-.15) if k.get('both') else k for k in SMASH(RB)])
# --- the short crack from the side: the elbow stays at him, hips and wrist do it; he hardly leaves his place
a = dict(bend=30, hips=(-.05, -.16, -.10), tilt=10, roll=-7, yaw=-26, twist=-34, spine=2, neck=-6, face=48, far=.5, L=(.16, -.10, .40), R=(.36, -.02, -.12), l=(.08, 0, .26), r=(.13, 0, -.20), toe=(0, 10), out=(4, 20), C=(-.45, .75, -.60))
c = dict(bend=30, hips=(.05, -.18, .22), tilt=18, roll=6, yaw=24, twist=32, spine=6, neck=-11, face=-42, far=.5, L=(.46, -.24, -.12), R=(-.02, -.06, .52), l=(.09, 0, .44), r=(.14, 0, -.34), toe=(0, 44), out=(6, 0), C=(.22, .12, 1))
save('l_crack', [a, d(a, hips=(-.07, -.19, -.13), twist=-42, face=54, R=(.38, .02, -.18), C=(-.40, .60, -.80)),
  dict(a, hips=(-.01, -.12, .08), tilt=20, roll=-3, yaw=-4, twist=-10, spine=5, neck=-9, face=10, L=(.32, -.12, .18), R=(.42, -.10, .18), l=(.05, .08, .36), r=(.11, .01, -.38), toe=(0, 54), C=(-.95, .25, -.10)), d(c, hips=(.03, -.15, .17), yaw=14, twist=14, face=-18, R=(.18, -.06, .48), C=(-.55, .15, .85)),
  c, d(c, hips=(.07, -.19, .23), twist=42, R=(-.18, -.08, .48), C=(.90, .05, .45)), d(c, hips=(.04, -.17, .16), tilt=13, twist=36, yaw=18, face=-40, R=(-.26, -.20, .38), l=(.09, 0, .34), r=(.12, 0, -.26), toe=(0, 28), C=(.98, -.10, .10))] + ends(LOWL, 'r'))
# --- and back, out of the end of it: the same from his left, with the back of the hand
WL = d(LOWL, hips=(.07, -.19, .02), twist=42, face=-52, R=(-.32, -.30, .32), l=(.11, 0, .18), r=(.11, 0, -.12), toe=(2, 14), C=(.90, .25, -.20))
c = dict(bend=30, hips=(-.05, -.14, .20), tilt=8, roll=-8, yaw=-20, twist=-16, spine=-2, neck=-2, face=30, far=.6, L=(.40, -.30, .02), R=(.34, -.08, .46), l=(.10, 0, -.30), r=(.12, 0, .42), toe=(42, 0), out=(0, 10), C=(-.35, .12, .95))
save('l_crackL', [WL, d(WL, hips=(.08, -.21, -.01), twist=48, face=-58, R=(-.34, -.26, .28), C=(.85, .40, -.35)),
  dict(c, hips=(.03, -.12, .08), tilt=15, roll=3, yaw=8, twist=12, spine=3, neck=-7, face=-12, R=(-.08, -.04, .50), l=(.10, .02, -.32), r=(.09, .08, .30), toe=(52, 0), C=(.80, .20, .60)), d(c, hips=(-.02, -.13, .16), yaw=-8, twist=-6, face=10, R=(.16, -.04, .52), C=(.20, .16, .98)),
  c, d(c, hips=(-.06, -.14, .21), twist=-30, roll=-10, R=(.50, -.08, .16), C=(-1, 0, .15)), d(c, hips=(-.04, -.15, .14), yaw=-20, twist=-22, face=30, R=(.50, -.24, .02), l=(.10, 0, -.22), r=(.12, 0, .32), toe=(30, 0), C=(-.95, -.15, -.25))] + ends(LOWR, 'l'))
# --- HOME RUN. Held: sideways to the plate, both fists before his right shoulder, the wood standing up behind his head; full: it lies back, he leans on the back leg, the front boot is in the air
S0 = dict(bend=40, far=.3, hips=(-.03, -.12, -.06), tilt=6, roll=-4, yaw=-34, twist=-30, spine=0, neck=-2, face=60, R=(.02, -.10, .30), l=(.10, 0, .24), r=(.16, 0, -.18), toe=(0, 4), out=(4, 30), low=0, C=(-.30, 1, -.20), both=-.15)
S1 = dict(S0, hips=(-.09, -.12, -.16), tilt=0, roll=-9, yaw=-40, twist=-44, spine=-3, neck=0, face=76, R=(.08, .02, .26), l=(.06, .22, .24), C=(-.10, .80, -.62), out=(4, 34))
shake('u_timber', between(S0, S1))
c = dict(bend=40, far=.6, hips=(.05, -.18, .30), tilt=10, roll=5, yaw=26, twist=26, spine=2, neck=-7, face=-34, R=(-.10, -.16, .56), l=(.10, 0, .56), r=(.14, 0, -.40), toe=(0, 58), out=(12, 0), C=(.02, .06, 1), both=-.15)
w = d(c, hips=(.08, -.12, .30), yaw=44, twist=52, tilt=2, roll=8, spine=-3, face=-56, R=(-.36, .10, .30), r=(.12, 0, -.34), toe=(0, 66), C=(.55, .55, -.62))
save('l_homer', [S1, d(S1, hips=(-.11, -.14, -.20), twist=-52, face=82, C=(-.05, .62, -.80)),
  d(S1, hips=(-.02, -.20, .10), tilt=12, roll=-3, yaw=0, twist=-26, spine=3, neck=-8, face=24, R=(.24, -.16, .30), l=(.10, 0, .52), r=(.14, 0, -.30), toe=(0, 36), C=(-.80, .30, -.60)), d(c, hips=(.02, -.19, .24), yaw=16, twist=2, face=-10, R=(.14, -.20, .50), C=(-.95, .05, .45)),
  c, d(c, hips=(.07, -.17, .31), yaw=36, twist=42, face=-50, R=(-.30, -.06, .48), C=(.98, .20, .20)), w, d(w, hips=(.09, -.10, .28), yaw=52, twist=60, roll=10, face=-70, R=(-.38, .20, .20), C=(.30, .70, -.75), toe=(0, 70)),
  d(ends(LOWL, 'r')[1], both=0), HANG])
