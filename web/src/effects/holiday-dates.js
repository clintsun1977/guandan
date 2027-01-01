/* Everyone sees the same holiday window, including guests and spectators outside Toronto.
   Dates are the occasions themselves, not substitute days off. */
const HolidayDates=(()=>{
  const calendar=new Intl.DateTimeFormat('en-CA',{
    timeZone:'America/Toronto',year:'numeric',month:'numeric',day:'numeric'
  });
  const DAY=86400000;
  const serial=(year,month,day)=>Date.UTC(year,month-1,day)/DAY;

  // Hong Kong Observatory Gregorian-Lunar Calendar Conversion Tables, 2020–2100.
  // https://www.hko.gov.hk/en/gts/time/conversion.htm
  // Per spring year: length of the preceding 12th month, MMDD of the first day of
  // lunar months 1,2,5,7,8,9 (skip the second occurrence of a leap month),
  // April day of Qingming, December day of the winter solstice. Use the published
  // Chinese civil dates directly so different browser lunar calendars agree.
  const lunar={
    2020:[30,125,223,621,819,917,1017,4,21],
    2021:[30,212,313,610,808,907,1006,4,21],
    2022:[29,201,303,530,729,827, 926,5,22],
    2023:[30,122,220,618,816,915,1015,5,22],
    2024:[30,210,310,606,804,903,1003,4,21],
    2025:[29,129,228,527,823,922,1021,4,21],
    2026:[29,217,319,615,813,911,1010,5,22],
    2027:[29,206,308,605,802,901, 930,5,22],
    2028:[29,126,225,524,820,919,1018,4,21],
    2029:[29,213,315,612,810,908,1008,4,21],
    2030:[30,203,304,601,730,829, 927,5,22],
    2031:[29,123,221,620,818,917,1016,5,22],
    2032:[29,211,312,608,806,905,1004,4,21],
    2033:[30,131,301,528,726,825, 923,4,21],
    2034:[30,219,320,616,814,913,1012,5,22],
    2035:[30,208,310,606,804,902,1001,5,22],
    2036:[30,128,227,526,822,920,1019,4,21],
    2037:[30,215,317,614,811,910,1009,4,21],
    2038:[30,204,306,603,801,830, 929,5,22],
    2039:[29,124,223,523,820,918,1018,5,22],
    2040:[29,212,313,610,808,906,1006,4,21],
    2041:[29,201,302,530,728,827, 925,4,21],
    2042:[30,122,220,618,816,914,1014,4,22],
    2043:[30,210,311,607,805,903,1003,5,22],
    2044:[30,130,229,527,725,921,1021,4,21],
    2045:[30,217,319,615,813,911,1010,4,21],
    2046:[30,206,308,604,802,901, 930,4,22],
    2047:[30,126,225,525,821,920,1019,5,22],
    2048:[30,214,314,611,810,908,1008,4,21],
    2049:[29,202,304,531,730,828, 927,4,21],
    2050:[29,123,221,619,817,916,1016,4,22],
    2051:[29,211,313,609,806,905,1005,5,22],
    2052:[30,201,301,528,726,824,1022,4,21],
    2053:[30,219,320,616,814,912,1012,4,21],
    2054:[30,208,309,606,804,902,1001,4,22],
    2055:[30,128,226,526,823,921,1020,5,22],
    2056:[29,215,316,613,811,910,1009,4,21],
    2057:[30,204,305,602,731,830, 928,4,21],
    2058:[29,124,223,621,819,918,1017,4,21],
    2059:[29,212,314,610,808,907,1006,5,22],
    2060:[29,202,303,530,727,826, 924,4,21],
    2061:[29,121,220,618,815,914,1013,4,21],
    2062:[29,209,311,607,805,903,1003,4,21],
    2063:[29,129,228,528,726,922,1022,5,22],
    2064:[30,217,318,615,813,911,1010,4,21],
    2065:[29,205,307,604,802,901, 930,4,21],
    2066:[30,126,224,524,821,919,1019,4,21],
    2067:[30,214,315,612,810,909,1008,5,22],
    2068:[29,203,304,531,729,828, 926,4,21],
    2069:[30,123,221,619,817,915,1015,4,21],
    2070:[30,211,312,609,806,905,1004,4,21],
    2071:[30,131,302,529,727,825,1023,5,22],
    2072:[30,219,320,616,814,912,1012,4,21],
    2073:[30,207,309,606,804,902,1001,4,21],
    2074:[29,127,226,526,822,921,1020,4,21],
    2075:[29,215,317,613,812,910,1010,4,22],
    2076:[30,205,305,602,731,829, 928,4,21],
    2077:[29,124,223,620,818,917,1017,4,21],
    2078:[29,212,314,610,808,906,1006,4,21],
    2079:[30,202,303,531,728,827, 925,4,22],
    2080:[30,122,221,618,815,914,1013,4,21],
    2081:[30,209,310,607,805,903,1003,4,21],
    2082:[30,129,227,528,725,922,1022,4,21],
    2083:[30,217,318,615,813,912,1011,4,22],
    2084:[29,206,307,603,802,831, 930,4,21],
    2085:[30,126,224,523,820,919,1019,4,21],
    2086:[30,214,315,611,809,908,1008,4,21],
    2087:[29,203,305,601,730,828, 927,4,22],
    2088:[30,124,222,619,817,915,1014,4,21],
    2089:[29,210,312,609,806,904,1004,4,21],
    2090:[29,130,301,529,727,825,1023,4,21],
    2091:[29,218,320,617,815,913,1013,4,21],
    2092:[29,207,308,605,803,902,1001,4,21],
    2093:[29,127,225,525,822,921,1020,4,21],
    2094:[29,215,316,613,811,910,1009,4,21],
    2095:[30,205,306,602,731,830, 928,4,21],
    2096:[29,125,224,620,818,916,1016,4,21],
    2097:[30,212,314,610,807,906,1005,4,21],
    2098:[30,201,303,531,728,826, 925,4,21],
    2099:[30,121,220,619,816,915,1014,4,21],
    2100:[30,209,311,608,806,904,1004,5,22],
  };

  // Gregorian Easter (Meeus/Jones/Butcher). The ecclesiastical full moon follows
  // calendar rules, independent of astronomical lunar months.
  function easter(year){
    const div=Math.floor,a=year%19,b=div(year/100),c=year%100;
    const f=div((b+8)/25),g=div((b-f+1)/3);
    const h=(19*a+b-div(b/4)-g+15)%30;
    const l=(32+2*(b%4)+2*div(c/4)-h-c%4)%7;
    const n=h+l-7*div((a+11*h+22*l)/451)+114;
    return serial(year,div(n/31),n%31+1);
  }

  // MMDD. July 1 has two independent occasions. Keep both, in declaration order.
  const fixed={
    newyear:101,valentine:214,flag:215,women:308,arbor:312,patrick:317,april:401,earth:422,
    labourcn:501,youth:504,nurses:512,children:601,indigenous:621,quebec:624,party:701,canada:701,
    nunavut:709,army:801,victory:903,teachers:910,truth:930,nationalcn:1001,halloween:1031,journalist:1108,
    remember:1111,peace:1213,christmaseve:1224,christmas:1225,boxing:1226,nye:1231
  };
  function holidays(year){
    const mmdd=n=>serial(year,Math.floor(n/100),n%100);
    // First weekday on or after a given date (Sunday = 0, Monday = 1).
    const next=(date,weekday)=>date+(weekday-new Date(date*DAY).getUTCDay()+7)%7;
    const result=Object.fromEntries(Object.entries(fixed).map(([id,n])=>[id,mmdd(n)]));
    const sunday=easter(year),family=next(mmdd(215),1),victoria=next(mmdd(518),1),civic=next(mmdd(801),1);
    Object.assign(result,{
      family,riel:family,islander:family,heritage:family,
      friday:sunday-2,easter:sunday,eastermon:sunday+1,
      mother:next(mmdd(508),0),victoria,patriots:victoria,father:next(mmdd(615),0),
      civic,bc:civic,discovery:civic+14,labourca:next(mmdd(901),1),thanks:next(mmdd(1008),1)
    });
    if(lunar[year]){
      const [length,m1,m2,m5,m7,m8,m9,qingming,winter]=lunar[year];
      const spring=mmdd(m1),twelfth=spring-length;
      Object.assign(result,{
        laba:twelfth+7,little:twelfth+22,eve:spring-1,spring,lantern:spring+14,
        dragonhead:mmdd(m2)+1,qingming:serial(year,4,qingming),dragon:mmdd(m5)+4,
        qixi:mmdd(m7)+6,ghost:mmdd(m7)+14,midautumn:mmdd(m8)+14,double9:mmdd(m9)+8,
        winter:serial(year,12,winter)
      });
    }
    return Object.entries(result);
  }

  const major=new Set(['eve','lantern','dragon','midautumn','halloween','christmas',
    'newyear','nationalcn','canada','thanks','easter','valentine']);
  const iso=n=>new Date(n*DAY).toISOString().slice(0,10);
  function windowFor([id,first]){
    // Begin on lunar New Year's Day and include day 15. In 2027 hand over on Valentine's Day.
    if(id==='spring'){
      const last=first===serial(2027,2,6)?serial(2027,2,13):first+14;
      return {id,first,last,start:first,end:last};
    }
    const last=id==='little'?first+1:first;
    return {id,first,last,start:first-(major.has(id)?5:2),end:last+(major.has(id)?3:1)};
  }
  function localDay(date){
    const parts={};
    for(const {type,value} of calendar.formatToParts(date))if(type!=='literal')parts[type]=Number(value);
    return serial(parts.year,parts.month,parts.day);
  }
  const todayKey=()=>iso(localDay(new Date()));
  let year,windows;
  function active(date=new Date()){
    if(!Number.isFinite(date.getTime()))return [];
    // Count calendar days, including across 23- and 25-hour days at DST changes.
    const today=localDay(date),localYear=new Date(today*DAY).getUTCFullYear();
    if(year!==localYear){
      year=localYear;
      windows=[year-1,year,year+1].flatMap(holidays).map(windowFor);
    }
    const events=[];
    for(const {id,first,last,start,end} of windows){
      if(today<start||today>end)continue;
      const delta=today<first?today-first:Math.max(0,today-last);
      const event={id,day:iso(first),start:iso(start),end:iso(end),delta};
      if(last!==first)event.lastDay=iso(last);
      events.push(event);
    }
    // Today leads, then the soonest upcoming occasion, then the most recent past one.
    return events.sort((a,b)=>(b.id==='spring')-(a.id==='spring')||
      (a.delta>0)-(b.delta>0)||Math.abs(a.delta)-Math.abs(b.delta));
  }
  return {active,todayKey};
})();
