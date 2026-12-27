import {readFileSync,writeFileSync,copyFileSync,readdirSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {extendBank, applyAnnouncement} from './military-update.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=path=>readFileSync(path,'utf8');
const packed=existsSync('index.html');
const src=packed?'.':'source';
mkdirSync('public',{recursive:true});
mkdirSync('netlify/functions',{recursive:true});
if(existsSync('cloud-function.mjs'))copyFileSync('cloud-function.mjs','netlify/functions/study.mjs');
if(packed)for(const file of readdirSync(src))if(/^(doc[012]\.pdf|[msr]\d{1,2}\.jpg)$/.test(file))copyFileSync(file,'public/'+file);
const resources=readdirSync('public').filter(file=>/^(doc[012]\.pdf|[msr]\d{1,2}\.jpg)$/.test(file));
if(resources.length!==130)throw Error('Expected 127 original pages and 3 PDFs');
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
patch('id="reviews" data-act="review" aria-label="待复习"></button>',
 'id="reviews" data-act="review" aria-label="待复习"></button><button type="button" id="accountBtn" aria-label="登录或注册">登录</button>');
patch('<script type="application/json" id="apps">',inject(browserValidator)+inject(syncCode)+'<script type="application/json" id="apps">');
patch("const icons={\n book:","const icons={\n user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8.5 6 0 0 1 16 0v2',\n book:");
patch('function state(k){try{return JSON.parse(shared.',"if(window.studySync)window.studySync.attach(shared);\nfunction state(k){try{return JSON.parse(shared.");
patch("function modal(title,body){", "function modal(title,body){\n panel.classList.toggle('accountPanel',title==='学习账号'||title==='我的学习账号');");
patch("学习进度保存在当前浏览器':'浏览器未开放存储，本次记录仅在页面打开时有效')","访客进度保存在当前浏览器':'浏览器未开放存储，本次记录仅在页面打开时有效');\n if(window.accountStamp)window.accountStamp()");
patch('这里按本网站的练习记录统计，保存在当前浏览器。旧版独立网页和其他设备的记录不会自动迁入。','访客记录只保存在当前浏览器。注册登录后，错题、收藏、进度和最近 50 次军理模拟成绩会随账号同步。登录后可在学习账号中选择导入访客记录。');
patch('window.studyReady();</script>',"window.studyReady();</script>\n"+inject(uiCode));
const start=page.indexOf('id="apps">')+'id="apps">'.length;
const end=page.indexOf('</script>',start);
const apps=JSON.parse(page.slice(start,end));
const update=extendBank(apps,JSON.parse(read('history.json')));
apps.j=apps.j.replace("activeExam()?'':btn('resetCheck'","(activeExam()||(parent.studySync&&parent.studySync.status().user))?'':btn('resetCheck'");
apps.j=apps.j.replace('同一浏览器再次打开同一地址可接着练习。隐私模式、换设备、移动文件或清理浏览器数据可能使记录丢失。','登录后自动同步学习进度，跨设备前请确认已同步。访客进度只保存在当前浏览器。');
apps.m=apps.m.replace('确定清空全部 150 张卡片的学习记录吗？','确定清空全部 150 张卡片的学习记录吗？如果已登录，此操作会同步至其他设备。');
apps.m=apps.m.replace('进度保存在当前浏览器本地。','访客进度保存在本机，登录后自动同步。');
page=page.slice(0,start)+JSON.stringify(apps).replace(/<\//g,'<\\/')+page.slice(end);
page=applyAnnouncement(page,update);
for(const [,attr,code] of page.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(!attr.includes('application/json'))new Function(code);
}
writeFileSync('public/index.html',page);
copyFileSync('client-sync.js','public/client-sync.js');
console.log('Account edition built:',Buffer.byteLength(page),'bytes ·',resources.length,'course assets.');
