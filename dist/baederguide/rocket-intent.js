/* A local intent parser: only match known venues, dates and supported topics. */
const RocketIntent=(()=>{
 const clean=text=>String(text??'').normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/i\u0307/g,'i').replace(/[äöü]/g,c=>({ä:'a',ö:'o',ü:'u'})[c]).replace(/ß/g,'ss').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const venues={
  schwak:/schw[ae]k|schw[ae]ck|schw.{0,3}keten|(?:швак|швек|швэк|швок|швяб|шваб)|hallenbad/,
  therme:/boden\s*see\s*therm|\btherm|терм|саун|sauna|\bspa\b/,
  rhein:/rhein|рейн|райн|ренштранд|strandbad am rhein/,
 };
 const outsideGuide=raw=>/\bhorn\b|\bhornle\b|\bhoernle\b|хернле|хорн|гернле|шернле|strandbad horn/.test(clean(raw));
 const topics={
  nearest:/ближайш|что ближе|какой.{0,16}ближе|ко мне|неподалеку|\bnear(?:est|by)?\b|closest|am nachsten|in der nahe|nachstgelegen/,
  sauna:/саун|sauna/,
  weather:/погод|wetter|weather/,
  bus:/автобус|(?:\b|stadt)bus(?:\b|fahr)|busverbindung/,
  route:/anfahrt|haltestell|parkplatz|bahn|park(?:ing|en)|direction|how (?:can i )?get|wie (?:man )?komm|wie fahr|парков|как (?:пройти|попасть|проехать|добра|доех)|проезд|маршрут|доехать|добраться|адрес|address|adresse/,
  contact:/kontakt|mail|телеф|контакт|позвон|contact|phone|telefon/,
  free:/kostenlos|gratis|freier eintritt|free admission|\bfree\b|бесплат/,
  price:/preis|kostet|kosten|ticket|eintritt|цен|стоим|стоит|билет|плат|price|cost|how much|tarif|тариф/,
  now:/что открыто|сейчас (?:открыт|работа)|открыт\w* ли сейчас|jetzt (?:noch )?offen|gerade offen|open (?:right )?now/,
  times:/zeit|geoffnet|offen|offnet|schlies|wann|uhr|откр|закр|работ|час|врем|во сколько|сколько часов|\bopen|\bclose|hours|\bwhen\b/,
  classes:/kurs|курс|заняти|lesson|class|course|урок|тренировк/,
  family:/kind|famili|rutsch|дет|реб[её]н|семь|горк|kids|child|family|slide/,
  plan:/план|визит|посещ|besuch|\bplan|искуп|swim|schwimm|плав/
 };
 const countWords={один:1,одна:1,одного:1,два:2,двое:2,двух:2,двумя:2,три:3,трое:3,тремя:3,четыре:4,четверо:4,четырьмя:4,пять:5,ein:1,eine:1,einen:1,einem:1,zwei:2,drei:3,vier:4,funf:5,one:1,two:2,three:3,four:4,five:5};
 const n='(\\d{1,2}|'+Object.keys(countWords).join('|')+')';
 function party(q){
  const read=target=>{const hit=q.match(new RegExp('(?:^| )'+n+' +(?:'+target+')'));return hit?Math.min(20,countWords[hit[1]]??Number(hit[1])):null};
  const adults=read('взросл|erwachsene|adult'),children=read('ребен|ребят|дет|kind|child|kid');
  if(adults===null&&children===null)return null;
  return {adults,children};
 }
 const match=(q,dict)=>Object.keys(dict).find(k=>dict[k].test(q))||null

 // Keep punctuation for dates; use the existing text normalization for spoken ages.
 const monthWords=[
  'januar january январь января','februar february февраль февраля','marz march март марта',
  'april апрель апреля','mai may май мая','juni june июнь июня','juli july июль июля',
  'august август августа','september сентябрь сентября','oktober october октябрь октября',
  'november ноябрь ноября','dezember december декабрь декабря'
 ].map(x=>x.split(' '));
 const namedMonths=monthWords.flat().join('|');
 const numeral={null:0,ein:1,zwei:2,drei:3,vier:4,funf:5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,zwolf:12,dreizehn:13,vierzehn:14,funfzehn:15,sechzehn:16,siebzehn:17,
  zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,
  ноль:0,один:1,годовал:1,два:2,двух:2,три:3,трех:3,четыре:4,четырех:4,пять:5,пяти:5,шесть:6,шести:6,семь:7,семи:7,восемь:8,восьми:8,девять:9,девяти:9,десять:10,десяти:10,пятнадцать:15,шестнадцать:16};
 function visitDetails(raw){
  const q=clean(raw);
  const punct=String(raw).normalize('NFKC').toLowerCase().replace(/ä/g,'a');
  const iso=punct.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  const dotted=punct.match(/(?:^|[\s(])(\d{1,2})\.(\d{1,2})(?:\.(\d{4}|\d{2})(?!\d))?(?:\.|(?=\s|$|[?!,]))/);
  const named=q.match(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)? (?:of )?('+namedMonths+')(?: (\\d{4}))?(?![\\p{L}\\p{N}])','u'));
  const monthFirst=q.match(new RegExp('\\b('+monthWords.flat().filter(x=>/^[a-z]+$/.test(x)).join('|')+') (\\d{1,2})(?:st|nd|rd|th)?(?: (\\d{4}))?(?![\\p{L}\\p{N}])','u'));
  const year=x=>x?(x.length===2?2000+Number(x):Number(x)):null;
  const month=x=>monthWords.findIndex(m=>m.includes(x))+1;
  const date=iso?{year:+iso[1],month:+iso[2],day:+iso[3]}:dotted?{year:year(dotted[3]),month:+dotted[2],day:+dotted[1]}:
   named?{year:year(named[3]),month:month(named[2]),day:+named[1]}:monthFirst?{year:year(monthFirst[3]),month:month(monthFirst[1]),day:+monthFirst[2]}:null;
  const ages=[];
  const ageWord='(\\d{1,2}|'+Object.keys(numeral).sort((a,b)=>b.length-a.length).join('|')+')';
  let text=q;
  const add=hit=>{const age=numeral[hit]??Number(hit);if(Number.isInteger(age)&&age>=0&&age<=25)ages.push(age)};
  for(const m of text.matchAll(new RegExp('(?:^| )'+ageWord+'\\s*(?:jahrig\\p{L}*|(?:jahre? alt)|(?:years? old)|летн\\p{L}*|(?:лет|года|годик))(?![\\p{L}\\p{N}])','gu')))add(m[1]);
  // “with my 7-year-old” and “mit meinem Kind, 7 Jahre”.
  if(!ages.length){
   const m=text.match(new RegExp('(?:^| )'+ageWord+'\\s*(?:years?|jahre?)(?![\\p{L}\\p{N}])','u'));
   if(m&&/kind|child|kid|tochter|sohn|ребен|сын|доч/.test(q))add(m[1]);
  }
  return {date,age:ages.length?Math.min(...ages):null,
   father:/\b(?:vater|father|dad|papa|mann|man)\b|(?:^| )(?:я отец|я папа|как отец|как отцу|как папа|как папе|с папой|с отцом)(?: |$)/.test(q),
   family:ages.length>0||/kind|child|kid|famili|дет|ребен|сын|доч/.test(q)};
 }
 function resolveVisitDate(value,today){
  if(!value)return null;
  const {month,day}=value;
  let year=value.year??Number(today.slice(0,4));
  function iso(y){
   if(y<1900||y>2100||month<1||month>12||day<1||day>31)return null;
   const d=new Date(Date.UTC(y,month-1,day));
   return d.getUTCMonth()===month-1?d.toISOString().slice(0,10):null;
  }
  let out=iso(year);
  if(!value.year&&out&&out<today)out=iso(year+1);
  return out;
 }
 function parse(raw){
  const q=clean(raw);
  const hits=Object.keys(venues).filter(k=>venues[k].test(q));
  const venue=hits.length===1?hits[0]:null;
  const offset=/\bubermorgen\b|послезавтра|day after tomorrow/.test(q)?2:/\bmorgen\b|\btomorrow\b|завтра/.test(q)?1:/\bheute\b|\btoday\b|сегодня/.test(q)?0:null;
  const group=party(q);
  let intent=match(q,topics);
  if(topics.classes.test(q)&&!['nearest','sauna','weather','bus','route','contact'].includes(intent))intent='classes';
  if(intent==='price'&&topics.family.test(q))intent='family';
  if(!venue&&/терм|отдох|entspann|relax/.test(q)&&!intent)return {venue:'therme',intent:'plan',offset,ambiguous:false};
  const recommend=/куда|посовет|порекомен|предлож|какой.{0,16}лучше|which pool|where (?:should|can)|recommend|wohin|welches bad|empfiehl/.test(q);
  return {venue,intent,offset,party:group,recommend,ambiguous:hits.length>1};
 }
 function best(options){
  const list=options.map(x=>typeof x==='string'?x:x?.transcript).filter(Boolean);
  if(!list.length)return '';
  const first=parse(list[0]);
  // Prefer the browser's top result unless a near alternative resolves a missing meaning.
  const second=list.slice(1).find(x=>{const p=parse(x);return !p.ambiguous&&(!first.intent||p.intent===first.intent)&&((!first.venue&&p.venue)||(!first.intent&&p.intent))});
  return second||list[0];
 }
 return {outsideGuide,parse,best,visitDetails,resolveVisitDate};
})();
if(typeof module==='object')module.exports=RocketIntent;
