// Run after extendBank and any question corrections. Keep question indices,
// question metadata and full reading passages intact for saved study records.
export function removeMilitaryPages(html) {
  const edit = (pattern, replacement = '') => {
    const next = html.replace(pattern, () => replacement);
    if (next === html) throw Error('Unexpected military template: ' + String(pattern).slice(0, 80));
    html = next;
  };
  const raw = html.split('id="data" type="application/json">')[1].split('</script>')[0];
  const [questions, groups] = JSON.parse(raw);
  edit(raw, JSON.stringify([questions, groups]).replace(/</g, '\\u003c'));
  edit('[Q,groups,pages]', '[Q,groups]');
  edit('<script id="photo" type="application/json">null</script>');

  // The answer sheet also uses .source, so retain that shared style.
  edit(/ <div class="source spread"><span>\$\{activeExam\(\)\?[^\n]*btn\('photo'[^\n]*<\/div>/,
    " ${activeExam()?'<div class=\"source\">本卷每题 1 分，交卷后统一判分。</div>':''}");
  edit(/dialog\.pic\{[^}]*\}|\.(?:photoBox|pictools)[^{}]*\{[^}]*\}/g);
  edit(/\n img:'[^']*',/);
  edit(',photos=null,sourceK,sourceP');
  edit(/\nconst (?:source|photoOrder)=[^\n]*/g);
  edit(/function photo\(k,p\)\{[\s\S]*?(?=function info\(\)\{)/);
  edit(/\n case '(?:photo|retryPhoto|pgimg|zoom)':[^\n]*/g);
  edit(/function show\(title,body,cls=''\)\{\s*modal\.className=cls;/, 'function show(title,body){');
  edit("+(cls==='pic'?body:'<div class=\"dlgbody\">'+body+'</div>')",
    "+'<div class=\"dlgbody\">'+body+'</div>'");

  edit('原卷的题干或答案有疑点，练习后可查看原页。', '本题仅供练习，未纳入模拟考试。');
  edit(/《历史习题》87 道题去重后新增 81 道，[^<]*?题号沿用原卷，答题卡使用连续序号。/,
    '共 ${Q.length} 道题，含 ${groups.length} 组阅读材料和 81 道历史习题。题号沿用原卷，答题卡使用连续序号。');
  edit('原卷的缺页与疑点', '题号与参考答案');
  edit('第 146 题表述有争议，与其他标有疑点的题一样不进模拟卷。', '第 146 题表述有争议，未纳入模拟卷。');
  edit(/材料按原文整理，[^<]*?疑问请对照原页和课堂讲义。/,
    '《历史习题》单选第 10、21、27 题已补充参考答案，答题后可查看依据。部分题干、选项和答案已勘误。遇到有争议的题目，请以课程讲义和老师的讲解为准。');
  if (/getPhoto|photoBox|\bphoto\b|\bpages\b|pictools|原页|原题页|\bPDF\b/i.test(html)) {
    throw Error('Stale military page viewer or instructions');
  }
  return html;
}
