; SysV integer argument calls. All entry points use the system GL dispatch.
%macro g 1-7
 extern %1
%if %0>1
 mov edi,%2
%endif
%if %0>2
 mov esi,%3
%endif
%if %0>3
 mov edx,%4
%endif
%if %0>4
 mov ecx,%5
%endif
%if %0>5
 mov r8d,%6
%endif
%if %0>6
 mov r9d,%7
%endif
 call %1
%endmacro
%define TEX 0xde1
%define FB 0x8d40
%define COLOR 0x8ce0
%define DEPTH 0x8d00
%define SHADOW 2048
section .rodata
deviceFn db "eglQueryDevicesEXT",0
attrs dd 0x3033,1,0x3040,8,0x3038
contextAttrs dd 0x3098,4,0x30fb,5,0x30fd,1,0x3038
err db "SERTAO needs EGL and OpenGL 4.5 on a render device.",10
errLen equ $-err
%include "shaders.inc"
matterPtr dq prelude,matter
geometryPtr dq prelude,geometry
shadePtr dq prelude,shade
screenPtr dq prelude,screen
finishPtr dq prelude,finish
packedShaders: incbin "shaders.lz"
packedEnd:
; Surface id, columns, rows, number of instances
opacity dd 1.,0.5,0.33333333
batches:
%include "surfaces.inc"
 dd -1
section .bss
alignb 8
shaders resb shaderBytes
alignb 8
display resq 1
device resq 8
config resq 1
count resd 1
vao resd 1
scene resd 1
bake resd 1
post resd 1
stage resd 1
status resd 1
textures resd 7
fbos resd 5
logbuf resb 4096
section .text
noGL:
 g write,2,err,errLen
 jmp fail

%macro compileStage 2
 g glCreateShader,%1
 mov [stage],eax
 g glShaderSource,eax,2,%2,0
 g glCompileShader,[stage]
 g glGetShaderiv,[stage],0x8b81,status
 cmp dword [status],0
 jne %%ok
 g glGetShaderInfoLog,[stage],4096,count,logbuf
 jmp logFail
%%ok:
 g glAttachShader,ebx,[stage]
 g glDeleteShader,[stage]
%endmacro
%macro program 3
 g glCreateProgram
 mov ebx,eax
 mov [%1],eax
 compileStage 0x8b31,%2
 compileStage 0x8b30,%3
 g glLinkProgram,ebx
 g glGetProgramiv,ebx,0x8b82,status
 cmp dword [status],0
 jne %%ok
 g glGetProgramInfoLog,ebx,4096,count,logbuf
 jmp logFail
%%ok:
%endmacro
logFail:
 g write,2,logbuf,[count]
 jmp fail

%macro target 5
 g glActiveTexture,0x84c0+%1
 g glBindTexture,TEX,[textures+4*%1]
%if %1=0
 g glTexStorage2D,TEX,1,%3,SHADOW,SHADOW
%elif %1=6
 g glTexStorage2D,TEX,%4,%3,2048,2048
%elif %1>=4
 g glTexStorage2D,TEX,%4,%3,1024,1024
%else
 g glTexStorage2D,TEX,%4,%3,[width],[height]
%endif
 g glTexParameteri,TEX,0x2801,%5
 g glTexParameteri,TEX,0x2800,0x2601
 g glTexParameteri,TEX,0x2802,0x812f
 g glTexParameteri,TEX,0x2803,0x812f
 g glFramebufferTexture2D,FB,%2,TEX,[textures+4*%1],0
%endmacro
initGL:
 push rbx
 ; Expand the embedded shader sources into writable, non-executable memory.
 mov esi,packedShaders
 mov edi,shaders
.token:
 lodsb
 movzx ecx,al
 inc ecx
 test al,128
 jnz .copy
 rep movsb
 jmp .more
.copy:
 sub ecx,126
 movzx eax,word [rsi]
 add esi,2
 mov edx,esi
 mov esi,edi
 sub esi,eax
 rep movsb
 mov esi,edx
