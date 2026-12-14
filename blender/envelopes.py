"""根据 Blender 中各建筑原有窗面、雨篷和门扇生成贴合立面的细部。
输入坐标单位为米。每次处理一栋楼，输出三角面和面颜色。尺寸为建模参数。
"""
import numpy as np

GLASS = {'深窗','浅窗','暗窗','灰窗','玻璃','蓝窗','天光','碧窗','帘','亮窗','暖窗'}
OLD = {114518334,114518343,114518345,114518347,116940018,116940055,116941145,114518352,375969083,377707518,5699952}
FINS = {2812444,116941148,116940019,113655484,116941136,116941138,116940015}
FOOD = {116940021,116941150,114518338,116940032}
BOX = np.array([[0,2,1],[2,3,1],[4,5,6],[6,5,7],[0,1,4],[4,1,5],[1,3,5],[5,3,7],[3,2,7],[7,2,6],[2,0,6],[6,0,4]])
CORNERS=np.array([[(j>>d &1)-.5 for d in range(3)]for j in range(8)])

def refine(i,coords,faces,sizes,slots,names,kind,main):
    start=np.cumsum(sizes)-sizes
    hits=np.flatnonzero((sizes==4)&np.isin(slots,[j for j,n in enumerate(names) if n in GLASS]))
    q=coords[faces[start[hits,None]+np.arange(4)]]
    # 原模型的正面窗按左下、右下、右上、左上排布。剔除窗框、顶面和玻璃墙体。
    w0=np.linalg.norm(q[:,1,:2]-q[:,0,:2],axis=1)
    h0=q[:,3,2]-q[:,0,2]
    keep=(w0>.53)&(w0<4.6)&(h0>.62)&(h0<3.66)&(abs(q[:,0,2]-q[:,1,2])<.002)&(np.linalg.norm(q[:,0,:2]-q[:,3,:2],axis=1)<.002)
    q,w,h=q[keep],w0[keep],h0[keep]
    pts=[];colors=[]
    if not len(w):return pts,colors,0
    ctr=q.mean(1)
    u=(q[:,1]-q[:,0])/w[:,None]
    v=np.stack((u[:,1],-u[:,0],np.zeros_like(w)),axis=1)
    def pieces(x,y,z,dx,dy,dz,rgb,mask=None,mode='face'):
        # 局部 x 沿窗向右，y 朝室外，z 竖直。小窗线脚只做可见折面。
        ix=np.arange(len(w)) if mask is None else np.flatnonzero(mask)
        if not len(ix):return
        def col(a):return np.broadcast_to(a,len(w))[ix,None]
        X,Y,Z=col(x),col(y),col(z)
        W,D,H=col(dx),col(dy),col(dz)
        center=ctr[ix]+u[ix]*X+v[ix]*Y
        center[:,2]+=Z[:,0]
        if mode=='box':tri=BOX
        elif mode=='ledge':tri=BOX[[2,3,8,9,0,1]]
        elif mode=='fold':tri=BOX[[8,9,6,7,10,11]]
        else:tri=BOX[[8,9]]
        p=center[:,None,:]+u[ix,None,:]*W[:,:,None]*CORNERS[None,:,0,None]+v[ix,None,:]*D[:,:,None]*CORNERS[None,:,1,None]
        p[:,:,2]+=H*CORNERS[None,:,2]
        a=p[:,tri].reshape((-1,3,3))
        pts.append(a[:,::-1,:].copy())
        colors.append(np.repeat(np.broadcast_to(np.array(rgb,np.uint8),(len(ix),4)),len(tri),0))
    historic=i in OLD
    living=kind in ('residential','dormitory')
    # 测取窗格上缘和高度，用楼栋自己的开间确定压条和窗台长度。
    metal=[62,66,65,9] if historic else [63,78,82,9] if i in FINS else [95,98,94,9] if living else [85,92,92,9]
    lip=[185,171,153,6] if historic else [203,202,195,6] if i in FINS else [183,179,169,6]
    # 只有满足完整宽度和净距条件的窗扇才增加次格。
    door=(abs(w-2.86)<.012)&(abs(h-2.49)<.012)
    level=ctr[:,2]-.5*h
    inset=(w>1.25)&(~door)
    for s in [-1,1]:
        pieces(s*(w*.5-.025),.021,0,.049,.032,h,metal,~door,'fold' if main else 'face')
    pieces(0,.034,h*.5-.028,w,.045,.059,metal,~door)
    pieces(0,.043,h*(.28 if historic else .21),w,.047,.045,metal,inset)
    pieces(0,.046,-h*.5-.034,w+.135,.19,.062,lip,(~door)&(w>1.0),'ledge')
    if main:
        pieces(0,.082,h*.5+.058,w+.17,.213,.081,lip,(~door)&(w>1.44),'ledge')
        if historic:
            for s in [-1,1]:
                pieces(s*w*.251,.048,.006,.032,.031,h-.062,metal,(w>1.71)&(~door))
            pieces(0,.051,-h*.21,w,.032,.029,metal,(w>1.72)&(~door))
        elif i in FINS:
            for s in [-1,1]:
                pieces(s*w*.29,.102,.004,.056,.225,h+.029,lip,(w>1.86)&(~door),'fold')
        elif living:
            # 宿舍仅加分格和窗槛，不虚构室内陈设。
            pieces(0,.045,-h*.26,w,.045,.042,metal,(w>1.52)&(~door))
        elif i in FOOD:
            pieces(0,.06,-h*.18,w,.06,.051,[142,116,89,9],inset)
    if door.any():
        for s in [-1,1]:
            pieces(s*.719,.062,-.09,.054,.085,2.26,metal,door,'box')
            pieces(s*.18,.143,-.127,.035,.055,.56,[190,175,149,9],door,'box')
            for b in [-1,1]:
                pieces(s*.18,.092,-.127+b*.218,.034,.12,.025,metal,door,'box')
        pieces(0,.052,.83,2.82,.084,.081,metal,door,'box')
        pieces(0,.052,-1.115,2.8,.082,.19,metal,door,'box')
        pieces(0,.051,-.081,2.75,.05,.041,[201,205,202,0],door)
        pieces(0,.21,1.423,3.76,.75,.075,[77,80,74,9],door,'box')
    return pts,colors,int((~door).sum())
