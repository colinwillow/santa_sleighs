bpy.ops.object.mode_set(mode='EDIT');eb=arm.data.edit_bones
chain('mixamorig_Hips',['bag_01','bag_tip'],[(-.065,-.02,.545),(-.075,-.035,.40),(-.077,-.037,.36)])
bpy.ops.object.mode_set(mode='OBJECT')
done=set();n=0
for i in set(rep):
    if i in done: continue
    c=comp(i);done|=c;p=P[list(c)]/H
    if len(c)<=110 and p[:,0].max()<0 and p[:,2].min()>.35 and p[:,2].max()<.56:
        for k in range(len(P)):
            if rep[k] in c: setw(k,{'bag_01':1});n+=1
print('BAG HAT verts',n)
