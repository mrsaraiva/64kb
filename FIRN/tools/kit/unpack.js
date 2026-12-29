// Browser port of cm.asm for pack.cm_page(). The digits live in a base-122
// template literal. DATA, SIZE and BITS are filled in at build time.
{
const D=`DATA`,S=SIZE,H=BITS,N=6,G=0x2F0B4C47,I=Math.imul,F=Math.floor,U=32-H;
const Q=[0,1,3,7,15,63],T=new Float64Array(4096),w=new Float64Array(7).fill(.3),s=new Float64Array(7),X=new Int32Array(N),A=new Int32Array(N);
const p=new Float64Array(N<<H),c=new Uint8Array(N<<H),L=new Int32Array(1<<H),b=new Uint8Array(S),Y=[],M=122,K=M**4;
let a=-9,i,j,k,m,n=0,x=0,l=0,h=K*M-1,r=0,R=0,y,q,d,C,t,E,B;
for(i=0;i<4096;i++){q=(i+.5)/4096;T[i]=a;a+=1/(4096*q*(1-q))}
a=T[2048];for(i=0;i<4096;i++)T[i]-=a;
for(i=j=0;i<128;i++)Y[i]=[0,13,36,60,92,96].includes(i)?0:j++;
const Z=()=>Y[D.charCodeAt(n++)]||0;
for(i=5;i--;)x=x*M+Z();
for(i=0;i<S;i++){
for(j=0;j<N;j++){y=j;for(k=i,m=Q[j];m;m>>=1)k--,m&1&&(y=I(y+(k<0?0:b[k])+1,G));A[j]=y}
y=y>>>U;R||(r=L[y],R=+!!r,r--);L[y]=i+1;E=R?b[r]|256:0;
for(C=1,t=7;C<256;t--){
s[N]=R&&E>>t+1==C?(R>24?24:R)*(E>>t&1?.25:-.25):0;
for(d=j=0;j<N;j++)y=X[j]=I(A[j]+C,G)>>>U|j<<H,d+=w[j]*(s[j]=T[(p[y]+.5)*4096|0]);
q=1-(d+w[N]*s[N])/4096;for(j=12;j--;)q*=q;
q=1/(1+q);m=l+F((h-l)*((q*65534|0)+1)/65536);
if(x<=m)B=1,h=m;else B=0,l=m+1;
for(;(k=F(l/K))==F(h/K);l=(l-k*K)*M,h=(h-k*K)*M+M-1)x=(x-k*K)*M+Z();
a=(B-q)*.004;
for(j=0;j<=N;j++)w[j]+=a*s[j];
for(j=0;j<N;j++)y=X[j],p[y]+=(B-.5-p[y])/(c[y]+1.4),c[y]<16&&c[y]++;
C=C*2+B}
b[i]=C;R&&(b[r]==(C&255)?(R++,r++):R=0)}
document.open();document.write(new TextDecoder().decode(b));document.close()
}
