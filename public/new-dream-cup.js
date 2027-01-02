(() => {
  const $ = id => document.getElementById(id);
  const stages = ['전체','와일드카드','본선','4강·결승'];
  const games = [
    [12,0,'투표 및 참가공지',''],
    [21,1,'B조 1경기','17:00','신세계','JMT'],
    [22,1,'A조 1경기','19:00','소병대','와플대'],
    [23,1,'B조 2경기','19:00','DM','씨나인'],
    [28,1,'A조 최종전','19:00','마범대','A조 1경기 승자'],
    [29,1,'B조 최종전','19:00','B조 1경기 승자','B조 2경기 승자'],
    [30,2,'본선 조지명식','19:00'],
    ...[3,4,5,6,8,9,10,12,15,16].map((day,i) =>
      [day,2,(i%2 ? 'B조 ' : 'A조 ') + ['1경기','2경기','승자전','패자전','최종전'][Math.floor(i/2)],'19:00']),
    [19,3,'4강 1경기','21:30'],[20,3,'4강 2경기','19:00'],[23,3,'결승전','17:00']
  ].map(([day,stage,title,time,left,right],id) => {
    const date = new Date(Date.UTC(2026,id<7?11:12,day));
    const label = (date.getUTCMonth()+1)+'/'+day+' ('+'일월화수목금토'[date.getUTCDay()]+')';
    const round = stage===1 ? '와일드카드 '+(id<4?'8강':'4강') : stage===2 && id>6 ? '본선' : '';
    return {id,stage,title,time,left,right,label,round,date:date.toISOString().slice(0,10)};
  });
  // 왼쪽은 신세계, 오른쪽은 JMT. 수치는 공지에 표시된 2026년 상대전적.
  const sets = [
    [2,'또봉순 Z',60,56,'다나짱 P','라데온'],
    [3,'뚜미 T',11,18,'공다츠 Z','어센션'],
    [4,'예실 P',4,0,'연애인 P','마리골드'],
    [7,'얌쭈 Z',3,1,'요구리 P','녹아웃'],
    [8,'혜냥 P',2,0,'수바 T','라데온'],
    [8,'밤하밍 T',16,8,'쭈이 Z','마리골드'],
    [],[]
  ];
  // 한국 자정에 경기만 자동 선택한다. 공지와 조지명식은 일정에서 직접 열 수 있다.
  const kstNow=()=>new Date(Date.now()+9*3600000);
  const koreaDate=()=>kstNow().toISOString().slice(0,10);
  const matchFor=date=>games.find(g=>g.id!==0&&g.id!==6&&g.date>=date)||games.at(-1);
  let today=koreaDate(),selected=matchFor(today);
  let filter=0,view='entry';

const roster={"멍이에요":{"race":"P","tier":"0"},"유성민":{"race":"P","tier":"0"},"소룡이":{"race":"P","tier":"0"},"토스봇":{"race":"P","tier":"0"},"파메":{"race":"P","tier":"0"},"강구열":{"race":"T","tier":"0"},"서지수":{"race":"T","tier":"0"},"정소윤":{"race":"Z","tier":"0"},"채린쟝":{"race":"Z","tier":"0"},"보혜":{"race":"P","tier":"0"},"모토케이":{"race":"T","tier":"1"},"카리스":{"race":"T","tier":"1"},"라히":{"race":"T","tier":"1"},"나도현":{"race":"T","tier":"1"},"다린":{"race":"T","tier":"1"},"빡재":{"race":"T","tier":"1"},"안아":{"race":"P","tier":"1"},"애공":{"race":"P","tier":"1"},"서도일":{"race":"Z","tier":"1"},"앙상국":{"race":"P","tier":"1"},"클템":{"race":"T","tier":"2"},"빵훈":{"race":"Z","tier":"2"},"김쵸아":{"race":"T","tier":"2"},"히엉":{"race":"T","tier":"2"},"우힝이":{"race":"T","tier":"2"},"또봉순":{"race":"Z","tier":"2"},"남덕선":{"race":"Z","tier":"2"},"카히리":{"race":"Z","tier":"2"},"나무늘봉순":{"race":"Z","tier":"2"},"하블리":{"race":"Z","tier":"2"},"슬돌이":{"race":"P","tier":"2"},"다나짱":{"race":"P","tier":"2"},"강만식":{"race":"P","tier":"2"},"시조새":{"race":"P","tier":"3"},"뚜미":{"race":"T","tier":"3"},"지두두":{"race":"T","tier":"3"},"소심":{"race":"T","tier":"3"},"나예리":{"race":"T","tier":"3"},"라미":{"race":"Z","tier":"3"},"이유란":{"race":"Z","tier":"3"},"파찌":{"race":"Z","tier":"3"},"공다츠":{"race":"Z","tier":"3"},"다예":{"race":"Z","tier":"3"},"요닝":{"race":"Z","tier":"3"},"박듀듀":{"race":"P","tier":"3"},"디임":{"race":"P","tier":"3"},"토마토":{"race":"P","tier":"3"},"기나":{"race":"P","tier":"3"},"구보라":{"race":"P","tier":"3"},"빵리나":{"race":"P","tier":"3"},"사랑e":{"race":"P","tier":"3"},"최하니":{"race":"P","tier":"3"},"태영":{"race":"T","tier":"4"},"조은":{"race":"T","tier":"4"},"금선":{"race":"T","tier":"4"},"햇살":{"race":"T","tier":"4"},"우리밍":{"race":"T","tier":"4"},"몽순":{"race":"Z","tier":"4"},"나린":{"race":"Z","tier":"4"},"늑대채린":{"race":"Z","tier":"4"},"찌킹":{"race":"Z","tier":"4"},"두디":{"race":"Z","tier":"4"},"정소이":{"race":"Z","tier":"4"},"림예이":{"race":"Z","tier":"4"},"구루미":{"race":"Z","tier":"4"},"슬아":{"race":"Z","tier":"4"},"앵지":{"race":"Z","tier":"4"},"키링":{"race":"P","tier":"4"},"졈니":{"race":"P","tier":"4"},"임밍지":{"race":"P","tier":"4"},"링고":{"race":"P","tier":"4"},"최도랑":{"race":"P","tier":"4"},"연애인":{"race":"P","tier":"4"},"꼬니부깅":{"race":"P","tier":"4"},"정중만":{"race":"P","tier":"5"},"소주양":{"race":"T","tier":"5"},"유이":{"race":"T","tier":"5"},"뚜비":{"race":"T","tier":"5"},"깨림이":{"race":"T","tier":"5"},"최세상":{"race":"T","tier":"5"},"옆집뽀누나":{"race":"T","tier":"5"},"내가먼지":{"race":"T","tier":"5"},"링가":{"race":"T","tier":"5"},"강덕구":{"race":"T","tier":"5"},"치리":{"race":"Z","tier":"5"},"아라미":{"race":"Z","tier":"5"},"란란":{"race":"Z","tier":"5"},"비재희":{"race":"Z","tier":"5"},"시녕뭉":{"race":"Z","tier":"5"},"슈슈":{"race":"Z","tier":"5"},"삐약삐약":{"race":"Z","tier":"5"},"예실":{"race":"P","tier":"5"},"오하얀":{"race":"P","tier":"5"},"주서리":{"race":"P","tier":"5"},"백갑숙":{"race":"P","tier":"5"},"주하랑":{"race":"P","tier":"5"},"설둥이":{"race":"P","tier":"5"},"예슬":{"race":"P","tier":"5"},"라운이":{"race":"P","tier":"5"},"남수댕":{"race":"P","tier":"5"},"메옹":{"race":"T","tier":"6"},"모리":{"race":"T","tier":"6"},"이아깽":{"race":"T","tier":"6"},"수니양":{"race":"T","tier":"6"},"비타밍":{"race":"T","tier":"6"},"으냉이":{"race":"T","tier":"6"},"선정은":{"race":"T","tier":"6"},"연수":{"race":"T","tier":"6"},"려원님":{"race":"T","tier":"6"},"핑핑":{"race":"Z","tier":"6"},"임조이":{"race":"Z","tier":"6"},"2라니":{"race":"Z","tier":"6"},"김설":{"race":"Z","tier":"6"},"연블비":{"race":"Z","tier":"6"},"박하악":{"race":"Z","tier":"6"},"냥수디":{"race":"Z","tier":"6"},"또해영":{"race":"Z","tier":"6"},"오리꿍":{"race":"Z","tier":"6"},"진니":{"race":"Z","tier":"6"},"엔돌핀":{"race":"Z","tier":"6"},"정서린":{"race":"P","tier":"6"},"진유성":{"race":"P","tier":"6"},"밍가":{"race":"P","tier":"6"},"태린":{"race":"P","tier":"6"},"하두링":{"race":"P","tier":"6"},"아리송이":{"race":"P","tier":"6"},"막내현진":{"race":"P","tier":"6"},"효짱":{"race":"P","tier":"6"},"김채이":{"race":"P","tier":"6"},"김무아":{"race":"P","tier":"6"},"하랑":{"race":"P","tier":"6"},"하희":{"race":"P","tier":"6"},"파이":{"race":"Z","tier":"6"},"깨박이":{"race":"Z","tier":"6"},"이기광":{"race":"P","tier":"7"},"정다닝":{"race":"T","tier":"7"},"갱이다":{"race":"T","tier":"7"},"경콩":{"race":"T","tier":"7"},"밥새":{"race":"T","tier":"7"},"키모야":{"race":"T","tier":"7"},"제갈츄빈":{"race":"T","tier":"7"},"지우리":{"race":"T","tier":"7"},"밍또얌":{"race":"T","tier":"7"},"하이현":{"race":"T","tier":"7"},"김말랑":{"race":"T","tier":"7"},"김세주":{"race":"T","tier":"7"},"세월":{"race":"T","tier":"7"},"빵지니":{"race":"T","tier":"7"},"퀸주":{"race":"Z","tier":"7"},"면추가":{"race":"Z","tier":"7"},"쟈닌":{"race":"Z","tier":"7"},"먼진":{"race":"Z","tier":"7"},"얌쭈":{"race":"Z","tier":"7"},"백원이야":{"race":"Z","tier":"7"},"냥냥코기":{"race":"Z","tier":"7"},"다라츄":{"race":"Z","tier":"7"},"다뉴":{"race":"Z","tier":"7"},"햄찌야":{"race":"Z","tier":"7"},"은서":{"race":"P","tier":"7"},"제티":{"race":"P","tier":"7"},"헤요이":{"race":"P","tier":"7"},"모비":{"race":"P","tier":"7"},"진땅콩":{"race":"P","tier":"7"},"아링":{"race":"P","tier":"7"},"요시":{"race":"P","tier":"7"},"한쪼니":{"race":"P","tier":"7"},"흑설":{"race":"P","tier":"7"},"박퍼니":{"race":"T","tier":"8"},"병하":{"race":"T","tier":"8"},"와이퍼":{"race":"P","tier":"8"},"케이":{"race":"P","tier":"8"},"단비송":{"race":"T","tier":"8"},"허로아":{"race":"T","tier":"8"},"브희":{"race":"T","tier":"8"},"김유나":{"race":"T","tier":"8"},"이응씨":{"race":"T","tier":"8"},"밤하밍":{"race":"T","tier":"8"},"오세은":{"race":"T","tier":"8"},"가영":{"race":"T","tier":"8"},"한둬얼":{"race":"T","tier":"8"},"은조":{"race":"Z","tier":"8"},"루다":{"race":"Z","tier":"8"},"황단비":{"race":"Z","tier":"8"},"또아":{"race":"Z","tier":"8"},"유즈":{"race":"Z","tier":"8"},"햄희":{"race":"Z","tier":"8"},"땃쥐":{"race":"Z","tier":"8"},"권아온":{"race":"Z","tier":"8"},"박쭈이":{"race":"Z","tier":"8"},"김바다":{"race":"Z","tier":"8"},"낭니":{"race":"Z","tier":"8"},"요정너구리":{"race":"P","tier":"8"},"혜냥":{"race":"P","tier":"8"},"구키":{"race":"P","tier":"8"},"히요코":{"race":"P","tier":"8"},"봄덕이":{"race":"P","tier":"8"},"으니":{"race":"P","tier":"8"},"미진이":{"race":"P","tier":"8"},"연또":{"race":"P","tier":"8"},"예담":{"race":"P","tier":"8"},"단솔":{"race":"P","tier":"8"},"하윤":{"race":"P","tier":"8"},"마예준":{"race":"P","tier":"8"},"두폴조합":{"race":"P","tier":"8"},"뽀현욱":{"race":"P","tier":"8"},"이재호":{"race":"T","tier":"갓"},"신상문":{"race":"T","tier":"갓"},"유영진":{"race":"T","tier":"갓"},"정영재":{"race":"T","tier":"갓"},"김재현":{"race":"T","tier":"갓"},"박상현":{"race":"Z","tier":"갓"},"김민철":{"race":"Z","tier":"갓"},"조일장":{"race":"Z","tier":"갓"},"이제동":{"race":"Z","tier":"갓"},"김정우":{"race":"Z","tier":"갓"},"김명운":{"race":"Z","tier":"갓"},"김경모":{"race":"Z","tier":"갓"},"이영한":{"race":"Z","tier":"갓"},"장윤철":{"race":"P","tier":"갓"},"도재욱":{"race":"P","tier":"갓"},"김윤중":{"race":"P","tier":"갓"},"이나":{"race":"P","tier":"베이비"},"요괴버스":{"race":"T","tier":"베이비"},"진서":{"race":"T","tier":"베이비"},"타마양":{"race":"T","tier":"베이비"},"온도이":{"race":"T","tier":"베이비"},"럭키위키":{"race":"Z","tier":"베이비"},"떠아":{"race":"Z","tier":"베이비"},"빵체리":{"race":"P","tier":"베이비"},"여지니":{"race":"P","tier":"베이비"},"휘연":{"race":"P","tier":"베이비"},"이아라":{"race":"P","tier":"베이비"},"이윤열":{"race":"T","tier":"스페이드"},"박성진":{"race":"T","tier":"스페이드"},"초난강":{"race":"T","tier":"스페이드"},"김상수":{"race":"T","tier":"스페이드"},"이완":{"race":"T","tier":"스페이드"},"팔레트":{"race":"T","tier":"스페이드"},"박태민":{"race":"Z","tier":"스페이드"},"박성준":{"race":"Z","tier":"스페이드"},"저그맨박성준":{"race":"Z","tier":"스페이드"},"전태규":{"race":"P","tier":"스페이드"},"강민":{"race":"P","tier":"스페이드"},"빡죠스":{"race":"P","tier":"스페이드"},"파도":{"race":"P","tier":"스페이드"},"안정우":{"race":"P","tier":"스페이드"},"유민":{"race":"P","tier":"스페이드"},"트슈":{"race":"P","tier":"스페이드"},"난수":{"race":"P","tier":"스페이드"},"김봉준":{"race":"P","tier":"스페이드"},"김성제":{"race":"P","tier":"스페이드"},"서기수":{"race":"P","tier":"스페이드"},"탱크":{"race":"P","tier":"스페이드"},"초롱초롱":{"race":"Z","tier":"스페이드"},"윤호준":{"race":"P","tier":"스페이드"},"하얀눈길":{"race":"P","tier":"스페이드"},"염보성":{"race":"T","tier":"잭"},"흑운장":{"race":"T","tier":"잭"},"지동원":{"race":"T","tier":"잭"},"민찬기":{"race":"T","tier":"잭"},"정민기":{"race":"T","tier":"잭"},"만두호성":{"race":"T","tier":"잭"},"배호딱":{"race":"T","tier":"잭"},"김영진":{"race":"T","tier":"잭"},"박재혁":{"race":"Z","tier":"잭"},"고석현":{"race":"Z","tier":"잭"},"이창우":{"race":"Z","tier":"잭"},"배병우":{"race":"Z","tier":"잭"},"배성흠":{"race":"Z","tier":"잭"},"김병수":{"race":"Z","tier":"잭"},"서문지훈":{"race":"Z","tier":"잭"},"윤진규":{"race":"Z","tier":"잭"},"얍삽e":{"race":"Z","tier":"잭"},"김수식":{"race":"Z","tier":"잭"},"선우도현":{"race":"Z","tier":"잭"},"이경민":{"race":"P","tier":"잭"},"박수범":{"race":"P","tier":"잭"},"정경두":{"race":"P","tier":"잭"},"김범수":{"race":"P","tier":"잭"},"장민철":{"race":"P","tier":"잭"},"진영화":{"race":"P","tier":"잭"},"권혁진":{"race":"P","tier":"잭"},"구라미스":{"race":"P","tier":"잭"},"프발":{"race":"P","tier":"잭"},"원지훈":{"race":"P","tier":"잭"},"김봉실":{"race":"P","tier":"잭"},"쿨지지":{"race":"P","tier":"잭"},"오메킴":{"race":"P","tier":"잭"},"전상욱":{"race":"T","tier":"조커"},"최재성":{"race":"T","tier":"조커"},"김영주":{"race":"T","tier":"조커"},"이인극":{"race":"T","tier":"조커"},"기뉴다":{"race":"T","tier":"조커"},"철구":{"race":"Z","tier":"조커"},"김건욱":{"race":"Z","tier":"조커"},"허유":{"race":"Z","tier":"조커"},"액션구드론":{"race":"Z","tier":"조커"},"저지현":{"race":"Z","tier":"조커"},"김대한":{"race":"Z","tier":"조커"},"김기덕":{"race":"Z","tier":"조커"},"인치호":{"race":"Z","tier":"조커"},"김상곤":{"race":"Z","tier":"조커"},"문기호":{"race":"Z","tier":"조커"},"라박이":{"race":"P","tier":"조커"},"손찬웅":{"race":"P","tier":"조커"},"김민우":{"race":"P","tier":"조커"},"킁식":{"race":"P","tier":"조커"},"김학수":{"race":"P","tier":"조커"},"박재현":{"race":"P","tier":"조커"},"박준혁":{"race":"P","tier":"조커"},"전제민":{"race":"P","tier":"조커"},"미동미동":{"race":"P","tier":"조커"},"윤준석":{"race":"P","tier":"조커"},"안기효":{"race":"P","tier":"조커"},"이영웅":{"race":"T","tier":"킹"},"조기석":{"race":"T","tier":"킹"},"최호선":{"race":"T","tier":"킹"},"김지성":{"race":"T","tier":"킹"},"황병영":{"race":"T","tier":"킹"},"윤찬희":{"race":"T","tier":"킹"},"이영호":{"race":"T","tier":"킹"},"박성균":{"race":"T","tier":"킹"},"임진묵":{"race":"T","tier":"킹"},"김태영":{"race":"T","tier":"킹"},"유승곤":{"race":"T","tier":"킹"},"구성훈":{"race":"T","tier":"킹"},"김성대":{"race":"Z","tier":"킹"},"임홍규":{"race":"Z","tier":"킹"},"박준오":{"race":"Z","tier":"킹"},"이예훈":{"race":"Z","tier":"킹"},"어윤수":{"race":"Z","tier":"킹"},"방태수":{"race":"Z","tier":"킹"},"김윤환":{"race":"Z","tier":"킹"},"김택용":{"race":"P","tier":"킹"},"변현제":{"race":"P","tier":"킹"},"송병구":{"race":"P","tier":"킹"},"윤수철":{"race":"P","tier":"킹"},"윤용태":{"race":"P","tier":"킹"},"원선재":{"race":"P","tier":"킹"},"홍덕":{"race":"P","tier":"킹"},"정윤종":{"race":"P","tier":"킹"}},profiles={"임진묵":"data:image/webp;base64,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","방태수":"data:image/webp;base64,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","뚜비":"data:image/webp;base64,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","히요코":"data:image/webp;base64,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","요구리":"data:image/webp;base64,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","수바":"data:image/webp;base64,UklGRloHAABXRUJQVlA4WAoAAAAgAAAARwAARwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggbAUAAJAXAJ0BKkgASAA+QRqLQyKhoRcK7tgoBASxgGEhE17uBedC24F23wLRq3+b4jMQvsr/W8VO1n/i9+Ngtxvd+HHh6HmhX6d9gv8wOwp6Gf7KqsH6Hv/ygsdrChgUxmIQEDoa/0aMTj2SensOYPiueZ12br0/Ha7oSxy6XjgBrX6YwZekZd69kSHa1f5AVl1qjf8Y9bTAxzHR47a7w2aPmizDl+Rvyxg4F0pmn7xZ6qwLtSTEXfn6dH3TvEmhYTITyLK3QtfwAP78n1p/+N4+3f7d9vLitTvD0MGbaS6vus3aL8IySaG//33Yz9QSSJn6O+2rEQksoR73CW8s+Wqe2ToXA1P4bIp3lp1+lpUcxN0Lf4Lu87PDWnBNfhKHcVVXv9bWX3QFcuVznhmxkmV6I62uhhInj/OAGYXh1ocH6XCa2UUlMF2AB2yo4vnElR8rwkWDaTcHXUKnbVoc7o5LPB3AJmwhnHbK1ojRKYWu7NNJ28i/tb9/rko7bzPn4WvYHy2GOwdP/dRt7r817UU8/d7FXJubm4FFEMB891SrIDAOZMh9QCXMxhOkmzCv+WL7bwMtVLe1w8Ol2cXUPvuuwbVnoGoZtqfFwDsFOkCoMER/sFytkp1apI9T6niUE3EtDoWcSRux50xxRIkFIw1KxsjADTw9qi9NDFH7EV/WoPnS7fz3FohMQoybuCkap/p94cy0LB3MFrJkm1LLfepG9nRrNb3jFtUqOtlyVia2jzWu370rGJoc9tmSzR7Q5S7dF48nu7MFkkW9ZLFRxUmNX0oIvhZWLrLrBU4PNeg57SemW9G+Owy7IZEA++SF/ofH/6haWM69L1ldKtymafUOvMp/h5rLzYcS0VJIRSgaAT3oOJ9B6WItv2k4zM0S4POZsd6bS3igkIlygL3K2uYSKL/uwtBhDMXSEY558TOVYr8pg6KBzgnOSju09zlKqrzqXCe3tINTHbVNyBRm/Iz+tihV5oHBjgfmYvObnC2rL6l+d780LdS60W1aINp5c/RrIebcA/oKefzKm//3MunzzI4IQi6tZ6rdI0xpj1tg70FBUCkPjTFi5+GG0JI038HA6RK6y70D7NLUEgSED8lZ6LpxHbkEoaeDM+s1yg4xqrrZ3dqtrelbFBWJQ3oumw+QHjuYNV11zxnZARfNQZgX5AUWD1kEWgzUH3KBFo8dQsk/mPGF76RFC1SNjbWca+UZ4U0SYoCVsNNlAkqzSOIbHqirMArrpKv6BZiS5ud/qMgHn3THDYGEk7bJFMERVU9ZYB5I4l57+pH8jbP89OxCOV+mNXwnwAYjpAvmP9EkelVT1u50K1BWjVuWnJ3c95mA3kkFgV+edQia/hxt6AQKq4rC2ord3ZmS8fKu5BHVIhCAyI6r8/f/t+wJP9ObtXIcdKX94fg7Q7tkkoLn2T3c5vT+y11ww1NJVob/likJcywQa9jsP6LicmhgaGFC4lrfGjYqiF5xvS13+gGDZcUnahVLhZh/B69oyCv/PelGiY/AAASWcTeNjlAqV7ltDCAuxNrxFZ8Aw9CVMekcT++JP9LRv6Y2N/fG2Uumr1ywqoi24BWWdKR0Ur4NYe6HVowkmdF1hB2v98PD2HIu2za4ritzeIblRzVZ4ACRN37d0JdpT4yNCId/OHTFYHs6Xkf8UOC5Gj38euM8xJQICTNDkMPXzL8ovp2VawidZ2shrSUOeyEOGHxY8pz/bjSaEOXDK7YPeWnri61pdMtF02DCgzHLo7XXxvZX7Tpc+vcEWciR6smNhqR5x2N1xRosWlTqykpdpKLB5bOE9EdnD0si/0ZV4flPagX5toeEdmy0T+IfmPZ5dSSZpCM6mAAA","쭈이":"data:image/webp;base64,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","렘레미":"data:image/webp;base64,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","단양":"data:image/webp;base64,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","키모야":"data:image/webp;base64,UklGRjoHAABXRUJQVlA4WAoAAAAgAAAARwAARwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggTAUAANAYAJ0BKkgASAA+RRqLQyKhoRhadgAoBESxgGTAMiguT5bO6yFT27N2770LPu+d/4NJf7i9QLt3gHlvMDPsH0P9/bQA/Q3ox6Gvqb2DulF6FH7Rp8wlJWcSkH2Fz2QKzoF3yfRRn1Cv8pR0LdW27CGyAUI4H0zqcMN9s8O9g+NJrFmJHvhrUiP/GEh2V9ENue/l8m0yxe3GYGnhJp3/DWxTe6GMoNw4T3etX0mRBWemN01dk4t9f9YWP4x7YRcVzedG8s/cSJ6C0pJzAyl7eAD+/yPqMCgSH/4ILy5dXMeJqJxWR+m2O5hXZRkU91JbXN9C717LP7TfJYAgOZoUY9/dS7v3+FzIM+zODOvTBy5eOQQKzrzEN242ZOGuRlQKGznvTVVZ0gCz2h4ZtNg5zF3VWHhjRwFvS+iRjS/6YXOJ1UEJQS3MTheijPZMKt37cuaRQLzJI18WMwjBgCqIlrO+Lwe0KPPxc7IthhMudfh92fednObS2Gihg14LPzSQn2ery3xU2f4W9vvRypQ9We2/dFNY85L8SYpd3BM6PAIE5q2DAAmvVzwXpC84IbXqLh58rD/GygMvnUuO8QRMekc4t64ZErDcJOnn4UTnOi7h+ELsIM+d+HI6pr7V5bPGlbbqTTfKWFcqqR7o/V4D0eLqeg7eh6qvgHxE04ybJthhrBUecHlPXBU2E4nYagwrRCVK3peR5GNft/rxKHvQrugrdoyRRhQeUldaumjEPMPEfIXVfXtfVJNFgWwPRt3V0BDXD5YK6csGxyHbAal5zzK6RTJq0ICAeVuHURoPD76WK1fleycmqHeiPBTKOQPM4+QMGWRpjBloNeG/TV0K4W90t4WVYsW29dRWtBwSdj7i6uafjqw0yqBXy0jred9yzUzyBqPqmiYWZrTTd71yMl6KiwI/+QqWrO2+KRCIv2dC9QPEMlotIMnBBu1b2EvomWiG4vxuqxugz0Aw2sNxJX1O0UXabedGQza5ed79dOO/5SABoVTm88tpznm9mvvIhv9IqB2HILMYt36lHQh39lNZKXJgu/WS/bIPFBD/fmIJoJZ/52QksGWsOfRkvRooGiJGiHp3o9kJWAeUz8mWWmgvkQ+ucUsD6ucnReSozwWNJh5LIOkGJBvlsePcIbkr2p2C2LAf7AZvAUFO8MpfJV4UpoykSqQgPUKzFow4rPm/Y3a4rDq7XiHc5sHn4K7FTnkTe0qUfIZUEKBXpu9dTFHWKYuRsDgJO7DDeD+XEfhLoQLUJuBt42f8S0Wt9RjJSKhnJ6O167ZtYK9ZzPqIM+XZ0OEZ6pOGV4xSng/5BG70db23WUtpfiL7Gu3m/d6LpwjN2cwv+QmzMf4DThi+UK7g+fLm8xi0l0CmOkCq+E3cd1fjnq9gQJwOayddjvy8Jex3/3+e6aQnTg+pbdZkf7MLxhpjKA5tgJqQ6Y0nyuDbrHG2gSfXaRj8/mCoHz3pOk/hv5+cvanDyU2WAqqxkoAxLRZdwBuEybD2FvMTs8yxVLNdC2FKaKbxmuSph7bRLjPO3eKfj6qPk2lGpgkgHl/7Drl8/f8SHxQYPVD4BscOlwFJPvZgUNYlZc9p5B2UK0xBkDE2RrkiJcy3v0a4jJ8j4aebl3opkkuXcW2R5O66RzFhKqYILe48iuTvx/kbxUmtkTtaLefsOpp0y/CLpPos5/0Qhd+0BVd+7uX2f738QINfAT5z1f9KX3/y5+B7cd24IiNFDet6kxTMAHfYeAnWWE7QwICSjevltRPX2BZbDGatR+SASm5tHqjXe1CzX//m2VdM0K5eFgAAAA==","초롱빡":"data:image/webp;base64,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","세월":"data:image/webp;base64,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","여지니":"data:image/webp;base64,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","야생땃쥐":"data:image/webp;base64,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","서지수":"./tier-profiles/lovelove7777-static.webp","정소윤":"./tier-profiles/ever316-static.webp","보혜":"./tier-profiles/zcv0320-static.webp","다린":"./tier-profiles/bijyu90-static.webp","안아":"./tier-profiles/dudwn4974-static.webp","애공":"./tier-profiles/byebye22-static.webp","김쵸아":"./tier-profiles/s1on0106-static.webp","히엉":"./tier-profiles/ehgmldud1233-static.webp","우힝이":"./tier-profiles/kwh1992-static.webp","또봉순":"./tier-profiles/simcheong23-static.webp","남덕선":"./tier-profiles/rnaqpdrjf-static.webp","카히리":"./tier-profiles/ghkdud1617-static.webp","나무늘봉순":"./tier-profiles/yjk011599-static.webp","하블리":"./tier-profiles/gddms97-static.webp","슬돌이":"./tier-profiles/seul0316-static.webp","다나짱":"./tier-profiles/cyj982002-static.webp","뚜미":"./tier-profiles/eeceec-static.webp","지두두":"./tier-profiles/wjswlgns09-static.webp","소심":"./tier-profiles/phh95426-static.webp","나예리":"./tier-profiles/ovoa3316-static.webp","라미":"./tier-profiles/dkfka8945-static.webp","이유란":"./tier-profiles/forweourus-static.webp","파찌":"./tier-profiles/pazzy1-static.webp","공다츠":"./tier-profiles/dmswls4565-static.webp","요닝":"./tier-profiles/tjgpdus97-static.webp","박듀듀":"./tier-profiles/parkle1006-static.webp","디임":"./tier-profiles/qpqpro-static.webp","토마토":"./tier-profiles/freshtomato-static.webp","기나":"./tier-profiles/rlsk0705-static.webp","구보라":"./tier-profiles/bora99-static.webp","빵리나":"./tier-profiles/jscando77-static.webp","사랑e":"./tier-profiles/sr629-static.webp","최하니":"./tier-profiles/soonhani-static.webp","태영":"./tier-profiles/xodud1898-static.webp","조은":"./tier-profiles/zalalz-static.webp","금선":"./tier-profiles/kwbm123081-static.webp","햇살":"./tier-profiles/thelddl-static.webp","우리밍":"./tier-profiles/kmj05317-static.webp","몽순":"./tier-profiles/totlllsz-static.webp","나린":"./tier-profiles/ftrudals-static.webp","늑대채린":"./tier-profiles/clclcl8888-static.webp","찌킹":"./tier-profiles/alaelddl97-static.webp","두디":"./tier-profiles/suji84-static.webp","정소이":"./tier-profiles/lily0104-static.webp","구루미":"./tier-profiles/9rumee-static.webp","슬아":"./tier-profiles/ekfrqkf-static.webp","앵지":"./tier-profiles/gks2wl-static.webp","키링":"./tier-profiles/dbwjdcool1-static.webp","졈니":"./tier-profiles/yochba0402-static.webp","임밍지":"./tier-profiles/dlaalswl22-static.webp","링고":"./tier-profiles/agah1106-static.webp","최도랑":"./tier-profiles/123rhaxld-static.webp","연애인":"./tier-profiles/djathekd-static.webp","꼬니부깅":"./tier-profiles/kitty1029-static.webp","소주양":"./tier-profiles/soju2022-static.webp","유이":"./tier-profiles/chchchshai-static.webp","깨림이":"./tier-profiles/nerve89-static.webp","최세상":"./tier-profiles/rabbitmiffy-static.webp","옆집뽀누나":"./tier-profiles/hy4985-static.webp","내가먼지":"./tier-profiles/goni2677-static.webp","링가":"./tier-profiles/lingolinga-static.webp","강덕구":"./tier-profiles/sdkels-static.webp","치리":"./tier-profiles/db001202-static.webp","아라미":"./tier-profiles/aram1213-static.webp","란란":"./tier-profiles/rhf104-static.webp","비재희":"./tier-profiles/hee4343-static.webp","시녕뭉":"./tier-profiles/synyoung-static.webp","슈슈":"./tier-profiles/ldk8481-static.webp","삐약삐약":"./tier-profiles/nylove276-static.webp","예실":"./tier-profiles/della2440-static.webp","오하얀":"./tier-profiles/gkdud3294-static.webp","주서리":"./tier-profiles/ys9024-static.webp","백갑숙":"./tier-profiles/zzzz809-static.webp","주하랑":"./tier-profiles/fpahsdltu1-static.webp","설둥이":"./tier-profiles/snowssa-static.webp","라운이":"./tier-profiles/dmsthfdldia-static.webp","남수댕":"./tier-profiles/mew030709-static.webp","메옹":"./tier-profiles/maeong2-static.webp","모리":"./tier-profiles/moguleave-static.webp","이아깽":"./tier-profiles/2ahgo1203-static.webp","수니양":"./tier-profiles/nasd06-static.webp","비타밍":"./tier-profiles/seemin88-static.webp","으냉이":"./tier-profiles/rhakdncjs90-static.webp","선정은":"./tier-profiles/tjwjddms1565-static.webp","연수":"./tier-profiles/qocnrhdwn1-static.webp","려원님":"./tier-profiles/fudnjs0235-static.webp","핑핑":"./tier-profiles/nreupne-static.webp","임조이":"./tier-profiles/dlaguswl501-static.webp","2라니":"./tier-profiles/wlgua7272-static.webp","김설":"./tier-profiles/rnfma14-static.webp","연블비":"./tier-profiles/ynblbee-static.webp","박하악":"./tier-profiles/qkrgkdms01-static.webp","냥수디":"./tier-profiles/wittyku-static.webp","또해영":"./tier-profiles/pokimasiso-static.webp","오리꿍":"./tier-profiles/imducko3o-static.webp","진니":"./tier-profiles/youaregood-static.webp","엔돌핀":"./tier-profiles/dmsgkdn12-static.webp","정서린":"./tier-profiles/seols2-static.webp","진유성":"./tier-profiles/aybjc2319-static.webp","밍가":"./tier-profiles/tato1104-static.webp","태린":"./tier-profiles/jjjjeong-static.webp","하두링":"./tier-profiles/busky3-static.webp","아리송이":"./tier-profiles/vldpfm2-static.webp","막내현진":"./tier-profiles/diniowo-static.webp","효짱":"./tier-profiles/queen030-static.webp","김채이":"./tier-profiles/have1y-static.webp","하랑":"./tier-profiles/candyrang00-static.webp","하희":"./tier-profiles/lemondrops-static.webp","정다닝":"./tier-profiles/dyaan0v0-static.webp","갱이다":"./tier-profiles/gangeda-static.webp","경콩":"./tier-profiles/rudzhd123-static.webp","밥새":"./tier-profiles/jiinii000-static.webp","제갈츄빈":"./tier-profiles/dollooo-static.webp","지우리":"./tier-profiles/jiwooris2-static.webp","밍또얌":"./tier-profiles/totoo23-static.webp","하이현":"./tier-profiles/gkgus99-static.webp","김말랑":"./tier-profiles/5eulgii-static.webp","김세주":"./tier-profiles/chanmeyo-static.webp","빵지니":"./tier-profiles/son4069-static.webp","퀸주":"./tier-profiles/queenzu-static.webp","면추가":"./tier-profiles/min030606-static.webp","쟈닌":"./tier-profiles/wjddmstj79-static.webp","먼진":"./tier-profiles/2meonjin-static.webp","얌쭈":"./tier-profiles/shj06170-static.webp","백원이야":"./tier-profiles/begoniah-static.webp","냥냥코기":"./tier-profiles/corgi1102-static.webp","다라츄":"./tier-profiles/ghlidhjgioew-static.webp","다뉴":"./tier-profiles/danu619-static.webp","햄찌야":"./tier-profiles/toy2053-static.webp","은서":"./tier-profiles/eunseo0152-static.webp","제티":"./tier-profiles/yyssaa33-static.webp","헤요이":"./tier-profiles/heyyo0123-static.webp","모비":"./tier-profiles/owoouoowo-static.webp","진땅콩":"./tier-profiles/wlswn6565-static.webp","아링":"./tier-profiles/jungym0116-static.webp","요시":"./tier-profiles/khl1589-static.webp","흑설":"./tier-profiles/s2appeal-static.webp","단비송":"./tier-profiles/thdeksql-static.webp","허로아":"./tier-profiles/roa0216-static.webp","브희":"./tier-profiles/jinhi1004-static.webp","김유나":"./tier-profiles/yuna1024-static.webp","이응씨":"./tier-profiles/onzzang-static.webp","밤하밍":"./tier-profiles/haeun5513-static.webp","오세은":"./tier-profiles/x1aohongmao-static.webp","은조":"./tier-profiles/eunjo0105-static.webp","루다":"./tier-profiles/as1823-static.webp","황단비":"./tier-profiles/xzqwe1-static.webp","또아":"./tier-profiles/jooyoung0040-static.webp","유즈":"./tier-profiles/yuzzzz-static.webp","햄희":"./tier-profiles/hamhee-static.webp","땃쥐":"./tier-profiles/dlwjddls30-static.webp","권아온":"./tier-profiles/arr0530-static.webp","요정너구리":"./tier-profiles/chuwari13-static.webp","혜냥":"./tier-profiles/finepearls-static.webp","구키":"./tier-profiles/kimp1ay-static.webp","봄덕이":"./tier-profiles/zinsim-static.webp","으니":"./tier-profiles/qwer1317-static.webp","미진이":"./tier-profiles/kjhanna824-static.webp","연또":"./tier-profiles/kjy3443-static.webp","예담":"./tier-profiles/happyhee97-static.webp","단솔":"./tier-profiles/1004yomi-static.webp"};
let phase=selected.stage||1;

 function draw(){
   const card=id=>{
     const g=games[id],r=row(id),points=score(r);
     return `<button class="node" data-game="${id}" aria-pressed="${id===idOf()}"><small>${g.title} · ${g.label.split(' ')[0]}</small>${pair(id).map((n,i)=>`<span class="${r.done===i+1?'victor':''}">${n}<b>${r.sets.some(s=>s.win)?points[i]:'–'}</b></span>`).join('')}</button>`;
   };
   const branch=(a,b)=>`<div class="branch">${a}${b}</div>`;
   const top=(title,id)=>`<div class="medal">${title}<strong>${esc(result(id)||'미정')}</strong></div>`;
   const group=(title,body)=>`<div class="group"><h3>${title}</h3>${body}</div>`;
   const ids=phase===1?[1,2,3,4,5]:phase===2?[7,8,9,10,11,12,13,14,15,16]:[17,18,19];
   if(selected===matchFor(today)&&ids.indexOf(selected.id)>0)ids.push(...ids.splice(0,ids.indexOf(selected.id)));
   let html='';
   if(phase===1)html=group('A조',top('본선 진출',4)+card(4)+branch('<div class="free">마범대<small>투표 5위 · 부전승</small></div>',card(2)))+group('B조',top('본선 진출',5)+card(5)+branch(card(1),card(3)));
   if(phase===2)html=[0,1].map(i=>group(i?'B조':'A조',`<div class="duo">${top('4강 진출 · 승자전',11+i)}${top('4강 진출 · 최종전',15+i)}</div>`+`<div class="duo">${card(11+i)}${card(15+i)}</div><div class="cross">승자전 패자 ＋ 패자전 승자 → 최종전</div><div class="duo">${card(7+i)}${card(9+i)}</div><div class="cross">두 경기 승자 → 승자전　·　패자 → 패자전</div>${card(13+i)}`)).join('');
   if(phase===3)html=group('4강 · 결승',top('우승',19)+card(19)+branch(card(17),card(18)));
   $('board').innerHTML=`<div class="switch">${[1,2,3].map(i=>`<button data-phase="${i}" aria-pressed="${phase===i}">${['','와일드카드','본선 조별전','4강 · 결승'][i]}</button>`).join('')}</div><div class="arena ${phase===3?'single':''}">${html}</div><div class="dates">${ids.map(id=>`<button data-game="${id}" aria-pressed="${id===idOf()}"><small>${games[id].label} ${games[id].time}</small><b>${games[id].title}</b>${pair(id).join(' vs ')}</button>`).join('')}</div>`;
 }


const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const btn=(act,title,cl='')=>`<button type="button" class="${cl}" data-do="${act}">${title}</button>`;
 const first=sets.map(([tier,a,x,y,b,map])=>({tier,a,x,y,b,map}));
 const links={4:[0,2],5:[1,3],11:[7,9],12:[8,10],13:[-7,-9],14:[-8,-10],15:[-11,13],16:[-12,14],19:[17,18]};
 const groupDraw={
   7:['JSA','뉴캣슬'],
   8:['케이대','신세계'],
   9:['캄몬스타즈','더블비'],
   10:['마범대','드림즈']
 };
 const manual=[7,8,9,10,17,18];
 const events=[0,6];
 let state={rev:0,rows:{}},admin=false,editing=false,photo,busy=false,previewURL,playerURL;
 const score=r=>[1,2].map(n=>r.sets.filter(s=>s.win===n).length);
 const name=(id,i)=>{
   const src=links[id]?.[i],g=games[id];
   if(src) return result(Math.abs(src),src<0);
   const team=manual.includes(id)?row(id).teams?.[i]||groupDraw[id]?.[i]:i?g.right:g.left;
   return team==='마법대'?'마범대':team||'';
 };
 const result=(id,loser=false)=>row(id).done?name(id,loser?2-row(id).done:row(id).done-1):'';
 const label=(id,i)=>{
   const src=links[id]?.[i];
   return esc(name(id,i)|| (src?games[Math.abs(src)].title+(src<0?' 패자':' 승자'):'팀 미정'));
 };
 const pair=id=>[label(id,0),label(id,1)];
 const dataReady=id=>name(id,0)&&name(id,1);
 
 const idOf=()=>selected.id;
 const prefix=id=>id>6&&id<17?'본선 ':'';
 function status(message){$('status').textContent=message}
let pendingFinish=false,csrf='',online=false;
 const endpoint='/api/new-dream-cup';
 const mainPhoto='./cup-main-a1.webp';
 // Announcement columns are not fixed set numbers. The upper row is 뉴캣슬.
 const mainCards=[
  [3,'최도랑 P',2,2,'소심 T','어센션'],
  [5,'진유성 P',30,21,'2라니 Z','녹아웃'],
  [6,'막내현진 P',8,7,'려원 T','마리골드'],
  [6,'퀸주 Z',0,2,'면추가 Z','라데온'],
  [7,'밍또얌 T',10,12,'모비 P','라데온'],
  [7,'냥냥코기 Z',6,8,'정다닝 T','마리골드'],
  [8,'유즈 Z',2,9,'가영 T','녹아웃'],
  [8,'단솔 P',9,13,'김바다 Z','어센션']
 ];
 const mainX=i=>170+225*i+(i>=4?1:0);
 const photoURL=(id,rev)=>rev===mainPhoto?mainPhoto:endpoint+'?photo='+id+'&v='+rev;
 async function request(path,options={}){
   const res=await fetch(path,{cache:'no-store',...options});
   if(res.status===204)return null;
   const data=await res.json();
   if(!res.ok)throw Error(data.error||'대회 정보를 불러오지 못했습니다.');
   return data;
 }
 let midnightTimer;
 function followDate(){
   const date=koreaDate();
   if(date===today||editing||busy||$('decision')?.querySelector('button'))return;
   today=date;if(hub)resetFind();
   openCurrent();
   view='entry';
   render();
 }
 function scheduleMidnight(){
   clearTimeout(midnightTimer);
   const now=kstNow();
   const next=new Date(now);
   next.setUTCHours(24,0,0,0);
   midnightTimer=setTimeout(()=>{
     followDate();
     scheduleMidnight();
   },next-now);
 }
 async function refresh(){
   followDate();
   if(editing||busy||document.hidden)return;
   try{
     const latest=await request(endpoint+(online?'?since='+state.rev:''));
     if(editing||busy)return;
     const changed=!online||latest&&latest.rev>state.rev;
     online=true;
     if(changed){if(latest&&latest.rev>=state.rev)state=latest;render()}
   }catch{online=false;status('저장소 연결 대기 중 · 표시된 정보가 최신이 아닐 수 있습니다.')}
 }
 async function load(){
   scheduleMidnight();
   window.addEventListener('pageshow',followDate);
   render();
   await refresh();
   setInterval(refresh,30000);
   window.addEventListener('focus',refresh);
   document.addEventListener('visibilitychange',refresh);
 }
 async function switchMode(){
   const login=$('login');
   if(admin){admin=false;csrf='';render();return}
   await refresh();
   if(!online)return;
   try{
     const auth=await request('/api/admin/status');
     if(auth.authenticated){csrf=auth.csrf;admin=true;render();return}
     login.showModal();$('pw').focus();
   }catch{status('관리자 인증 상태를 확인하지 못했습니다.')}
 }
 $('login').onclose=()=>{$('pw').value='';$('error').textContent=''};
 $('credentials').onsubmit=async e=>{
   e.preventDefault();
   try{
     const auth=await request('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:$('pw').value})});
     if(!$('login').open)return;
     csrf=auth.csrf;admin=true;$('login').close();render();
   }catch(e){$('error').textContent=e.message}
 };
 $('dismiss').onclick=()=>$('login').close();
 async function encode(file){
   const bitmap=await createImageBitmap(file);
   const c=document.createElement('canvas'),ratio=Math.min(1,2560/Math.max(bitmap.width,bitmap.height));
   c.width=bitmap.width*ratio;c.height=bitmap.height*ratio;
   c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
   return c.toDataURL('image/webp',.95).split(',')[1];
 }
 async function save(r,message,after){
   if(!admin||busy)return;
   busy=true;
   const id=idOf(),{photo:upload,...game}=r;
   try{
     const image=upload instanceof Blob?await encode(upload):undefined;
     const saved=await request(endpoint,{method:'PUT',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({id,game,rev:state.rev,image})});
     state=saved;editing=false;photo=undefined;render();after?.();status('저장 완료 · 방문자에게 공개됨');
   }catch(e){
     pendingFinish=false;
     const notice=document.createElement('div');notice.className='decision';notice.role='alert';
     notice.textContent='저장되지 않았습니다. '+e.message;
     $('content').prepend(notice);notice.scrollIntoView({block:'center'});
   }finally{busy=false;if(pendingFinish){pendingFinish=false;act('finish')}followDate()}
 }

 function schedule(){
   $('filters').innerHTML=stages.map((s,i)=>`<button data-stage="${i}" aria-pressed="${filter===i}">${s}</button>`).join('');
   if(hub){renderDays();return}
   $('schedule').innerHTML=orderedSchedule().map(g=>{
     const id=g.id,r=row(id),has=dataReady(id)||g.stage===1;
     return `<button data-game="${id}" aria-pressed="${g===selected}"><span>${g.label}<small>${g.time||'~ 12/14 (월)'}</small></span><span><small>${g.round} ${has?g.title:''}</small>${has?pair(id).join(' vs '):g.title}</span><b>${r.done?'종료':r.sets.length?'등록':g.date===today?'오늘':'›'}</b></button>`;
   }).join('');
   const list=$('schedule'),cur=list.querySelector('[aria-pressed=true]');
   if(cur&&(cur.offsetTop<list.scrollTop||cur.offsetTop+cur.offsetHeight>list.scrollTop+list.clientHeight))list.scrollTop=cur.offsetTop-70;
 }
 // B조 2경기 공지 상단은 씨나인, 사이트 왼쪽 팀은 DM이다.
 function isMainGraphic(ctx){
   let hits=0;
   for(let i=0;i<8;i++){
     const x=mainX(i);
     const blue=ctx.getImageData(x-45,436,90,1).data,red=ctx.getImageData(x-45,756,90,1).data;
     let n=0;
     for(let j=0;j<blue.length;j+=4)if(blue[j+2]>blue[j]+12&&red[j]>red[j+2]+12)n++;
     if(n>19)hits++;
   }
   return hits>=6;
 }
 function reverseCardRows(id){return id===7&&name(id,0)==='JSA'&&name(id,1)==='뉴캣슬'||id===3&&name(id,0)==='DM'&&name(id,1)==='씨나인'}
 function fillEntryPhotos(){
   const root=$('content'),source=root.querySelector('.photo img');
   if(!source||!root.querySelector('[data-card]'))return;
   const fill=()=>{
     if(!source.isConnected||source.naturalWidth<920||Math.abs(source.naturalWidth/source.naturalHeight-16/9)>.065)return;
     const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080;
     const ctx=canvas.getContext('2d',{willReadFrequently:true});
     ctx.drawImage(source,0,0,1920,1080);
     // Only use the two rows of framed portrait cards in a full tournament graphic.
     const plate=(x,y)=>{
       const pixels=ctx.getImageData(x-42,y,84,20).data;
       let dark=0,white=0;
       for(let j=0;j<pixels.length;j+=4){
         if(pixels[j+1]<105&&pixels[j+2]>pixels[j+1]+40)dark++;
         if(Math.min(pixels[j],pixels[j+1])>180)white++;
       }
       return dark>650&&white>30;
     };
     const main=isMainGraphic(ctx);
     const tiles=Array.from({length:8},(_,i)=>main?mainX(i):204+i*216+(i>4?1:0));
     if(!main&&tiles.filter(x=>plate(x,376)&&plate(x,652)).length<7)return;
     for(const el of root.querySelectorAll('[data-card]')){
       const card=Number(el.dataset.card),x=tiles[card>>1],offset=(main?320:276)*(card%2);
       if(!x||!main&&!plate(x,376+offset))continue;
       const tile=document.createElement('canvas');tile.width=tile.height=72;
       const c=tile.getContext('2d');c.imageSmoothingQuality='high';
       c.drawImage(canvas,x-(main?72:60),(main?248:214)+offset,main?144:120,main?144:120,0,0,72,72);
       const img=new Image();img.alt='';img.className='avatar';img.src=tile.toDataURL('image/webp',.88);
       el.replaceWith(img);
     }
   };
   if(source.complete)fill();else source.addEventListener('load',fill,{once:true});
 }
 function player(value,card){
   if(!value)return '추첨';
   const [nick,race]=split(value);
   const img=profiles[nick];
   const fallback=card>=0&&card<16&&!['추첨','부전승','부전패','미정','TBD','핀볼'].includes(nick)?'<span data-card="'+card+'"></span>':'';
   return `${typeof img==='string'?`<img class="avatar" src="${img}" alt="">`:fallback}${esc(nick)} ${race?`<i class="${race}">${race}</i>`:''}`;
 }
 function split(value=''){return [value.replace(/ [ZTP]$/,''),value.match(/ ([ZTP])$/)?.[1]||'']}
const modes={normal:'일반 경기',pending:'핀볼 전환 검토 중',pin:'핀볼 확정',hold:'보류',cancel:'경기 취소'};
 function effective(s){return s.mode==='pin'?s.pin||{}:s}
 function playable(s){
   const m=effective(s);
   return !['hold','pending','cancel'].includes(s.mode)&&m.a&&m.b&&!m.outA&&!m.outB;
 }
 function row(id){
   const r=state.rows[id]??(id===1?{sets:first}:{sets:[]});
   if(id===7){
     const teams=r.teams||groupDraw[7];
     if(!teams.includes('JSA')||!teams.includes('뉴캣슬'))return r;
     const reverse=teams[0]==='JSA';
     const sets=mainCards.map(([tier,a,x,y,b,map])=>reverse?{tier,a:b,b:a,x:y,y:x,map}:{tier,a,b,x,y,map});
     const empty=!r.done&&!r.sets.some(v=>v.a||v.b||v.win||v.outA||v.outB||v.pin||v.mode&&v.mode!=='normal'||v.map||v.tier||v.x!=null||v.y!=null);
     if(empty&&r.sets.length<=8&&!r.photo)return {...r,teams,photo:r.photo||mainPhoto,sets:sets.map((v,i)=>({...r.sets[i],...v}))};
     return r.photo||!r.sets.some((v,i)=>v.a===sets[i]?.a&&v.b===sets[i]?.b)?r:{...r,photo:mainPhoto};
   }
   if(id!==1)return r;
   return {...r,sets:r.sets.map(s=>{
     if(s.mode!=null||split(s.a)[0]!=='또봉순')return s;
     return {...s,mode:split(s.b)[0]==='다나짱'?'pending':'normal',outA:true};
   })};
 }
 function entry(id,r){
   if(!r.sets.length)return `<p class="notice">${dataReady(id)||manual.includes(id)?'아직 등록된 엔트리가 없습니다.':'앞 경기의 결과를 확정하면 진출 팀이 표시됩니다.'}</p>`;
   const [a,b]=pair(id);
   const list=r.sets.map((s,i)=>({s,i}));
   // Reserve fixed set numbers while keeping unassigned matchups in announcement order.
   const fixed=new Set(r.sets.map(s=>s.slot).filter(Boolean));
   let next=1;
   for(const item of list){while(fixed.has(next))next++;item.order=item.s.slot||next++}
   list.sort((x,y)=>x.order-y.order);
   const unassigned=list.some(({s})=>!s.slot&&s.mode!=='cancel');
   return (unassigned?'<div class="orderHint">순서 미정인 대진은 공지에 나온 순서로 표시합니다.</div>':'')+
   `<div class="columns"><span>순서</span><span>${a}</span><span>상대전적</span><span>${b}</span><span>맵</span></div>`+list.map(({s,i})=>{
     const m=effective(s),open=playable(s),pin=s.mode==='pin',mode=s.mode||'normal';
     const side=(v,n)=>{
       const out=n===1?m.outA:m.outB;
       const html=(s.win===n?'✓ ':'')+(v?player(v,pin||out?-1:i*2+(reverseCardRows(id)?2-n:n-1)):pin?'추첨 대기':m.a||m.b?'미정':'추첨')+(out?'<small class="absent">불참</small>':'');
       const cl=s.win===n?'won':'';
       return admin&&!r.done&&(open||s.win===n)?btn('win-'+i+'-'+n,html,'pick '+cl):`<strong class="${cl}">${html}</strong>`;
     };
     const total=Number(m.x)+Number(m.y),pct=total?Math.round(m.x/total*100):0;
     const note=mode!=='normal'?modes[mode]:m.outA||m.outB?'대체 선수 미정':'';
     const original=pin&&s.a&&s.b?' · 기존 대진 '+esc(split(s.a)[0])+(s.outA?' (불참)':'')+' vs '+esc(split(s.b)[0])+(s.outB?' (불참)':''):'';
     const info=note||s.memo||(!open&&s.win)?`<div class="setNote">${note}${original}${s.memo?' · '+esc(s.memo):''}${!open&&s.win?' · 이전 결과 확인 필요':''}</div>`:'';
     return info+`<div class="set"><small>${s.mode==='cancel'?'취소':s.slot?s.slot+'세트':'미정'}</small>${side(m.a,1)}<div>${open&&m.x!=null&&m.y!=null?`<b>${m.x} : ${m.y}</b>${total?`<div title="${pct}% / ${100-pct}%" class="bar" style="--share:${pct}%"></div>`:''}`:'—'}<small>${m.tier?esc(m.tier)+'티어':'미정'}</small></div>${side(m.b,2)}<small>${esc(m.map||'미정')}</small></div>`;
   }).join('')+'<p>2026년 상대전적 기준 · 보류, 취소, 불참 대진에는 승패를 입력할 수 없습니다.</p>';
 }

 function fields(s={},pin=false){
   const [a,ar]=split(s.a),[b,br]=split(s.b);
   return `<div class="players ${pin?'pinFields':'baseFields'}"><div>${input('tier',s.tier,'티어','list="tiers"')}${input('map',s.map,'맵','list="maps"')}</div>`+
   [['a',a,ar,'왼쪽',s.x,s.outA],['b',b,br,'오른쪽',s.y,s.outB]].map(([k,n,t,side,x,out])=>`<div><span class="sideLabel">${name(idOf(),k==="a"?0:1)?label(idOf(),k==="a"?0:1):side}</span>${input(k,n,side+' 선수','list="people"')}${race(k+'r',t)}${input(k==='a'?'x':'y',x,'승','type="number" min="0" max="9999"')}<label><input type="checkbox" class="out" ${out?'checked':''}>불참</label></div>`).join('')+'</div>';
 }
 function line(s={},i){
   const mode=s.mode||'normal';
   return `<div class="line"><div class="options"><b>대진 ${i+1}</b><select class="slot" aria-label="경기 순서">${slotOptions(s.slot,Math.max(i+1,row(idOf()).sets.length||8))}</select><select class="kind" aria-label="진행 방식">${Object.entries(modes).map(([v,t])=>`<option value="${v}" ${v===mode?'selected':''}>${t}</option>`).join('')}</select></div>
   ${fields(s)}<section class="pinArea" ${mode!=='pin'?'hidden':''}><b>핀볼 추첨 결과</b>${fields(s.pin,true)}</section>
   </div>`;
 }
 function slotOptions(val,n){
   return '<option value="">순서 미정</option>'+Array.from({length:n},(_,i)=>`<option value="${i+1}" ${+val===i+1?'selected':''}>${i+1}세트</option>`).join('');
 }
 function syncSlots(){
   const slots=[...$('lines').querySelectorAll('.slot')];
   for(const el of slots){
     el.innerHTML=slotOptions(el.value,slots.length);el.dataset.old=el.value;
   }
 }
 function readFields(group){
   const f=Object.fromEntries([...group.querySelectorAll('[data-k]')].map(el=>[el.dataset.k,el.value.trim()]));
   const [outA,outB]=[...group.querySelectorAll('.out')].map(el=>el.checked);
   if((f.a&&f.a===f.b)||!!f.x!==!!f.y||(!f.a&&(outA||f.ar))||(!f.b&&(outB||f.br))||((!f.a||!f.b)&&(f.x||f.y)))return null;
   return {a:[f.a,f.ar].filter(Boolean).join(' '),b:[f.b,f.br].filter(Boolean).join(' '),tier:f.tier.replace(/티어$/,''),map:f.map,x:f.x===''?null:+f.x,y:f.y===''?null:+f.y,outA,outB};
 }
 function submit(){
   if(!$('form').reportValidity())return;
   const id=idOf(),r=row(id),teams=manual.includes(id)?['left','right'].map(k=>$('form').querySelector('[data-k='+k+']').value.trim()):undefined;
   if(teams&&(!teams[0]||!teams[1]||teams[0]===teams[1]))return alert('서로 다른 두 팀의 이름을 입력하세요.');
   const sets=[];
   for(const box of $('lines').children){
     const prev=r.sets[sets.length],base=readFields(box.querySelector('.baseFields')),pin=readFields(box.querySelector('.pinFields'));
     const slot=+box.querySelector('.slot').value,mode=box.querySelector('.kind').value;
     const error=msg=>{box.scrollIntoView({block:'center'});alert('대진 '+(sets.length+1)+' · '+msg)};
     if(!base||!pin)return error('선수 이름과 종족, 불참 여부, 양쪽 상대전적을 확인하세요.');
     if(slot&&sets.some(s=>s.slot===slot))return error('같은 순서가 이미 지정되었습니다.');
     const s={...prev,...base,mode,slot,pin};
     if(prev?.win){
       const m=effective(s),old=effective(prev);
       if(!playable(s)||m.a!==old.a||m.b!==old.b||mode!==(prev.mode||'normal')||teams&&teams.some((t,j)=>t!==r.teams[j]))return error('기존 승자 선택을 먼저 취소하세요.');
     }
     sets.push(s);
   }
   if(!sets.some(s=>s.a||s.b||s.map||s.tier||s.mode!=='normal'||s.memo)&&!photo&&!teams)return alert('출전 선수나 사진을 등록하세요.');
   save({...r,teams,sets,photo},'엔트리 저장 완료',scrollMatch);
 }
 function photoLink(blob){
   if(previewURL?.startsWith('blob:'))URL.revokeObjectURL(previewURL);
   previewURL=blob instanceof Blob?URL.createObjectURL(blob):blob?photoURL(idOf(),blob):null;
   return blob?`<a class="photo" href="${previewURL}" target="_blank" rel="noopener"><img src="${previewURL}" alt="엔트리 원본">사진 크게 보기 ↗</a>`:'';
 }
 function render(){if(!hub)draw();pageTools();
   const id=idOf(),r=row(id),g=selected,[a,b]=pair(id),[l,h]=score(r),event=events.includes(id);
   schedule();
   $('mode').textContent=admin?'방문자 화면 보기':'관리자 로그인';
   status(admin?'관리자 모드':'대회 일정 및 경기 결과');
   $('match').innerHTML=`<small>${g.round} ${g.title}　·　${g.label} ${g.time||'~ 12/14 (월)'}</small><h2>${event?g.title:`<span class="${r.done===1?'winner':''}">${a}</span><em>${r.done&&!l&&!h?"VS":r.sets.length?l+' : '+h:'VS'}</em><span class="${r.done===2?'winner':''}">${b}</span>`}</h2>${r.done?'경기 종료 · '+esc(result(id))+' 승리':id===19?'상암콜로세움':id?'온라인':''}`;
   $('views').children[0].textContent=event?'일정 안내':'경기 엔트리';
   for(const b of $('views').children)b.setAttribute('aria-pressed',b.dataset.view===view);
   const next=Object.keys(links).filter(k=>links[k].includes(id)||links[k].includes(-id));
   let body='';
   if(hub&&view==='path')body=pathView(id);
   else if(event)body=`<p class="notice">${id?'와일드카드 진출 팀　'+esc(result(4)||'A조 미정')+' · '+esc(result(5)||'B조 미정'):'투표 및 참가공지 기간은 12월 12일부터 14일까지입니다.'}</p>`;
   else{
     if(admin)body=`<div class="tools">${r.done?btn('reopen','결과 수정'):dataReady(id)||manual.includes(id)?btn('edit',r.sets.length||r.photo?'엔트리 수정':'엔트리 등록','primary'):''}${!r.done&&r.sets.length?btn('finish','경기 종료 · 결과 확정','finish'):''}</div>`;
     if(r.done)body+=`<div class="routes" role="status">${next.map(k=>`<button data-game="${k}">${prefix(k)}${games[k].title} · ${pair(k).join(' vs ')} →</button>`).join('')}${[4,5].includes(id)?'본선 진출 · 조지명식에서 배정':id===19?'우승　'+esc(result(id)):''}</div>`;
     else if(admin&&r.sets.length)body+='<p class="tip">이긴 선수 이름을 누르세요. 다시 누르면 취소됩니다. 경기 종료를 확정하면 다음 대진에 반영됩니다.</p>';
     body+='<div id="decision" role="status"></div>'+photoLink(r.photo)+entry(id,r);
     if(hub&&!r.sets.length&&links[id])body+=pathView(id);
   }
   $('content').innerHTML=body;
   fillEntryPhotos();
 }

 const input=(k,v,label,extra='')=>`<input aria-label="${label}" placeholder="${label}" data-k="${k}" value="${esc(v)}" maxlength="20" ${extra}>`;
 const race=(k,v)=>`<select data-k="${k}" aria-label="종족">${['','Z','T','P'].map(t=>`<option value="${t}" ${v===t?'selected':''}>${t||'종족'}</option>`).join('')}</select>`;
 const learned=[["tier","3 TIER",3.8333333333333335,"G3d2dnd3dwAAAA9gfHx8fHx8Ygd6YAAwcHp6enp6NABrd3d3WBQAAGri4uLi4uIOAAA5v+Pj4+Pj49EP47AAa9vi4uLi4msFxuLi4tvNqgw8pqSl4v/yBgAAH4iprP/vvKiSC//GAHv45qmop6ZLAt/+xqav5PGMCzo5UM3/eAAAAAUuPUL/zFE8LwP/xgB7+LM+PDs7GQDf+1g7QW/k6AAAAEzbtAQAAAAAAAAG/7IKAAAA/8YAeviMAwAAAAAA3/kJAAAFyP8AABSg/zsAAAAAAAAABv+xCAAAAP/GAHn3pDQyMikNAN/5BQAAAMb/AABg//95FAAAAAAAAAb/sAcAAAD/xgB59//p6enFPwDf+QQAAAvJ/wAAYP//9e0AAAAAAAAG/7AHAAAA/8YAeff//f398WAA3/kEAAOI9v8AABQ3N9z/eAAAAAAABv+wBgAAAP/GAHn3ojk3NzQVAN/+ycjJ6P5GAAAAAACG/bgAAAAAAAb/rwUAAAD/xgB594gDAAAAAADf//Dw9/+CBxceAAAAl/2xAAAAAAAG/68EAAAA/8YAefeHAwAAAAAA3/x0dJrplQl5glhTWOL/YgAAAAAABv+uBAAAAP/GAHn3slRTU1IyB9/5AAArwfM2zfb47Pn1yQAAAAAAAAb/rgQAAAD/xgB59//t7Ozrkxff+QAAAH3zlRTW////0gUAAAAAAAAG/64EAAAA/8YAeff//////6se3/kAAAABxv8="],
["digit","3",0.75,"FBQaMEddc3d3d3d3dnZ1dXV2dnd3d3d3d3d3d3d3d3d3c1g9IgcAAGBgaIWjwN3i4uLi4uLi4uHi4uLi4uLi4uLi4uLi4uLi4tqre0wdEBAzMztUboiipqWlpaSkpKSkpaWmprDE2Oz///////369/TptH9LFgcHCAgLFiItOTo6Ojk5OTk5OUJMVV91mLve///////sza6PcVY8IgcAAAAAAAAAAAAAAAAAAAAAAAAfP2CAnbbP6P7p1cCsjWlEHwAAAAAAAAAAAAAAAAAAAAAAAAURHSo2YY676P/////8x5FbJg8LBwMAAAAAAAAAAAAAAAAAAAAAAAAWUInC/P///////////di0j2tSQjEgEg0JBQEAAAAAAAAAAAAAAAAAFlCJwvz////////////8+fb08vDv7uSveUQPAAAAAAAAAAAAAAAAAAURHSo2Nzc3Nzc3Nzc5ZpPA7f/////74MWrkImJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAidLcJSvxNnu/fPp39XT0xYWFxsfIyYgFw4FAAAAAAAAAAAAAAAAAAIrVX6nwdHh8f3x5drOysp3d3l+g4eMhHltYlpYVlVTU1NTU1NVV1ldgqfM8f/////62bmZeXBwycnM1t/p8vb4+/39+fXx7Ozs7Ozu8/f7//z69/Tt5NrQwZRnOg0AAAUFET5qlsPU4Oz4//////////////////7y5tnNrIBTJgAAAAAAAAA="],
["tier","4 TIER",3.9166666666666665,"AAAAAC14MQAAAAB8fHx8fHx8XTJ7HQBeenp6enpmAC9ud3dwNgAAAAAAAAqr4gsAAAAP4+Pj4+Pj461d4zYAzuLi4uLiwQxo2+Li4NTINQAAAABp7ZgAAAAAB6ipyP/prqiAaf89AOz2xqiopo0FePjjpqbJ/7wOAAAzyuAyAAAAAAA8PYD6vkc8LWn/PQDs5HM8PDsxAHj4rTs7Vcf/PQAOh/qPBAAAAAAAAABV9Z4NAABp/z0A69c+AAAAAAB3+IQAAACL/W4BNM7eKx4rAAAAAAAAVfWcDQAAaf89AOrfZDIyMhoAdveDAAAAgvl6BnL6XgCRyQEAAAAAAFX1mw0AAGn/PQDq//Xp6el9AHb3gwAABIf5XRX0uSUA2NwIAAAAAABV9ZsNAABp/z0A6v/+/f39vAB294MAATfJ/xy8/71eV/TvfC4AAAAAVPSbDQAAaf89AOreZjc3NykAdvfkyMnV9JgK9//ozMz9+9tsAgAAAFT0mQ0AAGn/PQDq1jwAAAAAAHb3//Dz/8o/Are3tra2/PnNYAIAAABU9JgMAABp/z0A6tU7AAAAAAB29790er3WMABHR0ZGRvjsZCUAAAAAVPSYDAAAaf89AOrkfVNTU0kSdvd+AAZn8ngGAAAAAAD13QMAAAAAAFT0mAwAAGn/PQDq//bs7OzRN3X3fgAANMrgIQAAAAAA9d0DAAAAAABU9JgMAABp/z0A6v//////50h1934AAACP/1s="],
["digit","4",0.8333333333333334,"AAAAAAAAAAAAAAAAAAAAAAAABxUkMkFRYnJyYlFBMiQVBwAAAAAAAAAAAAAAAAAAAAAAAAAAAgYKDihai7zW2t3hyJJdJwsIBQIAAAAAAAAAAAAAAAAAAAAAAAAAABVAa5a2y+D18te8oYFcNxIAAAAAAAAAAAAAAAAAAAAAAAAAAA8sSWaGqcvu+vDm3MKXbEEnHBEGAAAAAAAAAAAAAAAAAAAAAAYTIC1Me6ra8/f6/e3KpoNjRyoOAAAAAAAAAAAAAAAAAAAAAAEEBwkeRm2Vs8nf9Pjr3c+vfUsZBAwTGyEmKy8rHxMGAAAAAAAAAAAIGCg4WIe35/369/TUmFseAAAAABM5XoShtsrfzJJYHgEBAAAAAAAAHlqW0vL2+f3rw5tzUzwkDAAAAAAcVI3F5Ozz+t+jZyoLCAUCAAC1tb/R4/b/////7MehfGdiXllXV1dXbJS95vr8/f7x1LeahXlsYFpa9vb3+vz+//////ns39LMzMzMzMzMzNLf7Pn/////+/Tt5t/a1c/Nzbe3t7e3t7e3tra2tra2tra2tra2tra/0eT2//////rw5tzTy8O7t7dHR0dHR0dHR0dGRkZGRkZGRkZGRkZGXYu66P/////tyqeDbGJXTUdHAAAAAAAAAAAAAAAAAAAAAAAAAAAAACBgn9//////4KFjJAQDAgEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgYJ/f/////+ChYyQEAwIBAAA="],
["tier","5 TIER",3.9166666666666665,"AB93d3d3ahAAAAB3enx8fHx8XyZtHQAnenp6enpqES9wd3dwNgAAAARZ4uLi4tBEAAAN4uPj4+Pj461U2UQBdOLi4uLizkJo2+Li4NTINQAIiPjCpqaYJQAABqioyP/prqiAYfZNAYf/16ioqJQkePjjpqbJ/7wOCpjbZjo7NQYAAAA8PID6vkc8LWH2SgGF/J88PDwyBnj4rTs7Vcf/PQynwSwAAAAAAAAAAABV9Z4NAABg9kcBhPl+AAAAAAB3+IUAAACL/W4QzM9ZNzIPAAAAAAAAVfWdDQAAX/VGAYL6lzIyMikAdveFAAAAgvl6FOj9/f/qUQcAAAAAAFX1nQ0AAF/1RgGC//Xp6enDAHb3gwAABIf5Wg2r6en6/eRdAAAAAABU9JsNAABf9UQBf//+/f391AB294EAATfJ/xwDJDIyNqP8nwAAAAAAVPSbDQAAX/VCAH/6mDc3Ny4AdvfkyMnV9JgKAAAAAAAx/7ECAAAAAFT0mQ0AAF/1QQB/+HwAAAAAAHb3//Dz/8o/AghAAAAAJv+wAgAAAABU9JgMAABf9UAAfvh8AAAAAAB298B0er3WMAA1rltWWYv5lAAAAAAAVPSYDAAAX/VAAH37p1NTU00hdveAAAZn8ngGYu3/8/v/0E0AAAAAAFT0mAwAAF/1QAB9//bs7OzgaXb3fgAANMrgIgyq/////14AAAAAAABU9JgMAABf9T4Aff//////+5d1934AAACP/10="],
["digit","5",0.75,"AAAAAAAAABYxTGd3d3d3d3d3d3d3d3d3d3d3d3d3d3d3c15IMx0XFwAAAwwVHidMdZ/I4uLi4uLi4uLi4uLi4uLi4uLi4uLi4t3ApIdqYmIAAAYbMEVafKDF6f769/Pw4M++raWlpaampqampqanp6ejinBXPTY2AAAHITtVb46tzOz45dPArpR6YEY5Ojo6Ozs7Ozs7Ozs7Oi4jGAwJCQAACCdFZIKeudTv89Ozk3RaQCYNAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAw2X4mzx9fm9vXcw6uSfWlVQTc3Nzc3NTQzMi0mHhcRDQkFAQAAAAAOQXOm2Obs8/n9/f39/f39/f39/v7///r18OvVtpZ3WUc0Ig8KCgAACStNbpCluMrd6enp6enp6enp6/D1+v///v79/Pn39e7WvqaNh4cAAAIJEBcdIiYrLzIyMjIyMjIyMjIzNDY4UWuEnbPH2+7++fTu6efnAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQwYIy9PfavZ/////////wAABRktQFRHMyAMAAAAAAAAAAAAAAAAAAAJEhskRXWm1v////////8nJzFWe6DFtp2EaltbW1tbWVdVU1NVV1lcZ3J+iZ220Or99Ovi2dfXVlZff6DA4evx9vz///////v38+7u8/f7///////79O3m3MKpkHdwcAAACShIZ4eiu9Xv////////////////////////68qpiGlQOB8HAAA="],
["tier","8 TIER",3.9166666666666665,"AAAlandZAAAAAAB6enx8fHx8XwtSMgIOenp6enp1PA1cd3dwPgkAAAE/0N/i271RAAAA4uPj4+Pj47EzroIGKuLi4uLi34czu+Li4NbKZgYPwemHW6P6lgAAAKiovvH/saiCNseXBy7/16ioqKJcPNT/pqa88dIcHP+2IgA49sIeAAA8PGLV+FA8LTHGlwcr/6U8PDw4HDzU9Ts7TK74bx7/nAsAAPPMLwAAAAArwPAaAAAwxpUHKf+JAAAAAAA71OoAAABh6coT48NMMjb8qhMAAAAAK8DwGgAAL8WTByj/oDIyMikAOtPqAAAARNzmB4D/8en+8GUAAAAAACq/8BoAAC/Fkwcl//Xp6enDADnS6gAAAlfkyQqT//79//eIAAAAAAApvvAaAAAvxZEHI//+/f391QM40eoAAB2r/WcZ6Kk4Nzf90kYAAAAAKb7uGgAALsSRByP/ojc3Ny4BONH7yMjP774eWvuIAQAArvFsAAAAACm97hoAAC7EkQci/4kAAAAAADjR//Dz/+xgBG38iQAAAJz3dgAAAAAovO4aAAAuxJAHIf+JAAAAAAA40fN0drHwSwJE/7dCKVDQ4lQAAAAAKLzuGgAALsSQByD/r1NTU1I2ONHoAABK45oKEtT4yJHm9JoRAAAAACi87hoAAC7EkAce//bs7OzsmzjR6AAAF6P8OAA14P///8obAAAAAAAovO4aAAAuxJAHHv///////6k20OgAAABx8bI="],
["digit","8",0.8333333333333334,"AAAAAAAAAAAAAAsgNUpZYmpzd3d3d3NrZFxNNyELAAAAAAAAAAAAAAAAAgUJDCVUg7HLz9TY293f4eLi4uLh397c2dTPy76plYBnSiwPAAAAABVAapW1yt/0+ezf076ihWlbW1tbZHeKnbHI3vT68ejevohSGwAABwcmZKLg/////+rAl21NNyELAAAAAAcWJTNSgK/d9vj7/ua1hFM7OwgIJ2Wj4P/////jqnE5GRILBAAAAAAAAAAAHluX0/P3+v3rwplwXFwAABtSiL7e6PH67suph21cSzoyMjIyMjM1NlCCtOb89vDqz55tPSQkAAAKHzNIaJO+6f/////89/Hr6enp6evx9/z/////8te8oYFcNxIAAAAADilEX3+kyO3///////7+/f39/f39/v7///////jq282tfEoZAAAGBiFXjsXk7PP75rWEUzo5ODc3Nzc3Nzc3N1CCtOb++/j15syxlomJSkphjrvo/fn18dKWWyACAQEAAAAAAAAAAAAUPGWNrcTc8/nu49jT019fc5vD6/369/TVmFseAAAAAAAAAAAAAAAAEjVYe5q31PH89vDq5+cyMkx/suX/////68KZcFZMQTcxLisoLDdBTGB+nLrQ3ev49N3Gr6OjAAAZS32vztjj7vX4+/703cewopyVj5ivx97s8PP39Org1ruPYjYgIAAAAAAAABlLfa/P3er4/////////////////PXu58ydbj8iGA8FAAA="],
["name","방태수 Z",3.875,"Tw4AAE8AdLQJAxESEgwATwB+pgAAAAAArB4AAAAAAAAMEhISEhISCP9PKjD/AJPnFCzy//+tAv8An9IAAAAAGv9LAAAAAAAArP///////3X/4Nrr/wCT71kz8rOkbwH/AJ/SAAAAAKP/LgAAAAAAAG+kpKSn6v1i/5aAnP8Ak//rTvEqAAAA/wCf0gAAADD1/8BcAAAAAAAAAAAADeLmH/8tABT/AJP/5UjxKgAAAP8An9IAAEbG/3f/5pQNAAAAAAAAAJr/SwD/q5mw/wCT7D4w8YAxHAD/yOvSAMjg/1kJOdb6zAAAAAAAADb5sgAA//v7/f8Ak+cULPH48YsA////0gD//4MDAAAOzoYAAAAAAACN+08AAAAABA0MBInWEyzx8O2IAP/S7tIAOgoAAAAAAAAAAAAAAAAS/9sAAAAPN2fIuGc+GAAs8SoAAAD/AJ/SCjc3Nzc3Nzc3NwAAAAAS+ekAAAAAiP/furrT/5wHLPEqAAAA/wCf0i3///////////8AAAAAaf55AAAAAP+9Uh8fQ8nvKizxQRs0Av8An9IWgICAvf+egICAAAAAAMj/HwAAAAD/0EMDACrI8jIs8cO3yQb/AJ/SAAAAAFD/FgAAAAAAAG7//6SkpKSJe//fycjW+rkJLPH/668D/wCf0gAAAAA5/wAAAAAAAACr////////1QYkjsfHpysMAAMREhALAEwAfaQAAAAAOf8AAAAAAAAADBISEhISEg8="],
["name","임진묵 T",3.875,"BSRMTA8AAMdSADtMTExMTAB9pAAVTExMTExMTDAAAAAMEhISEhISD23/3/bdFAD/fQC88v3/8vIAn9IARv/n1tbW1v/WAAAAq////////9P/xkSJ9JUA/30AYX3c/4F9AJ/SAEb/aygoKCjs1gAAAG6kpN76rKSI/0YAAL35AP99AAAAxf8GAACf0gBG/1seHh4e5NYAAAAAAACV7gwAAP9yAADa+AD/ewAAG+r/pgAAn9IARv/Xubm5uv/WAAAAAAAAhuwAAADd6bbF/2IA/3sAAI/88v94AJ/SABxlZWVlZWVlSQAAAAAAAIbsAAAAQfX9/6kEAP97ALj55xH4+FKf0gA4Ozs7Ozs7OzkRAAAAAACG7AAAAAQOIhIODg7DTwC70RMAAMQAn9IA+/v7+///+/v7kgAAAAAAhuwAAAA50NDQ0NDQ0FgAJA0CAAAAAJ/SAJmZmZn89pmZmToAAAAAAIbsAAAARv/Jubm5uf97ABCBEAAAAACSwQAZW1tb9elbW1sAAAAAAACG7AAAAEb/NB4eHh7/ewAu/yAAAAAAPVAARv//////////AAAAAAAAhuwAAABG/0ImJiYm/3sALv+OfX19fX1qBBlbW1tbW1vd/wAAAAAAAIbsAAAARv/f1dXV1f97AC7/9PLy8vLy0Q4AAAAAAAAAyv8AAAAAAACG7AAAABRJSUlJSUlJGwADSUlJSUlJST0BAAAAAAAAAHPHAAAAAAAAChEAAAA="],
["name","디임 P",2.9375,"DhISEhISEg0AhckcAAELPU9PQA0CAADJjwAAAAAABhISEhISEAYAAMr///////+vAKn/PQAbrP/h3//AKwAA/7YAAAAAAFb//////+R7KQLK/NGkpKSkcQCp/z0Ea/++SkW5/4sOAP+2AAAAAABW/+GqpKnV/8UlyfN2AAAAAAAAqf89DIT/SQAANe3SKwD/tgAAAAAAVv+SDQAHRMf/qMjvbgAAAAAAAKn/PQyE/1QCADfyxCUA/7YAAAAAAFb/egkAAABj6v/I724AAAAAAACp/z0CZf/ctbPV/3oHAP+2AAAAAABW/3oJAAAASt//yO9uAAAAAAAAqf89AAeR//39/50IAAD/tgAAAAAAVv96CQAAAIr9/8jvbgAAAAAAAKn/PQABCA4hRA4ODg4Ow4sAAAAAAFb/sCMSHpH/+UrI724AAAAAAACp/z0AC37Q0NDQ0NDQ0NCUAAAAAABW///////32oIJyO9uAAAAAAAAqf89ABam/8K6urq6utL/tgAAAAAAVv/Qp6SkjTYEAMj3jB8fHzhrQan/PQAWpv84Hx8fHx9A/7YAAAAAAFb/egkAAAAAAADI/+G6urrM8IOp/z0AFqb/QCgoKCgoUv+2AAAAAABW/3oJAAAAAAAAyP//////zJQlqf89ABam/9rW1tbW1uT/tgAAAAAAVv96CQAAAAAAAA4SEhISEg4JAYTHGQACK0xMTExMTExMTDYAAAAAAAYSCQEAAAAAAAA="],
["name","빵리나 P",3.9375,"QAU6JB8qFIYtABISEhISBgDHSAAODQAAAAAZtkAAAAAAEhISEg8BAPE15cR610PWVAD//////08A/1wAybkEAAAALvR3AAAAAP/////WQwj/u+XE0f5D1pElpKSkpP9PAP9cAMm5BAAAAC70dwAAAAD/2qSk4fRC+6rlxMXzQ9b/eQAAAAD/TwD/XADJuQQAAAAu9HcAAAAA/3sAAFX/uvEv5cR21kPW/nQAAAAA/00A/1wAybkEAAAALvR3AAAAAP9dAAAAuv/7eeXEpfRD1nYWLi4uLv9MAP9cAMm5BAAAAC704psAAAD/WwAAAJP///flxPr/Q9ZRAPHx8fH/TAD/XADJuQQAAAAu9P/FAAAA/1sAAAD3/wAAAgcOBgHGSwD/9u3t7UcA/1wAybkEAAAALvTgXQAAAP+eEhKv/nAGMkuD0H1DKgEA/4cAAAAAAP9cAMm4BAAAAC70dwAAAAD/////9L8dO/Hxubm/9tgVAP+HAAAAAAD/XADJuAQAAAAu9HcAAAAA/8SkpIMNAKT/ax4eJnP/QAD/sR4eJGsy/1wAydEkHyNwRfR3AAAAAP9bAAAAAACW/2IAAAaC/1EA//K5ub3xZP9cAMn3vLq99Fv0dwAAAAD/WwAAAAAAPvXpyMjK9OAdAP/////voRX/XADJ////+pw49HcAAAAA/1sAAAAAAAMRc8fHvVoPAQASEhISEQoAx0gADhISEhIJGLU/AAAAABIGAAAAAAA="],
["name","조은 T",3.066666666666667,"AwkJCQkJCQkJCQkIAQABBSeXx/v7wIUnBQAAAAABBgkJCQkJCQkJCU//////////////1RkAGqD/8uXk5OXy/4wPAAAAHK7///////////9B0dHR1fj/69HR0a8UAnP/6W4LAAALbun/NgAAABeP0dHT//je0dHRAAAAACPc/4AAAAAAAAS5/5kPAAAAABKd/1gBAAAAAAAABv/RPAAAAAAAAAR38P+KLQAAAAACYvnhe1JSUlKE7OQ0AAAAAAAAAAb/wCEAAAAAAA5P0v//+rpaIQAAABiSvvH////85rNoDgAAAAAAAAAG/8AhAAAAIWGK1/+diKH/8aNNCAAABDB2iImJhWYiAAAAAAAAAAAABv/AIQAAAIzp/+6YFQAYf8T/1hkkiYmJiYmJiYmJiYmJAwAAAAAAAAb/wCEAAACOzYlYGWJ2DAc5kpYRQ////////////////wYAAAAAAAAG/8AhAAAAIjgUAADC7CsAABgaAhVSUlJSUlJSUlJSUlICAAAAAAAABv/AIQAAAAAAAAAA0v82AAAAAAAAKJJNAAAAAAAAAAAAAAAAAAAAAAb/wCEAAAAzMzMzM9v/nDMzMzMGAVj0gAAAAAAAAAAAAAAAAAAAAAAG/8AhAAAA6urq6ur7//fq6urqTgJg/6A3Nzc3Nzc3NwoAAAAAAAAABv/AIQAAAP///////////////1YCYP/8+Pj4+Pj4+PhdAQAAAAAAAAb/wCEAAAA="],
["name","정소이 Z",3.875,"TExMTExKAMdBAAAAAANrJAAAAAAACCgqCgAAdYgAAAAAEhISEhISEvLy///y8wj/UwAAAAA4/HkAAAAABob//6gAAMrWAAAAAP////////99ff/hfZBy/1MAAAAAbP9kAAAAACrt1qT/OQDK1gAAAACkpKSk3f/DABr/1A8G//9TAAAAALX/dQAAAABO/0cA1cwAytYAAAAAAAAABLH0Pgug//+dAlv/UwAAAEr//+GXAAAAaf8AAIv5AMrWAAAAAAAAAB3qyw3L+LR8+cQI/1MAADre9Tvd+5sAAK3sAAB5+QDK1gAAAAAAAADR/ygA/9ELBoL5Af9TFLfy/4oAD//7wwDSzwAAefkAytYAAAAAAABu/2sAACgABQ0ODgTtTSrt8WwGEgcLzccA0NEAAHn5AMrWAAAAAAAE1uoVAAAGMXDK0M5hMQQRiDMAU/1dAAAmAJn+AAB5+QDK1gAAAAAAZf92AAAAMO3puqS55+8qAAAAAFP9XQAAAABi/wUAmPkAytYAAAAAJ/vPAAAAAGT/YR8AHl7/ZwceHh5w/noeHhoDRv9bHOe8AMrWAAAAAKT/WwAAAABx/3QDAA54/2squbm51//aubmwJRni4Lj/LQDK1gAAAADz/7qkpKSkNO7vycjN8O8uOf//////////9DYALf//hwAAytYAAAAA/////////wMRbcXHxmURAgQSEhISEhISEhEEAAASEgcAAHOGAAAAABISEhISEhI="],
["name","남수댕 P",3.9375,"MiwAAAAAAMkXAAAAAACsKwAAAAA+T09PADQ8F8kIAAAAEhISEhEEANbNAAAAAAD/NgcAAAAW/10AAAAAyf3z8gCpwjL/CgAAAP/////yYg7WzQAAAAAA/7lGAAAAhv9BAAAAAMnXgH0AqdN3/woAAAD/9qSk0Px21s0AAAAAAP//iQAAGOH/x2IAAADJowAAAKn4+f8KAAAA/9oAAD3l6tXdAAAKMhz/kTEANLX/dPTqnA4AyaMAAACp4sj/CgAAAP/NAAAAbv/U+sjIzNk+/ygAyNr/dggzzfzNAMnjm7G3qcZM/woAAAD/zQAAADn/1P///96zFP8dAP//pQYAAA7LjQDJ/vv96anCMv8KAAAA/80AAADB/wUSEhISEhJMCQA6FgAAAAAAAAAALTo6IAR8ji/tCQAAAP/oEhKB/8pJ/////////x0GNzc3Nzc3Nzc3AAAUN2dnZ2A6GgAAAAD//////NEzSf+wpKSktP8dHf///////////wAAlv/Rurra/aQDAAAA/+2kpJkiAEn/EQAAABf/HQ6AgICy/6eAgIAAGP+HPx8fTL/5CQAAAP/NAAAAAABJ/0EoKChI/x0AAAAAQv8rAAAAABH/qTMAADPE/woAAAD/zQAAAAAASf/e1tbW4P8dAAAAAC//FgAAAAAAnv/ZyMjZ+rECAAAA/80AAAAAABZMTExMTExMCQAAAAAv/xYAAAAAAAkmmsfHqh0LAAAAABIPAAAAAAA="],
["name","뚜비 T",2.875,"CkxMTEwqBUxMTEwuBAAPEQcAAA0SCwBpxzgBAAAAChISEhISEhISEkz/////zUH/////0xgFzetmAAC0+pcAhv9gAgAAAJP///////////9M/92kpIRA/+akpIgQBc3rZgAAtPqXAIb/YAIAAABepKSm9vzOpKSkTP+fAAAAO/+5AAAAAAXN62YAALT6lwCG/2ACAAAAAAAABdrxbwAAAEz/nwAAADr/uQAAAAAFzfiMJiba+pcAhv9gAgAAAAAAAAXN62YAAABM/+vIyKE9//DIyKYTBc3/69XV/PqXAIb/YAIAAAAAAAAFzetmAAAATP/////NPv/////TGAXN///////6lwCG/10BAAAAAAAABc3rZgAAAAAAAAAAAAAAAAAAAAAFzetmAAC0+pcAhv9dAQAAAAAAAAXN62YAAAA3Nzc3Nzc3Nzc3NzcSBc3rZgAAtPqXAIb/XQEAAAAAAAAFzetmAAAA////////////////VAXN62YAALT6lwCG/10BAAAAAAAABc3rZgAAAICAgICT7v+4gICAgCoFzfWEHh7S+pcAhv9dAQAAAAAAAAXN62YAAAAAAAAADtb/SgAAAAAABc3/3rm5+fqXAIb/XQEAAAAAAAAFzetmAAAAAAAAAADS/zQAAAAAAAXN///////6lwCG/10BAAAAAAAABc3rZgAAAAAAAAAA0v80AAAAAAAADxISEhISEgsAacc4AQAAAAAAAAAPEQcAAAA="],
["name","히요코 P",3.875,"AADJcAAAEMlBAAAJEk9PLxIEAAAIEhISEhISEgkAAAAAEBISEhIGACoq/9UqKST/UwAQmv/68//4WgAAdf////////9+AAAAAN7/////dg/a2v//2tQk/1MAd/+3lH+k6/MSAEqkpKSkpLH/fQAAAADe/6Skwf+I4uHh4eHbJP9TB83WGwAAAG3/dwAAAAAAAAAS/30AAAAA3f8AACmv/0ZGVUlGRCT/Uw7UrAAAAAAQ8MoAAAAAAAAAF/99AAAAANz/AAAAP/8Gqc3JXQAk/1MHzc4NAAAAI/qXAFrIyMjIyND/fQAAAADc/wAAAC3/Qvz//+gAJP9TALH87SoBevD/CgBz/////////30AAAAA3P8AAABc/6z4ADX/BCT/UwAA4f/////+aAAAAAAAAAAAIf99AAAAANz/EhJf//L+jQAA/Dwk/1MAAFP/yMjl8RcAAAAAADMdAAD/fQAAAADc/////9o3734AAPU8JP9TAABT/wAAhvEXAAAAAADshgAApFAAAAAA3P+kpKQ0AKPZE0v/HiT/UwAAaP8SAIbzJAAAHx8s8aUfHx8fAAAAANz/AAAAAABW/7LazgAk/1MlpND/saTU/LaOKLq6w/zqurq6ugAAAADc/wAAAAAAD6D//0AAJP9TOf//////////3T7///////////8AAAAA3P8AAAAAAAAKEhICAA/HQQQSEhISEhISEhAEEhISEhISEhISAAAAABASAAAAAAA="],
["name","햄희 Z",2.9375,"Dg95/0MOBxs4DFjGVQAAAADHsT8AAAAWx2sAAAAABhISEhISEhISEtDW8v/t0W564kKj/p4PMTc3//qfNzcDHf+JAAAAAFb///////////+kpK66qaR1euxYuf6eR+P/////////EB3/iQAAAAA3pKSkpKS/9v/XASqNnoYhCHn/v+/+niNygICAgICAgAgd/4kAAAAAAAAAAAAAV/L0UQ/C7tj3vAh4/////p4AACyYpKSkWgkAHf+JAAAAAAAAAAAAI8f/fgdD84cqrf0weOhqt/6eACmz+/vb/+ZAAR3/iQAAAAAAAAAAB8L/jg4AT/6WFcr/O3jiQqP+ngCD/JgSD13oyAsd/4kAAAAAAAAAAH79uCAAABDE7/Hutwhx1D6Z8JQAg/yYEg9d6MgLHf+JAAAAAAAAAD//728AAAACGj5YNCoqOEkvN1cdACmz+/vb/+Y/AR3/iQAAAAAAACbj/Z0AAAAAC5rY2NjY2NjY2NjXawAALJikpKRaCQAd/4kAAAAAACTF/6YAAAAAABHT+auAgICAgIDe/p4EFB4eHh4eHkVSHf+JAAAAAAqC9vILAAAAAAAR0/p2JiYmJiYm0/6eMKG5ubm5ubnVuh3/iQAAAAA/3f/2pKSkpKSkEdP/5dXV1dXV1fj+nkfj///////jvTMd/4kAAAAAVv///////////wMtSUlJSUlJSUlJSR0FEBISEhISEAwBFsdrAAAAAAYSEhISEhISEhI="],
["tier","KING",3.0833333333333335,"d3oXAAAAAChmaTERel0IAEdyMAAAAAAAFHx4CAAAAAAzanp6WgAAAOLiKgAAADyi2ZsPMuLOEgCd3KA3AAAABTbj4A4AAB6P09/i4tzBkQD//zAAACGL6sE8Bjr+6xUAs/nogx4AAAU8//wQABuN5f/UlpLM/NxN//8wABt21sdRAAU3/uoUALL4/9JcAAAFOf/8EAB64t2gXi4rWIqsPP//MBVp0dBcAAAENP7qFACy+P//szgABDj//BAaz/+ZKgAAAAAOQwD//zBX0elqAAAABDL+6hQAsvjk6P2tHgM2//wQTdz7WwAAAAAAAAAA//8/wf+dKwAAAAMw/uoUALL4f4rr7ZIJNP/8EGLh6VEAAAAAAggPBv//8Pr/214AAAACLP7oFACw+GwQf/7OUzL//BBi4bQ2AAAAABRlx03////Q6vijMQAAAir95xQAsPdpBTar9seJ//wQYOHgTQAAAAAchupr///EXmPG5X4RAAEo/ecUALD3aAQNWM313f/8ECLR+VkAAAAAHYvvcv//ahMOfOPQXgABJv3nFACw92cDABx99v///BAAtPeuOQEAACWk73H//zAAADWl9MA7ACX95xQAsPdnAwAALq7///wQAGbV/KVdWFV41e5k//8wAAAAUcn4sRgl/ecUALD3ZwMAAAAy2f/8EAAAgdDx//fz/vTIP///MAAAAABw/95vJf3nFACw92YCAAAACkz//BAAAABFv/////nKRQA="],
["score","10",1.5,"JCQkJCQkJCQkJA8AAAAAAAAAAAAAAAoWJSxMeXlaLCYdEAQAAAAAAP////////////9pAAAAAAAAAAAAIF6Pxv//////////3657OQAAAAD/////////////aQAAAAAAAAAAPI71/P///////////////dqZIQAAAAAAAHHc+v///2kAAAAAAAABAqr/////+Yc1AAAAFsL/////5mkkAAAAAABx3Pr///9pAAAAAAAAObTm////uTsSAAAAAAQfhv////77gAAAAAAAcdz6////aQAAAAAAAFD8/////6MAAAAAAAAAAGXq+v///4YHAAAAAHHc+v///2kAAAAAAABQ/P///+aMAAAAAAAAAAAve9////+uWQAAAABy3vr///9pAAAAAAAAUPz///7iiAAAAAAAAAAAKW/d////tGYAAAAAct36////aQAAAAAAAFD8////7pMAAAAAAAAAAEWq6////6JBAAAAAHLe+v///2kAAAAAAABQ/P////+jAAAAAAAAAABq9Pz///+FBQAAAABy3vr///9pAAAAAAAAMJfd////2I4rAAAAAAhCoP////rfbwAAAAAAc9/6////aQAAAAAAAAAAkef////6qW5JSWKR4v////bQQw8AAAAAAHXh+////2kAAAAAAAAAACVoye7///////////////ysRg8AAAAAAAB14vv///9pAAAAAAAAAAAACBhLm///////////xHA2EwAAAAA="],
["score","13",1.5294117647058822,"Yaz///////////TeUwAAAAAAABFQrP////////////////////+sYF6q///////////03lMAAAAAAAARUKz/////////////////////nkYsT3Z2doHZ////89xSAAAAAAAACCVQdnZ2dnZ2dnaQwun////qrlQNAAAAAAATuf////PbUgAAAAAAAAAAAAAAAAAAAANJk+H1///RjCgKAAAAAAAAE7n////z21IAAAAAAAAAAAAAAAAAABAvt/z//+u8UQQBAAAAAAAAABO5////89tSAAAAAAAAAAAAAAAABjmR///////FPRsLAgAAAAAAAAATuf////PbUgAAAAAAAAAAAAAAABCe6P/////////BiWkvAAAAAAAAE7n////z21IAAAAAAAAAAAAAAAAMc7vp6O78/v/////+qV0AAAAAABO5////89tSAAAAAAAAAAAAAAAAAhAcJycpLTFs8P////XtAAAAAAATuf////PbUgAAAAAAAAAAAQEAAAAAAAAAAAAARej9/////wAAAAAAE7n////03lMAAAAAAAADDTJUPyYMBAAAAAAAHGfv//////8AAAAAABO5////9N5TAAAAAAAAG37J/fHHkX52dnZ2drPi/P///9eyAAAAAAATuf////XgVAAAAAAAAC3S////////////////////78JnHQAAAAAAE7n////14VQAAAAAAAAFF0SE3/////////////fjbxkSCAA="],
["score","9",0.8235294117647058,"AAAGCxAWHDyK2P//////////////////////6rF3TjYeEQkCAAAAAAIGQ3+10e3////////9+/np1sLI0Njm9P////////ns4LFwMBgNAQCBhLDc////////6b6TfnZuVzsfJzI9UmaBsOD////////v17+GRgUA+vv8/v///////9N8JQUDAAAAAAAAAAAACC5UfrLl////////zo9RTf/////////89e7CcB0AAAAAAAAAAAAAAAIMFjmI1/////////jv5uXq6vL5////////2pFIJx0TDAYABAcMFiE2cavX5/f/////////////U1eU0P///////////+nHpY56ZnB+jLHV8vf8/////////////////wADJkltmMPj7vn///////////////////jVs6nM7v////////////8AAAAAAw8cJSksN0lcYmFhYGBgYGBfTTwrIRcvgtX/////////////AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAw8bP4zZ////////3bGFggAAAAABBw4PCQMAAAAAAAAAAAACBQgcME6R1P////////z3869bBgAAAhgvSGiHl4p9dnZ2dnZ2dnZ2e4CIs93////////////eq3dOKQMAAAVSnt3q9////////////////////////////fn1155mQCMGAAAAAAAEOnCixej////////////////////58+KjZTgsIBUMAwAAAAAAAAA="],
["score","17",1.5294117647058822,"/////////////6wGAAAAAAAAdeX6///////////////////////v4P////////////+sBgAAAAAAAHTj+f//////////////////////7t92dnZ2qO36////rAYAAAAAAAB04/n//fC6dnZ2dnZ2dsz//////7+FAAAAAF3d9f///6wGAAAAAAAAdOP5//rifQAAAAAAAACf//////+ADgAAAABd3fX///+sBgAAAAAAAHbl+v/75X8AAAAAAETL7f///9pwLAAAAAAAXd31////rAYAAAAAAAAAAAAAAAAAAAAAARJl+f////S3HgAAAAAAAF3d9f///6wGAAAAAAAAAAAAAAAAAAAAAAWA0/3///+hRwsAAAAAAABd3fX///+sBgAAAAAAAAAAAAAAAAAAABQ5vf////nqYwAAAAAAAAAAXd31////rAYAAAAAAAAAAAAAAAAAAABU4vX////PXiIAAAAAAAAAAF7f9v///6wGAAAAAAAAAAAAAAAAAAUshv/////7tRMAAAAAAAAAAABd3fX///+sBgAAAAAAAAAAAAAAAAATuP7/////iTAFAAAAAAAAAAAAXuD2////rAYAAAAAAAAAAAAAAAAlZNH////w0k4AAAAAAAAAAAAAAF/h9v///6wGAAAAAAAAAAAAAAAAY+v5////vDcTAAAAAAAAAAAAAABf4vb///+sBgAAAAAAAAAAAAAScMD////+7JkGAAAAAAAAAAA="],
["name","부전패",2.875,"Bk8xAAAAAAAAED0xBQJPT09PT09PPQBqyTsBBhISEhISEg5PKQCcyRP/si0qKioqKnHs1RkG8vL4///z8rwAhv9gAlb///////kt/4YAxv8T//jj2tra2trq/9QZA359pu7/h31hAIb/YAI6zfbC5v+gLf+GAMb/E//or56enp6ex//TGAAAAFzo9BIAHYDC/2ACCHPlU7n/AC3/hgDG/xP/sSIWFhYWFmnu0xgAAA2O//eZADn///9gAghz5VO5/wAt/4YAxv8T/+KlmZmZmZm/+tMYAANS6f//+bsaN6D/YAIIc+VTuf8ALf/lyPP/E//+/Pv7+/v7/f/TGAbs9P9rEu3+zTiG/2ACCHPlU7n/AC3//////wQ6Ojo6Ojo6Ojo6HwMG9e58AAAA1LgAhv9gAghz5VO5/wAt/+rS9f83Nzc3Nzc3Nzc3NzcSA1sZBwAAAAAAAIb/YAIIc+VTuf8ALf+GAMb/////////////////VgAXg0UAAAAAAAB76lEBCHPlU7n/AC3/hgDG/4CAgICU7v+4gICAgCsALf+GAAAAAAAAM2IbABCj8nHB/29F/4YAxv8AAAAAD9b/TAAAAAAAAC3/y4V9fX19fX19SQJA7//X7P/wX/+GAMb/AAAAAADS/zYAAAAAAAAt//z18vLy8vLy8roEVv////7WmTj/hgDG/wAAAAAA0v82AAAAAAAADUxMTExMTExMTEwqAQYSEhISDgkNTCgAmsc="],
["name","부전승",2.875,"BkwvAAAAAAAADzsuBAJMTExMTExMOwBpxzgBAAAAAAAG/9woAAAAABP/si0qKioqKnDr0xgG8vL4///z8rwAhv9gAgAAAAAPdv/fOg8AAAAT//ji2NjY2Njp/9MYA319pe7/h31hAIb/YAIAAAk+iPL1/+WIVRkBE//or56enp6ex//TGAAAAFvn9BIAHYDC/2ACEICN1v/IcX+a5/aigBP/sSIWFhYWFmnu0xgAAAyN//eZADn///9eAiD//8RsNAAAE0p044wT/+KlmZmZmZm/+tMYAANR6f//+bsaN6D/XQEHNzcjBgAAAAAACC0QE//+/Pv7+/v7/f/TGAbs9P9rEu3+zTiG/10BTu3t7e3t7e3t7e3t7QQ3Nzc3Nzc3Nzc3HwMG9e58AAAA1LgAhv9dAU7t7e3t7e3t7e3t7e03Nzc3Nzc3Nzc3NzcSA1oZBwAAAAAAAIb/XQEAAAkhMzc3NzcxGAMA////////////////VAAXgUQAAAAAAAB76k8BABl1vfT/////7aJkB4CAgICT7v+4gICAgCoALf+GAAAAAAAAM2IbAAqB/7uCgICAgI7a/y4AAAAADtb/SgAAAAAAAC3/y4V9fX19fX19SQISrf+hGQAAAAA8z/9KAAAAAADS/zQAAAAAAAAt//z18vLy8vLy8roEA1Ty8NDIyMjI2fjaGwAAAAAA0v80AAAAAAAADUlJSUlJSUlJSUkqAQAEETKlx8fHvnwnDwE="],
["tier","1 SET",3.3333333333333335,"WHd3d3cAAAAAAAAAAAA+fHx8OwAAAHx6enp3d3pbW3p6end3d3d3FMvi4uLiAAAAAAAAAAC51uPj49XIABLj4uLi4uLiy8vi4uLi4uLi4mCKqM7//wAAAAAAAACG+PGWaJTfzgAU//+oqKioqIqKqKjM//+mqKYzKzxh//8AAAAAAAAA5/+ALgosZ1oAEf//PDw8PDwrKzw8YP//Ozw7CAAAD///AAAAAAAAAP//OQAAAAAAAA///wAAAAAAAAAAAA7//wAAAAAAAA///wAAAAAAAADo/5Q3LBIAAAAP//8yMjIyMgAAAAAM//8AAAAAAAAN//8AAAAAAAAAi/X//9FfEggADf//6enp6ekBAAAACv//AAAAAAAADf//AAAAAAAAAAt////78+1qAAf///39/f39BwAAAAf//wAAAAAAAAv//wAAAAAAAAAAGTc3dtX/4QYH//83Nzc3NwIAAAAH//8AAAAAAAAK//8AAAAAAAAAAAAAAB1I3f9JBv//AAAAAAAAAAAABv//AAAAAAAACf//AAAAAAAAADgWAAAAAMr/XgX//wAAAAAAAAAAAAX//wAAAAAAAAb//wAAAAAAAACid1tTU1vd/zIE//9TU1NTU1MAAAAF//8AAAAAAAAF//8AAAAAAAAA0vT/7Oz/9MgAAv//7Ozs7OzsAAAABf//AAAAAAAABf//AAAAAAAAACzK/////8oAAAL//////////wAAAAX//wAAAAA="],
["name","렘레미 Z",3.875,"T09PCgJOEMlVAxESEgoAOwR+pgAPEhISEg4AyVUAAAAMEhISEhISCNbW/0wd/lT/fSzy//+TAOM5n9IA1f/////AAP9+AAAArP///////3UoKPhMY/1T/30cm6T0kwDiOZ/SANP2pKT6vgD/fQAAAG+kpKSn6v1igID2TN/9U/99AAAA35MA4jmf0gDT2gAA6L4A/30AAAAAAAAADeLmH//f2DJ4/VP/fQAAAN+TAOI5n9IA080AAN++AP99AAAAAAAAAJr/SwDyRyoIJf1T/30AABDlp5f5OZ/SANPNAADfvgD/fQAAAAAAADb5sgAA/u/t7Tz9U/99KeDu/a32/zmf0gDTzQAA374A/30AAAAAAACN+08AAO3t7dQb603xdSzx8O2hsv05n9IA080AAN++AP99AAAAAAAS/9sAAAAtNzc3Nzc3Zyss8SoAAADiOZ/SANPNAADfvgD/fQAAAAAS+ekAAAAA0/////////99LPEqAAAA4jmf0gDTzQAA374A/30AAAAAaf55AAAAANPmgICAgID/fSzxQRs0AuI5n9IA0+YfH+++AP99AAAAAMj/HwAAAADT7SgoJygo/30s8cO3yQbiOZ/SANP/urr/vgD/fQAAAG7//6SkpKSJ0//W1tXW1v99LPH/668D4jmf0gDT/////74A/30AAACr////////1S5MTExMTExMHAMREhALADkEfaQADxISEhIOAMdUAAAADBISEhISEg8="],
["name","초롱빡 P",4,"AAAAFO6yAAAAAAtITExMTExMRAAvCDgMLxcnZLMAAAACEhISEg4AABA3N0j4wzc3MQAuxMjIyMjI6uUA1SXkUdpWyYDlAAAAH//////PMgFN/////////+UAFVlbW1tbW8HlANWP9lHyqMmA6AcAAB//z6Sk4/AgJoCAjP/ZgIBzADv5zp2dnZ2djQDV8v9Q//XJgPVFAAAf/2IAAFj/hgAAABn/sgAAAAA7+cmSkpKSkoQA1WLsT+SFyYD/eAAAH/9NAAAA/s0AAADO/+7ICQAAO/n58vLy8vLaANUa4U/VTcmA6xoAAB//TQAAAP7VABPR/67Y/+0TAAQSEhjIuBISEADV1v1P/N/JgOUAAAAf/00AAAD/wE3/+9cGAKP07hvP+/v7+/v7+/tLxu3tSe3tu33iAAAAHv+AEhK1/Ug8yJcBKiYATbQAY5mZpqammpmZLgQNDQ0NDQ1ZlQAAAB7/////8rYFAAAABsSyAAAAAAA/W4GBgV9bAAAngYGBgYGBgXQAAAAe/7+kpHwAABEeHifZux4eHgki1uCagIid/nMAROHh4eHh4f/lAAAAHv9NAAAAAACVubm++eq5ubk4Sf6WEwAGFezlABVGRkZGRkbA5QAAAB7/TQAAAAAA1f//////////TRbt5MjIyMj5jQAAAAAAAAAAneUAAAAe/00AAAAAAA8SEhISEhISEgUAEVnHx8etLggAAAAAAAAAAHCzAAAAAhIFAAAAAAA="],
["tier","3 TIER",3.8333333333333335,"G3d2dnd3dwAAAA9gfHx8fHx8Ygd4SABAenp6enp6NABrd3d3WBQAAGri4uLi4uIOAAA5v+Pj4+Pj49Eg4Z4Ad+Li4uLi4mAAxuLi4tvNqgw8pqSl4v/yBgAAH4iprP/vvKiSHv21AIb/16mop6ZHAN/+xqav5PGMCzo5UM3/eAAAAAUuPUL/zFE8LxP9tQCG/348PDs7GQDf+1g7QW/k6AAAAEzbtAQAAAAAAAAG/7IKAAAN/bUAhv86AAAAAAAA3/kJAAAFyP8AABSg/zsAAAAAAAAABv+xCAAAC/21AIb/XjIyMiQHAN/5BQAAAMb/AABg//95FAAAAAAAAAb/sAcAAAn9swCG/+3p6emoIgDf+QQAAAvJ/wAAYP//9e0AAAAAAAAG/7AHAAAJ/bMAhv/+/f39wC4A3/kEAAOI9v8AABQ3N9z/eAAAAAAABv+wBgAACf2zAIb/Xjc3NyoKAN/+ycjJ6P5GAAAAAACG/bgAAAAAAAb/rwUAAAf9swCG/zEAAAAAAADf//Dw9/+CBxceAAAAl/2xAAAAAAAG/68EAAAG/bMAhv8xAAAAAAAA3/x0dJrplQl5glhTWOL/YgAAAAAABv+uBAAABv2zAIb/c1NTU1IjAN/5AAArwfM2zfb47Pn1yQAAAAAAAAb/rgMAAAb9swCG/+/s7OzrZADf+QAAAH3zlRTW////0gUAAAAAAAAG/64DAAAG/bMAhv///////24B3/kAAAABxv8="],
["digit","3",0.75,"FBQaMEddc3d3d3d3dnZ1dXV2dnd3d3d3d3d3d3d3d3d3c1g9IgcAAGBgaIWjwN3i4uLi4uLi4uHi4uLi4uLi4uLi4uLi4uLi4tqre0wdEBAzMztUboiipqWlpaSkpKSkpaWmprDE2Oz///////369/TptH9LFgcHCAgLFiItOTo6Ojk5OTk5OUJMVV91mLve///////sza6PcVY8IgcAAAAAAAAAAAAAAAAAAAAAAAAfP2CAnbbP6P7p1cCsjWlEHwAAAAAAAAAAAAAAAAAAAAAAAAURHSo2YY676P/////8x5FbJg8LBwMAAAAAAAAAAAAAAAAAAAAAAAAWUInC/P///////////di0j2tSQjEgEg0JBQEAAAAAAAAAAAAAAAAAFlCJwvz////////////8+fb08vDv7uSveUQPAAAAAAAAAAAAAAAAAAURHSo2Nzc3Nzc3Nzc5ZpPA7f/////74MWrkImJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAidLcJSvxNnu/fPp39XT0xYWFxsfIyYgFw4FAAAAAAAAAAAAAAAAAAIrVX6nwdHh8f3x5drOysp3d3l+g4eMhHltYlpYVlVTU1NTU1NVV1ldgqfM8f/////62bmZeXBwycnM1t/p8vb4+/39+fXx7Ozs7Ozu8/f7//z69/Tt5NrQwZRnOg0AAAUFET5qlsPU4Oz4//////////////////7y5tnNrIBTJgAAAAAAAAA="],
["score","0",0.8333333333333334,"AAAAAAAAAAAAAg4ZICIkLjpHW25uW0c6LiQkJB0QBAEAAAAAAAAAAAAAAAAFEBs2VHWk0u72/v///////////////fzhrnxYOBsQBQAAAAAAAAAAJnG92u7/////////////////////////////7tq+fj0XDQIAAA5fr9/u/f///////fj0p0wAAAAAAAAuZpvD6///////////z3AQABkoftT///////3y5rZiDgAAAAAAAAAAAAANWqjY6vz//////9yXU0d8hbbn///////1uX1OKgYAAAAAAAAAAAAAAhAeTqDx///////z28K+zM/i9f//////8JM2BwQBAAAAAAAAAAAAAAAAADCP7////////vz6+dXY5/f//////++PMAAAAAAAAAAAAAAAAAAAAAAwj+////////////+ssdDv///////xoE4eEAIAAAAAAAAAAAAAAAAAMI/v///////89u/uTlmb3v//////98iaajkIAAAAAAAAAAAAAAQcNGOr8///////7MWemAAQcM///////////89wEAAAAAAAAAAAAAAQcM///////////9F1GQoABzFbisD2///////9+vfFiVdRTElJSX/A9/r9///////63cCQTgsAAAAAABQ9ZpvR/////////////////////////////921ilMcAAAAAAAAAAAAAAALGS1fkbra+v/////////////75tGoay8cEgkFAgAAAAA="],
["name","단양 Z",2.875,"T09PT09PTwQ3yWYIAAAVNk9PIAoAAEvJSAUAAAACDBISEhISEhISDv/88/Ly8vIwRv+QEQA17Pbe7P6mDABg/75zAwAAG67//////////8P/4n9+fX19D0b/qy4W7fOZP2rW/XkAYP/47AYAABFvpKSkpKfU//92/8YAAAAAAABG/+6xSv/YFQAAZPbrAGD/n2UCAAAAAAAAAAApu/+mC//GAAAAAAAARv///1b/5UcAAJD66wBg/8KkBAAAAAAAAAAPifrAKgH/xgAAAAAAEEb/qEQSufzgsrfz/0MAYP///wYAAAAAAAABOe30ZAUA//vt7e3t7dFG/5ARAA+h//39/1kCAGD/hhwAAAAAAAAABvL/jgYAAO3t7e3t7e24Rv+QEQAAAAEkJBESDgxItTsAAAAAAAAACv79owAAAAAqIQMAAAAAAEb/kBEAAA5GmdD0/9C+ZikJAAAAAAAACqL/yyEAAAAA2LAXAAAAAABA6n8NAAOE/+SxpKSmyf/VPwEAAAAAAF/v8VYAAAAAAP/UJwAAAAAAG2IwAwAG/+BqEgAAAjWv/3AHAAAAAEnc/4wAAAAAAAD/76N9fX19fX19fSIABv/piTgJABJVxv9sBgAAABGk//+6pKSkpKSk///68vLy8vLy8vJDAAJp//Lby8jO5f++LgEAAAAarf///////////0xMTExMTExMTExMFQAABRlIpcfHxZQ2DAIAAAAAAgwSEhISEhISEhI="],
["name","설둥이 P",3.9375,"AAAkSwAAAMctACVMTExMTExMGwAAByYuDwAAonoAAAAAEhISEg8BAAAApvwALDf/VADF/9bW1tbW1k0AAH///9gOAM+cAAAAAP/////WQwgAAPX7AM3//1QAxfEoKCgoKCgOABv/sbz8SQDPnAAAAAD/2qSk4fRCAG7//UdmgP9UAMXtgICAgICALgCK7hgi/2sAz5wAAAAA/3sAAFX/umzyyf7XaQD/UgDF/////////1wAycYGANy4AM+cAAAAAP9dAAAAuv/s/y83y8sA/1EAKjc3Nzc3NzcUAMmnAQDI1wDPnAAAAAD/WwAAAJP/1B4BAA49AP9RVO3t7e3t7e3t7QDJowAAVdcAz5wAAAAA/1sAAAD3/xZJSUlJSUlJDFTt7e3w/+7t7e0AyaMAAHTXAM+cAAAAAP+eEhKv/nA91dXV1dXV/1EAABEyWv9ILQQAAMmuAgDO0wDPnAAAAAD/////9L8dH2xsbGxsbP9RAAqO8P///+JmHQC40QgA7qkAz5wAAAAA/8SkpIMNAEHh4eHh4eH/UQCO/4CAgICn/lcAVv9cOv9qAM+cAAAAAP9bAAAAAABJ/3BbW1tbWx0A/v8fAAAAav9cAAbz4M30LADPnAAAAAD/WwAAAAAASf/PyMjIyMifAD7/08jIyOL3LwAAWPn/XQQAz5wAAAAA/1sAAAAAABVJSUlJSUlJKAABHn3Hx8d6EgIAAAMSEgQAAKJ6AAAAABIGAAAAAAA="],
["tier","5 TIER",3.8333333333333335,"ASl3d3d3dwAAAA9gfHx8fHx8Ygd6YAAwcHp6enp6NABrd3d3WBQAAAmQ4uLi4uIOAAA5v+Pj4+Pj49EP47AAa9vi4uLi4msFxuLi4tvNqgwP1+y4pqaoBgAAH4iprP/vvKiSC//GAHv45qmop6ZLAt/+xqav5PGMEu/DTDs7OwAAAAUuPUL/zFE8LwP/xgB7+LM+PDs7GQDf+1g7QW/k6BL1pQcAAAAAAAAAAAAG/7IKAAAA/8YAeviMAwAAAAAA3/kJAAAFyP8T/7g7Ny0LAAAAAAAABv+xCAAAAP/GAHn3pDQyMikNAN/5BQAAAMb/E/39/f7WQQMAAAAAAAb/sAcAAAD/xgB59//p6enFPwDf+QQAAAvJ/xHp6en4/PAlAAAAAAAG/7AHAAAA/8YAeff//f398WAA3/kEAAOI9v8EMjIyNbr+pwAAAAAABv+wBgAAAP/GAHn3ojk3NzQVAN/+ycjJ6P5GAAAAAABl/NgAAAAAAAb/rwUAAAD/xgB594gDAAAAAADf//Dw9/+CBwcqAAAAZ/zVAAAAAAAG/68EAAAA/8YAefeHAwAAAAAA3/x0dJrplQlTkVhTWLb+jwAAAAAABv+uBAAAAP/GAHn3slRTU1IyB9/5AAArwfM2pfH47Pn/0hwAAAAAAAb/rgQAAAD/xgB59//t7Ozrkxff+QAAAH3zlQ2+/////y4AAAAAAAAG/64EAAAA/8YAeff//////6se3/kAAAABxv8="],
["digit","5",0.75,"AAABBQkNESU8Uml3d3d3d3d3d3d3d3d3d3d3d3d3d3d3c1g9IgcAAAAACCM+WXSMpLzT4uLi4uLi4uLi4uLi4uLi4uLi4uLi4tqre0wdEBAAAA06aJbE1eHs+Pvv5NjNxLyzq6ampqampqampqanp6eifVk1EQcHAAAPQ3it4e7z9/zxzamFYVhPRz87Ozs7Ozs7Ozs7Ozs7OSweEQQAAAAAD0V8suj09/r96rR+RxELCAUCAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBJg7z1/////+7EmW5DPzw6ODc3Nzc3NDEvLCcfGBAJBwUDAQAAAAAQSYK79P39/f39/f39/f39/f39/v7//vPo3dK6mXlYOy4hFAcDAwAAD0N3rODp6enp6enp6enp6enp6/D1+v/+/fz8+vf18um8kGM3KysAAAMOGSUwMjIyMjIyMjIyMjIyMjIzNDY5XICkx9vk7vf97uDSw7+/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAh05VHCNqsjm//37+ff29gQEBxIeKTUsIBQHAAAAAAAAAAAAAAAAAAIeOlZyjqzJ5//8+fb08/NNTVJleIuelIR0ZVpYVlVTU1NTU1NVV1lcdY6nv9Dd6fX859K+qaOjn5+ktcfY6vD0+P39+fXx7Ozs7Ozu8/f7///////57uTay6N7UysgIAAACzFYfqW7zuHz////////////////////////4rGBUSceFQwDAAA="],
["score","3",0.7647058823529411,"UVGHwPj////////////////////////////////////////5wotWVlBQh8D4////////////////////////////////////////+Ll6PT0kJD5Zc3Z2dnZ2dnZ2dnZ2dnZ2doKassjd8v////////nauploNwcHAAAAAAAAAAAAAAAAAAAAAAATNFV5osrm7/n////32r6dbT0SDAYAAAAAAAAAAAAAAAAAAAAABxEbSJDX+/3+////9dq+nGYwBQMBAAAAAAAAAAAAAAAAAAAAAA8kOmmn5f///////////+ejXysgFQwIBAAAAAAAAAAAAAAAAAAAAAAwcrPV5vj////////////////10ayMe2taOx0AAAAAAAAAAAAAAAAAIk99n7nU39/f4unw9vn9//////////z68r6JV1cAAAAAAAAAAAAAAAQKEBYcIiQkJCUnKSssLUWJzf////////748evrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAbaLXv9fr//////////wwMHzNHQzw1KBsOCAQBAAAAAAAAAAAABhQhQofN//////////////+QkLPX+/fv5s2wlIeAeXZ2dnZ2dnZ2doOhvtfl9P////////zix66u///////////////////////////////////////////64smtfEoaGhsbMklhjLvp9fn+////////////////////+uzexIhMGxcTDwoFAAA="],
["score","5",0.7647058823529411,"AAADBgpQoPD////////////////////////////////////2pVUICAAAHTtZi8D1////////////////////////////////////9qRTBQUAACFEZpXF9v///////+K2iXZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnJMJwICAAA9fb3V6Pv////////JdiMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAARY3V5/L9////9ureq2UeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFCj9f////////////ju49/f39bEsqCOfGlTPS4uLiscDQAAAAAAAABQo/X////////////////////////////////////1w5FgQB8AAAAAMWOWm5qZmJeXlpaVlZWVmZ+ms8fc6/L6////////////+tOshoYAAAUKEBAQDw8PDw8PDw4ODhARExcdIygqLEWJzf/////////9+/n5AAAAAQEBAAAAAAAAAAAAAAAAAAAAAAAAAAAcbr/7/f7//////////xAQJTtRTEI5LB8SCwYCAAAAAAAAAAAABxkrTY7P//////////////+Zmbna+/r07ta5nI2EenZ2dnZ2dnZ2doas0uzz+v////////zewKSk///////////////////////////////////////////75c+1f0gTExsbN1RwnMn2/////////////////////////PLoz49PGxcUEAsFAAA="],
["name","김설 Z",3.066666666666667,"SEhISEhISAAIZMc3AAAAACJIEgAAAAt3xyMAAAAABQkJCQkJCQkJCfn5+fn7/v8AEZD/RgAAAAB5/2kFAhtIy/8tAAAAAJP///////////+ioqKhsfP/ABGQ/0YAAAALjP9TAhP/////LQAAAAB40dHR0dHn///ZAAAAACbc/wARkP9GAAAGW+j/jzUOv8zw/y0AAAAAAAAAAAAIhv/nIwAAAy+5/MMAEZD/RgAVYcf73PTZTQ8puv8tAAAAAAAAAAABNsf5fQdOZGq9/9cqABGQ/0YAjf73u1mF9/RZF6P/LQAAAAAAAAAAFKH/tR8A4f//6aFSAgARkP9GAP7JhTcAAH6vURej/y0AAAAAAAAAA4P/xzMAAJaAdmAZAAAAC3bfPQB2UCghISEhSiEsbZgbAAAAAAAAAFv03VAAAABXfXZ2dnZ2dnmcwzYAA4izs7Ozs7Ozs7OzHwAAAAAAACHc9Y4NAAAAqezs7Ozs7Ozs7OxBAAJWfHx8fHx8fJ7s/y0AAAAAAACp/9sjAAAAAMf/yG5ubm5uiuX/RgACXKKioqKioqK/+P8tAAAAAACL9/o0AAAAAADH9IULCwsLCyCe/0YABL309PT09PT0+P//LQAAAABc5f+WAAAAAAAAx/2wNzc3Nzda1P9GAAXN94UbGxsbGxsbGwUAAAAAj/3/8eTk5OTk5Mf//Pj4+Pj4+f7/RgAFzf/69vb29vb29vYrAAAAAJP///////////8="],
["name","진니 Z",2.875,"TExMTExMTEIHZMc3AAASDgIAAAAAAAp1xyMAAAAAChISEhISEhISEvLy9///9PLUEZD/RgAG/8AhAAAAAAAXo/8tAAAAAJP///////////99fa7/4Yx9bhGQ/0YABv/AIQAAAAAAF6P/LQAAAABepKSkpKTP//+yAABg/7YaAAARkP9GAAb/wCEAAAAAABej/y0AAAAAAAAAAAAQkv/PGQAhuv/pjgMAEY//RgAG/8AhAAAAAAAXo/8tAAAAAAAAAAADSuHzWgQNwvvz+PTJABCO/0YABv/AIQAAAAAAF6P/LQAAAAAAAAAAJN3/fgsA7v3TSiDZ/88Qjv9GAAb/wCEAAAAAABej/y0AAAAAAAAABdr/jwcAAO7EIgAAAM24EI7/RgAG/8AgAAAAAAAXo/8tAAAAAAAABKz+uR0AAAAWCwMAAAAAABCO/0YABv+/HwAAAAAAF6P/LQAAAAAAAFr/6VYAAAAAWHc1AAAAAAANfupAAAb/vx8AAAAAABej/y0AAAAAAELr/YcAAAAAAMfxegAAAAAAAzBiGwAG/9VRHh8fVWkro/8tAAAAADjU/7wAAAAAAADH+sF9fX19fX19fSIABv/40rq6uuHTPKL/LQAAAACG+f/RpKSkpKSkx//68vLy8vLy8vJDAAb///////7KaB6i/y0AAAAAk////////////yZJSUlJSUlJSUlJFAAAEhISEhISDQUKdccjAAAAAAoSEhISEhISEhI="],
["tier","6 TIER",3.9166666666666665,"AAAANnB3TgAAAAB6fHx8fHx8XTJ7HQBeenp6enpmAC9ud3dwNgAAAAAYi9Tg4tmKAAAN4+Pj4+Pj461d4zYAzuLi4uLiwQxo2+Li4NTINQAHbePgjmiyVgAABqipyP/prqiAaf89AOz2xqiopo0FePjjpqbJ/7wOEMzZdygKQxIAAAA8PYD6vkc8LWn/PQDs5HM8PDsxAHj4rTs7Vcf/PTH/pxUAAAAAAAAAAABV9Z4NAABp/z0A69c+AAAAAAB3+IQAAACL/W5u/pcrNzclAAAAAAAAVfWcDQAAaf89AOrfZDIyMhoAdveDAAAAgvl6oPm5y/3/tA0AAAAAAFX1mw0AAGn/PQDq//Xp6el9AHb3gwAABIf5XeP/+u3p/vmjAAAAAABV9ZsNAABp/z0A6v/+/f39vAB294MAATfJ/xyq/8JLMjb/wyAAAAAAVPSbDQAAaf89AOreZjc3NykAdvfkyMnV9JgKc/+cCwAA8s8zAAAAAFT0mQ0AAGn/PQDq1jwAAAAAAHb3//Dz/8o/Ajr/kAAAAPXNMAAAAABU9JgMAABp/z0A6tU7AAAAAAB29790er3WMAAS2bhJLFn/vxoAAAAAVPSYDAAAaf89AOrkfVNTU0kSdvd+AAZn8ngGB3jp15f77YoAAAAAAFT0mAwAAGn/PQDq//bs7OzRN3X3fgAANMrgIQAUmv///6wAAAAAAABU9JgMAABp/z0A6v//////50h1934AAACP/1s="],
["digit","6",0.8333333333333334,"AAAAAAAAAAAAAAAAAAALITdNXGRrc3d3d3d0bWZfUDkiCwAAAAAAAAAAAAAAAAsiOVBphaC7y8/U2dze3+Hi4uLi4eDe3dnV0MuvfUsZAAAAAAkcL0JcfJ291ODt+fns39PCr5uIe3VvanGGm7Cyo5SEbU4vEAAAAAAXRnSjw9Tl9vTfybSfi3ZiUEEyIxkUEAsRITJCRDgsIBcQCgMAAB4eOnKq4//////ms4FPLyEUBwAAAAAAAAAAAAAAAAAAAAAAAAAAAABgYHScw+v+/fz63qVtNRwkKzM3Nzc3Nzc3NzUyMC0mGxAFAAAAAAAAl5ekvtjy/Pfx69vApYqMrc3t/f39/f3+/v/57eDUtodZKhALBwIAAOHh5ez0+//+/v38+vj28/Dt6unp6enr8ff8//79/Pn28u/PlFkeAACioq3F3PP/////7suohWxbSjoyMjIyMjM1NlCCtOb/////57eHVz8/ZWV4n8Xs/////+OqcTgYEQoDAAAAAAAAAAAeWpbS8fX5/ezFnndkZCcnQniu5P/////foGAhAQEAAAAAAAAAAAAAHluY1fT3+v3rw5tzX18AABlMf7HR3uv468KZcVhRSUE6NS8qLTpIVXCZwuv/////5bJ/TDIyAAALIDZLZoenyN3n8fr35tbFt6ufkpu31PH++/j17uPYzq99SxkAAAAAAAAAAAkcL0Jijrvo////////////////+Ordz699SxkAAAAAAAA="],
["score","1",0.4117647058823529,"//////////////////////////////////////////727eTb083Nzf/////////////////////////////////////////+9e3k29LMzMx2dnZ2dnZ2dnZ2dnZ2dnyTq8Pb8////////////////vXs49nQysrKAAAAAAAAAAAAAAAAAAAKNmOPvOn///////////////717OPZ0MrKygAAAAAAAAAAAAAAAAAACjZjj7zp///////////////+9ezj2dDKysoAAAAAAAAAAAAAAAAAAAo2Y4+86f///////////////vXs49nQysrKAAAAAAAAAAAAAAAAAAAKNmOPvOn///////////////717OPZ0MrKygAAAAAAAAAAAAAAAAAACjZjj7zp///////////////+9ezj2dDKysoAAAAAAAAAAAAAAAAAAAo2Y4+86f///////////////vXs49nQysrKAAAAAAAAAAAAAAAAAAAKNmOPvOn///////////////717OPZ0MrKygAAAAAAAAAAAAAAAAAACjZjj7zp///////////////+9ezj2tHLy8sAAAAAAAAAAAAAAAAAAAo2Y4+86f///////////////vbt5NvTzc3NAAAAAAAAAAAAAAAAAAAKNmOPvOn///////////////727eTb083NzQAAAAAAAAAAAAAAAAAACjZjj7zp///////////////+9u7l3dTPz88="],
["name","제티 P",2.9375,"DhISEhISC08qAajHAAUQEhISEhISBADJmA8AAAAABhISEhISEQoBAMr//////yP/oRXW/ABH5P///////z0A/8gjAAAAAFb///////ahPwSCsOb5taQj/6EV1vwAR+P4raSkpKQnAP/IIQAAAABW//ivpKbF9vFVABmm5C0AI/+hFdb8AEfj3xgAAAAAAAD/yCEAAAAAVv/gHQADLqr35QAnw9opACP/oRXW/ABH49QWAAAAAAAA/8ghAAAAAFb/1hsAAAAx0/8AM93LJMHQ/6EV1vwAR+P1RjExMR8EAP/IIQAAAABW/9YbAAAAD8P/AEL82Sn1//+hFdb8AEfj//Px8fHPKwD/yCEAAAAAVv/WGwAAAGfs/wBD//9EOFX/oRXW/ABH4/zu7e3tzCsA/8ghAAAAAFb/7C8SF2Xn/bsCWP///g4j/6EV1vwAR+PUFgAAAAAAAP/IIQAAAABW///////95bsQD8Xs2vhvI/+hFdb8AEfj1BYAAAAAAAD/yCEAAAAAVv/wrqSknVYKAIv/rEva/z7/oRXW/ABH4+k1Hx8tVXgI/8ghAAAAAFb/1hsAAAAAAAD/2DwAivyR/6EV1vwAR+P/wrq6xOD6EP/IIQAAAABW/9YbAAAAAAAAwioDABZHQf+hFdb8AEfj/////+zBYwX/yCEAAAAAVv/WGwAAAAAAAA0AAAAAAgpMKQGnxQAFEBISEhIQDQQAx5YPAAAAAAYSDwIAAAAAAAA="],
["name","세월 P",2.9375,"AAEKEgQACkwpAafFAAAKO7nHskgIAADHrDgAAAAABhISEhISEQoBAAAQkv82ACP/oRXW/AAPnP/OyNHzlBs0/+5pAAAAAFb///////agPwQAEJL/NgAj/6EV1vwAR+P+HQAnyf5s8//uaQAAAABW//ivpKbE9vFUABCS/zYAI/+gFNb8ACO2/46Ak+S7OXn/7mkAAAAAVv/gHQACLan35AAWn+cuO4//nxTW/AAAMYfR2Ml/KgIA/+5pAAAAAFb/1hsAAAAv0v8ALtHaKaf0/58U1vwAES49VlhTUYS9Df/uaQAAAABW/9YbAAAADcL/ADvt/DVjz/+fFNb8Cnrx8fHx8fP5/hD/7mkAAAAAVv/WGwAAAGfs/wBD//9wAyP/nxTW/AAABw7M/bEODg4Ow6c0AAAAAFb/7C8SF2Xn/bsCV////xYj/58U1vwAAHDQ+v/00NDQ0NC2PwAAAABW///////95bsQD8TgyPaGI/+fFNb8AABYpKSkpKSkpKT27mkAAAAAVv/wrqSknVUKAIv/nDPX/z3/nxTW/AAARYCAgICAgICA8u5pAAAAAFb/1hsAAAAAAAD/2DwAivzC/58U1vwAAIn/j1tbW1tbW1tVJQAAAABW/9YbAAAAAAAAwioDABZiUv+fFNb8AACJ/9rIyMjIyMjIu1IAAAAAVv/WGwAAAAAAAA0AAAAABApJJwGnxQAAJ0lJSUlJSUlJST4TAAAAAAYSDwIAAAAAAAA="],
["tier","7 TIER",3.9166666666666665,"W3Z1dXd3d1IAAAB3enx8fHx8XyZtHQAnenp6enpqES9wd3dwNgAAAM3i4eHi4uKgCAAN4uPj4+Pj461U2UQBdOLi4uLizkJo2+Li4NTINQDs98Wkpt3/sgQABqaoyP/prqiAYfZNAYf/16ioqJQkePjjpqbJ/7wO6uZzOTrI+pQAAAA7PID6vkc8LWH2SgGF/J88PDwyBnj4rTs7Vcf/PbOrKwAE1+xRAAAAAABV9Z4NAABg9kcBhPl+AAAAAAB3+IUAAACL/W5BRAMAJffZBwAAAAAAVfWdDQAAX/VGAYL6lzIyMikAdveFAAAAgvl6AAAAAI78vgAAAAAAAFX1nQ0AAF/1RgGC//Xp6enDAHb3gwAABIf5WgAAAADE/04AAAAAAABU9JsNAABf9UQBf//+/f391AB294EAATfJ/xwAAABF4f8PAAAAAAAAVPSbDQAAX/VCAH/6mDc3Ny4AdvfkyMnV9JgKAAAAhPalAAAAAAAAAFT0mQ0AAF/1QQB/+HwAAAAAAHb3//Dz/8o/AgAAEav/PgAAAAAAAABU9JgMAABf9UAAfvh8AAAAAAB298B0er3WMAAAAD7T5wgAAAAAAAAAVPSYDAAAX/VAAH37p1NTU00hdveAAAZn8ngGAAR5/6AFAAAAAAAAAFT0mAwAAF/1QAB9//bs7OzgaXb3fgAANMrgIgAUm/82AAAAAAAAAABU9JgMAABf9T4Aff//////+5d1934AAACP/10="],
["digit","7",0.75,"WFhaYWhvdnd2dnV1dXV1dXV1dXV1dnZ3d3d3d3d3d3d3d3d3d3d3d8vLzNHX3OHi4uLh4eHh4eHh4eHh4eLi4uLi4uLi4uLi4uLi4uLi4uLq6uvw9fn++fLr49rNv7KlpKSkpKWlpaantMDN2uPr8vn/////////6Ojq7/T5/u3Ywq2Xf2hROjk5OTk5Ojo6PF1+n8DU3+r2/vXs49rX17Gxs7m/xcy0l3peRTQjEgEAAAAAAQIDBAc4apvM4+vy+frbvJ1+dnY/P0FHTVNZSjckEQUEAwEAAAAAAAUQGyUyYY++7f79/Pvxu4VPGQoKAAAAAAAAAAAAAAAAAAAAAAAAAAAUPWWOtcbX5/j68uvj1KJxPw4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAHFSMxPn7/P3+6MOfeldDLxoGAAAAAAAAAAAAAAAAAAAAAAAAGDFKZICgweH//////96pcz4RDQkFAQAAAAAAAAAAAAAAAAAAAAAAAC5ejr/b5O32/unUvqmLZ0IeAAAAAAAAAAAAAAAAAAAAAAAAAwwVHidVhbbn//////zPonVILyMWCgAAAAAAAAAAAAAAAAAAAAAAAAwsTGyLpb/Z8vz17uferHlGFAAAAAAAAAAAAAAAAAAAAAAAAAMHCw4mW5HG/P/////x1rughWZIKgwAAAAAAAAAAAAAAAAAAAAAAAAPIDJDXYWt1f3/////4qlwNgAAAAAAAAAAAAAAAAAAAAA="],
["score","18",1.5294117647058822,"0uf//////////8RQHAAAAAAAAAAADSt6wv////////////+nVCALAM/m///////////EThwAAAAAAAANP6H//////+zMxs7k9f////jkeRxga3Z2doHZ////w0saAAAAAAAAK8v7////9ZxbLSUwT4C4+P///9KoAAAAAAATuf///8NLGgAAAAAAAC3S////7cU7AAAAAAALU+3////9+wAAAAAAE7n////DSxoAAAAAAAAt0v////7qRgAAAAAAAEbs////9/EAAAAAABO5////w0saAAAAAAAAHYnO/P7//N6ULi44Tr3////67YMlAAAAAAATuf///8JJGgAAAAAAAAAAc/T8////////////////6KVIAAAAAAAAE7n////CSRoAAAAAAAAbgMr//////9OKjp245f////jirH4AAAAAABO5////wkgZAAAAAAA6iOb////UkkshCwwRGSZn7/////r2AAAAAAATuf///8NLGgAAAAAAfPD8////kwAAAAAAAAAAFESy/////wAAAAAAE7n////DSxoAAAAAAG/c9////6QnCwAAAAAAACeEz/////8AAAAAABO5////xE4cAAAAAAAnad/////ryY9tXElKXm6c9f////z5AAAAAAATuf///8RQHAAAAAAAABNasv//////+O3g4O75/////fieTgAAAAAAE7n////GVR4AAAAAAAABBA8rfMT/////////////p1QjDAA="],
["score","4",0.9411764705882353,"AAAAAAAAAAAAAAAAAAAAAAMOGWC7///////88eafRAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEitRnuz//////+7Ys2QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUYLGas5PD8///99eyvYSITBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVa8Hi8///////65pKJhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEqs9/r+//////+4WhEJAgAAAAAAAAAAAAAAAAAAAAAAAAAABQsjbbbZ7//////+7q9vQx0BBgsWIy4uLi4uKRcFAAAAAAAAAAAAAC9tpc31///////gt4lMDwAAByI8e8f//////+WAGgAAAAAAAAAPTYu54f//////9cuhaS0AAAAAAAciPHvH///////lgBoAAAAAAABqebTw//////////ngyL24s7Ozs7K2x9nn9f//////+uXRxLmxsbGx4uXw/P///////////////////////////////////////////////7u+ytXY2NfX1tbW1dXV1dTU1NTT09Xj8Pf8///////88ebe2NPT1NQnKC40NTQ0MjEwMDAvLi4tLCwsKykzXIWx3v//////7aZeQjQqKywsAAAAAAAAAAAAAAAAAAAAAAAAAAAAByM/fsj//////+WAGgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgnRoPK///////lgBoAAAAAAAA="],
["name","키모야 T",3.8125,"EhISEhICDL5sAAkSEhISEhISDwAABRJCFgAAWMkAAAABEhISEhISEv//////HRrziQCD/////////9YAAGH7//8hAHD/AAAAEP////////+kpKTL/x0a84kAg/yupKSkpPfVAADk26f0pQJw/wsAAAqkpNf9vaSkAAAAUf8dGvOJAIP3DgAAAADb1AAY/2UE0c4LcP+PAAAAAACG+EIAAAAAADT/HRrziQCD9QAAAAAAztQAcPQpAHz3FHD//wAAAAAAfPU9AADIyMjT/x0a84kAg/UAAAAAAM7UAJXuJQA8/xZw/1AAAAAAAHz1PQAA//////8dGvOJAIP9wrW1tbX81ACV7iUANf8WcP8CAAAAAAB89T0AADo6Ot/aERrziQCA+/v7//77+84Ale4lADX/FnD/EgAAAAAAfPU9AAAAABHeqQIa84kAT5mZov/NmZliAI/xJwBC/xZw//8AAAAAAHz1PQAAAACH/3cAGvOJAAAAABb/NQAAAABh/zAAmPITcP+vAAAAAAB89T0AAF1/9csUABrziQAfHx8z/3MfHx8AGP+MHOfACHD/EAAAAAAAfPU9AADn/9g9AAAa84kAurq6wP/jurq6HgCn97j6iAFw/wAAAAAAAHz1PQAAyXgqAgAAGvOJAP///////////y8AJ+P/rBoAcP8AAAAAAAB89T0AAA0GAAAAAAu8awASEhISEhISEhIDAAEQEgsAAFfHAAAAAAAACRIEAAA="],
["name","구키 P",2.9375,"B0xMTExMTExMTEwjAAIMEhISEhIQAwB0rDgAAAAABRASEhISEgwCABb/////////////wQAWpv//////3C4Ayu5pAAAAAELi//////+5SwUOpKSkpKSkpKTg/8EADmukpKS3+dwuAMruaQAAAABC4v+wpKS27P9pAAAAAAAAAAAAqf/BAAAAAAAAMuXcLgDK7mkAAAAAQuL/IwAAGnbm/wAAAAAAAAAAAKn/wQAAAAAAAC7c3C4Ayu5pAAAAAELi/yMAAAAMwv8AAAAAAAAAAACp/8EAEYHIyMjS99wuAMruaQAAAABC4v8jAAAAALz/AAAAAAAAAAAAhMdmABWk///////KJwDK7mkAAAAAQuL/IwAAAB/K/xISEhISEhISEhISEgMAHTc3O5z/iQ0Ayu5pAAAAAELi/zMSEkHM/+7///////////////0wAAAAAAaK+mQAAMruaQAAAABC4v//////7M4SpKSkpLX8+cSkpKSiHwAAAAdl/8o0AADK7mkAAAAAQuL/sKSkpGoQAAAAAAAX9+lBAAAAAAAANHeK/+NSAAAAyu5pAAAAAELi/yMAAAAAAAAAAAAAAPXkKQAAAAAADo/5//RHBQAAAMruaQAAAABC4v8jAAAAAAAAAAAAAAD15CkAAAAAAAt+q1IzAAAAAADK7mkAAAAAQuL/IwAAAAAAAAAAAAAA9eQpAAAAAAABCAsDAAAAAAAAcqw3AAAAAAUQEgMAAAAAAAA="],
["name","황단비 Z",3.875,"EhL/zRISAMlBAD1PT09PTwKIpgAFEgMACRICGckAAAAAEhISEhISEvPz8vLy7AD/UwDG//Ty8vIFt9IARv8oAHn6GiD/AAAAAP////////+BsMPDlnoA/2IAxuiFfX1+BbfWFkb/JwB5+hog/wAAAACkpKSkz//fSsXW36IeAP++Y8bACAAAAAW37p5G/ycAefoaIP8AAAAAAAAAAI38crrOU1nrkAD//8bGwAgAAAAFt///Rv9rKI76GiD/AAAAAAAAAAzd4BaI78jI+CkA/5kqxsAIAAAAFbfcN0b/59bp+hog/wAAAAAAAAC3/y0ACEL+/jAAAP9WAMb77e3t7a630gBG//////oaIP8AAAAAAABA/Y8AAMfH///H/FD/UwC47e3t7e1Xt9IARv8nAHn6GiD/AAAAAAAAqvlEAADIyMjV0sUg1kUABCoFAAAABbfSAEb/JwB5+hog/wAAAAAANf+5AAAAADBbgHdbW1ANAB3YGwAAAASkwQBG/ycAefoaIP8AAAAAHvrTAAAAACPD9OHh4fK4KQAw/yAAAAABQVAARv9cH4n6GiD/AAAAAHH+eAAAAABj/1xGRkZ1/1MAMP+OfX19fX1qBEb/2Lrb+hog/wAAAADX/8qkpKSkUP/LyMjI1PxLADD/9PLy8vLy0Q9G//////oaIP8AAAAA/////////wUkjsfHx4ASBQADTExMTExMTD8BBRISEhISAhnHAAAAABISEhISEhI="],
["name","여지니 P",3.875,"AhBMFwEAAMdBAA4SEhISEgKGpAAIEgAAAAAAdYgAAAAAEBISEhIGACjp//8mAAD/UwDG//////8Ft9IAc/8AAAAAAMrWAAAAANz/////dg+T9qT4ogAN/1MAf6Tr+6akBbfSAHP/AAAAAADK1gAAAADc/6Skwf+I/5MAoukDkf9TAAAAxuwFAAW30gBz/wAAAAAAytYAAAAA3P8AACmv//8zACD/K///UwAAANbKAwAFttIAc/8AAAAAAMrWAAAAANz/AAAAP///LQAA/w5R/1MAAADfrwIABLXSAHH/AAAAAADK1gAAAADc/wAAAC3//y0AAP8AAv9TAAAA37oCAAS10gBx/wAAAAAAytYAAAAA3P8AAABa//8tAAD/Ag//UwAAI+3/GAAEtdIAcf8AAAAAAMrWAAAAANz/EhJe//L/LQAA/yPe/1MAAFv/9P8UBLXSAHH/AAAAAADK1gAAAADc/////9k3/z4AK/8r8P9TAACq/5b+cgS10gBx/wAAAAAAytYAAAAA3P+kpKQzAOmuErThAmr/Uw9x/48c+swEtdIAcf80Hx9iNsrWAAAAANz/AAAAAAB5/7H6nAAA/1Mn7M8NAFj/ErXSAHH/ybq66mzK1gAAAADc/wAAAAAAD8n/0x0AAP9TJrQmAQAATQm10gBx////9M0rytYAAAAA3P8AAAAAAAANEg4AAADHQQMMAAAAAAIChqQACBISEhEOAnOGAAAAABASAAAAAAA="],
["name","봄덕이 P",4,"IMA5BAQEBHi1ABtPT09PNwBztQAACDAoBwAAmV8AAAACEhISEg4AADv5s2dnZ2fo5QB4//Ly8qkAnuUABpH//4EAAOKxAAAAIf/////PMgI7+dy6urq69OUAeP99fX1YAKvlAC71zK3/KQDisQAAACD/z6Sk4/AgO/mePj4+PuHlAHj/AABEgIDg5QBW/zkS55IA4bAAAAAf/2IAAFj/hzv53Lq6urr05QB4/wAAiP///+UAb/8ABL2yAOGvAAAAH/9NAAAA/s8TY2dy8dJnZ10AeP8AAB03N7PlAK/qAACysgDhrwAAAB//TQAAAP7VIz4+S+3FPj4+EXj/7e3t7Rie5QDTywAAsrIA4a8AAAAf/00AAAD/wMjx8fHx8fHx8Uhv7e3t7e0Ym+IA0s0AALKyAOGvAAAAH/+CEhK2/UgePT4+Pj4+Pj0PAQwNDQ0NDWOWAJ7+AACysgDhrwAAAB//////8rYGGX6Dg4ODg4N2ABl+g4ODg4ODdgBo/wQGxLIA4a8AAAAf/7+kpHwAADv5zp6dnZ7w5QAhmp6enp6e8OUATP9LMfGHAOGvAAAAH/9NAAAAAAA7+YEWFRUWzOUAAhUWFhYWFrblABvv1sH/IQDhrwAAAB//TQAAAAAAO/nhyMjIyPLlAAAAAAAAAACe5QAAMf/6ZQAA4a8AAAAf/00AAAAAAAtITExMTExMRAAAAAAAAAAAcbMAAAASEgQAAJheAAAAAhIFAAAAAAA="],
["name","야생땃쥐 Z",4.875,"ABE+DAAtpAAABkwAQg2aNzNMIExMA8cABRISEhIAwg8AAA4SEhISEhTy/74AOdIAAEP/AN84yUas+2f/9h//AEb////6APkTAADG//////9n7Kf/EDnWAABx9QDfmeNGrLo1/4gJ/00tpP/NoQD5EwAAf6SkpPboia8E9V057nAA4vEF3///RqxgAP8AAP/rAAf/qAAA+RMAAAAAAADylcd8ALOpOf/fCP//Xd+X40asYAD/AAD//wBH//NhAPkTAAAAAABm/ybfcACAuTnkMJ/8nOb1N8hGrJ8U/0w7/zc33t/W6QD5EwAAAAAA4owA33AAe7k50wD73wn28C3GRqz5Zv/0jf8ARvkPFf0A+RMAAAAAUf4fAN9wAHu5OdYQxgACBKMkuEF6tUC3tSD/ABEEBAQFCfkTAAAAAMTRAADcdwCFuTn/3wAqSGVlZTYAAAAANyMA8gBFZWVlaYz5EwAAACj/SwAAvJIAyaE5848H2fW7ueP/GQAAALeuAH0A0/////2P+RMAAADMxwAAAInDH/9COdgAE/1zIB5Z6UYAAGX/4XkSAGqA/5l9HfkTAAAY91YAAAA9+7ryBTnSABP+VgMAOu9GOKTsvcn7sSoAAP80AAD5EwAAkP++pKSkBqb/dwA50gAE/+XJyNz/FHr/1SEljf8tAAD/NAAA+RMAAMb//////wAKEgYALaQAABJIx8d7FwAYNA4AAAg/AwAAxxYAAMIPAAAOEhISEhI="],
["tier","8 TIER",3.8333333333333335,"AAxOd3cVAAAAADRxfHx8fHx8MAJ4SABAenp6enp6NABrd3d3SAgAAA6+2eLizaQAAAB13OPj4+Pj44AW4Z4Ad+Li4uLi4mANyOLi4tjKhwmM9sRqgOzvMAAAT5+pz//jqKhQFf21AIb/16mop6ZHDuL9pqa47OFX6OlqDB2u/owAABg3PWf/vzw8FBD9tQCG/348PDs7GQzh+js7SZTvwO7fRwAAmv2xAAAAAAAa/6wAAAAN/bUAhv86AAAAAAAK4fkAAAAx1/+o8Yw0Ndz6ZAAAAAAAGf+sAAAAC/21AIb/XjIyMiQHCOH5AAAADcr/Fv//8vf/6QAAAAAAABX/rAAAAAn9swCG/+3p6emoIgXg+QAAASfT+jn///L3//0AAAAAAAAT/6wAAAAJ/bMAhv/+/f39wC4E4PkAABOl/LnV5Ww0Naf9rwAAAAAAEf+sAAAACf2zAIb/Xjc3NyoKBOD+yMjN7vA0/84YAAA2+t8AAAAAAA7/rAAAAAf9swCG/zEAAAAAAATg//Dw9/95Bv/GAQAAIfrfAAAAAAAN/6wAAAAG/bMAhv8xAAAAAAAD4Px0dLD6cQXt2lExPX/8uwAAAAAADf+sAAAABv2zAIb/c1NTU1IjAd/5AABH18cPpOzmo7334GAAAAAAAAz/rAAAAAb9swCG/+/s7OzrZAHf+QAAAIz4SQum/////3EAAAAAAAAN/6wAAAAG/bMAhv///////24B3/kAAABE3v8="],
["digit","8",0.75,"AAAAAAAAAAoWIi88Sllodnd3d3d3d3d3dltAJQoAAAAAAAAAAAAAAAAACzVeiLG9w8rQ1djb3+Li4uLi4uLi4uLc1tDLw7uzqp15VC8KAACEhIulv9nz9vTy8eXLsZZ8dG1mX2FueoaTrMTd9f359fHnvpVrQjc35ubo7fP4/uzWwKmQc1U4GhMOCAMFDhghLFB0mLzR3en1++bQu6Wfn+3t7vL2+v7kxaWFaE41GwEAAAAAAAAAAAIsVoCqxNPj8v3x5dnOysqhoae80eb78+XWyLOVdlc4NjQzMjIzNDY5ZpPA7f79/Pv11riZenJyAwMTTIS99v////////////r07+rq7/T6///////89/Lt4Kx3Qw8AACkpNmaXx/f////////////69O/q6u/0+v////////7+/vS7gkkQAADS0tXf6fP96dC2nIVyXks4NjQzMjIzNDY4V3aVs8jW5fP98eTYzMjI/////////9amdUUkGxIJAAAAAAAAAAAAARAeLTxbhrHb///////////////////Pll0kAQEAAAAAAAAAAAAAAAEKExwlRnam1//////////s7O3y9vr+4byXc1pTTEU9ODMuKSsyOUFIWGd2hZu1z+n99Ovi2NbWn5+js8PU5Ovx9vz56tzNvrOonZKUpLXF1N7o8fv79O3m28Koj3VubgAACShIZ4eiu9Xv////////////////////////68qpiGlQOB8HAAA="],
["score","60",1.6111111111111112,"AAAAAAAEDiIkLEF3hHE9KyQfCgMAAAAABhchLEN6c1k1KBoMAQAAAAAAAAM1aKT2/v//////////3l0cAAAAO4bK8P/////////Uk0oWAAAAACV5yvH//////vns6////9UyCwAQkNv///////////////nmijkAACyD//////+RNwAAAAAABiM2BgAibOH/////jwAAAB9l3P////+WAACW/////tA3DgAAAAAAAAAAAAAAXP//////SgEAAAAAB1i5////3Kk6rv///898CiJIa3dwWTMOAAAAFXL////vxDgAAAAAAAAAg///////fcn////iyNnj7PX49/Hn3pk+BzaS////1mYdAAAAAAAAAHLm/v///9bu////////7+Lb3uv4////5H1jlv///9RdGgAAAAAAAABx5P7///+Y1P/////omVMfAg9Di+H3////lZX////ehCUAAAAAAAAAgPv/////U7j////wsQ4AAAAAABtg1f///5WV////+utDAAAAAAAAAIP////+/ACW/////8kQAAAAAAAaXdT///+Vlf//////cyEAAAAADJLd////wWkAXbz////mkV9EPT5Eff////vsVQ891f7////CbE5Jbrvw////4n0AAAAic9z/////+O3u+P////3bXhwACVW3/P/////////////zzV8bAAAAAAEcacL6/////////Z5THQMAAAAAEzt92v////////yiQRkHAAA="],
["score","56",1.7058823529411764,"AAJS/////////////////8RoCwAAAAAFECKX3////////////5g+AAAUZ//////////////////CYwsAAAIWWKr+///////78/z///+3WAAAGm7////jgXd2dnZ2dnZ2WS0FAAAPjtr////sxYF2cGVzdoGjMwAAADuV////yREAAAAAAAAAAAAAAAAtief////GdSUFAAAAAAAFFQcAAABCnf///8kQAAAAAAAAAAAAAAAAW/z+////TQMAAAAAAAAAAAAAAAAAbc/////66efex45jQy0VBwAACGX////56mQ6WZnG3NaFTSohCgAAAInx///////////////+rF8hBCiE///////////////////11X0yAABgpammpaSiob7v/P/////jnhFBnf///////9eaa2R7rOz////1kgsADBUUExMTEhIaKS2j/////9pLJWz//////5pIEAIABxlZt////8uBAAECAAAAAAAAAAAATKr////iciVc//////9JAAAAAAAAAIP////v2QBCYT4kEAMAAAAEHJLw////2UYTT9z4////ahoAAAAABDGh////1Zhjv//8xJl9d3Z2frLi////7K4TABRI2f///+Suc2Vkan/f/f///6Eb8fn//////////////////6IsBQAAB0Ov//////3z8vf//////4gwABtPk9j1///////////UZy8PAAAAAAAADziJ3f/////////QgyAJAAA="],
["score","11",1.2941176470588236,"////////////////nxMAAAAAAAAAAAAAADp5yf////////////vo3f///////////////58TAAAAAAAAAAAAAAA4dsj////////////65tl2dnZ2drHp9v////+fEwAAAAAAAAAAAAAAGjZcdnZ2dqr1////+uXYAAAAAABu1e7/////nxMAAAAAAAAAAAAAAAAAAAAAAABg7P////rl2AAAAAAAbtXu/////58TAAAAAAAAAAAAAAAAAAAAAAAAYOz////65dgAAAAAAG7V7v////+fEwAAAAAAAAAAAAAAAAAAAAAAAGDs////+uXYAAAAAABu1e7/////nxMAAAAAAAAAAAAAAAAAAAAAAABg7P////rl2AAAAAAAbtXu/////58TAAAAAAAAAAAAAAAAAAAAAAAAYOz////65dgAAAAAAHDY7/////+fEwAAAAAAAAAAAAAAAAAAAAAAAGDs////+uXYAAAAAABw2O//////nxMAAAAAAAAAAAAAAAAAAAAAAABg7P////rl2AAAAAAAcdrw/////58TAAAAAAAAAAAAAAAAAAAAAAAAYOz////65toAAAAAAHHZ8P////+fEwAAAAAAAAAAAAAAAAAAAAAAAGDs////++fbAAAAAABy3PH/////nxMAAAAAAAAAAAAAAAAAAAAAAABg7P////vo3QAAAAAAct3x/////58TAAAAAAAAAAAAAAAAAAAAAAAAYOz////76uA="],
["score","2",0.8235294117647058,"AAEKEx83T3Kr4///////////////////////67F4UDkiFAsCAAAAAE1RjMf2+f3///////////////////////////////359MF0KBEJAQBvc6LS+Pr9/vr34LSJeHh3dnZ2dnZ4karC2fD////////szrB7QAQAAAIXLD9MWV1PQjEdCQEBAAAAAAAAAQwYMn/N////////////uWAGAAAAAAAAAQEBAQAAAAAAAAAAAAAAAAAAABNsxv///////////7lgBgAAAAAAAAAAAAAAAAAAAAAAAAAAAAACGzRWltb////////szrB7PwQAAAAAAAAAAAAAAAAAAAAAAAAAACFEaJ7U////////9+bWoloSAgEAAAAAAAAAAAAAAAAAAAAAAAArYZe73v////////359NGPTSkXBAAAAAAAAAAAAAAAAAAAAAAAL3jC3u7+///////31LGMZT0iFAUAAAAAAAAAAAAAAAABAQIFCDSK4P////////78+MyhdkkdAAAAAAAAAAAAAAAAAAAABAcQLktyquP////////+/PrJlGE+GwAAAAAAAAAAAAAAAAAAAAAAAzRllL3l/////////////Pj0y592dnZ2dnZ2dnZ2dnZ2dnZhRywqAAZguf//////////////////////////////////////////0phfWwAGYLn//////////////////////////////////////////9KYX1s="],
["score","16",1.5,"ICIkJCQkJCQkJBgLAQAAAAAAAAAAAAAAARMeJSg/YHNjQywkIRMIAN3u//////////+kSgYAAAAAAAAAAAATOXG45v////////////GuTwDb7f//////////oUYGAAAAAAAAAA8umNz////////85u3////mayUAAAAAAAA24v///59DBgAAAAAAAABW///////gpC4AAAAAAAAtVBIAAAAAAAAANuL///+dQgYAAAAAAAB4zv////mSPwAAAAAAAAAAAAAAAAAAAAAAADbi////nEAFAAAAAAAAqf////XbQQsfQ2F2dlcqCgAAAAAAAAAAAAA24v///5w/BQAAAAAGEq/////469/d4uvz+Pjw5d2+hx0AAAAAAAAANuL///+cQAUAAAAAGlLF////////9+nf29zn8/////rkdAUAAAAAADfi////nUIGAAAAAA8vuf/////8yoc7EQAGMHK97////6xWAAAAAAE44////51CBgAAAAAAAKn/////9loOAAAAAAAKMc7////jxgAAAAADOuP///+fQwYAAAAAAACp//////VJAAAAAAAAAB3J////3boAAAAABDzj////oEQGAAAAAAAAK4D8/v/91pVIPzw9RpT1/f///5owAAAAAAY/5P///6NIBgAAAAAAAAAja8z7/////vHs7fr/////64k4AAAAAAAIQuT///+mTQcAAAAAAAAAAAAYQXrX//////////W6ax8HAAA="],
["score","8",0.8235294117647058,"AAAGCxQmOFud3v//////////////////////9+DKomkwFQwDAQEAAAQJR4W81e/////////89/Lk1MXIzNHh8v///////////9qhZ0IiAgBobKHV////////7suoj3pmUDkiJiw0TGSBsOD///////////+7ZQ8J0NHh8v///////9WCLw4HAQAAAAAAAAAACTFahrbn////////y4hGQZSWvOH////////Yiz0aDgMAAAAAAAAAAA1Kh7jV8f///////71pFQ8ABVGc2+j2////////3ahyV0MvLi4xZJjE2/H////////15dWYTwUAAAIXLU2Q1P//////////////////////////////////xm4VAQEAAENGc6HI3fL////////w2MCvn5CPj5G33fv9/v///////+nHpHI7BADl5u/4////////2pFIKSIbFhENDQ0NGCQxRVp6r+T////////y4M/O//////////rr3LBlGwAAAAAAAAAAAAAAAAAAIHnS///////////////////////78OW4ahwAAAAAAAAAAAAAAAMPHD+M2f////////////7e3ur2////////57eHdnVzZlVETVhjanF8l7LK3/T////////guZKPO0CDx/z9/v////////7+/fPo3OLq8vf7////////////5byTZjcIBQABChMeLTxdnNz8/f////////////////////fgyqJpMBcRCgYDAAA="],
["tier","2 TIER",3.8333333333333335,"ABNid2IPAAAAADRxfHx8fHx7MAJ4SABAenp6enl4NABrd3d3SAgAAE/M3eLdzEgAAAB13OPj4+Pj44IW4Z4Ad+Li4uLi4mALyOLi4tjKhwnI9LaQ0v3FAAAAT5+oz//jqKhRFv21AIb/16moqKdHD+L9pqa47OFWgHxHKlzn/wcAABg3PGf/vzw8FRD9tQCG/348PDw7GQ3h+js7SZXvvwEHAAAA0v8IAAAAAAAY/6wAAAAN/bUAhv86AAAAAAAK4fkAAAAy2P8AAAAAGdn6AAAAAAAAFf+sAAAADP21AIb/XjIyMiQHB+D5AAAADcr/AAAABX3y2AAAAAAAABX/rAAAAAz9swCG/+3p6emoIgXg+QAAASfT+gAAAEbT/hYAAAAAAAAT/6wAAAAJ/bMAhv/+/f39wC4E4PkAABOl/LkAACqv91oBAAAAAAAAEf+sAAAACf2zAIb/Xjc3NyoKBOD+yMjN7vA0ABWK7JAQAAAAAAAAAA7/rAAAAAf9swCG/zEAAAAAAALg//Dw9/95Bgh73LwpAAAAAAAAAAAN/6wAAAAG/bMAhv8xAAAAAAAB3/x0dLD6cAVT5f+pW1tbSAAAAAAADf+sAAAABv2zAIb/c1NTU1MjAd/5AABH18YP1P///////8oAAAAAAA3/rAAAAAb9swCG/+/s7OzsZQLf+QAAAIz4Sen////////KAAAAAAAN/6wAAAAG/bMAhv///////24C3/kAAABE3v8="],["digit","2",0.75,"AAAAAAAAABAjNklYYGdvd3d3d3d0bWZfV0MvHAgAAAAAAAAAAAAAAEVFTWuIpsPM0NTY293e4OLi4uLi4eDe3dvX0s7Ktpl7XkMzIxQEAADDw8fV4u/99erf08e6rJ+RkJCQkJuxx93y9fj7/vfp3M+8kGQ4DAAAgICAgoOFh350aV5UST81KioqKioyQ1Rld5a11PP/////9r6GTxcICAAAAQMFBwkIBgMBAAAAAAAAAAAAAAAAAAM9dq/p//////a/h1AZCgoAAAAAAAAAAAAAAAAAAAAAAAAAAAQNFR0oWYq77P79/PvwuIBIEAAAAAAAAAAAAAAAAAAAAAAAAAIEBwkdQ2qQtcbX5/j58Ofezp5uPg0AAAAAAAAAAAAAAAAAAAAAAAAcOlh2kqzG4Pn7/P3+3qlzPRAMCAUBAAAAAAAAAAAAAAAAAAojPFZviqS/2urv9Pr8z6J1SC8jFwoAAAAAAAAAAAAAAAAAABEmO09ngp661d/o8frtyKN+WkUxHAgAAAAAAAAAAAAAAAAABh00SmF3jaO6zNjl8v7kx6uOcVQ4GwAAAAAAAAAAAAAAAAAAAABISFFzlLbX4+vz+v//////3LeSbltbW1tbW1tbW1tbW1tbWVdVU1NT0NDT3ujz/f///////////////////////////////////vnz7ujn5+fn6O7z+f7///////////////////////////////////758+7o5+c="],["name","또봉순 Z",3.9375,"CRISEggSEhIPACPJBAQEBAfJSQAAAAAC/38AAAAAAAAKEhISEhISCXf///52////zABF/2dnZ2eC/1wAAAAANv97AAAAAAAAh////////3h1/6SjWP+8pIMARf+6urq6xv9cAAAAFa//2VYNAAAAAFekpKSk5v5kdf8AACT/QwAAAEX/Pj4+PmD/XAAYWJ3/i8D4kkoAAAAAAAAAAN3rIHX/AAAk/0MAAABF/7q6urrG/1wAk+P/mAguefjZBgAAAAAAAI//TwB1/wAAJP9DAAAAEWdnkf+nZ2clAMi0OxQAAAo0fgMAAAAAACv3ugAAdf+1tEn/yLVlADo+PnP/jz4+OwAOCwAAAAAAAAYAAAAAAAB0/1sAAHL7+/pw+/v7wxvx8fHx8fHx8fEN1v//////////CgAAAAAP/+0AAAA7mZmYN5mZmVQAMTE/VVtbQjExCqjIyMj/28jIyAgAAAAL3O4DAAAAAAAAAoMTAAAAAANXh8nY2I5aGQAGRgQA/1YAAAAAAAAASfmMAAAAAB8fHyL/cR8fHwBJ+aaAgICt/WUAIeEOAIArAAAAAAAAALj/JwAAAAC6urq7/+K6uroVif88AAAASf+EADH/NSgoKCgoGAAAAFb//6SkpKSJ////////////ISX/08jIyNb8VAAx/9jW1tbW1pYCAACG////////1hISEhISEhISEgIBEmPHx8eLEgUAA0xMTExMTEwwAAAAChISEhISEg8="],["name","다나짱 P",3.9375,"EhISEhIATaoMAhIHAAAAAGG8CRBMTCYpTEwZtkAAAAADEhISEg0AAP//////AJDsFh3/YwAAAAB88xYz/P+znf/2LvR3AAAAK//////JMAH/2aSkpACQ7BYd/2MAAAAAfPMWG633SH/6li70qBkAACv/xaSk5uoe/3cAAAAAkOwWHf9jAAAAAHzzFgBx7w1z9Cwu9P9FAAAr/0MAAF3/g/9ZAAAAAJDsFh3/YwAAAAB88xYAwftelfyCLvTPGgAAK/8pAAAA/sz/VwAAAACQ+81u/2MAAAAAfPzNT/Pw5uu97Xz0hAAAACv/KQAAAP7U/1YAAAAAkP//hP9jAAAAAHz//2XqGfLiDK9G9HcAAAAr/ykAAAD/v/9WAAAAAJD+vUv/YwAAAAB8/soVBQIdGRIPHKQ3AAAAKf9nEhK+/UX/VgAAAACQ7BYb/2MAAAAAfPMVAANHsuj92IU2AAAAACn/////8K8F/1YAAAAAkOwWG/9jAAAAAHzzFQBS/8qkpKnm/iQAAAAp/7OkpHcAAP+RHh48b5jsFhv/ix4fNX188xUAyeI4AAAHe/9uAAAAKf8pAAAAAAD/7bm5z9+f7BYb/+S5usr9fPMVAMnqWxIAGav/XgAAACn/KQAAAAAA/////9pvk+wWG//////gbnzzFQAr/+bPyNH62REAAAAp/ykAAAAAABISEhIPBkypDAISEhISDwVhvAkAABJmx8e0PA8AAAAAAxIDAAAAAAA="],["map","라데온",2.923076923076923,"WN/q6urq6o8lfPWfEjKw7Ozs31ke7u4/y/FNAABe1///////8p0AAHTy/f39/f2nMXv0nhBJ6f39/fJyF+3tOsrwTACD7vvtt4ab3v700wAVOTw6Orz5qTJ79JwNTPDgbDw5FRLt7TjK8Ew9vPaSKh8VGidS/+0MAAQFBASr+Kcxe/SaDEzwzRwFBAAO7e02yfBMGqT8t0MLCxI6mv/sBAAAAAAAqPinMHv0rSdM8MkLAAEKO/DrNMnuSwNQx+7KsrK1xuruawAAgoyMjNn8pjB68+Kqqu7ICRKOobv66jDI7ksAEkRmerz/4YpoWhIAB+L09PT8/6UvefL63MfuyAcXvPLy/uoux+5LJTs7PEub/9NXPjs8PQrt9ZuJiYlYGXnyyGx/7scGClB8fvXqLsfuS2+ysrGxzv/psbKysrMH7OooAAAAAAB58pQCS+7HBgAAAATs6i7H7ktrwcuym5ucnJydnZ2eBuzqKAAAAAAAefKTAUvuxwUAAQ0D7Oosx+5LEnKhTgEBAQECAwMDBQXs715AQEBBK4TxkwBL7tVDQEJcEO3qKsbuSwGT8XgAAAAAAAABAQAE7P/////895qh8ZMAS+7///755Sfu6irG7ksBk/OQLi4uLi4uLy8TAtPk5OTk07xMb+CJAEPU5OThyHoF088lut1GAInv7+/v7+/v7+/lYgAAAAAAAAAAACZYPQAAAAAAAAAAAAIAAFRUGAA9ampqampqamttZQU="],["vs","VS",1.7222222222222223,"ICMkJCQZCgAAAAAAAAAAAAACHyQkJCMKAAgeIztgiaF9X0YkJBUGAIHV////01sAAAAAAAAAAAASSuD//+6eLDWM5fr////////////BYAAAqf////+UJgAAAAAAAAAAQOL6///XF4Ta////////////////5IoAAE2x////+6oAAAAAAAAAJX3////ObAi2/////2kAAAAAABpw4HsOAAAAZu7///+7IwUAAAAAAH75///1kg9V0P//+pw3AAAAAAAAAAAAAAAAACFy/f//77ocAAAAADin////lzQGJcH////5vHhABgAAAAAAAAAAAAAANPP9///tTBEAAACv9v///2MAAACV6P/////46tzb1bJWEwAAAAAAAA090f////9cABVu2v//9G8gAAAAAEaj2+76//////////+IHQAAAAAAAJ3o////iSkw9f//9c0kAAAAAAAAAAROfZKVqNXz/////8hdAAAAAAAfnP///+63j/r//8QuCAAAAAAAAAAAAAAAAg8tQXT////79AAAAAAAAG/e//////////+2AAAAAAAAOCgAAAAAAAAAAAA9//////8AAAAAAAANYf////////+hMgAAAAAFH7//99p4UklJSUmM4v///9SBAAAAAAAAADzF9v/////QXQAAAAAAFoHd/////////////////9ByAAAAAAAAAAAGKd//////UgoAAAAAAAQUIGS9///////////22UsZCgA="],["tier","3 TIER",3.8333333333333335,"G3d2dnd3dwAAAA9gfHx8fHx8Ygd4SABAenp6enp6NABrd3d3WBQAAGri4uLi4uIOAAA5v+Pj4+Pj49Eg4Z4Ad+Li4uLi4mAAxuLi4tvNqgw8pqSl4v/yBgAAH4iprP/vvKiSHv21AIb/16mop6ZHAN/+xqav5PGMCzo5UM3/eAAAAAUuPUL/zFE8LxP9tQCG/348PDs7GQDf+1g7QW/k6AAAAEzbtAQAAAAAAAAG/7IKAAAN/bUAhv86AAAAAAAA3/kJAAAFyP8AABSg/zsAAAAAAAAABv+xCAAAC/21AIb/XjIyMiQHAN/5BQAAAMb/AABg//95FAAAAAAAAAb/sAcAAAn9swCG/+3p6emoIgDf+QQAAAvJ/wAAYP//9e0AAAAAAAAG/7AHAAAJ/bMAhv/+/f39wC4A3/kEAAOI9v8AABQ3N9z/eAAAAAAABv+wBgAACf2zAIb/Xjc3NyoKAN/+ycjJ6P5GAAAAAACG/bgAAAAAAAb/rwUAAAf9swCG/zEAAAAAAADf//Dw9/+CBxceAAAAl/2xAAAAAAAG/68EAAAG/bMAhv8xAAAAAAAA3/x0dJrplQl5glhTWOL/YgAAAAAABv+uBAAABv2zAIb/c1NTU1IjAN/5AAArwfM2zfb47Pn1yQAAAAAAAAb/rgMAAAb9swCG/+/s7OzrZADf+QAAAH3zlRTW////0gUAAAAAAAAG/64DAAAG/bMAhv///////24B3/kAAAABxv8="],["digit","3",0.75,"FBQaMEddc3d3d3d3dnZ1dXV2dnd3d3d3d3d3d3d3d3d3c1g9IgcAAGBgaIWjwN3i4uLi4uLi4uHi4uLi4uLi4uLi4uLi4uLi4tqre0wdEBAzMztUboiipqWlpaSkpKSkpaWmprDE2Oz///////369/TptH9LFgcHCAgLFiItOTo6Ojk5OTk5OUJMVV91mLve///////sza6PcVY8IgcAAAAAAAAAAAAAAAAAAAAAAAAfP2CAnbbP6P7p1cCsjWlEHwAAAAAAAAAAAAAAAAAAAAAAAAURHSo2YY676P/////8x5FbJg8LBwMAAAAAAAAAAAAAAAAAAAAAAAAWUInC/P///////////di0j2tSQjEgEg0JBQEAAAAAAAAAAAAAAAAAFlCJwvz////////////8+fb08vDv7uSveUQPAAAAAAAAAAAAAAAAAAURHSo2Nzc3Nzc3Nzc5ZpPA7f/////74MWrkImJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAidLcJSvxNnu/fPp39XT0xYWFxsfIyYgFw4FAAAAAAAAAAAAAAAAAAIrVX6nwdHh8f3x5drOysp3d3l+g4eMhHltYlpYVlVTU1NTU1NVV1ldgqfM8f/////62bmZeXBwycnM1t/p8vb4+/39+fXx7Ozs7Ozu8/f7//z69/Tt5NrQwZRnOg0AAAUFET5qlsPU4Oz4//////////////////7y5tnNrIBTJgAAAAAAAAA="],["name","뚜미 T",2.9375,"B09PT09PC09PT09OAAAKEhISEhISCAAXyWwAAAACDxISEhISEhISDhb//////yP//////AAAif///////2wEHf+JAAAAINn//////////8oW/+GtpKQj/92rpKIAAIn/2KSkyf9sBB3/iQAAABWLpKS3//CxpKSCFv+rGAAAI/+hFQAAAACJ/3MAAGn/bAQd/4kAAAAAAAAAG//PEwAAABb/qxgAACP/oRUAAAAAif9UAABp/2wEHf+JAAAAAAAAAAD/yQAAAAAW/+3OyMgj/+vNyMYAAIn/VAAAaf9sBB3/iQAAAAAAAAAA/8kAAAAAFv//////I//////8AACJ/1QAAGn/bAQd/4kAAAAAAAAAAP/JAAAAAAAAAAAAAAAAAAAAAAAAif9UAABp/2wEHf+JAAAAAAAAAAD/yQAAAAArNzc3Nzc3Nzc3NzcsAIn/VAAAaf9sBB3/iQAAAAAAAAAA/8kAAAAAyP//////////////zwCJ/1QAAGn/bAQd/4kAAAAAAAAAAP/JAAAAAGSAgICA7P/XgICAgGgAif+PHx97/2wEHf+JAAAAAAAAAAD/yQAAAAAAAAAAAMb/rwAAAAAAAIn/7Lq61/9sBB3/iQAAAAAAAAAA/8kAAAAAAAAAAAC8/68AAAAAAACJ////////bAQd/4kAAAAAAAAAAP/JAAAAAAAAAAAAvP+vAAAAAAAAChISEhISEggAFsdrAAAAAAAAAAASDgAAAAA="],["name","공다츠 Z",3.9375,"FkxMTExMTEwoAA4SEhISDgDHSAAAAAAi/1kAAAAAAAAKEhISEhISCD3W1tbW1tb/ygDF/////8gA/1wAITc3bP+bNzcnAAAAhv///////3ULKCgoKCgo8MoAxf+kpKSBAP9cAJr/////////tAIAAFakpKSk5v5jAAAAgEYAANbKAMX/AAAAAAD/XABNgICp/7+AgFoBAAAAAAAAANzrIAAAAP+MAABiWQDF/wAAAAAA/1wAAAAAcv9lAAAAAAAAAAAAAI//TwAxMS7/yy4uNjQKxf8AAAAAAP/cngAAANn/23kDAAAAAAAAACr3uQAA8fHx//zx8fHxYsX/AAAAAAD//8kAFOH+5v/47A0AAAAAAABy/1sAADo3Nzs7Ozg3NwvF/wAAAAAA/+KPyf//0QAO7PzvCAAAAAAP/+0AAAAAHjdlZWVDLgMAxf8AAAAAAP9cAKjLyAkAAASmkQIAAAAL3O4DAAAAGrX/3rnB+eZRAMX/AAAAAAD/XAAeCQAAAAAAAAkAAAAASfmLAAAAAEn/mlEeKXf15ADF/x4eJF1B/1wAFx4eHh4eHh4eAQAAALj/JgAAAABJ/4oAAAAu+P4Axf+5ub3mg/9cCJq5ubm5ubm5uQcAAFb//6SkpKSIFebwyMjI2P9NAMX////vuSX/XA3V//////////8KAACG////////1AAQRcfHx2oSAgAOEhISEQwBx0gBDxISEhISEhISAQAAChISEhISEg8="],["map","어센션",2.923076923076923,"AAAUsOSXJwAAQbr3kwAAFXbaVAAA7P8txv9TAAAAVs2TAAAAFYj1dwAv0Pb89MtGAEC595MAABuO6FIAEe3/Lcb/UwAAAHX6pg451eby9XUAy/uhZNH5ZAVAufaSAAAw3eMrwdX8/y3G/1MAAAB5/6EDLbTx//V1AOz/RRGB5KcxP7j2kgAAOPvhG6nt/v8txv9TAAAup/+fAAosXMv1dTjw8yoAJ73hWD639pIAEGb/9agvSvL/Lcb/UwAAb+j/4HUrobvp9HNo9KscAAav+sKz4/aSCknL+uT3lwTs/y3G/1Mebs/oxtTesNmx4/Ryc/WCFAAFrv/////1kTCw8bJsx/tR8v8txv9TbdzwnUtmv/zJRab0cmLzpxsABK74tqTc9ZA+upg/ClSqT/L/Lcb/U5jLizkAEFSiahOA9HEz8NslABi34Vg6s/WQHFVHJAAELgHs/y3G/1NYi3EwAAAPIQATf/RvBezxKgBb1bc8ObL0kAAjhoICAAAAoa4eh685AInvfQAAAAAADVenSwDK+mFAvfmDGDmy9I4AQOzbLhwbGx0dHB4fCgCT/5IbGxsbGxscHQEAU9j7//jdTwA4sfSOAEDs87aJh4eHh4eHhywAk//FhYaGhYWHh38YAABt0uTAOgAAMqPkhAA73O/v7+/v7+/v7+9OAIrv7+/v7+/v7+/lYgAAAAAAAAAAAAA0Xy8AFVNtbW1tbW1tbW1tIwA/bW1sampqamttZQU="],["vs","VS",1.6666666666666667,"JCQkJCQOAAAAAAAAAAAAAAAXJCQkJBcAABEfJSZQd4RTNykkIg4BAP//////YAAAAAAAAAAAAAAAn////9h5DmCx6P///////////fSlSgCf2////6VGAAAAAAAAAAARd9P///9zWL/2////////////////1XYAAJ//////nwAAAAAAAAAAIN////vkVGD/////3yAAAAAAAB1k6WAAAABvzv///89vEAAAAAAAOqby///iMjKJ////ymIOAAAAAAAAAAAAAAAAC2r/////3yAAAAAAAGD////flhUScv////rmnl0nAAAAAAAAAAAAAAAylPD//++NLwAAAGTD////pQ4CAEnL+P/////y5Nvby5E4CAAAAAAAAB/X/P///2YGAg6l////xWUAAAAAEG+44vL9//////////92FwAAAAAOYMj///+8XBWW3////2AAAAAAAAAAACBcipKWp9n0/////79TAAAAAACf/////7xj6f//740vAAAAAAAAAAAAAAAAAw4wQY3////47gAAAAAAL47//////////98gAAAAAAARJwYAAAAAAAAAAABg//////8AAAAAAABZ7/3//////9J2EQAAAAAPb///4p5JSUlJSUmc4P///8pyAAAAAAAAH2jp//////+fAAAAAAAAQ6P//////////////////8JiAAAAAAAAAAAg3/////+jQwAAAAAAAAsZMoHV///////////rtjkVBwA="],["tier","4 TIER",3.8333333333333335,"AAAAAD11AwAAAA9hfHx8fHx8Ygd6YAAwcHp6enp6NABrd3d3WBQAAAAAADGz1AUAAAA5wOPj4+Pj49EP47AAa9vi4uLi4msFxuLi4tvNqgwAAARx73ICAAAAIImprP/vvKiSC//GAHv45qmop6ZLAt/+xqav5PGMAAAzxsUeAAAAAAYuPUL/zFE8LwP/xgB7+LM+PDs7GQDf+1g7QW/k6AATlPBuCQAAAAAAAAAG/7IKAAAA/8YAeviMAwAAAAAA3/kJAAAFyP8CTvXCLSkyAAAAAAAABv+xCAAAAP/GAHn3pDQyMikNAN/5BQAAAMb/D7D4cADA6QAAAAAAAAb/sAcAAAD/xgB59//p6enFPwDf+QQAAAvJ/z35pgkA0f0AAAAAAAAG/7AHAAAA/8YAeff//f398WAA3/kEAAOI9v/W+7RXV+L/WkEAAAAABv+wBgAAAP/GAHn3ojk3NzQVAN/+ycjJ6P5G//3mzMz2/82UAAAAAAb/rwUAAAD/xgB594gDAAAAAADf//Dw9/+CB7e3trbL+P+3hQAAAAAG/68EAAAA/8YAefeHAwAAAAAA3/x0dJrplQlHR0ZGYeb/RzQAAAAABv+uBAAAAP/GAHn3slRTU1IyB9/5AAArwfM2AAAAAAHT/wAAAAAAAAb/rgQAAAD/xgB59//t7Ozrkxff+QAAAH3zlQAAAAAA0v8AAAAAAAAG/64EAAAA/8YAeff//////6se3/kAAAABxv8="],["digit","4",0.8333333333333334,"AAAAAAAAAAAAAAAAAAAAAAAACyI5UF9nbnZrTC4PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADCM6Um2NrMzb2NbTuINPGgAAAAAAAAAAAAAAAAAAAAAAAAAAAQQGCCJThbbU4e356r+UaUk0HwoAAAAAAAAAAAAAAAAAAAAAAAAAABEzVHaWtNLw9N/JtJRqPxUAAAAAAAAAAAAAAAAAAAAAAAAAAAofNElplL/q+/Tt5s2idksvIRQHAAAAAAAAAAAAAAAAAAAAAAQMExs5baHV8fX5/fDTtpl5VjQRBhMfKzIyMjIrHxMGAAAAAAAABAQWPGGGpr/Z8v349O/PlFkeAAAAAB1Xkczp6enpzJFXHQAAAAAAAC4uR3ms3vj6/P7hpmswEAsHAgAAAAAgX57e/f39/d6eXyAAAAAAAADT09jj7vn9+PPu2rSPaldXV1dXV1dXbJbA6v/////qwZhuWlpaWlpa/////////vz69/Hm3NHMzMzMzMzMzNLf7Pn/////+ezg083Nzc3Nzbe3t7e3t7e3tra2tra2tra2trrCydHa5e/6//////bk0sC3t7e3t7dHR0dHR0dHR0dGRkZGRkZGRkZLVV9qgaXJ7f/////ouoxeR0dHR0dHAAAAAAAAAAAAAAAAAAAAAAAAAAEBASFhoN//////359gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgYJ/f/////9+fYCAAAAAAAAA="],["name","예실 P",2.9375,"Ahg6KgQAC08oE63HAAAAAARPPAAAAADJjwAAAAAABhISEhISEAYAADD+//9cAiP/gyng/AAAAABT/8IAAAAA/7YAAAAAAFb//////+R7KQK37bDc8Cs2/4Mp4PwAAAAAwf/CAAAAAP+2AAAAAABW/+GqpKnV/8Ul/8QRnP+zrP+DKeD8AAAAW/H/4G0iAAD/tgAAAAAAVv+SDQAHRMf/qP+8AIX3////gyng/AA1m+X/iOLxvEUC/7YAAAAAAFb/egkAAABj6v//vAB38m1S/4Mp4PwJefz+TQ8tif9WAv+2AAAAAABW/3oJAAAASt///7wAd/JFI/+DKeD8BU5kGAIAAAcfCwDHjgAAAAAAVv96CQAAAIr9//+8AHfyUi//gyng/AACK0xMTExMTExMTDYAAAAAAFb/sCMSHpH/+Ur/vAB89P7W/4Mp4PwAEoLIyMjIyMjI1f+2AAAAAABW///////32oIJ/7wAkfv17f+DKeD8AAMpRkZGRkZGRnX/tgAAAAAAVv/Qp6SkjTYEAP/RO6j/dnf/gyng/AAPjeHh4eHh4eHw/7YAAAAAAFb/egkAAAAAAAB39s7kwAcj/4Mp4PwAFqb/bltbW1tbW1tBAAAAAABW/3oJAAAAAAAAEKT/4kIBI/+DKeD8ABam/8/IyMjIyMjInRoAAAAAVv96CQAAAAAAAAEKEhADAApMJxGrxQACK0xMTExMTExMTDcCAAAAAAYSCQEAAAAAAAA="],["name","연애인 P",3.9375,"BSVMSwgAAIgtAAE1JAQBRhJviwAAJ0xMEQEAonoAAAAAEhISEg8BAGz/6P+UBzPvVAA+//9SFe5kx9kAK//t8u8ZAM+cAAAAAP/////WQwjyxGCl/0fv/1QA/sfHwxXuZMfZBc7ebH3/dQDPnAAAAAD/2qSk4fRC/z4AA/OYeOpUDv9jSf8U7mTH2RvkogAA5MIAz5wAAAAA/3sAAFX/uv8jAALmowDjUhz+VDD/FO5kx9kl7qIAAMjXAM+cAAAAAP9dAAAAuv//SwAD+pG8+1Eb/Uww/zPu3vPZEdqpAQDzpADPnAAAAAD/WwAAAJP/1/PF7f8s9/9RSP1MMP877v//2QHK+dTS/1sAz5wAAAAA/1sAAAD3/zTl8e5iAADqUTr9TDD/OO7Z+9kAAOzx79gAAM+cAAAAAP+eEhKv/nAMKjESAAAA1lEb/Uww/xTuZMfZAAMqLhcAAADPnAAAAAD/////9L8dPtgUAAAAALdCEv5UMP8U7mTH2QAb2A4AAAAAvo8AAAAA/8SkpIMNAEn/IQAAAAA/FAD/gHL/FO5kx9kALv8QAAAAAE88AAAAAP9bAAAAAABJ/599fX19fUUAstzknxTuZMfZAC7/mH19fX19UwEAAAD/WwAAAAAASf/58vLy8vK1ACPt6CkU7mTH2QAu//ny8vLy8qgCAAAA/1sAAAAAABVJSUlJSUlJKAABERACAUMSbYoAA0lJSUlJSUkuAAAAABIGAAAAAAA="],["map","마리골드",3.923076923076923,"bOrq6upyAP+pAFHs7OzsxivA6xFP9P////////8AIrnq6urq6urqIIX9/f39gwP/qQBn/f39/do3vuoNPODs7Ozs7Pf/AC3O/f39/f39/SOG7qOL/4QD/6kAEz5AP+zbN77qDAooKjEuKi2n/wAt0diNi4uOjowThc4+HfGDA/+pAAAFBgXn2za+6gkAAAJhtQABiO8ALNCQHR0dHR0dBITEIwDtgQL/qwIAAAAA59s2vuoIMU1WufpNS3aXMCvPeQAAAAAAAACDxCMA7X8B/95mM4yNjvXaNb3qCoHIzO7/yMbGxpgrzngAAAAAAAAAg8QjAO1/Af/7l2D09PX/2jS86ghowMPDw8PDwcNfKs7AiYmJiYmJFoPDIgDtfgH/00pm9KaJiXQcvOkEO7rDw8PDw8HDACrO/////////ymCwyIA7H0A/6kAYec+AAAAALzpBCqiq6urqqra/wAafZubm5ubm5sZgcMiAOp9AP+pAGHnPQAAAwe86QMWZ25ubmxsv/8AAAAAAAAAAAAAAIHSWUDwfAD/qQBg7W5AQEg8wekDRfLkycnJycnIABlAQEBAQEBAQDuB/////3wA/6kAXv/////5os3pA0Xypk5OTk5MSwBj///////////qc+Tk5ORvAO+eAFTk5OTkx1av2wM+4+/v7+/v7+8AWOTk5OTk5OTk0QAAAAAAAABqRgAAAAAAAAAAP2MAAWRtbWtqampqAAAAAAAAAAAAAAA="],["vs","VS",1.7222222222222223,"DR0kJCQkEQAAAAAAAAAAAAACHyQkJCQKAAQRISQzV4l4Ui8kJBcJADS6/////3YAAAAAAAAAAAAAENb///XHODV/s/D////////////LbAAAasn///+yTQAAAAAAAAAAKJLs///bL0Kl/////////////////6kAAABw/////68AAAAAAAAAAEn////1wA62/////2kAAAAAAAsw0rhVAAAATsL+///XdRIAAAAAAFC4////phUCtv///dlWAAAAAAAAAAAAAAAAAAhE/P///+kjAAAAAACD////zGkAALb/////v3xKCAAAAAAAAAAAAAAAHYbj///0ji0AAAB30v///2wKAABGr//////67dzb275iFQAAAAAAAAAAu/v///9jBgMPwP//+bE/AAAAAB9p2+j3//////////+sSgcAAAAAAFS8////vFggpen//+8pAAAAAAAAAAI0cJKSkr7n/////9iKAAAAAAAAif////+2bvj//9p3FQAAAAAAAAAAAAAAAAAeOXT//////wAAAAAAACiD//////////+2AAAAAAAAAAUHAAAAAAAAAAA9//////8AAAAAAAAASu/9///////BYAAAAAAAAK34++uBVklJSUltsP///+/PAAAAAAAAABpi5///////fAAAAAAAAgu5/////////////////+yfJQAAAAAAAAAAFtz/////kjQAAAAAAAADG0qX/////////////FwlEwA="],["tier","7 TIER",3.9166666666666665,"W3Z1dnd3d1IAAAB6fHx8fHx8XTJ7HQBeenp6enpmAC9ud3dwNgAAAM3i4eLi4uKgCAAN4+Pj4+Pj461d4zYAzuLi4uLiwQxo2+Li4NTINQDs98Wmpt3/sgQABqipyP/prqiAaf89AOz2xqiopo0FePjjpqbJ/7wO6uZzOjvI+pQAAAA8PYD6vkc8LWn/PQDs5HM8PDsxAHj4rTs7Vcf/PbSqKwAD1+xQAAAAAABV9Z4NAABp/z0A69c+AAAAAAB3+IQAAACL/W5DQgQAJPfZBQAAAAAAVfWcDQAAaf89AOrfZDIyMhoAdveDAAAAgvl6AAAAAI78vgAAAAAAAFX1mw0AAGn/PQDq//Xp6el9AHb3gwAABIf5XQAAAADE/04AAAAAAABV9ZsNAABp/z0A6v/+/f39vAB294MAATfJ/xwAAABF4f8PAAAAAAAAVPSbDQAAaf89AOreZjc3NykAdvfkyMnV9JgKAAAAhPamAAAAAAAAAFT0mQ0AAGn/PQDq1jwAAAAAAHb3//Dz/8o/AgAAEav/PwAAAAAAAABU9JgMAABp/z0A6tU7AAAAAAB29790er3WMAAAAD7T5wgAAAAAAAAAVPSYDAAAaf89AOrkfVNTU0kSdvd+AAZn8ngGAAR5/6AFAAAAAAAAAFT0mAwAAGn/PQDq//bs7OzRN3X3fgAANMrgIQAUm/82AAAAAAAAAABU9JgMAABp/z0A6v//////50h1934AAACP/1s="],["digit","7",0.75,"WFhaYWhvdnd2dnV1dXV1dXV2dnd3d3d3d3d3d3d3d3d3d3d3d3d3d8vLzNHX3OHi4uLh4eHh4eHi4uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLq6uvw9fn++fLr49rNv7KlpaWmpqampqantMDN2uPr8vn/////////6Ojq7/T5/u3Ywq2Xf2hROjk6Ojo7Ozs7PF1+n8DU3+r2/vXs49rX17KytLm/xcu0l3teRjUkEgEAAAAAAAECAwY4aZrM4+vy+frbvJx9dXVBQUNITFFWSDYlEwcFBAIAAAAAAAUPGSQwX4697f79/PvxuoRNFwgIAAAAAAAAAAAAAAAAAAAAAAAAAAAUPWWOtcbX5/j68uvj1KJxPw4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAHFSMxPn7/P3+6MOfeldDLxoGAAAAAAAAAAAAAAAAAAAAAAAAGDFKZICgweH//////96pcz4RDQkFAQAAAAAAAAAAAAAAAAAAAAAAAC5ejr/b5O32/unUv6uMaEMeAAAAAAAAAAAAAAAAAAAAAAAAAwwVHidVhbbn//////3Qo3ZJMCMXCgAAAAAAAAAAAAAAAAAAAAAAAAwsTGyLpb/Z8vz17uferHlGFAAAAAAAAAAAAAAAAAAAAAAAAAMHCw4mW5HG/P/////x1rughWZIKgwAAAAAAAAAAAAAAAAAAAAAAAAPIDJDXYWt1f3/////4qlwNgAAAAAAAAAAAAAAAAAAAAA="],["name","얌쭈 Z",2.9375,"AQ4tT08sDgAAhckmBAAqT09PTy4uT09PTyoAAAAABhISEhISEhISEiPL+uHn/s4dAKn/0FYIif////+Wlv////+JAAAAAFb///////////+j+btJXbf6lgCp//7HH1ik9fu1YGDZ/vSkWAAAAAA3pKSkpKTH//+0/95IAAAe/68Aqf+dUggAFubzLwAArP3hAAAAAAAAAAAAAAAKgf/SHf7taAAAZf+vAKn/uo0ZCIn3+6IyVeX/9HUAAAAAAAAAAAABN931YQR0/+ervurybQCp///bTZ7x/+r52eX+0//vdQcAAAAAAAAACNj/iw0AC3v//P7/ewYAqf+LEEjh/y0YqP//jhQt/4oBAAAAAAAAANT/owgAAAEODjEaDg4ODobDFwAgSBEAABVZJQAAAAAAAAAAAAAAA5P/0CMAAAAS0NDQ0NDQ0NDQ0B8AFDc3Nzc3Nzc3Nzc3MQ8AAAAAAEfq+mUAAAAAFv/2zLq6urq66P89AFz//////////////+NHAAAAAC/M/50AAAAAABb/yEUfHx8fH7P/PQAugICAgJ7/9pqAgIByIwAAACGy/8oAAAAAAAAW/9BSKCgoKCi2/z0AAAAAAAA9/+IxAAAAAAAAAABP9f/ZpKSkpKSkFv/54dbW1tbW8f89AAAAAAAAPf/cLgAAAAAAAAAAVv///////////wdMTExMTExMTExMBAAAAAAAAD3/3C4AAAAAAAAAAAYSEhISEhISEhI="],["name","요구리 P",3.9375,"AAYSTExCEgMAAAdMTExMTExMHgAOEhISEgkAonoAAAAAEhISEg8BAA54///y//9QAwBF/////////4QAyf////9/AM+cAAAAAP/////WQwhU/NGjfaTn5hQALaSkpKSkpP+EAIGkpKT/fwDPnAAAAAD/2qSk4fRCpf9AAAAAXv9HAAAAAAAAAAD/hAAAAAAA/38Az5wAAAAA/3sAAFX/utT+AAAAAAD/mAAAAAAAAAAA/4MAAAAAAP9+AM+cAAAAAP9dAAAAuv+w/woAAABL/2cAAAAAAAAAAP+CACUuLi7/fQDPnAAAAAD/WwAAAJP/UP/VNgBU8/8hAAAAAAAAAADHWQC+8fHx/30Az5wAAAAA/1sAAAD3/wDQ//////+iAAISEhISEhISEhIAyfrt7e10AM+cAAAAAP+eEhKv/nAAM//IyNH/AAAb////////////AMm4BAAAAADPnAAAAAD/////9L8dADP/AAAp/wAAEqSkpMf/v6SkpADJuAQAAAAAz5wAAAAA/8SkpIMNAABS/wAAQv8UAAAAAABI/zEAAAAAydEkHh9bSs+cAAAAAP9bAAAAAACkzP+kpMT/sqQAAAAALf8WAAAAAMn3vLm65ZXPnAAAAAD/WwAAAAAA////////////AAAAAC3/FgAAAADJ////+64gz5wAAAAA/1sAAAAAABISEhISEhISEgAAAAAt/xYAAAAADhISEhILAKJ6AAAAABIGAAAAAAA="],["map","녹아웃",3,"AOH+KwMAAAAAAAAAAAAAAGvUz1kAADayy04AABqB7//////93VUAAADh/ikCAAAAAAAAAAAAAIvv+vrkawA1scpMADK28fPEhoaU7vvnfwAA4f4pAgAAAAAAAAAAAG3ezG2c9aQnNK/KTABL9dpgIhUVGDKA/dIAAOH+u7Cvr6+vr7GDIwCb+n8TN7LjajOuyksAPdX0xoxYV1+g2PqjAADh/vn4+Pj4+Pj520EJp/9pAAmL/IUyrdloBxJWs+/p09LW7+aDLgAAYH6AgMP32JSFhXAgC6n3ZAAAg/+JMqzzyWoCEjxlgpu1kHpaJAYAPYydnp7R+eGtoaKWVx+o8WAAAIP/iTGr//q0VY2Mj5+yxqqajI2KPUC3vLy8vLy8vLy8vGgfp/BfAACD/4kxquWlZ2W8u7vE6/vgu7y8uEMEa29ubm5ubm5ubmYjBqX2YwABhPqEMarHRwEXQ0JCUZrQgEJDQ0EIAJednJycnJycnJyHKACe/HgLIaDlbDCqx0cAAAAAABV2tU4AAAAAAAC5wMDAv7/AwM3z7UgAdeOxWYbhtjgwqcdGAAAIITVk7/jBQD0hCgAABAICAgAAAQItzOxHABWW8v//6GwAMKnGRQAPSJvd+eHU4fb3m0wAAAAAAAAAAAAAALrkRAAAK6Lk5HECACucuD4AS+7q5MdNClC45OjjAAAAAAAAAAAAAACopSwAAAAAAAAAAAABLkQBACJjOAIAAAAAAAQrSAA="],["vs","VS",1.6666666666666667,"JCQkJCQOAAAAAAAAAAAAAAANGyQkJBcAAAoYJCQ+ZYhyRyskJBYIAOT1////dBQAAAAAAAAAAAAAetr///+fDmCXzf/////////////EZQA3tP///99/AAAAAAAAAAAGLLL///+pZmPp/////////////////58AAJ//////nwAAAAAAAAAAIN//////YGD/////3yAAAAAAABBG5LBRAAAxkf///+20GgAAAAAAFE7m///sdyZg////7bYaAAAAAAAAAAAAAAAAAFHc+v//5D8NAAAAAFTk+//4zh0AYP/////xn2w1AAAAAAAAAAAAAAAKN+L///znVQAAACGB////sisGACNy6//////16Nvb261VDAAAAAAAAB3I9f///3AQAACf////8pIAAAAACDih4e38//////////+iRQYAAAAFI67////lhgpEvP///4UmAAAAAAAAABhLiJKSmsnu/////9KHAAAAAAB/3////7td1ff/+dJMAAAAAAAAAAAAAAAAAAUlPY3//////wAAAAAAAGD//////////98gAAAAAAAAAQcDAAAAAAAAAABg//////8AAAAAAABM0fj//////+uwGQAAAAAAWfH99btiTElJSUl6vv///+3OAAAAAAAACzrj//////+qGQQAAAAAAWD//////////////////+qYJAAAAAAAAAAQctD////cfAAAAAAAAAAOLmnK////////////5UYiEgA="],["tier","8 TIER",3.9166666666666665,"AAAlandZAAAAAAB3enx8fHx8XyZtHQAnenp6enpqES9wd3dwNgAAAAZm0N/i27YwAAAN4uPj4+Pj461U2UQBdOLi4uLizkJo2+Li4NTINQAR0td3W8j3hgAABqioyP/prqiAYfZNAYf/16ioqJQkePjjpqbJ/7wOSv+oFgBV/7IEAAA8PID6vkc8LWH2SgGF/J88PDwyBnj4rTs7Vcf/PVn/jwAAHP+yBQAAAABV9Z4NAABg9kcBhPl+AAAAAAB3+IUAAACL/W4U7aczMnP6lgAAAAAAVfWdDQAAX/VGAYL6lzIyMikAdveFAAAAgvl6Da7/8en+6DoAAAAAAFX1nQ0AAF/1RgGC//Xp6enDAHb3gwAABIf5Wg/C//79/+9fAAAAAABU9JsNAABf9UQBf//+/f391AB294EAATfJ/xxk8qc3Nzr8siAAAAAAVPSbDQAAX/VCAH/6mDc3Ny4AdvfkyMnV9JgKwuZbAAAC8s8zAAAAAFT0mQ0AAF/1QQB/+HwAAAAAAHb3//Dz/8o/AtzlVwAAAPXSOQAAAABU9JgMAABf9UAAfvh8AAAAAAB298B0er3WMACN9qA3MFr/xiUAAAAAVPSYDAAAX/VAAH37p1NTU00hdveAAAZn8ngGE9XysZ/87YoAAAAAAFT0mAwAAF/1QAB9//bs7OzgaXb3fgAANMrgIgA98P///6wAAAAAAABU9JgMAABf9T4Aff//////+5d1934AAACP/10="],["digit","8",0.8333333333333334,"AAAAAAAAAAAAAAsgNUpZYmpzd3d3d3NrZFxNNyELAAAAAAAAAAAAAAAACBkqOlN1lrjLz9TY293f4eLi4uLh397c2dTPy7iXdlY9KxoJAAAAABhJearK2ej39N3GsJuJd2RbW1tbaYWivtPf7Pn46drLq3pJGAAAOTlSg7Xm/////+a1g1IyJBUHAAAAAAshN01tl8Dq/////+CiZCYICElJYI276P/////fn2AgAAAAAAAAAAAECxIZOXGq4//////go2YoCgoAAB1XkMrq8Pb85rSCUDY1MzIyMjIyOktcbYepy+768ejevohSGwAAAAASNlt/n7rW8f/////89/Hr6enp6evx9/z/////6r+Uako1IAsAAAAAFUBrlrbL4PX///////7+/f39/f39/v7///////DTtpl5VzQRAABXV2qQtdvw9Pj95rSCUDc3Nzc3Nzc3Nzg5OlOEteb89vDq0qh+VD8/vLzE1eb389zErY1lPBQAAAAAAAAAAAABAQIgW5bS8fX5/ezFnndkZNjY3efx+vPawaiIYToTAAAAAAAAAAAAAAAAHluY1fT3+v3tyaWBb2+Dg5Kx0O/78urhy6mGY0xBNywoKy4xN0FMVnCZwuv/////6LqMXkdHAgIaTH6wz9vn8/fz8Ozex6+Yj5WcorDH3fT++/j17uPYzq99SxkAAAAAAAEBAh5Xj8jn7vX8////////////////+Ordz699SxkAAAAAAAA="],["name","혜냥 P",2.9375,"ADXJXwYAARw7DajHABxPGgEAAAAAABvJkw4FAAAABhISEhISEQoBACpi/6I3Fgl640LW/ABc/3cHAAAAAAA8//LRTAAAAFb///////ahPwTa5P//4ogJeuJC1vwAXP91BwAAAAAAOv/rukMAAABW//ivpKbF9vFV4eHh4eGVHajiQtb8AFz/dQcAAAAAADr/vx8LAAAAVv/gHQADLqr35UZKYFVGJJTw4kLW/ABc/5YMAAAQKDo+/+WkOwAAAFb/1hsAAAAx0/8QudHOUQLL/+JC1vwAXP/szMjIzta4Rf///1wAAABW/9YbAAAAD8P/hv3///QJFoTiQtb8AFz//////+i2Qzz/uxIHAAAAVv/WGwAAAGfs///LIJX8ThCE4kLW/AAAAAMNEhISEhIetYEAAAAAAFb/7C8SF2Xn/bv/vAA23MWI/uJC1vwAABpYxP/////+pDQUAAAAAABW///////95bsQ/7wANduvrf/iQtb8AAyP+uKkpKSkqvr2fQAAAAAAVv/wrqSknVYKAP/RLnbyZj+84kLW/AA1zP9lAAAAAAml/7YAAAAAAFb/1hsAAAAAAAB39sXc/x8JeuJC1vwAKLz/rjweABdKv/+2AAAAAABW/9YbAAAAAAAADo///2ECCXriQtb8AAVM2//c0sjQ4f3oJwAAAAAAVv/WGwAAAAAAAAAIEhIEAAEbOAynxQAABA9Fq8fHx4EsEAAAAAAAAAYSDwIAAAAAAAA="],["name","수바 T",2.875,"AAAAAAA+xEEAAAAAAAAPEQcAAA0SCwBpxyMAAAAAChISEhISEhISEgAAAAAD0/+nAAAAAAAFzetmAAC0+pcAhv8tAAAAAJP///////////8AAAAAR+X/YAAAAAAABc3rZgAAtPqXAIb/LQAAAABepKSm9vzOpKSkAAAAO9H//9V3OAAAAAXN62YAALT6lwCG/y0AAAAAAAAABdrxbwAAAAAJVs78vV3++cx2FwAFzfiNKCba+pcAhv8tAAAAAAAAAAXN62YAAACdy+X/vTIBPZH/8NAZBc3/69bV/PqXAIb/0sgAAAAAAAAFzetmAAAAx///ggwCAAEIRs7XGQXN///////6lwCG////AAAAAAAABc3rZgAAABgtAAAAAAAAAAAAAAAFzetmAAC0+pcAhv/atgAAAAAAAAXN62YAAAA3Nzc3Nzc3Nzc3NzcSBc3rZgAAtPqXAIb/LQAAAAAAAAAFzetmAAAA////////////////VAXN62YAALT6lwCG/y0AAAAAAAAABc3rZgAAAICAgICT7v+4gICAgCoFzfWEHh7S+pcAhv8tAAAAAAAAAAXN62YAAAAAAAAADtb/SgAAAAAABc3/3rm5+fqXAIb/LQAAAAAAAAAFzetmAAAAAAAAAADS/zQAAAAAAAXN///////6lwCG/y0AAAAAAAAABc3rZgAAAAAAAAAA0v80AAAAAAAADxISEhISEgsAaccjAAAAAAAAAAAPEQcAAAA="],["map","라데온",2.923076923076923,"6urq6urq6lgPkvaIAE3s7Ozs2gbm/jjI+1cHADSm9P/////60VAAAP39/f39/f1fDZH2iAli/f39/eoG5P00xfpXB1TB9fXMl4618PrdYgA8PDw6Zdj/YAuP9YcIYfrGPjw4BuT9MMT6VQeU96dCIxkXHzqM+sUABQUFBBfB/2AJjfWHB1/5tgUFBAbk/S7E+lQGiO/bfykLCxhg3PrEAAAAAAAGu/9gCIz1iwxe+bUAAQcO4v0swvpRBSma6uG+srK31PW3PQBYiIyMjuD/YAeM+9JqXPm0ARmfovP+KsH6TgQALlpwp+v1xHdfPAAAv/D09PT8/2AGi//6nFv4swEi8vL//yfA+kwFJzs7Q4Le7qhKOzs4B+f9momJiYkzA4j6wVFZ+LMAD3x/8f4lwPpLJ4SysbHG7fbVsrKyqTzn/SUBAAAAAAGH84QCVvizAAAABuH9JL/6Sy+Uzb2jm5ucnJydnZdF5/0jAQAAAA8Lh/KDAVT4swAAAAbh/SO/+koCXaViDgABAQECAwQEAOf9WUBAQEBjOIrygwFU+sZAQD0g4f0iv/pJAZD0hAsAAAAAAAEBAQDn/f/////88HWU8oMBVP////7qXuH9Ib75SAGO9LFOLi4uLi4vLy4AzuLk5OTk05o1feJ5AUvk5OTepwnH4hyv6UMBhOPv7+/v7+/v7+/dAAAAAAAAAAAAADhaKQAAAAAAAAAAAAIAPmUeAC1campqampqamttZQA="],["vs","VS",1.6666666666666667,"JCQkJCQOAAAAAAAAAAAAAAAPHCQkJBcAAAQSJCQtVpCQVy4kJBoMAOf2////eBgAAAAAAAAAAAAAf97///+fCDlss//////////////UijpEuf///+KCAAAAAAAAAAAINrb///+vTxzG9P///////////////64nAJ//////nwAAAAAAAAAAIN//////YFXm+///7YApAAAAAAAZruGWAAA3l////++5GgAAAAAAFVDm///tfihg/////98gAAAAAAAAAAAAAAAAAFPi+///5EUQAAAAAFbo/P/50h4AUd76///xn3pLEgMAAAAAAAAAAAALOeP///zoVgAAACiI////uDgIAAo44v/////57d/b27t1EQAAAAAAAB3J9v///3ERAACf////85MAAAAAAACJ3+j5/v/////////MdRcAAAAGKbH////niApHvv///4kpAAAAAAAAABE3eIySmLzo/////+vKAAAAAACE5P///71i2Pj/+ddOAAAAAAAAAAAAAAAAAAQcOobv/f///wAAAAAAAGD//////////+AkAgAAAAAAC04hAAAAAAAAAAAqg+3///8AAAAAAABN1Pn//////+20GgAAAAAAPa7z/9F9UElJSUlJjf////nvAAAAAAAADT/k//////+tHwQAAAAAAGD///////////////////+/VQAAAAAAAAASftb////hgQAAAAAAAAAOK1G29f//////////7YJBFwA="],["tier","8 TIER",3.9166666666666665,"AAAlandZAAAAAAB6enx8fHx8XwtSMgIOenp6enp1PA1cd3dwPgkAAAE/0N/i271RAAAA4uPj4+Pj47EzroIGKuLi4uLi34czu+Li4NbKZgYPwemHW6P6lgAAAKiovvH/saiCNseXBy7/16ioqKJcPNT/pqa88dIcHP+2IgA49sIeAAA8PGLV+FA8LTHGlwcr/6U8PDw4HDzU9Ts7TK74bx7/nAsAAPPMLwAAAAArwPAaAAAwxpUHKf+JAAAAAAA71OoAAABh6coT48NMMjb8qhMAAAAAK8DwGgAAL8WTByj/oDIyMikAOtPqAAAARNzmB4D/8en+8GUAAAAAACq/8BoAAC/Fkwcl//Xp6enDADnS6gAAAlfkyQqT//79//eIAAAAAAApvvAaAAAvxZEHI//+/f391QM40eoAAB2r/WcZ6Kk4Nzf90kYAAAAAKb7uGgAALsSRByP/ojc3Ny4BONH7yMjP774eWvuIAQAArvFsAAAAACm97hoAAC7EkQci/4kAAAAAADjR//Dz/+xgBG38iQAAAJz3dgAAAAAovO4aAAAuxJAHIf+JAAAAAAA40fN0drHwSwJE/7dCKVDQ4lQAAAAAKLzuGgAALsSQByD/r1NTU1I2ONHoAABK45oKEtT4yJHm9JoRAAAAACi87hoAAC7EkAce//bs7OzsmzjR6AAAF6P8OAA14P///8obAAAAAAAovO4aAAAuxJAHHv///////6k20OgAAABx8bI="],["digit","8",0.8333333333333334,"AAAAAAAAAAAAAAsgNUpZYmpzd3d3d3NrZFxNNyELAAAAAAAAAAAAAAAAAgUJDCVUg7HLz9TY293f4eLi4uLh397c2dTPy76plYBnSiwPAAAAABVAapW1yt/0+ezf076ihWlbW1tbZHeKnbHI3vT68ejevohSGwAABwcmZKLg/////+rAl21NNyELAAAAAAcWJTNSgK/d9vj7/ua1hFM7OwgIJ2Wj4P/////jqnE5GRILBAAAAAAAAAAAHluX0/P3+v3rwplwXFwAABtSiL7e6PH67suph21cSzoyMjIyMjM1NlCCtOb89vDqz55tPSQkAAAKHzNIaJO+6f/////89/Hr6enp6evx9/z/////8te8oYFcNxIAAAAADilEX3+kyO3///////7+/f39/f39/v7///////jq282tfEoZAAAGBiFXjsXk7PP75rWEUzo5ODc3Nzc3Nzc3N1CCtOb++/j15syxlomJSkphjrvo/fn18dKWWyACAQEAAAAAAAAAAAAUPGWNrcTc8/nu49jT019fc5vD6/369/TVmFseAAAAAAAAAAAAAAAAEjVYe5q31PH89vDq5+cyMkx/suX/////68KZcFZMQTcxLisoLDdBTGB+nLrQ3ev49N3Gr6OjAAAZS32vztjj7vX4+/703cewopyVj5ivx97s8PP39Org1ruPYjYgIAAAAAAAABlLfa/P3er4/////////////////PXu58ydbj8iGA8FAAA="],["name","밤하밍 T",3.8125,"TxEAAE8JU8kPAAABfrgAAADJOgAdT09PT08HLsY2AAABEhISEhISEv9XKi//HWn/IQAgLL3tLSUC/0kAlv/18vj/Flb9ZQAAEP//////////4trp/x1p/3AXsNv//eHBDf9JAJb5kn2P/xZW/WUAAAqkpNf9vaSk/5uAmf8daf//QLvh4eHhyA//SQCV7iUAAP8WVf1kAAAAAACG+EIAAP82ABP/HWn/sRg1RlxTRj0D/0kAle4lAAD/FlX9ZAAAAAAAfPU9AAD/r5mu/x1p/zcAAIPQzVkAAP/YmZX70MjI/xZV/WQAAAAAAHz1PQAA//z7/f8daf8hAC75///1AAD//8KV//////8WVf1kAAAAAAB89T0AAAQEBAQEBGbxHwCD+jYV+cUA/9+KAAAEDBIRDi2yLwAAAAAAfPU9AABnZ2dnZ2dnZwcAg/UABbHcAP9JAAATXr/49tJ5NwAAAAAAAHz1PQAA///q6urq8v8hAIP1AASv3AD/SQAAlf+7pKSr5v4kAAAAAAB89T0AAP+zYmJiYqL/IQCD+jEa4KYA/0kAAP++IAAACo7+cwAAAAAAfPU9AAD/qigoKCiB/yEAL//Hs/8oAP9JAAD/0VMFACSy/2QAAAAAAHz1PQAA//XW1tbW5/8hAAA+//tyAAD/SQAAcP/kysjU+OkSAAAAAAB89T0AAExMTExMTExMAgAAARISBQAAxzkAAAUSisfHxzMQAAAAAAAACRIEAAA="],["name","쭈이 Z",2.9375,"B0xMTExMCkxMTExLBAAAABAqPhEHAAAWx2sAAAAABhISEhISEhISEhb//////yP//////TIAACfo///2eAoAHf+JAAAAAFb///////////8OpMz/7qcXq9z/s6IgABLA/6yv5egzAB3/iQAAAAA3pKSkpKS/9v/XAABv/8MHADHN/ykAAABe6NYLEJD/VAId/4kAAAAAAAAAAAAAV/L0UQArzP/llAuJ//+zJQAAif90AABZ760JHf+JAAAAAAAAAAAAI8f/fgci1//i9fnM7fT3/9RTAIn/KAAAUObRDB3/iQAAAAAAAAAAB8L/jg4ATP+hGCL3/+5uEcL9NACJ/x0AAByy0Qwd/4kAAAAAAAAAAH79uCAAABtCAAAAEmgAAAAAFQAAif8eAAArwNEMHf+JAAAAAAAAAD//728AAAArNzc3Nzc3Nzc3NzcsAIn/OAAAU+nMDB3/iQAAAAAAACbj/Z0AAAAAyP//////////////zwB++Y8AAGH3nQgd/4kAAAAAACTF/6YAAAAAAGSAgICA7P/XgICAgGgAO9X/TBus/1MCHf+JAAAAAAqC9vILAAAAAAAAAAAAAMb/rwAAAAAAAASr/du3+bUfAB3/iQAAAAA/3f/2pKSkpKSkAAAAAAC8/68AAAAAAAAAI5H//78xAwAd/4kAAAAAVv///////////wAAAAAAvP+vAAAAAAAAAAAIEhIMAgAAFsdrAAAAAAYSEhISEhISEhI="],["map","마리골드",3.8461538461538463,"6urq6t9dSu5oAJLs7OzsoxCtrA8g/////////+5MAM3q6urq6urqHf39/f35jEruaAak/f39/eYPrKoPHuzs7Ozs7P3uSwvf/f39/f39/S7/1Iu2/JJJ7mcBJT1AcOjtD6qqDwUqKio4KirV7kkK4fGOjIuLjo4V/6odMvyRSO1kAAIFBjXR7Q+qqQ8AAACarQcAkt05COHTHR0dHR0dBP+fAAr8kEbtiAMAAAAsy+0PqacOO01N4+9rTHSQQAfgygAAAAAAAAD/nwAH/JBF7ddlWoyMpOvrDqimDrDIyPj718fGxn4G4MoAAAAAAAAA/58ABvyQRe39mpz09Pn/6g6mpQ52w8PDw8PDwr1lA+DmiYmJiYmJRf+fAAT8kEXts1Ci9YmJiX0OpaUOGMPDw8PDw8K1OgHf/////////4H/nwAB/JBE7V8BoeoAAAAADqWlDhWrq6urq6rY7UMBiJubm5ubm5tO/58AAPyORO1fAaDpAAAAASSlpQ4Obm5ubm1su+xCAAAAAAAAAAAAAP+3QED8jkLsXQGg7UBAQEN0paUOIP/dycnJycm5MihAQEBAQEBAQED//////I5C7F0An//////7v6SlDiD/kE9PTk5ORAyf////////////5OTk5OF/O91TAI7k5OTk0UeXlwwe7+/v7+/v7907juTk5OTk5OTk5AAAAAAAAABdAAAAAAAAAAABLCwBDm1tbW1qampdAAAAAAAAAAAAAAA="],["vs","VS",1.6666666666666667,"JCQkJCQRAwAAAAAAAAAAAAAGFCQkJB4RAgUTJCQ2YZiaZDgkJBsNAMDn////pUUAAAAAAAAAAAAAWrr///+8S0VyuP/////////////ZkUEfq/////eXAAAAAAAAAAAAAJ39///liCHI9f///////////////7ArAIHh////0XQRAAAAAAAAFZLe////YFfr/P//7ootAAAAAAAauOqbAAAAYP/////gJAIAAAAACjfi///51E1g/////98gAAAAAAAAAAAAAAAAAD2u8///7oouAAAAAEXB9v//5D8NU+L7///xn31QFwMAAAAAAAAAAAAFLOH///74XQAAAABg////4JcWAAs54//////67+Db2717EgAAAAAAABJ71P///7dYAAB/3v///58AAAAAAACJ3+r5/v/////////RexkAAAAAAJ//////phQhrP///8hpAAAAAAAAABM9e42SmL/p/////+3QAAAAAABYt////+K1yuz///9pCQAAAAAAAAAAAAAAAAQeO4jy/f///wAAAAAAAGD//////////++OLwAAAAAADFclAAAAAAAAAAAtiu7///8AAAAAAAAjcev///////nRHgAAAAAAQLX0/9SEUUlJSUlMkf////rxAAAAAAAAAB/Y/P/////EVwwAAAAAAGD////////////////////BWQAAAAAAAAAINrf/////oQMAAAAAAAAOLFq/+v//////////74xFFwA="],["tier","7 SET",3.5,"FXd3d3d3eHlODAAAAAAASHd8egMAABB8enl3eHprW216eHd3d3d3FmPi4uLi4uLirDQAAAAAkdji4+PJiQIu4+Li4uLi2MvZ4uLi4uLi4mV3//SmprHd/7wzAAAAb+bZjWuQ/HUCM//rqKioqJqKm6fA8f+2pqY3dv7dOztStf+lFgAAB7D/fycMKX0rAS//0zw8PDwzKzQ7U9P/XTs7CVHLngAALcLsdgAAAAmx/z4BAAAAAAEs/8YAAAAAAAAAAAq9/y0AAAAMWDkABFP/wTQAAAAAqf5vOSgNAAABK//RMjIyMhoAAAAIvP8tAAAAAAAAABWJ/ZwAAAAAAJPx/v+/SRMDASj/+unp6el6AAAABbv/LQAAAAAAAAA39udwAAAAAAALiO7/+vHtKgEm///9/f39iAMAAAO6/y0AAAAAAAAGVP+4FwAAAAAAABszPYb3/80BJv/SNzc3Nx0BAAADuv8tAAAAAAAAGar2lQAAAAAAAAAAAAMkV/v5AyX/xgAAAAAAAAAAA7r/LQAAAAAAACjq2lIAAAAAAAA7GAAAAAD5+QMk/8YAAAAAAAAAAAO6/y0AAAAAAAhg/8ASAAAAAAARknpbVFNa++YAI//YU1NTU1MnAAADuv8tAAAAAAAYyvadAAAAAAAAJqbx/u/s/u2bACL/++zs7OzscAAAA7r/LQAAAAAAIP/WNgAAAAAAAAA1vfr///+tAAAi/////////3kAAAG5/y0AAAA="],["name","추첨",1.8125,"AgMFBQUFE0bC/+MxBwQEBQUEAAAAAAQFBASR4fbPUQQEBAIAAIrJyT9YampqaX7L8P/0rn9nZ2lqWBUFAAlWaGdn0////qJnZ2cyAACv//+izOrq6uru/v///vbu6urq6sdBEgAUvurq6vn////y6uryjy8vvv//MU5jYmJig/X//++IaGJiYmJSFAUACU9iYmLS//K5gGJibprBwez//wAAAAENWLf5///1s5lzJwoAAAAAAAAAACF82v/2zYE4AABv3ez5//8xUYbIzOb///Dx///879XMvpQgBwAAAFKx8fv////v2705Hiswvv//8fT5////2VckERUkccL///7lhy0VScv0/P+uVxxFuv/+8nQAAK///+3dt3ctCwAAAAAAAAAAABBRew0AFUnL3psDAAAAAAApfKhYAACj7e03Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3FAABCyQ3Nzc3Nzc3Nzc3Nzc3Nzc3/////////////////////////1wABTKm/////////////////////56enp6enqa+6v/4y62enp6enp45AAUypv//pICAgICAgICAgIDX//8WFhYWFhYbLbn/6FAhFhYWFhYWCAAFMqb//2YoKCgoKCgoKDNTyv//AAAAAAAAAACp/+IpAAAAAAAAAAAABTKm///i1tbW1tbW1tbZ5Pf//wAAAAAAAAAAqf/iKQAAAAAAAAAAAAAEK0xMTExMTExMTExMTExMTEw="],["name","추첨",1.8125,"AgMEBAQEE0PB/+MxBwQEBAQEAAAAAAQEBASP4PbNUAQEBAIAAInHxzxVZ2dnZ37J7//0rn9nZ2dnVhUFAAlUZ2dn0////qJnZ2cyAACv//+gy+rq6uru/v///vbu6urq6sdAEQAUvurq6vn////y6uryjy4uvv//ME1iYmJig/X//++IaGJiYmJREwQACU9iYmLS//K4gGJibprAwOv//wAAAAELV7f5///1s5lyJQoAAAAAAAAAACF82v/2zYA3AABv3ez5//8xUIXIzOb///Dx///87tXMvpQgBwAAAFKx8fv////v2705Hiswvv//8fT5////2FQjERUkccL///7khiwUR8v0/P+sVhtDuP/+8nQAAK///+3dtnUtCwAAAAAAAAAAABBRew0AFEfL3psDAAAAAAApfKhYAACj7e03Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3FAABCiM3Nzc3Nzc3Nzc3Nzc3Nzc3/////////////////////////1wABTCk/////////////////////52dnZ2dnaW+6v/4y62dnZ2dnZ05AAUwpP//pICAgICAgICAgIDX//8VFRUVFRUaLbn/6FAgFRUVFRUVCAAFMKT//2QmJiYmJiYmJjFSyf//AAAAAAAAAACp/+IpAAAAAAAAAAAABTCk///h1dXV1dXV1dXZ5Pf//wAAAAAAAAAAqf/iKQAAAAAAAAAAAAADKUlJSUlJSUlJSUlJSUlJSUk="],["vs","VS",1.7222222222222223,"HiIkJCQXCQAAAAAAAAAAAAACHyQkJCIKAAokJCtTkJBQLCQkHw0AAHbR////yVUAAAAAAAAAAAAQQ97//+uOMj2U/////////////+ieRQAAqf////+LGwAAAAAAAAAAP9z5///WEInf////////////////sEsAADyj////9KEAAAAAAAAAF2n////IcXHW///9yU4AAAAAAB6A5HAAAAAAZOr///+6IAUAAAAAAHrz///zkR+x7P//90oNAAAAAAAAAAAAAAAAAB5t/f//7bQbAAAAADGj////lDIUdNn///3OpmwjBAAAAAAAAAAAAAAAMur7///rPgsAAACt9f///2MAAgq5///////249vbwoAHAQAAAAAAAAkrzf////9cABNh1v//82EaAAAAAGvb3PH7//////////+EGAAAAAAAAJfk////hiYw9f//88cjAAAAAAAAAAVZg5KWrub//////7YnAAAAAAAamf///+yxh/n//8MqBwAAAAAAAAAAAAAAAxM5bbD////QdAAAAAAAAGjV//////////+2AAAAAAAAPy4AAAAAAAAAAAA9////034AAAAAAAAEVf////////+bKgAAAAAKN8f/5pxZSUlJSUmd/////7YoAAAAAAAAADm89f/////IWAAAAAAAIcDx/////////////////61IAAAAAAAAAAAGJ97/////UAkAAAAAAAUbInnd///////////kjTsQAAA="],["tier","8 SET",3.4166666666666665,"AAI9d3dpAAAAAAAAAAAWVnx7XR4AAEZ7enh3eXpjW3N6d3d3d3d3FQK51eLi38KFAAAAAAA/xNvj49zPYguJ4+Li4uLi0cve4uLi4uLi4mOF9+p7YaH8zCsAAAAqrPbOg3q112QMmf/JqKioqJKKoafG+P+upqY25vuWGQVA0e1+AAAASO/RYB8YRmAsCZf/hzw8PDwvKzg7Wen/TDs7CO36bAAAGcT1oAAAAFD/tyMAAAAAAAiW/2MAAAAAAAAAAAze/xYAAACi/bc2MlL+4VwAAABJ8NhwMiAKAAAHlf+BMjIyMg0AAAAK3v8WAAAAB////er/+70AAAAAK675/+yfPA0EBZT/8enp6ek9AAAABt3/FgAAADD///3q///OAAAAAAMyrf/++PCsMgST//79/f39RwIAAATd/xYAAADT+4c2MknK9Z4AAAAACCQ3UZ/p8HAGkv+ENzc3Nw8AAAAE3f8WAAAA//ckAAAJYP/JAAAAAAAAAAwwje6iJZL/YwAAAAAAAAAABN3/FgAAAP/2AgAABkv/yQAAABEsDgAAAF3krC6S/2MAAAAAAAAAAATd/xYAAADs+Vw7KlGe96kAAAAzlG1YU1aX7pUYkf+VU1NTU1MUAAAE3f8WAAAAoOf7uZLa+stYAAAAQd34+Oz0+t9iAZD/8+zs7OzsOAAABN3/FgAAAAKQ/////+dZAAAAAA1f3f///+ZoAAGQ/////////z0AAALc/xYAAAA="],["name","추첨",1.8125,"AAMFBQUFBQms/+toIwQEBQUEAgEAAAQFBAQ2mf//ZgQEBAIAAIrJyQ5EampqaXOb3v/62ZZnZ2lqYkIXAAlWaGdns+X//6JnZ2c5CgCv//8zn+rq6uru/f/////z6urq6tyoOwAUvurq6vn////y6urqqlkZtv//DT9jYmJigOf6//SufGJiYmJYNRIACU9iYmLR//3ymWJiYqPRoeH//wAAAAAAR6bu/P/3xa2GPhEAAAAAAAAAAAonwf/99qxTAABv2Njz//8UNmyyw+D6//7+/v//9d3OyLFYHAAAADiF1PP////35L9RLSoqvP//t9v3/f//4HUwEhISV67////99FgAFcDy+f/siBISo/7+9JMsAq///7XV0ZRQHgAAAAAAAAAAAAA5bj8VABXA7L08EQAAAAATRcZzAACj7e03Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3HAgAAB03Nzc3Nzc3Nzc3Nzc3Nzc3/////////////////////////4QoAACJ/////////////////////56enp6enp6e3v/85ryenp6enp5NFAAAif//pICAgICAgICAgIDX//8WFhYWFhYWFrD/74U8FhYWFhYWCAAAAIn//4VAKCgoKCgoKCgovP//AAAAAAAAAACp/+ldGwAAAAAAAAAAAACJ///s3tbW1tbW1tbW1vL//wAAAAAAAAAAqf/pXRsAAAAAAAAAAAAAKUxMTExMTExMTExMTExMTEw="],["name","추첨",1.8125,"AAMEBAQEBQms/+plIgQEBAQEAgEAAAQEBAQ0mP//ZgQEBAIAAInHxw1CZ2dnZ3Ob3v/62JVnZ2dnX0AWAAlUZ2dnsuT//6JnZ2c5CgCv//8wnerq6uru/f/////z6urq6tymOgAUvurq6vn////y6urqqlkZtv//DD5iYmJigOf6//SufGJiYmJYNBEACU9iYmLR//3ymWJiYqPRoeH//wAAAAAAR6bu/P/3xa2GPRAAAAAAAAAAAAolwP/99qxTAABv2Njz//8SNGuyw+D6//7+/v//9d3OyLBWGwAAADeD1PP////35L9PLCoqvP//t9v3/f//4HUwEhISVqz////99FgAFcDy+P/siBISo/7+9JIqAq///7XV0ZROHAAAAAAAAAAAAAA4bD0UABXA7Lw5EAAAAAASQsVzAACj7e03Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3HAgAAB03Nzc3Nzc3Nzc3Nzc3Nzc3/////////////////////////4ImAACJ/////////////////////52dnZ2dnZ2d3v/85rudnZ2dnZ1MEwAAif//pICAgICAgICAgIDX//8VFRUVFRUVFbD/7oQ7FRUVFRUVCAAAAIn//4VAJiYmJiYmJiYmu///AAAAAAAAAACp/+lbGgAAAAAAAAAAAACJ///s3tXV1dXV1dXV1fL//wAAAAAAAAAAqf/pWxoAAAAAAAAAAAAAJ0lJSUlJSUlJSUlJSUlJSUk="],["vs","VS",1.7222222222222223,"HSIkJCQXCQAAAAAAAAAAAAACHyQkJCMKAAgeIztfh6B9X0YkJBUGAHXQ////yFUAAAAAAAAAAAAPQd7//+2ZKjWN5vr///////////7AYAAAqf////+IGAAAAAAAAAAAPtv5///WFYPa////////////////5IoAADmg////9KEAAAAAAAAAF2n////FWAe2/////2kAAAAAABpw4HsOAAAAY+n///+6HgUAAAAAAHrz///zkA5Rzv//+pw3AAAAAAAAAAAAAAAAAB1r/f//7LIbAAAAADCi////lDEGI8D////5vHc+BgAAAAAAAAAAAAAAMuj6///rOQkAAACt9f///2MAAACY6v/////46tzb1bFUEgAAAAAAAAgky/////9cABJd1f//810YAAAAAEel2+76//////////+GGwAAAAAAAJXj////hSUw9f//8sUiAAAAAAAAAAROfZKVqNTy/////8hdAAAAAAAZmP///+yvhvn//8IoBwAAAAAAAAAAAAAAAg8sQHT////79AAAAAAAAGfT//////////+2AAAAAAAAPSwAAAAAAAAAAAA9//////8AAAAAAAABUf////////+YJgAAAAAFHb//99p4UklJSUmM4v///9R/AAAAAAAAADe49P/////FVgAAAAAAFXvb/////////////////9ByAAAAAAAAAAAFJt7/////TwgAAAAAAAMUI2a9///////////21ksZCgA="]];
const maps=['라데온','녹아웃','애티튜드','폴리포이드','오디세이','옥타곤','백룡','아이올로스','컬러리스 페이트','네오 실피드','마리골드','폴스타','어센션','투혼','서킷브레이커','이클립스','라르고','데자뷰','도미네이터','레트로','샤쿠라스','버미어','시타델','플라즈마','알레그로','메트로폴리스','파이썬','폴리포이드','다크 오리진','블리츠','블루스톰','라 캄파넬라'];
 const ocr=(()=>{
   const surface=(w,h)=>{
     const c=document.createElement('canvas');c.width=w;c.height=h;
     return c.getContext('2d',{willReadFrequently:true});
   };
   const dictionary={},txt=surface(196,44);
   const nicknames=new Set([...Object.keys(roster),...first.flatMap(s=>[split(s.a)[0],split(s.b)[0]]).filter(Boolean)]);
   // 인쇄 영역의 밝기만 사용하고 사진이나 얼굴은 비교하지 않는다.
   function glyph(ctx,x,y,w,h,dark=false){
     const data=ctx.getImageData(x,y,w,h).data;
     const pixels=new Uint8Array(w*h);
     let l=w,r=-1,t=h,b=-1,count=0;
     for(let j=0;j<h;j++)for(let i=0;i<w;i++){
       const n=j*w+i,k=n*4;
       const intensity=dark==='color'?Math.min(255,(Math.max(data[k],data[k+2])-86)*2.3):dark?Math.min(255,(165-data[k+1])*2.7):Math.min(255,(Math.min(data[k],data[k+1])-135)*2.6);
       if(intensity<=0)continue;
       pixels[n]=intensity;
       if(intensity<90)continue;
       l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j);count++;
     }
     if(count<12||b-t<5||r-l<2)return;
     const W=r-l+1,H=b-t+1,vec=new Float32Array(40*14);
     for(let j=0;j<14;j++)for(let i=0;i<40;i++){
       const X=Math.max(0,(i+.5)*W/40-.5),Y=Math.max(0,(j+.5)*H/14-.5);
       const xx=Math.floor(X),yy=Math.floor(Y),a=X-xx,c=Y-yy;
       const v=(u,z)=>pixels[(t+Math.min(z,H-1))*w+l+Math.min(u,W-1)]/255;
       vec[j*40+i]=(1-c)*((1-a)*v(xx,yy)+a*v(xx+1,yy))+c*((1-a)*v(xx,yy+1)+a*v(xx+1,yy+1));
     }
     return {ratio:W/H,vec,width:W,height:H,left:l};
   }
   function add(kind,label,g){
     if(g)(dictionary[kind]??=[]).push({...g,label});
   }
   function train(kind,labels,size){
     for(const family of ['"Noto Sans KR"','"Malgun Gothic"','Arial']){
       txt.font=`900 ${size}px ${family},sans-serif`;txt.textBaseline='middle';txt.textAlign='center';
       txt.fillStyle='white';
       for(const value of labels){
         txt.clearRect(0,0,196,44);txt.fillText(value,98,22);
         add(kind,value,glyph(txt,0,0,196,44));
       }
     }
   }
   function init(){
     if(dictionary.name)return;
     train('name',['추첨',...[...nicknames].flatMap(n=>['T','P','Z'].map(r=>n+' '+r))],18);
     train('map',maps,14);
     train('tier',[...Array.from({length:10},(_,i)=>i+' TIER'),...Array.from({length:8},(_,i)=>(i+1)+' SET')],16);
     train('score',Array.from({length:100},(_,i)=>''+i),24);
     train('digit',Array.from({length:10},(_,i)=>''+i),16);
     train('vs',['VS'],24);
     if(typeof learned!=='undefined')for(const [kind,v,ratio,encoded] of learned){
       add(kind,v,{ratio,vec:Float32Array.from(atob(encoded),c=>c.charCodeAt(0)/255)});
     }
   }
   function guess(kind,g){
     if(!g)return {value:'',error:1,gap:0};
     const best=new Map();
     for(const c of dictionary[kind]){
       const delta=Math.abs(Math.log(c.ratio/g.ratio));
       if(delta>.37)continue;
       let s=0;
       for(let j=0;j<g.vec.length;j++){const u=g.vec[j]-c.vec[j];s+=u*u}
       const d=s/g.vec.length+delta*.19;
       if(d<(best.get(c.label)??Infinity))best.set(c.label,d);
     }
     const [one,two]=[...best].sort((a,b)=>a[1]-b[1]);
     if(!one)return {value:'',error:1,gap:0};
     return {value:one[0],error:+one[1].toFixed(3),gap:+((two?.[1]??1)-one[1]).toFixed(3)};
   }
   // Compare each Hangul syllable separately so the race letter and spacing
   // cannot dominate a short nickname. Tier and race are only soft priors.
   const letters=new Map();
   function letter(ch){
     if(!letters.has(ch)){
       const examples=[];
       for(const font of ['900 34px "Noto Sans KR",sans-serif','bold 34px "Malgun Gothic",sans-serif']){
         txt.clearRect(0,0,196,44);txt.fillStyle='white';txt.font=font;
         txt.textAlign='center';txt.textBaseline='middle';txt.fillText(ch,98,22);
         const g=glyph(txt,0,0,196,44);
         if(g)examples.push(g);
       }
       letters.set(ch,examples);
     }
     return letters.get(ch);
   }
   function distance(g,h){
     if(!g||!h)return 1;
     let d=0;
     for(let i=0;i<560;i++){const v=g.vec[i]-h.vec[i];d+=v*v}
     return d/560+Math.abs(Math.log(g.ratio/h.ratio))*.055;
   }
   function readPlayer(ctx,x,y,ink,tier,old,half=45){
     if(!ink||ink.width<28||ink.height<10||old.error<.022)return old;
     const count=Math.round((ink.width-15)/16);
     if(count<1||count>5)return old;
     const start=x-half+ink.left,end=start+ink.width;
     const tail=glyph(ctx,end-13,y,14,24);
     const cost=(g,ch)=>Math.min(1,...letter(ch).map(h=>distance(g,h)));
     const races=['P','Z','T'].map(r=>[r,cost(tail,r)]).sort((a,b)=>a[1]-b[1]);
     const race=races[0][0];
     const stride=16;
     const parts=Array.from({length:count},(_,i)=>{
       const l=start+i*stride,r=l+16;
       return glyph(ctx,l,y,r-l,24);
     });
     const candidates=[];
     for(const [nick,info] of Object.entries(roster)){
       if(nick.length!==count)continue;
       let d=0;
       for(let i=0;i<count;i++)d+=cost(parts[i],nick[i]);
       d=d/count+(info.race===race?0:.034)+(info.tier===tier?0:.039);
       candidates.push([nick,d]);
     }
     candidates.sort((a,b)=>a[1]-b[1]);
     if(!candidates.length)return old;
     const [best,second]=candidates,gap=(second?.[1]??1)-best[1];
     const exact=old.error<.085&&(old.value===best[0]+' '+race||!roster[split(old.value)[0]]);
     if(exact)return old;
     const reliable=best[1]<.29&&gap>.02&&races[0][1]<.19;
     return {value:best[0]+' '+race,error:reliable ? .06 : best[1]<.305 ? .15 : 1,gap};
   }


   function mainFields(ctx,i){
     const x=mainX(i);
     return {tier:glyph(ctx,x-40,184,80,25,'color'),a:glyph(ctx,x-51,425,102,25),b:glyph(ctx,x-51,745,102,25),
       x:glyph(ctx,x-70,494,51,29,'color'),y:glyph(ctx,x+19,494,51,29,'color'),
       vs:glyph(ctx,x-17,494,34,29),map:glyph(ctx,x-43,809,86,28)};
   }
   let mainReady;
   async function readMain(ctx){
     init();
     if(!mainReady)mainReady=(async()=>{
       const res=await fetch(mainPhoto);
       if(!res.ok)throw Error('본선 인식용 사진을 불러오지 못했습니다.');
       const ref=await createImageBitmap(await res.blob()),sample=surface(1920,1080);
       sample.drawImage(ref,0,0,1920,1080);ref.close();
       mainCards.forEach(([tier,a,x,y,b,map],i)=>{
         const g=mainFields(sample,i);
         for(const [k,v] of Object.entries({tier:tier+' TIER',a,b,x:String(x),y:String(y),map,vs:'VS'}))
           add('main'+({a:'name',b:'name',x:'score',y:'score'}[k]||k),v,g[k]);
       });
     })().catch(e=>{mainReady=null;throw e});
     await mainReady;
     const rows=Array.from({length:8},(_,i)=>{
       const fields=mainFields(ctx,i),r={};
       for(const [k,g] of Object.entries(fields)){
         const kind=({a:'name',b:'name',x:'score',y:'score'}[k]||k);
         let hit=guess('main'+kind,g);
         if(hit.error>.055)hit=guess(kind,g);
         r[k]=hit;
       }
       for(const k of ['a','b'])if(r[k].error>.055)r[k]=readPlayer(ctx,mainX(i),k==='a'?425:745,fields[k],r.tier.value.split(' ')[0],r[k],51);
       return r;
     });
     if(rows.filter(r=>r.vs.error<.21).length<5)throw Error('본선 대진표의 VS 위치를 확인할 수 없습니다.');
     return rows;
   }
   async function read(blob){
     const image=await createImageBitmap(blob);
     if(Math.abs(image.width/image.height-16/9)>.065||image.width<920){image.close();throw Error('가로 920px 이상인 16:9 전체 엔트리 사진을 선택하세요.')}
     const ctx=surface(1920,1080);
     ctx.drawImage(image,0,0,1920,1080);image.close();
     if(isMainGraphic(ctx))return readMain(ctx);
     const columns=Array.from({length:8},(_,i)=>{
       const x=204+216*i+(i>4?1:0);
       return {
         tier:glyph(ctx,x-32,149,64,21),
         digit:glyph(ctx,x-28,150,15,19),
         a:glyph(ctx,x-45,374,90,24),
         b:glyph(ctx,x-45,650,90,24),
         x:glyph(ctx,x-66,426,47,27,true),
         y:glyph(ctx,x+19,426,47,27,true),
         vs:glyph(ctx,x-17,426,34,27,true),
         map:glyph(ctx,x-32,708,64,21)
       };
     });
     init();
     const rows=columns.map(col=>Object.fromEntries(Object.entries(col).map(([k,g])=>[k,guess(({a:'name',b:'name',x:'score',y:'score'})[k]||k,g)])));
     if(rows.filter(r=>r.vs.error<.21&&r.tier.error<.26).length<5)throw Error('뉴드림컵 8세트 엔트리 양식을 찾지 못했습니다. 잘리지 않은 원본을 사용하세요.');
     for(const [i,r] of rows.entries()){
       if(r.tier.value==='KING'&&r.tier.error<.09)r.tier={value:'킹 TIER',error:0,gap:1};
       else if(!r.tier.value.endsWith('SET')&&(r.tier.error>.07||r.digit.error<.025&&r.tier.error>.009))r.tier={...r.digit,value:r.digit.value+' TIER'};
       if(r.tier.value.endsWith('SET')||r.vs.error>.21)continue;
       const x=204+216*i+(i>4?1:0),tier=r.tier.value.split(' ')[0];
       r.a=readPlayer(ctx,x,374,columns[i].a,tier,r.a);
       r.b=readPlayer(ctx,x,650,columns[i].b,tier,r.b);
     }
     return rows;
   }
   return {read};
 })();

let scanRun=0;
 function recognize(){
   const host=$('reader'),run=++scanRun;
   if(!host||!photo)return;
   host.innerHTML='<strong>8세트 사진을 읽고 있습니다…</strong>';
   const current=photo,valid=()=>run===scanRun&&photo===current&&host.isConnected;
   setTimeout(async()=>{
     if(!valid())return;
     try{
       const data=await ocr.read(current instanceof Blob?current:await fetch(photoURL(idOf(),current)).then(res=>res.blob()));
       if(!valid())return;
       const field=(box,k)=>box.querySelector('[data-k="'+k+'"]');
       const keys=['tier','map','a','ar','x','b','br','y'];
       const reverse=reverseCardRows(idOf());
       const detected=data.map((raw,i)=>{
         const r=reverse?{...raw,a:raw.b,b:raw.a,x:raw.y,y:raw.x}:raw;
         const bye=['부전승','부전패'];
         if(bye.includes(r.a.value)&&bye.includes(r.b.value)&&r.a.value!==r.b.value&&Math.max(r.a.error,r.b.error)<.085){
           const slot=r.tier.value.endsWith(' SET')&&r.tier.error<.07?parseInt(r.tier.value,10):0;
           return {bye:true,slot,values:{tier:'',map:'',a:r.a.value,b:r.b.value,ar:'',br:'',x:'',y:''}};
         }
         const draw=r.a.value==='추첨'&&r.b.value==='추첨'&&r.a.error<.24&&r.b.error<.24;
         if(draw){
           const slot=r.tier.error<.07&&r.tier.value.endsWith(' SET')?parseInt(r.tier.value,10):0;
           return {draw:true,slot,values:{}};
         }
         const [a,ar]=split(r.a.value),[b,br]=split(r.b.value);
         const uncertain=(g,max=.18,gap=.01)=>g.error>max||g.gap<gap;
         const known=g=>g.error<.09||(g.error<.18&&g.gap>.018);
         const left=a&&ar&&known(r.a),right=b&&br&&known(r.b)&&(!left||a!==b);
         const namesOK=left&&right;
         const pointsOK=r.x.error<.22&&r.y.error<.22;
         const values={
           tier:r.tier.error<.23&&r.tier.value.endsWith('TIER')?r.tier.value.split(' ')[0]:'',
           map:r.map.error<.255?r.map.value:'',
           a:left?a:'',ar:left?ar:'',b:right?b:'',br:right?br:'',
           x:pointsOK?r.x.value:'',y:pointsOK?r.y.value:''
         };
         const check=!namesOK||r.a.error>.09||r.b.error>.09||!pointsOK||!values.tier||!values.map||uncertain(r.a)||uncertain(r.b)||uncertain(r.map,.2)||uncertain(r.tier)||uncertain(r.x,.19,.009)||uncertain(r.y,.19,.009);
         return {values,check};
       });
       const snapshot=i=>{
         const box=$('lines').children[i];
         return [...keys.map(k=>box?field(box,k).value:''),box?.querySelector('.slot').value||''];
       };
       const protectedRow=i=>{
         const box=$('lines').children[i];
         return box&&(box.querySelector('.kind').value!=='normal'||box.querySelector('.out:checked'));
       };
       // A manually entered lineup may have a different row order. Reserve exact pairs first.
       const previous=detected.map((_,i)=>snapshot(i));
       const patterns=Array(detected.length).fill(null),remaining=[];
       for(const item of detected){
         const f=item.values;
         const j=f.a&&f.b?previous.findIndex((row,i)=>!patterns[i]&&row[2]===f.a&&row[5]===f.b):-1;
         if(j<0)remaining.push(item);
         else patterns[j]=item;
       }
       for(let i=0;i<patterns.length;i++)if(!patterns[i])patterns[i]=remaining.shift();
       const busySlot=(i,n)=>n&&[...$('lines').querySelectorAll('.slot')].some((el,j)=>j!==i&&+el.value===n);
       const table=patterns.map((v,i)=>{
         if(v.draw){
           if(!v.slot||protectedRow(i)||row(idOf()).sets[i]?.win||previous[i].some(Boolean)||busySlot(i,v.slot))
             return `<div class="readrow"><b>${i+1}대진</b><span>추첨 · 기존 입력 유지</span></div>`;
           return `<label class="readrow"><input type="checkbox" data-index="${i}" checked><b>${v.slot}세트</b><span>추첨</span></label>`;
         }
         if(v.bye){
           const same=previous[i][2]===v.values.a&&previous[i][5]===v.values.b;
           const locked=protectedRow(i)||row(idOf()).sets[i]?.win||previous[i].some((value,j)=>value&&(!same||j!==2&&j!==5))||busySlot(i,v.slot);
           return `<label class="readrow"><input type="checkbox" data-index="${i}" ${locked?'disabled':'checked'}><b>${v.slot?v.slot+'세트':(i+1)+'대진'}</b><span>${v.values.a} · ${v.values.b}<small>승패는 저장 후 직접 지정</small></span><small>${locked?'기존 입력 보호':''}</small></label>`;
         }
         const f=v.values,conflict=previous[i].slice(0,keys.length).some((s,j)=>s&&f[keys[j]]&&f[keys[j]]!==s);
         const changed=['a','b'].some(k=>previous[i][keys.indexOf(k)]&&previous[i][keys.indexOf(k)]!==f[k]);
         const stale=changed&&f.x===''&&['x','y'].some(k=>previous[i][keys.indexOf(k)]);
         const locked=protectedRow(i)||row(idOf()).sets[i]?.win||!Object.values(f).some(Boolean)||((!f.a||!f.b)&&previous[i].slice(2,8).some(Boolean))||stale;
         const note=protectedRow(i)?'변경 대진 보호':locked?(stale||!f.a||!f.b?'직접 입력':'승자 지정됨'):conflict?'기존 값 변경':!f.a||!f.b?'일부 인식':v.check?'확인 필요':'';
         return `<label class="readrow ${note?'warn':''}"><input type="checkbox" data-index="${i}" ${locked?'disabled':note?'':'checked'}><b>${i+1}대진</b><span>${esc(f.a||'?')} ${f.ar}　${f.x||'?'} : ${f.y||'?'}　${esc(f.b||'?')} ${f.br}<small>${esc(f.tier||'?')}티어 · ${esc(f.map||'맵 미확인')}</small></span><small>${note}</small></label>`;
       }).join('');
       host.innerHTML=`<strong>사진 인식 결과</strong><p>${reverse?"사진 위 "+label(idOf(),1)+" · 아래 "+label(idOf(),0)+" → 화면 왼쪽 "+label(idOf(),0)+" · 오른쪽 "+label(idOf(),1):"사진 위 "+label(idOf(),0)+" · 아래 "+label(idOf(),1)}. 선수와 전적을 확인한 뒤 반영하세요.</p>${table}<div class="tools"><button type="button" id="applyRead" class="primary">선택한 대진 반영</button><button type="button" id="skipRead">사진만 첨부</button></div><small id="readMsg" role="status"></small>`;
       const dismiss=msg=>{host.innerHTML=`<strong>${msg}</strong> <button type="button" id="again">다시 인식</button>`;$('again').onclick=recognize};
       $('skipRead').onclick=()=>dismiss('사진만 첨부합니다. 저장을 눌러 주세요.');
       $('applyRead').onclick=()=>{
         const indices=[...host.querySelectorAll('input:checked')].map(n=>+n.dataset.index);
         if(!indices.length){$('readMsg').textContent='먼저 반영할 대진을 체크하세요.';return}
         if(indices.some(i=>protectedRow(i)||busySlot(i,patterns[i].slot)||JSON.stringify(snapshot(i))!==JSON.stringify(previous[i]))){
           dismiss('수정한 칸을 보호했습니다. 다시 인식해서 비교하세요.');return;
         }
         for(const i of indices){
           while($('lines').children.length<=i)$('lines').insertAdjacentHTML('beforeend',line({},$('lines').children.length));
           const box=$('lines').children[i];
           const vals=patterns[i].values;
           for(const k of keys)if(vals[k]!=null&&vals[k]!=='')field(box,k).value=vals[k];
           if(patterns[i].slot)box.querySelector('.slot').value=String(patterns[i].slot);
           box.classList.add('scanned');
         }
         syncSlots();dismiss('선택한 대진을 입력칸에 반영했습니다. 확인한 뒤 저장하세요.');
         $('lines').scrollIntoView({block:'start'});
       };
     }catch(e){
       if(valid())host.textContent=String(e.message).includes('사진')||String(e.message).includes('엔트리')?e.message:'사진을 읽지 못했습니다. 다른 원본을 선택하거나 직접 입력하세요.';
     }
   },40);
 }


 function edit(){
   const id=idOf(),r=row(id);
   editing=true;photo=r.photo;
   $('content').innerHTML=`<form id="form"><div class="tools"><h3>엔트리 ${r.sets.length?'수정':'등록'}</h3>${btn('cancel','취소')}${btn('save','저장','primary')}</div>
    ${manual.includes(id)?`<div class="teams">${input('left',name(id,0),'왼쪽 팀명','list="teams"')}${input('right',name(id,1),'오른쪽 팀명','list="teams"')}</div>`:''}
    <label class="attach">사진 인식 <input id="file" type="file" accept="image/png,image/jpeg,image/webp"></label><div id="photo">${photoLink(photo)}</div><div id="reader" aria-live="polite">${photo?'<button type="button" id="again">기존 사진 인식</button>':''}</div>
    <div id="lines">${Array.from({length:r.sets.length||8},(_,i)=>line(r.sets[i],i)).join('')}</div>
    <div class="tools">${btn('add','＋ 대진')}${btn('remove','− 마지막 빈 대진')}${btn('cancel','취소')}${btn('save','엔트리 저장','primary')}</div></form>`;
   $('form').onsubmit=e=>e.preventDefault();
   syncSlots();
   $('lines').onchange=e=>{
     const el=e.target,box=el.closest('.line');
     if(el.matches('.kind'))box.querySelector('.pinArea').hidden=el.value!=='pin';
     if(el.matches('.slot')){
       const other=[...$('lines').querySelectorAll('.slot')].find(v=>v!==el&&v.value&&v.value===el.value);
       if(other)other.value=el.dataset.old||'';
       syncSlots();
     }
   };
   if($('again'))$('again').onclick=recognize;
   $('file').onchange=()=>{
     const f=$('file').files[0];
     if(!f)return;
     if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>12*1024*1024){alert('12MB 이하의 PNG, JPG, WEBP 사진을 선택하세요.');$('file').value='';return}
     photo=f;$('photo').innerHTML=photoLink(photo);recognize();
   };
   $('teams').innerHTML=[4,5,11,12,15,16].map(n=>result(n)).filter(Boolean).map(n=>`<option value="${esc(n)}"></option>`).join('');
   $('lines').oninput=e=>{
     const k=e.target.dataset.k,box=e.target.closest('.players');
     if(!['a','b'].includes(k))return;
     e.target.parentElement.querySelector('.out').checked=false;
     const nick=e.target.value.trim(),found=roster[nick],field=n=>box.querySelector('[data-k='+n+']');
     field('x').value=field('y').value='';
     field(k+'r').value=found?.race||'';
     if(!field('tier').value&&found)field('tier').value=found.tier;
     for(const s of first.filter(s=>s.a)){
       const names=[split(s.a)[0],split(s.b)[0]],a=field('a').value.trim(),b=field('b').value.trim();
       if(names.includes(a)&&names.includes(b)&&a!==b){
         field('x').value=names[0]===a?s.x:s.y;field('y').value=names[0]===a?s.y:s.x;
         field('tier').value=s.tier;
       }
     }
   };
   $('form').scrollIntoView({block:'start'});
 }
 function scrollMatch(){$('details').scrollIntoView({block:'start'})}
 function act(action){
   const id=idOf(),r=row(id);
   if(!admin)return;
   if(action==='edit')return edit();
   if(action==='cancel'){
     scanRun++;editing=false;photo=undefined;render();scrollMatch();refresh();return;
   }
   if(action==='save')return submit();
   if(action==='add'){$('lines').insertAdjacentHTML('beforeend',line({},$('lines').children.length));syncSlots();return}
   if(action==='remove'){
     const last=$('lines').lastElementChild;
     if($('lines').children.length<=1||last.querySelector('.kind').value!=='normal'||last.querySelector('.out:checked')||[...last.querySelectorAll('[data-k],.slot')].some(n=>n.value)||[...$('lines').querySelectorAll('.slot')].some(n=>+n.value===$('lines').children.length)||r.sets[$('lines').children.length-1]?.memo||r.sets[$('lines').children.length-1]?.win)return alert('순서와 내용이 비어 있는 마지막 대진만 줄일 수 있습니다.');
     last.remove();syncSlots();return;
   }
   if(action.startsWith('win-')&&!r.done){
     const [,i,n]=action.split('-').map(Number);
     if(!playable(r.sets[i])&&r.sets[i].win!==n)return;
     const sets=r.sets.map((s,j)=>i===j?{...s,win:s.win===n?0:n}:s);
     return save({...r,sets},'세트 결과 반영');
   }
   if(action==='back'){ $('decision').replaceChildren();followDate();return }
   if(action==='finish'&&!r.done&&dataReady(id)){
     if(r.sets.some(s=>s.win&&!playable(s))){$('decision').textContent='변경된 대진에 이전 승패가 남아 있습니다. 체크된 선수 이름을 눌러 취소한 후 진행하세요.';return}
     const [a,b]=score(r);
     const choices=a===b?(a?[]:[1,2]):[a>b?1:2];
     const title=a!==b?`현재 ${a} : ${b} · 선택하지 않은 세트는 미진행으로 처리합니다.`:a?'동점입니다. 먼저 승부를 가른 세트의 승자를 선택하세요.':'세트 점수가 없습니다. 승리 팀만 확정하거나 취소 후 세트별 승자를 선택하세요.';
     $('decision').innerHTML=`<div class="decision">${title}<div class="tools">${choices.map(n=>btn('confirm-'+n,label(id,n-1)+' 승리 확정','primary')).join('')}${btn('back','취소')}</div></div>`;
     $('decision').scrollIntoView({block:'nearest'});
     return;
   }
   if(action.startsWith('confirm-')&&!r.done&&dataReady(id)){
     const winner=Number(action.slice(-1)),[a,b]=score(r);
     if((a||b)&&(a===b||winner!==(a>b?1:2)))return;
     phase=selected.stage;
     return save({...r,done:winner},name(id,winner-1)+' 승리 확정',()=>{
       const target=document.querySelector('.routes button');
       const node=target&&document.querySelector('.node[data-game="'+target.dataset.game+'"]');
       if(node){
         node.classList.add('advanced');
         node.scrollIntoView({block:'center'});
       }else scrollMatch();
     });
   }
   if(action==='reopen'){
     const used=Object.keys(links).find(k=>links[k].some(n=>Math.abs(n)===id)&&state.rows[k]);
     if(used)return alert('다음 경기의 엔트리가 이미 저장되어 있어 팀 변경을 잠갔습니다. 기존 엔트리와 결과는 그대로 유지됩니다.');
     if(confirm('경기 확정을 풀고 다시 수정할까요? 세트별 선택은 유지됩니다.'))save({...r,done:0},'결과 수정 가능');
   }
 }
 $('dream').addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(busy){if(b.dataset.do==='finish')pendingFinish=true;return}
   if(b.dataset.do)return act(b.dataset.do);
   if(b.dataset.hub==='clear'){resetFind();schedule();return}
   if(!b.matches('[data-hub],[data-game],[data-stage],[data-phase],[data-view],#mode'))return;
   if(b.dataset.phase){phase=+b.dataset.phase;draw();return} if(editing&&!confirm('저장하지 않은 내용을 취소하고 이동할까요?'))return;
   editing=false;
   const d=b.dataset;
   if(d.hub==='now'){resetFind();openCurrent();view='entry';render();scrollMatch();return}
   if(b.id==='mode')return switchMode();
   if(d.game!=null){
     selected=games[+d.game];phase=selected.stage||1;if(filter&&selected.stage!==filter)filter=selected.stage;
     view='entry';
   }
   if(d.stage!=null){filter=+d.stage;if(filter)phase=filter;if(filter&&filter!==selected.stage){selected=filter===matchFor(today).stage&&(!hub||(!lookup&&category==='all'))?matchFor(today):(hub&&filtered()[0]?.g)||games.find(g=>g.stage===filter);view='entry'}}
   if(hub&&d.game!=null&&!filtered().some(o=>o.g===selected))resetFind();
   if(hub&&d.view==='tree'){location.href=pageLink(false,idOf());return}
   if(d.view==='tree'){phase=selected.stage||1;draw();$('board').scrollIntoView();return} if(d.view)view=d.view;
   render();
   if(d.game!=null)scrollMatch();
 });
 window.addEventListener('beforeunload',e=>{if(editing||busy){e.preventDefault();e.returnValue=''}});
 const list=(id,items)=>`<datalist id="${id}">${items.map(v=>`<option value="${esc(v)}"></option>`).join('')}</datalist>`;
 $('dream').insertAdjacentHTML('beforeend',list('people',Object.keys(roster).sort())+list('maps',['라데온','어센션','마리골드','녹아웃'])+list('teams',[])+list('tiers',[1,2,3,4,5,6,7,8,9]));
  const query=new URLSearchParams(location.search);
  const hub=query.get('view')==='matches';
  if(query.has('game')&&games[Number(query.get('game'))])selected=games[Number(query.get('game'))];
  phase=selected.stage||1;
  function openCurrent(){
    selected=matchFor(today);
    phase=filter=selected.stage;
  }
  if(selected===matchFor(today))openCurrent();
  function orderedSchedule(){
    const items=games.filter(g=>!filter||filter===g.stage);
    // Keep past dates accessible below the upcoming schedule on the landing view.
    if(filter&&selected===matchFor(today)&&!lookup&&category==='all'){
      const i=items.indexOf(selected);
      if(i>0)return [...items.slice(i),...items.slice(0,i)];
    }
    return items;
  }
  const pageLink=(daily,id)=>'?view='+(daily?'matches':'bracket')+'&game='+id;
  const tab=document.createElement('div');
  tab.className='cupPages';
  $('board').before(tab);
  let lookup='',category='all';

  function exceptions(s){
    const m=effective(s),items=[];
    if(s.mode&&s.mode!=='normal')items.push(modes[s.mode]);
    if(s.outA||s.outB||m.outA||m.outB)items.push('불참');
    if([m.a,m.b].some(v=>['부전승','부전패'].includes(v)))items.push('부전승');
    if(!m.a&&!m.b&&(!s.mode||s.mode==='normal'))items.push('추첨');
    return items;
  }
  function info(g){
    const r=row(g.id),changes=r.sets.flatMap(exceptions),pts=score(r);
    const ready=r.sets.filter(playable).length;
    const status=events.includes(g.id)?'행사':r.done?'종료':pts.some(Boolean)?'결과 입력 중':!dataReady(g.id)?'대진 미정':ready?'엔트리 등록':r.photo?'사진 등록':'등록 대기';
    const key=[g.label,g.title,g.round,...pair(g.id),...changes,...r.sets.flatMap(s=>[s.a,s.b,s.map,s.pin?.a,s.pin?.b,s.pin?.map])].join(' ').toLowerCase().replace(/\s/g,'');
    return {g,r,changes,pts,ready,status,key};
  }
  function filtered(){
    return orderedSchedule().map(info).filter(o=>{
      if(!o.key.includes(lookup.toLowerCase().replace(/\s/g,'')))return false;
      switch(category){
        case 'waiting':return !o.r.done&&!o.ready&&!o.r.photo&&!events.includes(o.g.id);
        case 'active':return !o.r.done&&(o.ready||o.r.photo);
        case 'finished':return !!o.r.done;
        case 'change':return o.changes.length;
        default:return true;
      }
    });
  }
  function setupHub(){
    if(!hub)return;
    $('dream').classList.add('matchHub');
    $('filters').insertAdjacentHTML('afterend',`<div class="finder"><input type="search" id="findMatch" aria-label="경기 검색" placeholder="팀 · 선수 · 맵 검색" maxlength="45"><select id="findState" aria-label="경기 상태"><option value="all">모든 상태</option><option value="waiting">등록 대기</option><option value="active">등록·진행</option><option value="finished">경기 종료</option><option value="change">변동·추첨</option></select></div><div id="resultCount" role="status"></div>`);
    $('findMatch').oninput=e=>{lookup=e.target.value;renderDays()};
    $('findState').onchange=e=>{category=e.target.value;renderDays()};
    $('details').insertAdjacentHTML('afterbegin','<div id="stepDay"></div>');
    $('views').children[1].insertAdjacentHTML('beforebegin','<button data-view="path">진출 경로</button>');
    $('views').children[2].textContent='전체 대진표 ↗';
    $('views').after(Object.assign(document.createElement('div'),{id:'dayMeta'}));
    $('schedule').parentNode.querySelector('h2').textContent='경기 찾기';
  }
  function resetFind(){
    filter=0;lookup='';category='all';
    $('findMatch').value='';$('findState').value='all';
  }
  function renderDays(){
    const rows=filtered(),list=$('schedule');
    $('resultCount').innerHTML='총 '+rows.length+'건'+(filter||category!=='all'||lookup?'<button data-hub="clear">필터 초기화</button>':'');
    list.innerHTML=rows.map(({g,r,pts,status,changes})=>{
      const scoreLine=pts.some(Boolean)?pts.join(' : '):r.done?esc(result(g.id))+' 승':'';
      return `<button data-game="${g.id}" aria-pressed="${selected===g}"><span>${g.label}${today===g.date?' <i>오늘</i>':''}<small>${g.time||'~ 12/14'}</small></span><span><small>${g.round} ${g.title}</small>${events.includes(g.id)?'일정 안내':pair(g.id).join(' vs ')}</span><b>${scoreLine||status}${scoreLine?'<small>'+status+'</small>':''}${changes.length?'<small class="changed">변동·추첨</small>':''}</b></button>`;
    }).join('')||'<p class="notice">조건에 맞는 경기가 없습니다.</p>';
    const cur=list.querySelector('[aria-pressed=true]');
    if(cur)list.scrollTop=cur.offsetTop-(list.clientHeight-cur.offsetHeight)/2;
  }
  function pageTools(){
    tab.innerHTML=`<a href="${pageLink(false,idOf())}" ${hub?'':'aria-current="page"'}>전체 대진표</a><a href="${pageLink(true,idOf())}" ${hub?'aria-current="page"':''}>경기별 보기</a>`;
    if(!hub)return;
    const id=idOf(),{r,changes,pts,ready,status}=info(selected);
    const previous=games[id-1],next=games[id+1];
    const link=(g,dir)=>g?`<button data-game="${g.id}">${dir?'':'‹ '}${g.label}${dir?' ›':''}</button>`:'<span></span>';
    $('stepDay').innerHTML=link(previous,false)+'<button data-hub="now">'+(matchFor(today).date===today?'오늘 경기':today>games.at(-1).date?'결승전':'다가오는 경기')+'</button>'+link(next,true);
    const badges=[status];
    if(ready)badges.push('대진 '+ready+'개');
    if(pts.some(Boolean))badges.push('결과 '+(pts[0]+pts[1])+'개');
    if(!r.done&&r.sets.some(s=>playable(s)&&!s.slot))badges.push('순서 미정');
    $('dayMeta').innerHTML=events.includes(id)?'':badges.map(v=>'<span>'+v+'</span>').join('')+[...new Set(changes)].map(v=>'<span class="changed">'+esc(v)+'</span>').join('');
    if(selected===matchFor(today)&&query.has('game')&&location.protocol.startsWith('http')){
      query.delete('game');history.replaceState(null,'','?'+query);
    }
    if(location.protocol.startsWith('http')&&(query.has('game')||selected!==matchFor(today))&&query.get('game')!==String(id)){
      query.set('game',id);history.replaceState(null,'','?'+query);
    }
  }
  function pathView(id){
    const item=(k,caption)=>`<button data-game="${k}"><small>${caption} · ${games[k].label} ${games[k].time}</small><strong>${games[k].round} ${games[k].title}</strong>${events.includes(k)?'':pair(k).join(' vs ')} <b>›</b></button>`;
    let before='',after='';
    for(const [side,n] of (links[id]||[]).entries()){
      before+=n?item(Math.abs(n),n>0?'승자 진출':'패자 진출'):'<p>마범대 · A조 부전승</p>';
    }
    if(id===6)before=[4,5].map(j=>item(j,'본선 진출 · '+esc(result(j)||'미정'))).join('');
    if([7,8,9,10].includes(id))before=item(6,'조지명식에서 대진 결정');
    if([17,18].includes(id))before=[11,12,15,16].map(j=>item(j,'4강 진출 · '+esc(result(j)||'미정'))).join('');
    if(id)for(const [key,src] of Object.entries(links)){
      if(src.includes(id)||src.includes(-id))after+=item(+key,src.includes(id)?'승자 진출':'패자 진출');
    }
    if([4,5].includes(id))after=item(6,'승자 본선 진출');
    if([11,12,15,16].includes(id))after+='<p>승자는 4강에 진출합니다. 대진은 확정 후 표시됩니다.</p>'+[17,18].map(k=>item(k,'4강')).join('');
    if(id===6)after=[7,8,9,10].map(k=>item(k,'본선')).join('');
    if(!id)after=[1,2,3].map(k=>item(k,'와일드카드')).join('');
    if(id===19)after='<p>우승 · '+esc(result(id)||'미정')+'</p>';
    return '<div class="cupPath">'+(before?'<h3>이전 단계</h3>'+before:'')+'<h3>'+(id===19?'최종 결과':'다음 단계')+'</h3>'+after+'</div>';
  }
  setupHub();
 load();







})();
