const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'../web/src/effects/holiday-dates.js'),'utf8');
const {active}=vm.runInNewContext(code+'\nHolidayDates');
const DAY=86400000;
const noon=day=>new Date(day+'T12:00:00Z');
const get=(day,id)=>active(day instanceof Date?day:noon(day)).find(h=>h.id===id);

// https://www.hko.gov.hk/en/gts/time/calendar/text/files/T2027e.txt
// https://www.ontario.ca/page/school-year-calendars
const dates2027={
  newyear:'01-01',laba:'01-15',little:'01-30',eve:'02-05',spring:'02-06',
  valentine:'02-14',flag:'02-15',family:'02-15',lantern:'02-20',
  riel:'02-15',islander:'02-15',heritage:'02-15',
  women:'03-08',dragonhead:'03-09',arbor:'03-12',patrick:'03-17',
  friday:'03-26',easter:'03-28',eastermon:'03-29',april:'04-01',
  qingming:'04-05',earth:'04-22',labourcn:'05-01',youth:'05-04',
  mother:'05-09',nurses:'05-12',victoria:'05-24',patriots:'05-24',children:'06-01',dragon:'06-09',
  father:'06-20',indigenous:'06-21',quebec:'06-24',party:'07-01',canada:'07-01',nunavut:'07-09',
  army:'08-01',civic:'08-02',bc:'08-02',qixi:'08-08',ghost:'08-16',discovery:'08-16',victory:'09-03',
  labourca:'09-06',teachers:'09-10',midautumn:'09-15',truth:'09-30',
  nationalcn:'10-01',double9:'10-08',thanks:'10-11',halloween:'10-31',
  journalist:'11-08',remember:'11-11',peace:'12-13',winter:'12-22',
  christmaseve:'12-24',christmas:'12-25',boxing:'12-26',nye:'12-31'
};
assert.equal(Object.keys(dates2027).length,59);

// Check complete date records, including a year boundary, both multi-day
// festivals and the last day of the shorter 2027 Spring Festival.
for(const [today,id,day,delta,start,end,lastDay] of [
  ['2027-01-30','little','2027-01-30',0,'2027-01-28','2027-02-01','2027-01-31'],
  ['2027-02-01','little','2027-01-30',1,'2027-01-28','2027-02-01','2027-01-31'],
  ['2027-01-31','eve','2027-02-05',-5,'2027-01-31','2027-02-08'],
  ['2027-02-13','spring','2027-02-06',0,'2027-02-06','2027-02-13','2027-02-13'],
  ['2028-02-09','spring','2028-01-26',0,'2028-01-26','2028-02-09','2028-02-09'],
  ['2027-06-26','canada','2027-07-01',-5,'2027-06-26','2027-07-04'],
  ['2027-07-02','party','2027-07-01',1,'2027-06-29','2027-07-02'],
  ['2027-11-03','halloween','2027-10-31',3,'2027-10-26','2027-11-03'],
  ['2027-12-27','newyear','2028-01-01',-5,'2027-12-27','2028-01-04'],
  ['2028-01-01','nye','2027-12-31',1,'2027-12-29','2028-01-01'],
  ['2028-01-02','laba','2028-01-04',-2,'2028-01-02','2028-01-05']
]){
  const expected={id,day,delta,start,end};
  if(lastDay)expected.lastDay=lastDay;
  assert.deepEqual({...get(today,id)},expected,today+' '+id);
}

// Spring always leads. Otherwise today, then upcoming, then past, nearest first.
const ids=day=>Array.from(active(noon(day)),h=>h.id);
for(const [day,...expected] of [
  ['2027-01-27'],['2027-01-30','little'],['2027-01-31','little','eve'],
  ['2027-02-01','eve','little'],['2027-02-02','eve'],['2027-02-05','eve'],
  ['2027-02-06','spring','eve'],['2027-02-08','spring','eve'],
  ['2027-02-09','spring','valentine'],
  ['2027-02-13','spring','valentine','flag','family','riel','islander','heritage'],
  ['2027-02-14','valentine','flag','family','riel','islander','heritage'],
  ['2027-02-15','flag','family','riel','islander','heritage','lantern','valentine'],
  ['2027-02-20','lantern'],['2024-02-14','spring','valentine','flag'],
  ['2028-02-09','spring','lantern','valentine'],['2028-02-10','valentine','lantern'],
  ['2027-07-01','party','canada'],['2027-07-02','party','canada'],
  ['2027-07-03','canada'],['2027-07-17'],
  ['2027-09-10','teachers','midautumn'],['2027-09-11','midautumn','teachers'],
  ['2027-12-25','christmas','boxing','christmaseve'],
  ['2027-12-27','newyear','boxing','christmas'], // -5 outranks +1
  ['2027-12-29','nye','newyear'],['2027-12-31','nye','newyear'],
  ['2028-01-01','newyear','nye'],['2028-01-02','laba','newyear']
])assert.deepEqual(ids(day),expected,day);
assert.equal(active(new Date(NaN)).length,0);
assert.equal(get('2022-12-31','laba').day,'2022-12-30'); // twelfth month started in December

