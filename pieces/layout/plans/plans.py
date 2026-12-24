# Plans B and C, same numbers as docs/plans/plan.py: corners in blocks of 48 m + a radius, straight lines and true arcs only.
# HILL = heights [(row, metres), ...]: junctions and open ends lie at the hill's height, even ramps between them.
# STREETS = list of (corners, closed). SIDE = 7 m streets. RUN = the sled run. FOOT = ways across an open square, for walking times only. PLACES as in plan A.
R = .42
B = dict(name='PLAN B: THE SWITCHBACKS', file='plan_b',
  STREETS=[([(5,1,0),(5,2,R),(1,2,.5),(1,3,.5),(5,3,.5),(5,4,.5),(1,4,.5),(1,5,.5),(6,5,R),(6,3,.5),(7,3,.5),(7,6,R),(9,6,.5),(9,7,.5),(4,7,.5),(4,8,.5),(7,8,R),(7,9,0)],False)],
  SIDE=[((4,2),(4,5)),((5,5),(5,8))], FOOT=[], SQUARE=None, HILL=[(1,24),(9,0)],
  RUN=[(6,.5,0),(9.5,.5,1.5),(9.5,3,1.5),(1,6.65,1.4),(1,9.5,1.4),(6,9.5,0)], DOORS=((5,1),(7,9)),
  PLACES=[('WORKSHOP|(NICE)',4,0,'nice',2,1),('COALWORKS|(NAUGHTY)',6,9,'bad',2,1),
    ('TREE|FARM',2,1,'hill',1,1),('SKI|LIFT',3,1,'hill',1,1),('POND',2,2,'hill',1,1),('ICE|CAVE',3,2,'hill',1,1),('SLED|RUN',2,3,'hill',1,1),
    ('CLOCK|STEPS',5,6,'old',1,1),('MARKET',6,6,'old',1,1),('TOY|ALLEY',5,7,'old',1,1),('TRAM|STOP',6,7,'old',1,1),
    ('GARAGE',8,5,'sub',1,1),('GARDENS',7,6,'sub',1,1),('SCHOOL',7,7,'sub',1,1),('DEAD|END',8,7,'sub',1,1)])
_arm = [(1,6,0),(1,2,.5),(2,2,.5),(2,5,.5),(3,5,.5),(3,1,.9),(5,1,.9),(5,3,0)]
C = dict(name='PLAN C: THE SQUARE', file='plan_c',
  STREETS=[([(4,3,R),(6,3,R),(6,5,R),(4,5,R)],True),(_arm,False),([(10-x,8-y,r) for x,y,r in _arm],False)],
  SIDE=[((1,4),(4,4)),((6,4),(9,4))], FOOT=[((4,4),(6,4)),((5,3),(5,5))], SQUARE=(4,3,2,2),
  RUN=[(2,6.5,0),(3.6,6.5,1.4),(6.4,1.5,1.4),(8,1.5,0)], DOORS=((1,6),(9,2)),
  PLACES=[('WORKSHOP|(NICE)',0,6,'nice',2,1),('COALWORKS|(NAUGHTY)',8,1,'bad',2,1),
    ('TREE|FARM',2,2,'hill',1,1),('POND',2,3,'hill',1,1),('ICE|CAVE',1,3,'hill',1,1),('SKI|LIFT',1,4,'hill',1,1),('SLED|RUN',0,4,'hill',1,1),
    ('MARKET',4,2,'old',1,1),('CLOCK|STEPS',5,5,'old',1,1),('TOY|ALLEY',3,3,'old',1,1),('TRAM|STOP',6,4,'old',1,1),
    ('SCHOOL',7,5,'sub',1,1),('GARDENS',7,4,'sub',1,1),('DEAD|END',8,4,'sub',1,1),('GARAGE',8,3,'sub',1,1)])
PLANS = [B, C]
