from build import *
HT2=np.asarray(Image.open(S+'headT.png').convert('RGB')).astype(float)
def show(P2,I2,ko,views,c=(0,-.08,.06),h=.5,s=600,lab=None):
    PP=np.r_[OB['P'],P2];II=np.r_[OB['I'][ko],I2+len(OB['P'])];tex=np.zeros((OT.shape[0],4096,3));tex[:,:2048]=OT;tex[:2048,2048:]=HT2;th=tex.shape[0]
    UU=np.r_[OB['U']*[.5,1],np.c_[U[:,0]*.5+.5,U[:,1]*2048/th]];col=np.r_[np.tile([[120,150,220.]],(ko.sum(),1)),np.tile([[240,170,90.]],(len(I2),1))] if lab else None
    return row([render(PP,II,UU,tex,y,p,c,h,s,s,col=col,shade=.6 if lab else .25)[0] for y,p in views])
def stack(L): im=Image.new('RGB',(max(a.width for a in L),sum(a.height for a in L)));y=0;[ (im.paste(a,(0,sum(b.height for b in L[:k])))) for k,a in enumerate(L)];return im
if __name__=='__main__':
    V=((0,0),(50,0),(90,0),(20,-25));on=~KB;arms=abs(OB['P'][OB['I']]).max(1)[:,0]<.42;off=on&~HB&~((OB['head'][OB['I']].mean(1)>.5)&(OB['P'][OB['I']].mean(1)[:,1]>.03))&arms
    stack([show(P1+press+shut,I,on&arms,V),show(P1+press,I,on&arms,V),show(P1+press+wide+up,I,on&arms,V)]).save(S+'v1.png')
    stack([show(P1+shut+down,I,off,((0,0),(50,0),(90,0),(180,0)),(0,-.03,.0)),show(P1+wide,I,off,((0,0),(50,0),(90,0),(180,20)),(0,-.03,0),lab=1)]).save(S+'v2.png')
