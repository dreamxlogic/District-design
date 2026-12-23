"""Original seamless texture maps. No external files or paid assets.
Run python tools/build_materials.py (Pillow and NumPy).
"""
from pathlib import Path
import numpy as np
from PIL import Image
OUT=Path(__file__).resolve().parents[1]/'public'/'materials';OUT.mkdir(parents=True,exist_ok=True)
N=512; rng=np.random.default_rng(29)
Y,X=np.mgrid[0:N,0:N]/N
def noise(size):
    s=rng.normal(0,1,(size,size)); f=np.fft.fft2(s)
    pad=np.zeros((N,N),complex)
    a=np.fft.fftshift(f);i=N//2-size//2;pad[i:i+size,i:i+size]=a
    n=np.fft.ifft2(np.fft.ifftshift(pad)).real
    return n/(n.std()+1e-6)
def save(name,h,col,scale=1):
    # Physical height is encoded as a tangent-space surface normal.
    h=h-h.mean()
    grad_x=(np.roll(h,-1,1)-np.roll(h,1,1))*scale
    grad_y=(np.roll(h,-1,0)-np.roll(h,1,0))*scale
    z=np.ones_like(h);norm=np.sqrt(grad_x**2+grad_y**2+z**2)
    rgb=np.stack((-grad_x/norm,-grad_y/norm,z/norm),axis=-1)
    Image.fromarray(np.uint8(np.clip((rgb+1)*127.5,0,255))).save(OUT/(name+'-normal.jpg'),quality=88,optimize=True,subsampling=0)
    c=np.clip(col,0,1)
    if c.ndim==2:c=np.stack([c,c,c],axis=-1)
    Image.fromarray(np.uint8(c*255)).save(OUT/(name+'-base.jpg'),quality=89,optimize=True,subsampling=0)
noise1=noise(64);fine=noise(256);soft=noise(8)
# basket weave: crossing warp and weft threads with slight slubbing
warp=np.cos(2*np.pi*X*79+.14*noise1);weft=np.cos(2*np.pi*Y*81+.12*noise1)
h=.24*warp+.24*weft+.12*warp*weft+.09*noise1+.035*fine
save('linen',h,.91+.04*warp+.04*weft+.018*noise1+.013*fine,1.22)
# hide grain: mottled leather with tiny creases
h=.19*noise1+.16*noise(128)+.045*fine+.06*soft
save('leather',h,.93+.023*noise1+.033*soft+.014*fine,.90)
# fine walnut fibres, irregular waves and tonal figure; grayscale tint permits swatches
phase=2*np.pi*(Y*67+0.42*np.sin(X*4*np.pi)+.20*np.sin(X*8*np.pi)+.12*noise(16))
g=np.sin(phase);wide=np.sin(phase*.0+2*np.pi*(Y*13+.16*np.sin(2*np.pi*X)))
h=.11*g+.09*wide+.05*fine
save('wood',h,.86+.038*g+.032*wide+.024*soft+.012*fine,.60)
# soft loop wool: staggered, bent raised yarn loops with variable fibre tone
p=2*np.pi*(X*29+.25*np.sin(2*np.pi*Y*36));q=2*np.pi*Y*38
loops=(.5+.5*np.cos(p))*(.55+.45*np.cos(q))+.30*np.cos(q+.35*np.sin(p))
h=.42*loops+.10*noise1+.09*fine
save('wool',h,.88+.052*loops+.027*noise1+.016*fine,1.65)
# travertine and matte plaster
h=.17*noise(24)+.12*noise1+.09*fine
save('stone',h,.89+.045*soft+.035*noise1+.019*fine,.44)
# knit pattern: elongated interwoven chevrons
qq=2*np.pi*(Y*23+.30*np.abs(np.sin(2*np.pi*X*15)));pp=np.cos(2*np.pi*X*15)
h=.34*np.cos(qq)+.16*pp+.08*fine
save('knit',h,.85+.08*np.cos(qq)+.05*pp+.026*fine,1.4)
