'use strict';
// More single-variable experiments. The view boxes use mathematical coordinates.
Object.assign(labs,{
 '12':['反函数沿对角线对称','原函数的 x',0,2,1.4,.01,[-2.1,6.1,-.28,4.1],['y = x²，x ≥ 0','反函数 √x','y = x'],'交换同一个点的横、纵坐标，得到反函数上的点。只取抛物线的右半边，保证一一对应。'],
 '18':['补上缺口能否连续','补入 f(1)',-1,4,0,.1,[-2,3,-1.35,4.65],['y = x + 1','补入的函数值'],'(x² − 1)/(x − 1) 在 1 处无定义。移动绿色实心点到 2，使它与极限重合。'],
 '19':['二分法定位唯一零点','对半次数',0,12,3,1,[-.1,1.12,-1.27,1.3],['x³ + x − 1','保留区间','中点'],'函数连续且严格递增，端点异号。每次保留两端异号的半段，缩小零点的范围。'],
 '1a':['递推数列的蛛网图','迭代次数',0,8,2,1,[-1.9,5.1,-.2,3.55],['y = √(6+x)','y = x','迭代路径'],'从 a₁ = 1 竖直到曲线，再水平到对角线，将本次输出当作下一次输入。图形帮助猜极限，还要证明单调有界。'],
 '1b':['阶数与消失速度','正数 x',.01,1,.5,.01,[-.08,1.15,-.1,1.22],['x','x²','x³'],'将 x 向左拖近 0，比较 x²/x 和 x³/x²。两个比值都趋于零，分子是比分母高阶的无穷小。'],
 '2a':['原函数与反函数的斜率','切点横坐标',.22,1.85,1.28,.01,[-2,5.8,-.45,3.72],['y = x²，x > 0','反函数 √x','两条切线'],'在对应的两点读斜率。原函数导数非零时，反函数的导数是它的倒数。'],
 '2d':['定价、弹性和总收益','价格 p',1,59,22,.5,[-4,66,-5,68],['需求量 60 − p','收益 ÷ 15','当前价格'],'需求函数 Q = 60 − p。收益曲线按比例缩小显示。价格从低到高，需求价格弹性的绝对值经过 1，收益先增后减。'],
 '3a':['驻点一定是极值点吗','横坐标 x',-1.3,1.3,.65,.01,[-1.6,1.6,-2.6,2.6],['x²','x³','水平切线'],'在 0 处两条曲线的切线都水平。抛物线在此折返，三次函数仍一直递增。'],
 '3e':['参数改变驻点个数','参数 a',-1,2,1,.01,[-2.4,2.4,-6.4,6.4],['x³ − 3ax','导数 3(x² − a)','极值点'],'调节 a，观察导数曲线和横轴的交点。a = 0 时两个交点合并，原函数的驻点不再是极值点。'],
 '35':['成本、收益与利润','产量 q',0,10,4,.1,[-.5,10.6,-24,111],['总收益 20q − q²','总成本 12 + 6q','利润差额'],'看同一产量下两条曲线的纵向差。边际收益等于边际成本时，还要比较端点并确认是最大值。'],
 '37':['曲线贴近哪条斜线','横坐标 x',.25,10,1.6,.01,[-1,11,-1,12],['x + 1/x','渐近线 y = x','两者差值'],'正半轴上 x 越大，曲线与直线的纵向差 1/x 越小。x 从右侧趋于 0 时，函数值向正无穷增大。'],
 '38':['含参方程有几个实根','水平线高度 a',-3,3,.6,.02,[-2.4,2.4,-4,4],['x³ − 3x','y = a','不同交点'],'每个不同交点对应一个实根。把直线移到局部最高点或最低点，注意切点只能算一次。'],
 '42':['凑微分时面积怎样对应','上限 b',0,1,.72,.01,[-.08,2.4,-.14,4.4],['2x(1 + x²)','u','当前上限'],'紫色是从 0 到 b 的面积，绿色是从 1 到 1+b² 的面积。令 u = 1+x²，两块形状不同，面积始终相同。'],
 '52':['积分中值的等面积矩形','矩形高 h',0,1,.6,.001,[-.1,1.2,-.1,1.22],['x²','矩形','矩形与曲线相交处'],'曲线下方的面积是 1/3。把矩形高度调到接近 1/3，交点的横坐标就接近积分中值点。'],
 '55':['三角换元重画积分区间','角度 θ / π',0,.5,.32,.005,[-.14,3.3,-.2,1.33],['√(1 − x²)','cos²t','积分上限'],'令 x = sin t，微分再带入一个 cos t。右图的横坐标从虚线处重新记为 0，两块阴影等面积。'],
 '58':['反常积分收敛有多慢','积分上限 b',1,20,6,.1,[-1,21,-.13,1.16],['1/x','1/x²','截断线'],'两条曲线都趋于 0。比较从 1 到 b 的面积，前者像 ln b 一样不断增大，后者逼近 1。'],
 '6a':['旋转体实验室','旋转角度',0,360,285,1,null,['外侧曲面','内侧曲面','旋转轴'],'区域由 y = x 与 y = x² 围成。切换旋转轴，再拖动图形旋转视角，比较同一块区域扫出的立体。'],
 '6b':['两条曲线交换上下位置','切片位置 x',-1,1,.48,.01,[-1.22,1.22,-1.3,1.3],['x','x³','切片'],'在 −1、0、1 处相交。经过 0 后上、下边界互换，求面积必须分段或对高度差取绝对值。'],
 '6c':['买卖双方各有多少剩余','成交量 q',0,4,2.6,.05,[-.52,6.4,-1,11],['需求价 10 − q','供给价 2 + q','均衡价格 6'],'假设按均衡价格 6，从左向右依次成交。上方是消费者剩余，下方是生产者剩余。拖到 4 达到市场均衡。'],
 '6d':['圆锥侧面如何展开','截取长度 b',0,1,.7,.01,[-1.25,4.42,-1.27,1.27],['母线 y = x','展开的扇形','截面半径'],'右侧按比例缩小展示以母线长为半径的扇形，弧长等于底面周长。只算侧面，不含底面圆盘。']
});
let orbit={az:.55,fall:.32,axis:0};

