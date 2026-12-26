#include <math.h>
#include <stdlib.h>
#include <string.h>
/* The jello network: oscillators whose links strengthen when two of them move alike. Each has a fixed amount of link to share out,
 so one link grows only if others shrink. A push is applied to one group, then switched off.
 mode 0: links always adapt. 1: links frozen from just before the push. 2: links adapt during the push, then go back to how they were.
 seq: which group is pushed in the first and second half (-1 for none). out: average cos(phase difference) for every pair, over a window
 after each wait. sig: random jostling. Build: gcc -O3 -march=native -ffast-math -shared -fPIC jello.c -o jello.so -lm */
static void adapt(int n,double*A,double*C,const double*s,const double*c,double k,double eta){
 for(int i=0;i<n;i++){double*r=C+i*n,*a=A+i*n;for(int j=0;j<n;j++)r[j]=a[j]+eta*.5*(1+c[i]*c[j]+s[i]*s[j]);
  r[i]=-9;double lo=-1,hi=2;for(int b=0;b<22;b++){double m=.5*(lo+hi),x=0;for(int j=0;j<n;j++){double v=r[j]-m;v=v<0?0:v;x+=v>1?1:v;}if(x>k)lo=m;else hi=m;}
  for(int j=0;j<n;j++){double v=r[j]-lo;r[j]=v<0?0:v>1?1:v;}}
 for(int i=0;i<n;i++)for(int j=0;j<i;j++)A[i*n+j]=A[j*n+i]=.5*(C[i*n+j]+C[j*n+i]);}
void run(int n,double*th,double*A,const double*w,const signed char*set,const int*seq,int mode,double K,double k,double eta,double F,double warm,double push,const double*waits,int nw,double win,float*out,double sig,unsigned long z){
 double dt=.05,*s=malloc(8*n),*c=malloc(8*n),*C=malloc(8*n*n),*A0=malloc(8*n*n);
 long W=warm/dt,P=push/dt,Wi=win/dt,end=W+2*P+(long)(waits[nw-1]/dt)+Wi;
 for(long t=0;t<=end;t++){
  if(t==W)memcpy(A0,A,8*n*n);
  if(t==W+2*P&&mode==2)memcpy(A,A0,8*n*n);
  int d=-1;if(t>=W&&t<W+P)d=seq[0];else if(t>=W+P&&t<W+2*P)d=seq[1];
  for(int i=0;i<n;i++){s[i]=sin(th[i]);c[i]=cos(th[i]);}
  for(int q=0;q<nw;q++){long a=W+2*P+(long)(waits[q]/dt);if(t>=a&&t<a+Wi&&(t-a)%10==0){float*o=out+q*n*n;for(int i=0;i<n;i++)for(int j=0;j<n;j++)o[i*n+j]+=(c[i]*c[j]+s[i]*s[j])*10/Wi;}}
  if(t%10==0&&t&&(mode!=1||t<W))adapt(n,A,C,s,c,k,eta);
  for(int i=0;i<n;i++){double a=0,b=0,*r=A+i*n;for(int j=0;j<n;j++){a+=r[j]*s[j];b+=r[j]*c[j];}
   th[i]+=dt*(w[i]+K/k*(c[i]*a-s[i]*b)-(d>=0&&set[i]==d?F*s[i]:0));}
 if(sig>0)for(int i=0;i<n;i++){z^=z<<13;z^=z>>7;z^=z<<17;double u=(z>>11)*0x1p-53;z^=z<<13;z^=z>>7;z^=z<<17;double v=(z>>11)*0x1p-53;th[i]+=sig*sqrt(dt)*sqrt(-2*log(u+1e-300))*cos(6.283185307*v);}
 }free(s);free(c);free(C);free(A0);}
