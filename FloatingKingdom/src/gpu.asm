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
section .rodata
deviceFn db "eglQueryDevicesEXT",0
attrs dd 0x3033,1,0x3040,8,0x3038
contextAttrs dd 0x3098,4,0x30fb,5,0x30fd,1,0x3038
err db "THE FLOATING KINGDOM needs EGL and OpenGL 4.5 on a render device.",10
errLen equ $-err
%macro source 2
 %1Ptr dq %1
 %1: db "#version 450 core",10
 incbin %2
 db 0
%endmacro
source shade,"shade.frag"
source screen,"screen.vert"
source finish,"finish.frag"
section .bss
alignb 8
display resq 1
device resq 8
config resq 1
count resd 1
vao resd 1
scene resd 1
post resd 1
stage resd 1
status resd 1
textures resd 3
fbos resd 3
logbuf resb 4096
section .text
noGL:
 g write,2,err,errLen
 jmp fail

%macro compileStage 2
 g glCreateShader,%1
 mov [stage],eax
 g glShaderSource,eax,1,%2,0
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

%macro target 3
 g glActiveTexture,0x84c0+%1
 g glBindTexture,TEX,[textures+4*%1]
 g glBindFramebuffer,FB,[fbos+4*%1]
 g glTexStorage2D,TEX,1,0x8058,%2,%3
 g glTexParameteri,TEX,0x2801,0x2601
 g glTexParameteri,TEX,0x2800,0x2601
 g glTexParameteri,TEX,0x2802,0x812f
 g glTexParameteri,TEX,0x2803,0x812f
 g glFramebufferTexture2D,FB,COLOR,TEX,[textures+4*%1],0
%endmacro
initGL:
 push rbx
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
 program scene,screenPtr,shadePtr
 program post,screenPtr,finishPtr
 g glGenVertexArrays,1,vao
 g glBindVertexArray,[vao]
 g glGenTextures,3,textures
 g glGenFramebuffers,3,fbos
 target 0,320,240
 target 1,320,240
 target 2,[width],[height]
 pop rbx
 ret
draw:
 push rbx
 g glUseProgram,[scene]
 g glViewport,0,0,320,240
 mov ebx,[modeCRT]
 ; A second, independently addressable frame makes CRT seeks deterministic.
.cel:
 g glBindFramebuffer,FB,[fbos+rbx*4]
 mov esi,ebp
 sub esi,ebx
 g glUniform1i,0,esi
 g glDrawArrays,4,0,3
 dec ebx
 jns .cel
 g glBindFramebuffer,FB,[fbos+8]
 g glViewport,0,0,[width],[height]
 g glUseProgram,[post]
 g glUniform3i,0,[modeCRT],[width],[height]
 g glDrawArrays,4,0,3
 sub rsp,16
 mov qword [rsp],frame
 g glReadPixels,0,0,[width],[height],0x80e1,0x1401
 add rsp,16
 pop rbx
 ret
