"""Optional Linux GLES 3 smoke test for the room shaders. Run from the repo root. Excludes Three tone-mapping and output chunks."""
from ctypes import *
import subprocess,json,re,os
os.environ['EGL_PLATFORM']='surfaceless'
E=CDLL('libEGL.so.1');G=CDLL('libGLESv2.so.2')
E.eglGetDisplay.restype=c_void_p
d=c_void_p(E.eglGetDisplay(0))
assert E.eglInitialize(d,None,None)
cfg=c_void_p();n=c_int()
assert E.eglChooseConfig(d,(c_int*5)(0x3033,1,0x3040,64,0x3038),byref(cfg),1,byref(n))
E.eglCreateContext.restype=c_void_p
ctx=c_void_p(E.eglCreateContext(d,cfg,None,(c_int*3)(0x3098,3,0x3038)))
assert E.eglMakeCurrent(d,None,None,ctx)
shaders=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {ContactOcclusion} from './src/quality.js';let ao=new ContactOcclusion({extensions:{has:()=>true}});console.log(JSON.stringify([ao.aoMaterial.fragmentShader,ao.material.fragmentShader]))"""]))
for shader in shaders:
 source='#version 300 es\nprecision highp float;\n#define varying in\n#define texture2D texture\nout vec4 frag;\n#define gl_FragColor frag\n'+re.sub(r'#include .*','',shader)
 s=G.glCreateShader(0x8B30)
 G.glShaderSource(s,1,byref(c_char_p(source.encode())),None)
 G.glCompileShader(s)
 ok=c_int();G.glGetShaderiv(s,0x8B81,byref(ok))
 log=create_string_buffer(4096);G.glGetShaderInfoLog(s,len(log),None,log)
 print('compiled',ok.value,log.value)
 assert ok.value
