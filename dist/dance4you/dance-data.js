'use strict';
// Selected entries checked against https://www.d4y-konstanz.com/stundenplan.
// House is omitted because the site's two times differ; closed/monthly groups are not guessed.
const DanceData=(()=>{
 const days=['','Montag','Dienstag','Mittwoch','Donnerstag','Freitag'];
 const rows=[
 ['modernkids',1,15,'Move in Modern','modern','kids','7–9 Jahre','Ingrid'],
 ['contemporaryteens',1,16,'Contemporary Teens','modern','teens','ab 13 Jahren','Ingrid & Emilia'],
 ['contemporary',1,17,'Contemporary','modern','open','','Maik'],
 ['afro',1,18,'Afro','street','open','','Paula'],
 ['choreo',1,19,'Choreography','street','open','','Vivi'],
 ['heels',1,20,'Heels Foundation','street','open','','Vivi'],
 ['heels2',1,21,'Heels 2 Choreography','street','open','','Vivi'],
 ['tanzmini',2,15,'Kindertanz','kids','kids','ab 3½ Jahren','Ingrid'],
 ['modernjazz',2,16,'Modern Jazz','modern','teens','ab 14 Jahren','Vivi'],
 ['choreoteens',2,17,'Choreography Teens','street','teens','ab 12 Jahren','Vivi'],
 ['afrofusion',2,18,'Afro Fusion','street','open','','Paula & Vicky'],
 ['tanzkinder',3,15,'Kindertanz','kids','kids','4½–6 Jahre','Ingrid'],
 ['contemporarykids',3,16,'Contemporary Kids','modern','kids','ab 10 Jahren','Ingrid'],
 ['jazzfunk',3,17,'Jazz Funk','street','open','','Vivi'],
 ['commercial2',3,18,'Commercial 2','street','open','','Vivi'],
 ['hiphopbasic',3,19,'Hip Hop Basic','street','open','','Maren'],
 ['hiphop8',4,15,'Hip Hop Kids','street','kids','8–11 Jahre','Maren'],
 ['hiphop12',4,16,'Hip Hop Kids','street','teens','12–14 Jahre','Maren'],
 ['hiphopthu',4,17,'Hip Hop','street','open','','Maren'],
 ['fusiontech',4,19,'Contemporary Fusion Technique','modern','open','','Lock'],
 ['fusionchoreo',4,20,'Contemporary Fusion Choreography','modern','open','','Lock'],
 ['hiphopminis',5,15,'Hip Hop Minis','street','kids','6–8 Jahre','Giselle'],
 ['hiphop1',5,16,'Hip Hop 1','street','teens','ab 12 Jahren','Giselle'],
 ['commercialteens',5,17,'Commercial Teens','street','teens','ab 13 Jahren','Vivi'],
 ['commercial1',5,18,'Commercial 1','street','open','','Vivi'],
 ['choreoafro',5,19,'Choreography (Afrostyle)','street','open','','Michi'],
 ['hiphopfri',5,20,'Hip Hop','street','open','','Michi']
 ];
 const courses=rows.map(([id,day,hour,name,style,audience,age,teacher])=>Object.freeze({id,day,hour,name,style,audience,age,teacher}));
 const berlinDay=(now=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const holiday=day=>day>='2026-12-23'&&day<'2027-01-11';
 const clock=c=>String(c.hour).padStart(2,'0')+':00';
 const match=(filters={})=>courses.filter(c=>(!filters.day||c.day===Number(filters.day))&&(!filters.style||c.style===filters.style)&&(!filters.audience||c.audience===filters.audience));
 // Find the next scheduled class in the studio's timezone, skipping the
 // published holiday period. This is a timetable suggestion, not a reservation.
 const nextRegular=(course,now=new Date())=>{
  if(!course||!Number.isInteger(course.day)||course.day<1||course.day>7||!Number.isInteger(course.hour))return null;
  const today=berlinDay(now);
  const localClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
  const date=new Date(today+'T12:00Z');
  for(let n=0;n<40;n++,date.setUTCDate(date.getUTCDate()+1)){
   const iso=date.toISOString().slice(0,10),day=date.getUTCDay()||7;
   if(day===course.day&&!holiday(iso)&&(iso!==today||localClock<clock(course)))return iso;
  }
  return null;
 };
 const nextMatching=(filters={},now=new Date())=>match(filters).filter(c=>!filters.evening||c.hour>=18).reduce((best,c)=>{const date=nextRegular(c,now);return date&&(!best||date+clock(c)<best.date+clock(best.course))?{course:c,date}:best},null);
 const nextScheduled=(now=new Date())=>nextMatching({},now);
 // RFC 5545 uses CRLF, escaped text, and folded lines of at most 75 octets.
 function fold(line){
  let bytes=0,result='';
  const encoder=new TextEncoder();
  for(const char of line){
   const size=encoder.encode(char).length;
   if(bytes+size>75){result+='\r\n ';bytes=1}
   result+=char;bytes+=size;
  }
  return result;
 }
 const stamp=date=>date.toISOString().replace(/[-:]|\.\d{3}/g,'');
 const escapeText=text=>text.replace(/[\\;,]/g,'\\$&').replace(/\r\n?|\n/g,'\\n');
 function calendarEvent(id,lang,now=new Date()){
  // Only public classes have regular times. Never embed guest or pilot data.
  const course=courses.find(c=>c.id===id);
  const iso=nextRegular(course,now);
  if(!iso)return null;
  const note={
   de:'Unbestätigt. Bitte die Teilnahme mit der Schule bestätigen.',
   en:'Unconfirmed. Confirm attendance with the studio.',
   ru:'Участие не подтверждено. Уточни время и наличие мест в студии.'
  }[lang]||'Unconfirmed';
  // All published sessions are in the afternoon or evening, after DST changes.
  const start=new Date(iso+'T'+clock(course)+':00Z');
  const berlinHour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',hourCycle:'h23'}).format(start));
  const offset=(berlinHour-course.hour+24)%24;
  start.setUTCHours(course.hour-offset);
  // No duration was published. Export just the start as a tentative event.
  return [
   'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//D R//DANCE4YOU//EN',
   'BEGIN:VEVENT','UID:'+id+'-'+iso+'@dance4you.dr.invalid',
   'DTSTAMP:'+stamp(now),'DTSTART:'+stamp(start),'STATUS:TENTATIVE','TRANSP:TRANSPARENT',
   'SUMMARY:DANCE4YOU · '+escapeText(course.name),'LOCATION:Konstanz',
   'DESCRIPTION:'+escapeText(note),'END:VEVENT','END:VCALENDAR',''
  ].map(fold).join('\r\n');
 }
 const guestTotal=n=>Number.isInteger(n)&&n>=1&&n<=10?15*n:null;
 return {guestTotal,days,courses,berlinDay,holiday,clock,match,nextRegular,nextScheduled,nextMatching,calendarEvent};
})();
if(typeof module!=='undefined')module.exports=DanceData;
