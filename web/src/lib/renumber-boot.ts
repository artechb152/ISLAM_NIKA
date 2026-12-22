/* מעבר מספור חד-פעמי (22.12.2026, סבב התיקונים של המרצה): פרק 14 הישן — „מוטיבים אסלאמיים
   מתוך המודיעין הגלוי" — ירד מהאתר (archive/chapter14-motifs/), וציר הזמן (15) וימי הציון (16)
   עלו מספר: עכשיו הם 14 ו-15, בנתיב, במזהים ובמפתחות האחסון.

   מה שהדפדפן כבר שמר תחת המספרים הישנים עובר כאן, פעם אחת, לפני שרכיב כלשהו קורא אותו
   (הסקריפט רץ בראש <body>, כמו A11Y_BOOT, לפני ההידרציה):
     ch14:*  · islam:chapter:14 · islam:score:14        — נמחקים (הפרק שירד)
     ch15:* → ch14:*  ·  ch16:* → ch15:*                — קריאה, תרגול, מצב הסרגל
     islam:chapter:N / islam:score:N                    — אותו מיפוי
     site:notebook:v2   — סימונים מפרק 14 הישן נמחקים, 15→14, 16→15; „ימי השהידים" כמקום
                          הסימון מתעדכן לכותרת החדשה
     islam:exams:history — שאלות ch14-q* נמחקות, ch15-q*→ch14-q*, ch16-q*→ch15-q*; מבחן שלא
                          נשארה בו שאלה יורד
   הדגל `islam:renumber:v1` מסמן שהמעבר נעשה. שגיאה (אחסון חסום/פגום) לא שוברת את העמוד. */

export const RENUMBER_FLAG = 'islam:renumber:v1'

export const RENUMBER_BOOT = `try{(function(){var L=localStorage;if(L.getItem('${RENUMBER_FLAG}'))return;
var M={14:0,15:14,16:15},ks=[],i,k,m,v;for(i=0;i<L.length;i++)ks.push(L.key(i));
var moves=[];for(i=0;i<ks.length;i++){k=ks[i];
m=/^ch(1[456]):(.*)$/.exec(k);if(m){moves.push([k,M[m[1]]?'ch'+M[m[1]]+':'+m[2]:null]);continue}
m=/^islam:(chapter|score):(1[456])$/.exec(k);if(m){moves.push([k,M[m[2]]?'islam:'+m[1]+':'+M[m[2]]:null])}}
var vals={};for(i=0;i<moves.length;i++){vals[moves[i][0]]=L.getItem(moves[i][0]);L.removeItem(moves[i][0])}
for(i=0;i<moves.length;i++)if(moves[i][1]!==null)L.setItem(moves[i][1],vals[moves[i][0]]);
try{v=JSON.parse(L.getItem('site:notebook:v2')||'null');if(v&&v.marks&&v.marks.length!==undefined){
v.marks=v.marks.filter(function(x){return !x||x.ch!==14}).map(function(x){if(x&&(x.ch===15||x.ch===16)){x.ch=M[x.ch];if(x.ch===15&&x.where==='ימי השהידים')x.where='ימי ציון לזכרם של "שהידים"'}return x});
L.setItem('site:notebook:v2',JSON.stringify(v))}}catch(e){}
try{v=JSON.parse(L.getItem('islam:exams:history')||'null');if(v&&v.length!==undefined){
var rq=function(q){m=/^ch(1[456])-(.*)$/.exec(q||'');return m?(M[m[1]]?'ch'+M[m[1]]+'-'+m[2]:null):q};
v=v.filter(function(a){if(!a||!a.items)return true;
a.chapters=(a.chapters||[]).filter(function(n){return n!==14}).map(function(n){return M[n]||n});
a.items=a.items.filter(function(it){return rq(it&&it.qid)!==null}).map(function(it){it.qid=rq(it.qid);return it});
return a.items.length>0});L.setItem('islam:exams:history',JSON.stringify(v))}}catch(e){}
L.setItem('${RENUMBER_FLAG}','1')})()}catch(e){}`