// One millisecond either side of Toronto midnight, including the shortened
// Spring Festival, summer and winter time, and the end of a leap February.
for(const [id,instant,before,after] of [
  ['little','2027-01-28T05:00Z',undefined,-2],['little','2027-01-30T05:00Z',-1,0],
  ['little','2027-01-31T05:00Z',0,0],['little','2027-02-01T05:00Z',0,1],
  ['little','2027-02-02T05:00Z',1,undefined],
  ['spring','2027-02-06T05:00Z',undefined,0],['spring','2027-02-14T05:00Z',0,undefined],
  ['spring','2028-02-10T05:00Z',0,undefined],
  ['canada','2027-06-26T04:00Z',undefined,-5],['canada','2027-07-01T04:00Z',-1,0],
  ['canada','2027-07-05T04:00Z',3,undefined],['newyear','2027-12-27T05:00Z',undefined,-5],
  ['newyear','2028-01-01T05:00Z',-1,0],['lantern','2040-03-01T05:00Z',3,undefined]
]){
  const midnight=Date.parse(instant);
  assert.equal(get(new Date(midnight-1),id)?.delta,before,instant+' before '+id);
  assert.equal(get(new Date(midnight),id)?.delta,after,instant+' after '+id);
}
// Skipped and repeated local hours do not move an event to a different day.
for(const [start,change,end,during,after] of [
  ['2025-03-09T05:00Z','2025-03-09T07:00Z','2025-03-10T04:00Z',['women:1'],['arbor:-2']],
  ['2027-03-14T05:00Z','2027-03-14T07:00Z','2027-03-15T04:00Z',[],['patrick:-2']],
  ['2027-11-07T04:00Z','2027-11-07T06:00Z','2027-11-08T05:00Z',['journalist:-1'],['journalist:0']]
]){
  const order=t=>Array.from(active(new Date(t)),h=>h.id+':'+h.delta);
  for(const t of [Date.parse(start),Date.parse(change)-1,Date.parse(change),Date.parse(end)-1])
    assert.deepEqual(order(t),during,new Date(t).toISOString());
  assert.deepEqual(order(end),after,end);
}

// No second festival in a leap lunar month, including 2028's second fifth month.
for(const [day,id] of [['2023-03-23','dragonhead'],['2028-06-27','dragon']]){
  assert.equal(get(day,id),undefined);
}
for(const [day,id] of [
  ['2023-02-21','dragonhead'],['2026-04-05','easter'],['2026-05-18','victoria'],
  ['2028-02-21','family'],['2028-04-04','qingming'],['2028-04-16','easter'],
  ['2028-05-28','dragon'],['2028-10-03','midautumn'],['2028-12-21','winter'],
  ['2029-04-01','easter'],['2030-04-21','easter'],['2034-02-19','spring'],
  ['2050-01-01','laba'],['2100-02-09','spring']
])assert.equal(get(day,id)?.delta,0,id+' '+day);

// Collect actual runs, including the margins of the first and last years.
// Checking their full delta sequences catches holes, extra days and wrong signs
// without repeating the calendar's algorithms for selecting dates.
const longWindow=new Set(['eve','lantern','dragon','midautumn','halloween','christmas',
  'newyear','nationalcn','canada','thanks','easter','valentine']);
const priority=[0,-1,-2,-3,-4,-5,1,2,3],runs=new Map();
for(let t=Date.UTC(2019,11,20,12);t<Date.UTC(2101,0,10);t+=DAY){
  const date=new Date(t),today=date.toISOString().slice(0,10),events=active(date);
  assert.equal(new Set(events.map(h=>h.id)).size,events.length,'Duplicate on '+today);
  for(const [i,h] of events.entries()){
    assert.ok(priority.includes(h.delta),today+' '+h.id);
    if(h.id==='spring')assert.equal(i,0,today);
    if(i)assert.ok(priority.indexOf(events[i-1].delta)<=priority.indexOf(h.delta),'Out of order on '+today);
    const key=h.id+' '+h.day;
    if(!runs.has(key))runs.set(key,[]);
    runs.get(key).push({today,h});
  }
}
const years=new Map();
for(const [key,run] of runs){
  const {id,day}=run[0].h;
  // Laba can occur in December of the preceding Gregorian year.
  const year=Number(day.slice(0,4))+Number(id==='laba'&&day.slice(5,7)==='12');
  if(year<2020||year>2100)continue;
  if(!years.has(year))years.set(year,new Map());
  const dates=years.get(year);
  assert.ok(!dates.has(id),'Repeated '+key);
  dates.set(id,+noon(day));
  if(year===2027)assert.equal(day,'2027-'+dates2027[id],id);
  const deltas=id==='spring'?Array(year===2027?8:15).fill(0):
    id==='little'?[-2,-1,0,0,1]:longWindow.has(id)?[-5,-4,-3,-2,-1,0,1,2,3]:[-2,-1,0,1];
  assert.deepEqual(run.map(e=>e.h.delta),deltas,key);
  const start=run[0].today,end=run.at(-1).today;
  assert.equal(+noon(end)-noon(start),(run.length-1)*DAY,key);
  assert.equal(day,run[deltas.indexOf(0)].today,key);
  const expected={id,day,start,end};
  if(id==='little'||id==='spring')expected.lastDay=run[deltas.lastIndexOf(0)].today;
  for(const [i,{today,h}] of run.entries())assert.deepEqual({...h},{...expected,delta:deltas[i]},today+' '+id);
}
assert.equal(years.size,81);
for(const [year,dates] of years){
  assert.deepEqual(new Set(dates.keys()),new Set(Object.keys(dates2027)),String(year));
  assert.equal(dates.get('little'),dates.get('laba')+15*DAY);
  assert.equal(dates.get('eve')+DAY,dates.get('spring'));
  assert.equal(dates.get('lantern'),dates.get('spring')+14*DAY);
}
console.log('Holiday dates: 59 occasions, 2020–2100, 5+3 and 2+1 windows, Spring Festival priority, Toronto midnight, DST and leap months passed');
