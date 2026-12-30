import {readFileSync,writeFileSync,copyFileSync,readdirSync,existsSync,mkdirSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {extendBank, applyAnnouncement} from './military-update.mjs';
import {removeMilitaryPages} from './remove-military-pages.mjs';
import {installMath} from './math-build.mjs';
import {splitCourses} from './split-courses.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=path=>readFileSync(path,'utf8');
const packed=existsSync('index.html');
const src=packed?'.':'source';
mkdirSync('public',{recursive:true});
mkdirSync('netlify/functions',{recursive:true});
if(existsSync('cloud-function.mjs'))copyFileSync('cloud-function.mjs','netlify/functions/study.mjs');
// Clean only obsolete generated outputs. Never modify the source material.
for(const file of ['doc0.pdf','doc1.pdf','doc2.pdf','math-find.js'])rmSync(join('public',file),{force:true});
// Remove only previously published scan derivatives. Originals stay outside public.
for(const file of readdirSync('public')){
  if(/^[msr]\d{1,2}\.jpg$/.test(file))rmSync(join('public',file));
}
let page=read(join(src,'index.html'));
function patch(a,b){
  if(!page.includes(a))throw Error('Base template mismatch: '+a);
  page=page.replace(a,()=>b);
}
function inject(text){return '<script>\n'+text+'\n</script>'}
const validator=read('validate.mjs').replace('export function validData','function validData').replace(/catch\s*\{/g,'catch(err){');
const browserValidator='(function(){\n'+validator+'\nwindow.studyValidData=validData;\n})();';
const syncCode=read('client-sync.js');
const uiCode=read('account.js');
patch('</style>',read('account.css')+'</style>');
patch('</style>',`
#versionNotice{flex:none;background:#eaf1ff;border-bottom:1px solid #ccdaf8;color:#203f84;font-size:14px}
#versionNotice .wrap{display:flex;align-items:center;gap:10px;min-height:52px;padding:5px 0}
#versionMessage{font-weight:650;margin-right:auto;line-height:1.35}
#versionNotice button{font-weight:600;font-size:14px;border-radius:9px;min-height:40px;padding:0 14px}
#versionLater:hover{background:#dce7fc}
#versionRefresh{color:white;background:#2851ab}
#versionRefresh:hover{background:#1d408d}
@media(max-width:480px){#versionNotice .wrap{gap:5px}#versionNotice button{padding:0 10px}}
@media(max-width:360px){#versionNotice svg{display:none}#versionNotice button{padding:0 7px}}
</style>`);
patch('</header>',`</header>
<section id="versionNotice" aria-label="网站更新" hidden>
<div class="wrap">
<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10A8 8 0 0 0 6 6L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5"/></svg>
<span id="versionMessage" role="status" aria-live="polite">网站有新版本</span>
<button type="button" id="versionLater">稍后提醒</button>
<button type="button" id="versionRefresh">立即刷新</button>
</div></section>`);
patch('id="reviews" data-act="review" aria-label="待复习"></button>',
 'id="reviews" data-act="review" aria-label="待复习"></button><button type="button" id="accountBtn" aria-label="登录或注册">登录</button>');
patch('<script type="application/json" id="apps">',inject(browserValidator)+inject(syncCode)+'<script type="application/json" id="apps">');
patch("const icons={\n book:","const icons={\n user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8.5 6 0 0 1 16 0v2',\n book:");
patch('function state(k){try{return JSON.parse(shared.',"if(window.studySync)window.studySync.attach(shared);\nfunction state(k){try{return JSON.parse(shared.");
patch("function modal(title,body){", "function modal(title,body){\n panel.classList.toggle('accountPanel',title==='学习账号'||title==='我的学习账号');");
patch("学习进度保存在当前浏览器':'浏览器未开放存储，本次记录仅在页面打开时有效')","访客进度保存在当前浏览器':'浏览器未开放存储，本次记录仅在页面打开时有效');\n if(window.accountStamp)window.accountStamp()");
patch('这里按本网站的练习记录统计，保存在当前浏览器。旧版独立网页和其他设备的记录不会自动迁入。','访客记录只保存在当前浏览器。注册登录后，错题、收藏、进度和最近 50 次军理模拟成绩会随账号同步。登录后可在学习账号中选择导入访客记录。');
patch('window.studyReady();</script>',"window.studyReady();</script>\n"+inject(uiCode)+inject(read('roles-ui.js')));
const start=page.indexOf('id="apps">')+'id="apps">'.length;
const end=page.indexOf('</script>',start);
const apps=JSON.parse(page.slice(start,end));
const update=extendBank(apps,JSON.parse(read('history.json')));
apps.j=removeMilitaryPages(apps.j);
const saveMilitary = 'parent.shared.setItem(storeKey,JSON.stringify(S))';
if (!apps.j.includes(saveMilitary)) throw Error('Missing military progress hook');
apps.j=apps.j.replace(saveMilitary,saveMilitary+';if(parent.studyUpdateNotice)parent.studyUpdateNotice()');
apps.j=apps.j.replace("activeExam()?'':btn('resetCheck'","(activeExam()||(parent.studySync&&parent.studySync.status().user))?'':btn('resetCheck'");
apps.j=apps.j.replace('同一浏览器再次打开同一地址可接着练习。隐私模式、换设备、移动文件或清理浏览器数据可能使记录丢失。','登录后自动同步学习进度，跨设备前请确认已同步。访客进度只保存在当前浏览器。');
apps.m=apps.m.replace('确定清空全部 150 张卡片的学习记录吗？','确定清空全部 150 张卡片的学习记录吗？如果已登录，此操作会同步至其他设备。');
apps.m=apps.m.replace('进度保存在当前浏览器本地。','访客进度保存在本机，登录后自动同步。');
page=applyAnnouncement(page,update);
const math={};
page=installMath(page,read,math);
page=splitCourses(page,apps,math,read);
// Site identity and standing notice are independent of rotating course news.
patch('aria-label="期末自习室首页"', 'aria-label="期末自习室首页" aria-describedby="siteCredit"');
patch('</svg>期末自习室</button>', '</svg><span class="siteName">期末自习室<small id="siteCredit">by 祈梨棠</small></span></button>');
patch('<section class="hero">',`<aside id="publicNotice" aria-label="公益公告">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 10v4a1 1 0 0 0 1 1h5l9 4V5L9 9H4a1 1 0 0 0-1 1Zm6-1v6m-4 0 1.8 5h3L8 15m13-5v4"/></svg>
<strong>公告</strong><span>此网站纯公益，禁止用以盈利。</span></aside>
<section class="hero">`);
patch('</style>',`
.brand .siteName{display:flex;flex-direction:column;align-items:flex-start;gap:4px;line-height:1.12}
#siteCredit{font-size:12px;font-weight:550;letter-spacing:.065em;color:#526b92}
#publicNotice{margin-top:17px;display:flex;align-items:center;gap:9px;padding:10px 16px;border-radius:12px;border:1px solid #f1dfb8;background:#fff8e9;color:#754616;font-size:14px;line-height:1.55}
#publicNotice strong{flex:none;color:#844d10}
#publicNotice span{border-left:1px solid #dec9a7;padding-left:12px}
#publicNotice+.hero{margin-top:14px}
@media(max-width:620px){.brand .siteName{gap:2px}#siteCredit{font-size:11px}#publicNotice{margin-top:12px;font-size:13px;gap:6px;padding:9px 11px}#publicNotice span{padding-left:8px}#publicNotice+.hero{margin-top:11px}}
@media(max-width:345px){#publicNotice{padding-inline:8px;font-size:12px}}
</style>`);
patch('</body>',inject(read('update-notice.js'))+'</body>');
// The shell includes the content IDs of all lazy-loaded resources.
// Rebuilding identical content must not prompt everyone to refresh again.
const fingerprint=createHash('sha256').update(page);
for(const path of ['public/_headers','api.mjs','cloud-function.mjs','roster.mjs','roles.mjs','netlify.toml','package.json']){
  fingerprint.update(path).update(readFileSync(path));
}
const version=fingerprint.digest('hex').slice(0,20);
patch('__STUDY_VERSION__',version);
for(const [,attr,code] of page.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(!attr.includes('application/json'))new Function(code);
}
writeFileSync('public/index.html',page);
writeFileSync('public/version.json',JSON.stringify({version}));
copyFileSync('client-sync.js','public/client-sync.js');
console.log('Account edition built:',Buffer.byteLength(page),'bytes ·',update.total,'military questions.');