.more:
 cmp esi,packedEnd
 jb .token
 g eglGetProcAddress,deviceFn
 test rax,rax
 jz noGL
 mov edi,8
 mov esi,device
 mov edx,count
 call rax
 cmp dword [count],0
 je noGL
 extern eglGetPlatformDisplay
 mov edi,0x313f
 mov rsi,[device]
 xor edx,edx
 call eglGetPlatformDisplay
 mov [display],rax
 extern eglInitialize,eglChooseConfig,eglCreateContext,eglMakeCurrent
 mov rdi,rax
 xor esi,esi
 xor edx,edx
 call eglInitialize
 test eax,eax
 jz noGL
 g eglBindAPI,0x30a2
 mov rdi,[display]
 mov esi,attrs
 mov edx,config
 mov ecx,1
 mov r8d,count
 call eglChooseConfig
 mov rdi,[display]
 mov rsi,[config]
 xor edx,edx
 mov ecx,contextAttrs
 call eglCreateContext
 test rax,rax
 jz noGL
 mov rcx,rax
 mov rdi,[display]
 xor esi,esi
 xor edx,edx
 call eglMakeCurrent
 test eax,eax
 jz noGL
 program scene,geometryPtr,shadePtr
 program post,screenPtr,finishPtr
 g glGenVertexArrays,1,vao
 g glBindVertexArray,[vao]
 g glGenTextures,7,textures
 g glGenFramebuffers,5,fbos
 g glBindFramebuffer,FB,[fbos]
 target 0,DEPTH,0x8cac,1,0x2601
 g glTexParameteri,TEX,0x884c,0x884e
 g glTexParameteri,TEX,0x884d,0x203
 g glDrawBuffer,0
 g glReadBuffer,0
 g glBindFramebuffer,FB,[fbos+4]
 ; Diffuse radiance and height from a fixed oblique view.
 target 4,COLOR,0x881a,5,0x2703
 target 5,DEPTH,0x8cac,1,0x2600
 g glBindFramebuffer,FB,[fbos+8]
 target 1,COLOR,0x881a,8,0x2703
 target 2,DEPTH,0x8cac,1,0x2600
 g glBindFramebuffer,FB,[fbos+12]
 target 3,COLOR,0x8058,1,0x2601
 ; Procedural mineral grains and wax microstructure. No texture files.
 program bake,screenPtr,matterPtr
 g glBindFramebuffer,FB,[fbos+16]
 target 6,COLOR,0x8058,12,0x2703
 g glTexParameteri,TEX,0x2802,0x2901
 g glTexParameteri,TEX,0x2803,0x2901
 g glViewport,0,0,2048,2048
 g glUseProgram,[bake]
 g glDrawArrays,4,0,3
 g glGenerateMipmap,TEX
 g glActiveTexture,0x84c1
 g glUseProgram,[scene]
 pop rbx
 ret

draw:
 push r13
 push r14
 push r15
 xor r15d,r15d
.sample:
 g glUseProgram,[scene]
 g glUniform1i,3,r15d
 g glUniform3i,0,ebp,[width],[height]
 g glEnable,0xb71
 ; Reuse the first shutter sample's light map.
 xor r14d,r14d
.pass:
 g glBindFramebuffer,FB,[fbos+r14*4]
 g glClear,0x4100
 g glUniform1i,1,r14d
 test r14d,r14d
 jz .shadow
 cmp r14d,2
 je .main
 g glViewport,0,0,1024,1024
 jmp .objects
.shadow:
 g glViewport,0,0,SHADOW,SHADOW
 jmp .objects
.main:
 g glViewport,0,0,[width],[height]
.objects:
 mov r13d,batches
 cmp ebp,2700
 jb .batch
 cmp ebp,3900
 jae .batch
 mov r13d,closeBatches
.batch:
 mov eax,[r13]
 cmp eax,-1
 je .next
 cmp r14d,2
 je .visible
 cmp eax,80
 jae .next
.visible:
 g glUniform3i,2,[r13],[r13+4],[r13+8]
 mov edx,[r13+4]
 imul edx,[r13+8]
 imul edx,6
 g glDrawArraysInstanced,4,0,edx,[r13+12]
 add r13,16
 jmp .batch
.next:
 inc r14d
 cmp r14d,1
 jne .continue
 test r15d,r15d
 jz .pass
 inc r14d
.continue:
 cmp r14d,2
 jne .resolveScene
 test r15d,r15d
 jnz .pass
 g glActiveTexture,0x84c4
 g glGenerateMipmap,TEX
 g glActiveTexture,0x84c1
 jmp .pass
.resolveScene:
 g glBindFramebuffer,FB,[fbos+12]
 g glDisable,0xb71
 g glGenerateMipmap,TEX
 g glUseProgram,[post]
 g glUniform1i,3,r15d
 g glUniform3i,0,ebp,[width],[height]
 ; Integrate three spatial and shutter samples for the UHD edition.
 test r15d,r15d
 jz .resolve
 g glEnable,0xbe2
 g glBlendFunc,0x8003,0x8004
 xorps xmm0,xmm0
 xorps xmm1,xmm1
 xorps xmm2,xmm2
 movss xmm3,[opacity+r15*4]
 g glBlendColor
.resolve:
 g glDrawArrays,4,0,3
 g glDisable,0xbe2
 cmp dword [width],1280
 je .read
 inc r15d
 cmp r15d,3
 jb .sample
.read:
 sub rsp,16
 mov qword [rsp],frame
 g glReadPixels,0,0,[width],[height],0x80e1,0x1401
 add rsp,16
 pop r15
 pop r14
 pop r13
 ret
