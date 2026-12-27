'use strict';
// [title, range label, min, max, initial, step, window, curves, reading guide]
const labs={
 '13':['从两边靠近零点','横坐标 x',-1.8,1.8,-1,.01,[-2,2,-1.2,4.4],['左段 x + 1','右段 x + 2'],'越靠近 0，左段的高度越接近 1，右段越接近 2。两边对不上，极限不存在。'],
 '14':['夹逼出数列的极限','项数 n',2,40,10,1,[0,41,-.65,.65],['数列项','上下界 ±1/n'],'看 aₙ = (−1)ⁿ/n 在两条边界之间振荡。两条边界都趋近于 0。'],
 '16':['为什么 sin x / x 趋近于 1','角度 x（弧度）',0,2.5,1.55,.01,[-.38,2.9,-.4,2.8],['y = sin x','y = x'],'把滑块拖向 0，两条曲线在原点附近几乎重合。比较同一横坐标处两个高度的比。'],
 '17':['二阶小量有多小','横坐标 x',0,2,1.45,.01,[-2.2,2.2,-.25,2.5],['y = 1 − cos x','y = x² / 2'],'向 0 靠近时，比值趋近 1。只在同一趋近条件下使用等价替换。'],
 '21':['从割线到切线','增量 h',-1.6,1.3,1.1,.01,[-1.3,2.5,-1,5.6],['y = x²','割线','切线'],'固定点 (1, 1)，拖动第二点。割线斜率等于 2 + h，h 趋于 0 时得到切线斜率 2。'],
 '22':['切线和法线如何转动','切点 x',-1.9,1.9,.85,.01,[-3.72,3.72,-.72,2.6],['y = x² / 2','切线','法线'],'切线斜率等于切点的横坐标。移到原点，切线水平，法线竖直。'],
 '27':['用直线估计曲线的变化','增量 Δx',-1,1.3,.95,.01,[-.25,2.5,-1,5.8],['y = x²','线性近似','近似误差'],'在 x = 1 处用切线代替曲线。Δx 缩小一半，误差就变成原来的四分之一。'],
 '31':['平行于弦的切线','右端点 b',.5,3.4,2.6,.01,[-.5,3.7,-1.2,12.6],['y = x²','端点连线','平行切线'],'左端点固定为 0。弦斜率为 b，在区间内部找 2ξ = b 的点。'],
 '33':['多项式逼近指数函数','展开阶数 n',0,7,2,1,[-2.6,2.1,-1,8],['y = eˣ','麦克劳林多项式'],'增加阶数，比较橙点和紫点。离展开点 0 越近，低阶近似往往就够用。'],
 '34':['用导数符号找极值','横坐标 x',-2.15,2.15,-1.4,.01,[-2.4,2.4,-13.8,13.8],['y = x³ − 3x','导数 3x² − 3','二阶导数 6x'],'从左到右看斜率变化。在 −1 处由正变负，在 1 处由负变正。'],
 '36':['凹凸改变与拐点','横坐标 x',-1.45,1.45,.92,.01,[-1.9,1.9,-4.5,4.5],['y = x³','切线'],'检查二阶导数 6x 在原点两侧的符号。这里由负变正，原点是拐点。'],
 '41':['原函数为什么要加 C','积分常数 C',-3,3,1,.1,[-2.7,2.7,-3.8,7.8],['F = x² + C','F = x²','同一横坐标处的切线'],'上下移动抛物线。无论怎样平移，x = 1 处的斜率都为 2。'],
 '51':['用小矩形累加面积','矩形数 n',1,60,6,1,[-.12,1.13,-.15,1.18],['y = x²','右端点矩形'],'把 [0,1] 等分，每段取右端点的高度。曲线递增，这组矩形的面积和从上方逼近 1/3。'],
 '54':['上限移动时面积如何变','积分上限 x',0,3,2,.01,[-.28,3.5,-.3,3.7],['f(t) = t² / 3','累积面积'],'拖动右边界。面积的变化率等于此处的函数高度，别把面积和高度混为一谈。'],
 '57':['奇函数的有向面积','对称端点 a',.1,2.3,1.7,.01,[-2.65,2.65,-2.75,2.75],['y = x','正贡献','负贡献'],'负半轴下方贡献为负，正半轴上方贡献为正。两块抵消，几何面积仍大于 0。'],
 '61':['两条曲线之间的面积','切片位置 x',0,1,.55,.01,[-.15,1.25,-.15,1.25],['上边界 y = x','下边界 y = x²','切片高度'],'先找交点 0 和 1，再按上减下写出切片高度 x − x²。把切片加起来，面积是 1/6。'],
 '62':['极坐标扇形怎么扫过','终止角 θ / π',0,2,.75,.01,[-1.48,1.48,-1.25,1.25],['单位圆','扫过的扇形'],'每个小扇形的面积约为 r²Δθ / 2。半径为 1，转过一整圈时面积达到 π。'],
 '63':['圆盘法与旋转体','截面位置 x',0,1,.65,.01,null,['旋转轮廓 y = x','垂直于 x 轴的圆盘'],'直线 y = x 下方的三角形绕 x 轴旋转，得到圆锥。截面半径是 x，截面积是 πx²。'],
 '65':['用折线逼近弧长','分段数 n',1,36,4,1,[-.12,1.14,-.15,1.15],['y = x²','逼近折线'],'在 [0,1] 上等分，用小弦长求和。从一条直线开始，观察折线长度逼近真实弧长。']
};
const colors=['#6249be','#087f7a','#ca611d'],[purple,teal,orange]=colors;
const round=(v,k=3)=>{const a=Number(v.toFixed(k));return (a===0?0:a).toString().replace('-','−')};
function picture(id,p){
  const [title,,,,,,bounds]=labs[id], W=500,H=236;
  let shapes='',metric='';
  const line=(x,y,u,v,c,width=2,dash='')=>{shapes+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-width="'+width+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>'};
  const text=(x,y,t,anchor='middle',c='#657186')=>{shapes+='<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-family="Arial, sans-serif" font-size="15" fill="'+c+'">'+t+'</text>'};
  const dot=(x,y,c,empty=false)=>{shapes+='<circle cx="'+x+'" cy="'+y+'" r="5.2" stroke-width="2" stroke="'+(empty?c:'white')+'" fill="'+(empty?'white':c)+'"/>'};
  const path=(d,c,w=2.7,fill='none',dash='')=>{shapes+='<path d="'+d+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>'};
  const grid='#e3e8f0',edge='#aeb8c9',f=(x)=>round(x,4);
  if(id==='6a')return solid(p);
  if(id==='63'){
    const section=(u,c,w=1.1,fill='none')=>{shapes+='<ellipse cx="'+(70+330*u)+'" cy="117" rx="'+(42*u)+'" ry="'+(93*u)+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'"/>'};
    for(let i=1;i<=9;i++)section(i/10,'#ddd9f4');
    section(1,purple,2.3,'#806be410');
    line(70,117,400,24,purple,2.6);line(70,117,400,210,purple,2.6);
    line(39,117,472,117,edge,1.8,'5 5');text(483,121,'x');
    text(66,138,'0');text(398,136,'1');section(p,teal,2.8,'#128f8750');
    line(70+330*p,117,70+330*p,117-93*p,teal,3);
    dot(70+330*p,117,teal);
    text(68+330*p,106-93*p,'r = '+round(p),'middle',teal);
    metric='截面积 ≈ '+f(Math.PI*p*p)+'　总体积 = π / 3';
  }else{
    const [lo,hi,bottom,top]=bounds;
    const sx=id==='62'?79:(W-56)/(hi-lo),sy=id==='62'?79:(H-38)/(top-bottom);
    const X=x=>+(W/2+(x-(hi+lo)/2)*sx).toFixed(2),Y=y=>+(H/2-(y-(top+bottom)/2)*sy).toFixed(2);
    const xy=(x,y)=>X(x)+' '+Y(y);
    const pt=(x,y,c=purple,open)=>dot(X(x),Y(y),c,open);
    const seg=(x,y,u,v,c,w=2.3,d)=>line(X(x),Y(y),X(u),Y(v),c,w,d);
    function trace(xyFn,l,r,n=120){
      let d='';for(let j=0;j<=n;j++){const t=l+(r-l)*j/n;d+=(j?' L':' M')+xy(...xyFn(t))}
      return d;
    }
    const curve=(fn,c=purple,l=lo,r=hi,n)=>path(trace(x=>[x,fn(x)],l,r,n),c);
    const area=(fn,l,r,c)=>path(trace(x=>[x,fn(x)],l,r,80)+'L'+xy(r,0)+'L'+xy(l,0)+'Z','none',0,c+'32');
    const tan=(x,y,k,c=teal)=>seg(lo,y+(lo-x)*k,hi,y+(hi-x)*k,c,2.5);
    const vertical=(x,y)=>seg(x,0,x,y,edge,1.6,'4 4');
    const square=x=>x*x, cube=x=>x*x*x;
    const step=(span,num)=>[.1,.2,.25,.5,1,2,3,4,5,10].find(v=>span/v<num)||10;
    const dx=step(hi-lo,8),dy=step(top-bottom,6);
    for(let x=Math.ceil(lo/dx)*dx;x<hi;x+=dx)if(Math.abs(x)>.001){
      seg(x,bottom,x,top,grid,1);text(X(x),Math.min(H-4,Y(0)+17),round(x,2));
    }
    for(let y=Math.ceil(bottom/dy)*dy;y<top;y+=dy)if(Math.abs(y)>.001){
      seg(lo,y,hi,y,grid,1);text(X(0)-7,Y(y)+5,round(y,2),'end');
    }
    seg(lo,0,hi,0,edge,1.4);seg(0,bottom,0,top,edge,1.4);
    text(X(hi)+12,Y(0)+5,id==='14'?'n':id==='54'?'t':'x');text(X(0),Y(top)-5,'y');
    shapes+='<svg x="5" y="4" width="490" height="228" viewBox="5 4 490 228" overflow="hidden">';
    switch(id){
      default:metric=extraChart(id,p,{curve,pt,path,area,tan,seg,xy,trace,vertical,f,text,X,Y,lo,hi,top,bottom});break;
      case '13':curve(x=>1+x,purple,lo,0);curve(x=>x+2,teal,0,hi);pt(0,1,purple,true);pt(0,2,teal);
        vertical(p,p+(p<0?1:2));pt(p,p+(p<0?1:2),p<0?purple:teal);metric='f(x) = '+f(p+(p<0?1:2))+'　左极限 1，右极限 2';break;
      case '14':curve(x=>1/x,teal,2,40);curve(x=>-1/x,teal,2,40);
        for(let i=2;i<=p;i++)pt(i,(i%2?-1:1)/i);
        metric='第 '+p+' 项 = '+f((p%2?-1:1)/p)+'　绝对值 ≤ '+round(1/p,5);break;
      case '16':case '17':{
        const a=id==='16'?Math.sin:x=>1-Math.cos(x),b=id==='16'?x=>x:x=>x*x/2;
        curve(b,teal);curve(a);vertical(p,b(p));seg(p,a(p),p,b(p),orange,3);pt(p,b(p),teal);pt(p,a(p));
        metric=p===0?'x = 0 时原比值无定义，极限是 1':(id==='16'?'sin x / x':'(1 − cos x) / (x²/2)')+' ≈ '+round(a(p)/b(p),6);break;
      }
      case '21':case '27':{
        const b=1+p;curve(square);tan(1,1,2,id==='21'?orange:teal);vertical(b,b*b);
        if(id==='21'){tan(1,1,2+p);metric=p===0?'割线退化，切线斜率为 2':'割线斜率 '+f(2+p)+'　切线斜率 2'}
        else {seg(b,1+2*p,b,b*b,orange,4);pt(b,1+2*p,teal);metric='dy = '+f(2*p)+'　Δy = '+f(b*b-1)+'　误差 '+f(p*p)}
        pt(1,1);pt(b,b*b,id==='21'?teal:purple);break;
      }
      case '22':curve(x=>x*x/2);tan(p,p*p/2,p);if(p===0)seg(0,bottom,0,top,orange);else tan(p,p*p/2,-1/p,orange);pt(p,p*p/2);
        metric='切线斜率 '+f(p)+(p?'　法线斜率 '+f(-1/p):'　法线 x = 0');break;
      case '31':curve(square);seg(0,0,p,p*p,teal);tan(p/2,p*p/4,p,orange);pt(0,0,teal);pt(p,p*p,teal);pt(p/2,p*p/4,orange);metric='ξ = '+f(p/2)+'　两条直线的斜率都是 '+f(p);break;
      case '33':{
        const poly=x=>{let v=1,s=1;for(let j=1;j<=p;j++){v*=x/j;s+=v}return s};
        curve(Math.exp);curve(poly,teal);vertical(1.8,Math.exp(1.8));pt(1.8,poly(1.8),orange);pt(1.8,Math.exp(1.8));metric='x = 1.8 处　误差 ≈ '+round(Math.exp(1.8)-poly(1.8),6);break;
      }
      case '34':case '36':{
        const a=id==='34'?3:0,y=cube(p)-a*p,s=3*p*p-a;
        curve(x=>cube(x)-a*x);if(a){curve(x=>3*x*x-3,teal);curve(x=>6*x,orange);vertical(p,y);pt(p,s,teal);pt(p,6*p,orange)}else tan(p,y,s);
        if(a){pt(-1,2,purple);pt(1,-2,purple)}
        pt(p,y);metric=a?'一阶 '+f(s)+'　二阶 '+f(6*p)+'　'+(s>0?'递增':s<0?'递减':'极值点'):'二阶导数 '+f(6*p)+'　'+(p===0?'拐点':p<0?'切线在曲线上方':'切线在曲线下方');break;
      }
      case '41':curve(square,teal);curve(x=>square(x)+p);tan(1,1+p,2,orange);pt(1,1+p);metric='F(1) = '+f(1+p)+'　F′(1) = 2';break;
      case '51':case '65':{
        let len=0;
        for(let k=0;k<p;k++){
          const x=k/p,y=(k+1)/p;
          if(id==='51')path('M'+xy(x,0)+'L'+xy(x,y*y)+'L'+xy(y,y*y)+'L'+xy(y,0)+'Z',teal,1.1,teal+'25');
          else len+=Math.hypot(y-x,y*y-x*x);
        }
        curve(square,purple,0,1);
        if(id==='65'){curve(square,teal,0,1,p);for(let k=0;k<=p;k++)pt(k/p,square(k/p),teal)}
        metric=id==='51'?'矩形和 '+round((p+1)*(2*p+1)/(6*p*p),5)+'　精确值 1/3':'折线长 '+round(len,5)+'　弧长约 1.47894';break;
      }
      case '54':area(x=>x*x/3,0,p,teal);curve(x=>x*x/3);seg(p,0,p,p*p/3,teal,3);pt(p,p*p/3);metric='面积 '+f(cube(p)/9)+'　面积变化率 '+f(p*p/3);break;
      case '57':area(x=>x,-p,0,orange);area(x=>x,0,p,teal);curve(x=>x);vertical(p,p);vertical(-p,-p);metric='定积分 = 0　几何面积 = '+f(p*p);break;
      case '61':path(trace(x=>[x,x*x],0,1)+'L'+xy(0,0)+'Z','none',0,purple+'18');path(trace(x=>[x,x*x],0,p)+'L'+xy(p,p)+'Z','none',0,purple+'32');curve(x=>x);curve(square,teal);
        seg(p,p*p,p,p,orange,4);pt(p,p,orange);pt(p,p*p,orange);metric='切片高度 '+f(p-p*p)+'　已扫面积 '+f(p*p/2-cube(p)/3);break;
      case '62':{
        const pair=t=>[Math.cos(t),Math.sin(t)],a=p*Math.PI;
        path(trace(pair,0,a)+'L'+xy(0,0)+'Z',teal,1.8,teal+'30');path(trace(pair,0,Math.PI*2),purple);pt(...pair(a),teal);metric='扇形面积 '+f(a/2)+'　占整圆 '+round(p*50)+'%';break;
      }
    }
    shapes+='</svg>';
  }
  return {svg:'<svg viewBox="0 0 500 236" role="img" aria-label="'+title+'" width="100%" xmlns="http://www.w3.org/2000/svg">'+shapes+'</svg>',metric};
}