function solid(p){
 const a=orbit.axis,angle=p*Math.PI/180,co=Math.cos,si=Math.sin;
 // Rotate a continuous family of circular rings, then use an orthographic projection.
 const view=(x,r,t)=>{
   const u=x-.5,y=r*co(t),z=r*si(t);
   const c=co(orbit.az),s=si(orbit.az),c2=co(orbit.fall),s2=si(orbit.fall);
   const h=u*c-z*s,d=u*s+z*c,v=y*c2-d*s2,depth=y*s2+d*c2;
   const k=a===1?49:89;
   return [250+h*k,118-v*k,depth];
 };
 const radius=(u,outer)=>a===2?(outer?Math.sqrt(u):u):(outer?u:u*u)+a;
 const point=(u,t,outer)=>view(u,radius(u,outer),t);
 const coord=q=>q[0].toFixed(1)+','+q[1].toFixed(1);
 const faces=[];
 const face=(pts,color,stroke='none',w=.6)=>faces.push([pts.reduce((v,x)=>v+x[2],0)/pts.length,'<polygon points="'+pts.map(coord).join(' ')+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="'+w+'"/>']);
 const nx=14,nt=Math.max(1,Math.ceil(p/10));
 for(let i=0;i<nx;i++){
   const u=i/nx,b=(i+1)/nx;
   for(const t of p===0?[0]:p===360?[]:[0,angle])face([point(u,t,1),point(b,t,1),point(b,t,0),point(u,t,0)],'#ffdca9','#ce8738');
   if(p>0)for(let j=0;j<nt;j++){
    const l=j/nt*angle,r=(j+1)/nt*angle;
    for(const outer of [0,1]){
      const light=50+13*co(l-.3)+6*si(orbit.az+l);
      face([point(u,l,outer),point(b,l,outer),point(b,r,outer),point(u,r,outer)],'hsla('+(outer?253:173)+',58%,'+light+'%,.70)',outer?'#6147a8':'#057b73',.32);
    }
   }
 }
 const axis=coord(view(-2,0,0))+' '+coord(view(3,0,0));
 const value=[2/15,7/15,1/6][a];
 const metric='绕 '+['x 轴','y = −1','y 轴'][a]+'　已扫体积 ≈ '+round(Math.PI*value*p/360,4)+'　整周 '+['2π/15','7π/15','π/6'][a];
 return {svg:'<svg width="100%" viewBox="0 0 500 236" role="img" aria-label="两曲线围成的区域旋转成体">'+faces.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')+'<polyline fill="none" stroke="'+orange+'" stroke-width="2" stroke-dasharray="6 5" points="'+axis+'"/></svg>',metric};
}
function extraChart(id,p,tools){
 const {curve,pt,path,area,tan,seg,xy,trace,vertical,f,text,X,Y,lo,hi,top,bottom}=tools;
 const sq=x=>x*x,cub=x=>x*x*x;
 const gap=(fn,other,a,b,color)=>path(trace(x=>[x,fn(x)],a,b)+trace(x=>[x,other(x)],b,a).replace('M','L')+'Z','none',0,color+'31');
 switch(id){
 case '12':case '2a':
   curve(sq,purple,0,2.1);curve(Math.sqrt,teal,0,hi);
   if(id==='12'){curve(x=>x,orange);seg(p,p*p,p*p,p,orange,2,'5 5')}
   else{tan(p,p*p,2*p,orange);tan(p*p,p,1/(2*p),orange)}
   pt(p,p*p);pt(p*p,p,teal);
   return id==='12'?'原图上的点 ('+f(p)+', '+f(p*p)+')　对应 ('+f(p*p)+', '+f(p)+')':'原函数斜率 '+f(2*p)+'　反函数斜率 '+f(1/(2*p));
 case '18':
   curve(x=>x+1);pt(1,2,purple,true);pt(1,p,teal);
   return '极限 = 2　'+(p===2?'此时连续':'与补值相差 '+f(Math.abs(p-2)));
 case '19':{
   const g=x=>cub(x)+x-1;let a=0,b=1;
   for(let i=0;i<p;i++){const c=(a+b)/2;if(g(c)<0)a=c;else b=c}
   const x=(a+b)/2;
   gap(()=>top,()=>bottom,a,b,teal);curve(g);seg(a,0,b,0,teal,6);vertical(x,g(x));pt(x,g(x),orange);
   return '区间 ['+round(a,6)+', '+round(b,6)+']　长度 '+round(b-a,6);
 }
 case '1a':{
   const g=x=>Math.sqrt(6+x);curve(g);curve(x=>x,teal);
   let x=1,y=0;
   for(let k=0;k<p;k++){let b=g(x);seg(x,y,x,b,orange);seg(x,b,b,b,orange);x=y=b}
   pt(x,y,orange);return '第 '+(p+1)+' 项 ≈ '+round(x,7)+'　极限为 3';
 }
 case '1b':curve(x=>x,purple,0,1);curve(sq,teal,0,1);curve(cub,orange,0,1);vertical(p,p);pt(p,p);pt(p,p*p,teal);pt(p,cub(p),orange);return 'x² = '+f(p*p)+'　x³ = '+round(cub(p),6)+'　x³/x² = '+f(p);
 case '2d':curve(x=>60-x,purple,0,60);curve(x=>x*(60-x)/15,teal,0,60);seg(p,0,p,62,orange,1.6);pt(p,60-p);pt(p,p*(60-p)/15,teal);
   return '弹性绝对值 '+f(p/(60-p))+'　总收益 '+f(p*(60-p))+(p===30?'（最高）':'');
 case '3a':curve(sq);curve(cub,teal);seg(lo,0,hi,0,orange);pt(p,p*p);pt(p,p*p*p,teal);
   return 'x² 的斜率 '+f(2*p)+'　x³ 的斜率 '+f(3*p*p)+(p===0?'　仅 x² 取极小值':'');
 case '3e':curve(x=>cub(x)-3*p*x);curve(x=>3*(x*x-p),teal);
   if(p>0)for(let u of [-Math.sqrt(p),Math.sqrt(p)]){pt(u,-2*p*u,orange);vertical(u,-2*p*u)}
   return p>0?'极大点 x = '+f(-Math.sqrt(p))+'　极小点 x = '+f(Math.sqrt(p)):p===0?'只有一个驻点，无极值':'导数恒正，没有驻点';
 case '35':{
   const r=x=>20*x-x*x,c=x=>12+6*x;
   curve(r,purple,0,10);curve(c,teal,0,10);seg(p,c(p),p,r(p),orange,4);pt(p,r(p));pt(p,c(p),teal);return '利润 '+f(r(p)-c(p))+'　边际利润 '+f(14-2*p)+'　最大利润 37';
 }
 case '37':curve(x=>x+1/x,purple,.075,hi);curve(x=>x,teal);seg(p,p,p,p+1/p,orange,3);pt(p,p+1/p);pt(p,p,teal);return '两线相差 1/x ≈ '+f(1/p);
 case '38':{
  const g=x=>cub(x)-3*x-p;curve(x=>g(x)+p);seg(lo,p,hi,p,teal);
  let roots=[];
  for(const [l,r] of [[lo,-1],[-1,1],[1,hi]]){
   if(g(l)*g(r)>0)continue;
   let a=l,b=r;
   for(let i=0;i<42;i++){const c=(a+b)/2;if(g(a)*g(c)<=0)b=c;else a=c}
   const u=(a+b)/2;
   if(roots.every(v=>Math.abs(v-u)>.0001)){roots.push(u);pt(u,p,orange)}
  }
  return roots.length+' 个不同实根　x ≈ '+roots.map(v=>f(v)).join('，');
 }
 case '42':{
   const h=x=>2*x*(1+x*x),b=1+p*p;
   area(h,0,p,purple);area(x=>x,1,b,teal);curve(h,purple,0,1);curve(x=>x,teal,1,2);
   pt(p,h(p),orange);pt(b,b,orange);return 'u 上限 '+f(b)+'　两块面积均为 '+f((b*b-1)/2);
 }
 case '52':area(()=>p,0,1,teal);curve(sq,purple,0,1);seg(0,p,1,p,teal);pt(Math.sqrt(p),p,orange);return '矩形面积 '+f(p)+'　曲线下面积 1/3　横坐标 '+f(Math.sqrt(p));
 case '55':{
   const a=p*Math.PI,x=Math.sin(a),g=t=>Math.sqrt(Math.max(0,1-t*t)),h=t=>sq(Math.cos(t-1.5));
   area(g,0,x,purple);area(h,1.5,1.5+a,teal);curve(g,purple,0,1);curve(h,teal,1.5,1.5+Math.PI/2);
   seg(1.5,0,1.5,1.2,teal,1.6,'5 4');pt(x,g(x),orange);pt(1.5+a,h(1.5+a),orange);
   return 'x = '+f(x)+'　换元前后面积 '+f(a/2+Math.sin(2*a)/4);
 }
 case '58':area(x=>1/x,1,p,purple);area(x=>1/x/x,1,p,teal);curve(x=>1/x,purple,1,hi);curve(x=>1/x/x,teal,1,hi);seg(p,0,p,1,orange);return 'ln b ≈ '+f(Math.log(p))+'　1 − 1/b = '+f(1-1/p);
 case '6b':gap(x=>x,cub,-1,0,teal);gap(x=>x,cub,0,1,purple);curve(x=>x);curve(cub,teal);seg(p,p,p,cub(p),orange,4);pt(p,p,orange);pt(p,cub(p),orange);
  return '高度 |x − x³| = '+f(Math.abs(p-cub(p)))+'　总面积 1/2';
 case '6c':gap(x=>10-x,()=>6,0,p,purple);gap(x=>2+x,()=>6,0,p,teal);curve(x=>10-x,purple,0,6);curve(x=>2+x,teal,0,6);seg(0,6,hi,6,orange);pt(4,6,orange);
  return '消费者剩余 '+f(4*p-p*p/2)+'　生产者剩余 '+f(4*p-p*p/2);
 case '6d':{
   const r=p*Math.SQRT2,theta=Math.PI/Math.SQRT2;
   curve(x=>x,purple,0,p);curve(x=>-x,purple,0,p);seg(p,-p,p,p,orange);
   path(trace(t=>[2.25-.68*r*Math.cos(t),.68*r*Math.sin(t)],-theta,theta)+'L'+xy(2.25,0)+'Z',teal,1.9,teal+'30');
   return '母线长 '+f(r)+'　侧面积 πb²√2 ≈ '+f(Math.PI*p*r);
 }
 }
}
