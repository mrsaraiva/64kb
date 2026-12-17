// Mirror the four coupled oscillators in src/score.asm with the same event tape.
#include "nightshift.h"
#include <stdint.h>
static float pcm[48000*64*2];
static float minf(float a,float b) { return a<b?a:b; }
float *render(void) {
    uint32_t rng=31;
    for (unsigned i=0;i<sizeof(pcm)/sizeof(float);i++) pcm[i]=0;
    for (unsigned off=0;off<sizeof(seq);off+=8) {
        const unsigned char *e=seq+off;
        int pos=(e[0]+256*e[1])*96, len=(e[2]+256*e[3])*48;
        float f=hz[e[4]], v=e[5], pan=e[6]*.004f;
        float step[]={f,f*1.0023f,f*2.001f,f*3.009f};
        float x[]={v*.00110f,v*.00065f,v*.00078f,v*.00035f}, y[]={0,0,0,0};
        float damp[]={.99994f,.99991f,.99984f,.99965f};
        float lp=0, attack=0, slope=.0000037f;
        for (int n=0;n<len;n++,pos+=2) {
            if(e[7]==3){
                step[0]+=slope;
                slope-=8.4e-11f;
                damp[0]=.999995f;
            }
            for(int j=0;j<(e[7]==3?1:4);j++){
                y[j]+=x[j]*step[j];
                x[j]-=y[j]*step[j];
                y[j]*=damp[j];
                x[j]*=damp[j];
            }
            float a=(y[0]+y[2])+(y[1]+y[3]);
            if(e[7]==2){
                rng=rng*1664525u+1013904223u;
                lp+=((int32_t)rng*7.2e-11f-lp)*.27f;
                a=lp*attack*((len-n)*.0000425f);
                attack=minf(1,attack+1.f/256)*.99984f;
            }
            a*=minf(1,minf(n+1,len-n)/256.f);
            pcm[pos]+=a*(1.32f-pan);
            pcm[pos+1]+=a*(.68f+pan);
        }
    }
    return pcm;
}
