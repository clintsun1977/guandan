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
  newyear:'01-01',laba:'01-15',little:'01-30',littlesouth:'01-31',eve:'02-05',spring:'02-06',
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
assert.equal(Object.keys(dates2027).length,60);
for(const [id,md] of Object.entries(dates2027)){
  const day='2027-'+md;
  for(let delta=-8;delta<=8;delta++){
    const h=get(new Date(+noon(day)+delta*DAY),id);
    if(Math.abs(delta)>7)assert.equal(h,undefined,id);
    else assert.deepEqual({...h},{id,day,delta},id);
  }
}

// Same-day events are retained. At equal distances prefer the earlier centre.
const ids=day=>Array.from(active(noon(day)),h=>h.id);
assert.deepEqual(ids('2027-07-01'),['party','canada','quebec']);
assert.deepEqual(ids('2027-02-13'),['valentine','flag','family','riel','islander','heritage','spring','lantern']);
assert.deepEqual(ids('2027-07-17'),[]);
assert.equal(active(new Date(NaN)).length,0);
assert.equal(get('2027-12-28','laba').day,'2028-01-04');
assert.equal(get('2023-01-02','laba').day,'2022-12-30'); // twelfth month started in December
assert.equal(get('2027-01-01','christmas').day,'2026-12-25');

// Correct at Toronto midnight in both seasons, across DST transitions and a leap day.
for(const [id,midnight] of [['newyear','2027-01-01T05:00:00Z'],['canada','2027-07-01T04:00:00Z']]){
  assert.equal(get(new Date(Date.parse(midnight)-1),id).delta,-1);
  assert.equal(get(new Date(midnight),id).delta,0);
}
assert.equal(get(new Date('2027-03-15T04:00:00Z'),'women').delta,7);
assert.equal(get(new Date('2027-11-08T04:59:59Z'),'halloween').delta,7);
assert.equal(get(new Date('2027-11-08T05:00:00Z'),'halloween'),undefined);
assert.equal(get('2028-03-04','dragonhead').delta,7);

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

// Scan the published calendar range. Laba can occur in December of the preceding
// Gregorian year, so group it by the spring festival to which it belongs.
const years=new Map();
for(let t=Date.UTC(2020,0,1,12);t<Date.UTC(2101,0,1);t+=DAY){
  const date=new Date(t);
  for(const h of active(date)){
    assert.ok(Number.isInteger(h.delta)&&Math.abs(h.delta)<=7);
    if(h.delta)continue;
    assert.equal(h.day,date.toISOString().slice(0,10));
    const year=date.getUTCFullYear()+Number(h.id==='laba'&&date.getUTCMonth()===11);
    if(!years.has(year))years.set(year,new Set());
    const seen=years.get(year);
    assert.ok(!seen.has(h.id),h.day+' repeated '+h.id);
    seen.add(h.id);
  }
}
assert.equal(years.size,81);
for(const [year,ids] of years)assert.deepEqual(ids,new Set(Object.keys(dates2027)),String(year));
console.log('Holiday dates: 60 occasions, 2020–2100, Toronto midnight, DST, overlaps and leap months passed');
