'use strict';
const esc=x=>String(x).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
// Small, offline TeX subset for the authored exercises. The build checks all commands.
const mathCache=new Map();
function equation(input) {
  if(mathCache.has(input))return mathCache.get(input);
  const tok=input.replace(/\\(?:left|right|displaystyle|textstyle|bigg?[lr]?)(?![a-zA-Z])/g,'').match(/\\[a-zA-Z]+|\\.|[^\s]/gu)||[];
  const named={pi:'π',theta:'θ',alpha:'α',beta:'β',gamma:'γ',Delta:'Δ',delta:'δ',xi:'ξ',eta:'η',zeta:'ζ',lambda:'λ',mu:'μ',rho:'ρ',phi:'φ',varphi:'φ',varepsilon:'ε',epsilon:'ε',omega:'ω',tau:'τ',sigma:'σ',ell:'ℓ'};
  const signs={to:'→',rightarrow:'→',Rightarrow:'⇒',Leftrightarrow:'⇔',implies:'⇒',iff:'⇔',leftarrow:'←',mapsto:'↦',approx:'≈',sim:'∼',simeq:'≃',equiv:'≡',le:'≤',ge:'≥',lt:'<',gt:'>',leq:'≤',geq:'≥',ne:'≠',neq:'≠',pm:'±',mp:'∓',times:'×',div:'÷',cdot:'·',cdots:'⋯',ldots:'…',dots:'…',in:'∈',notin:'∉',cup:'∪',cap:'∩',subset:'⊂',subseteq:'⊆',forall:'∀',exists:'∃',perp:'⊥',infty:'∞',lvert:'|',rvert:'|',vert:'|',int:'∫',sum:'∑',prod:'∏',prime:'′',circ:'∘',emptyset:'∅',setminus:'∖',quad:'　',qquad:'　　','{':'{','}':'}','|':'‖','%':'%','[':'[',']':']'};
  const wrap=(tag,x)=>'<'+tag+'>'+x+'</'+tag+'>';
  let i=0;
  function group(end){
    let pieces='';
    while(i<tok.length && tok[i]!==end) {
      const start=tok[i];
      let el=atom(false),sub='',sup='';
      while(i<tok.length&&['^','_'].includes(tok[i])){
        const marker=tok[i++];
        if(marker==='^')sup=atom(true);else sub=atom(true);
      }
      if(sub||sup){
        const below=['\\lim','\\sum','\\prod'].includes(start);
        el=wrap(below?(sub&&sup?'munderover':sub?'munder':'mover'):(sub&&sup?'msubsup':sub?'msub':'msup'),el+sub+sup);
      }
      pieces+=el;
    }
    if(end&&tok[i++]!==end)throw Error('Unclosed group: '+input);
    return wrap('mrow',pieces);
  }
  function atom(single){
    let v=tok[i++];
    if(!v || v==='}')throw Error('Unexpected token: '+input);
    if(v==='{')return group('}');
    if(v[0]==='\\'){
      const k=v.slice(1);
      if(['frac','tfrac','dfrac'].includes(k))return wrap('mfrac',atom(true)+atom(true));
      if(k==='sqrt'){
        if(tok[i]==='['){i++;const index=group(']');return wrap('mroot',atom(true)+index)}
        return wrap('msqrt',atom(true));
      }
      if(k==='overline'||k==='bar'||k==='vec')return wrap('mover',atom(true)+wrap('mo',k==='vec'?'→':'¯'));
      if(['mathrm','mathit','mathbf','mathbb','text','operatorname'].includes(k)){
        if(tok[i]!=='{')return atom(true);
        const a=++i;while(i<tok.length&&tok[i]!=='}')i++;
        const t=tok.slice(a,i++).join('');
        const letter=k==='mathbb'?({R:'ℝ',N:'ℕ',Z:'ℤ',Q:'ℚ'})[t]:null;
        return '<mi mathvariant="normal">'+esc(letter||t)+'</mi>';
      }
      if(Object.prototype.hasOwnProperty.call(named,k))return wrap('mi',named[k]);
      if(Object.prototype.hasOwnProperty.call(signs,k))return '<mo'+(['int','sum','prod'].includes(k)?' largeop="true"':'')+'>'+esc(signs[k])+'</mo>';
      if(/^(sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|arccot|ln|lg|log|lim|exp|max|min|sgn|sinh|cosh|arctg|sup|inf)$/.test(k))return wrap('mi',k);
      if([',','!',';',':',' ','limits'].includes(k))return k==='!'||k==='limits'?'':'<mspace width="0.2em"/>';
      throw Error('Unsupported formula command '+k+': '+input);
    }
    if(/[0-9]/.test(v)){
      if(!single)while(i<tok.length&&/^[0-9.]$/.test(tok[i]))v+=tok[i++];
      return wrap('mn',v);
    }
    if(/[A-Za-z\u0370-\u03ff]/.test(v))return wrap('mi',v);
    if(v==="'"||v==='′'){let count=1;while(tok[i]==="'"||tok[i]==='′'){i++;count++}return '<mo lspace="0em" rspace="0em">'+'′'.repeat(count)+'</mo>'}
    return wrap('mo',esc(v==='-'?'−':v));
  }
  const result='<span class="eq"><math xmlns="http://www.w3.org/1998/Math/MathML" display="inline" displaystyle="true">'+group()+'</math></span>';
  mathCache.set(input,result);return result;
}
const fmt=str=>str.split('$').map((s,i)=>i%2?equation(s):esc(s)).join('');
