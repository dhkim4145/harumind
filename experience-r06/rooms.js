// R06 presentation settings. All quote content remains in the original quotes.js.
const ROOMS=Object.freeze({
 피곤함:{key:'tired',name:'낮은 의자의 휴식방',description:'몸도 마음도 지쳤을 때',icon:'☾',cut:[2,2,2,1,2,2,1],control:'불빛을 낮추며',action:'조금 더 낮추기',direction:-1,initial:62,min:18,max:85,labels:['낮게','은은하게','따뜻하게'],auto:'낮은 시점의 안락의자와 느린 커튼',ending:'불을 낮춘 방',audio:[650,.24,.035,.025]},
 불안함:{key:'anxious',name:'비를 바라보는 창가',description:'마음이 자꾸 앞서갈 때',icon:'⌑',cut:[2,1,1,2,2,2,2],control:'바깥 기척 줄이기',action:'조금 더 조용하게',direction:1,initial:35,min:0,max:100,labels:['선명하게','은은하게','고요하게'],auto:'깊은 창턱 너머 유리를 타고 흐르는 빗방울',ending:'변하지 않는 실내 빛',audio:[480,.16,0,0]},
 공허함:{key:'empty',name:'높은 창의 빈 방',description:'마음에 빈자리가 남을 때',icon:'○',cut:[1,2,1,1,2,2,2],control:'빛의 자리 옮기기',action:'다른 자리로',direction:0,initial:45,min:0,max:100,labels:['왼쪽에','가운데에','오른쪽에'],auto:'빈 바닥을 지나는 흐린 빛',ending:'채워지지 않은 여백',audio:[360,.1,.008,0]},
 쓸쓸함:{key:'lonely',name:'찻잔이 놓인 식탁',description:'가까운 온기가 생각날 때',icon:'∪',cut:[1,1,2,1,2,2,1],control:'온기 넓히기',action:'조금 더 넓게',direction:1,initial:42,min:0,max:100,labels:['찻잔 곁에','탁자 주변에','조금 넓게'],auto:'찻잔에서 올라오는 가는 김',ending:'가까운 작은 온기',audio:[420,.14,.008,.012]},
 복잡함:{key:'complex',name:'생각을 두는 작업 책상',description:'여러 생각이 겹쳐 있을 때',icon:'≋',cut:[2,1,1,1,2,2,2],control:'주변 빛 낮추기',action:'주변을 조금 더 낮추기',direction:1,initial:38,min:0,max:100,labels:['넓게','차분하게','책상 가까이'],auto:'고정된 책상 위를 지나는 그림자 하나',ending:'정리하지 않아도 되는 책상',audio:[500,.13,0,0]},
 괜찮음:{key:'okay',name:'저녁의 열린 베란다',description:'무난하게 하루를 보냈을 때',icon:'✧',cut:[2,1,2,2,1,1,1],control:'저녁빛 조절하기',action:'조금 더 따뜻하게',direction:1,initial:50,min:0,max:100,labels:['담백하게','부드럽게','따뜻하게'],auto:'작은 잎과 함께 움직이는 그림자',ending:'그대로 유지되는 균형',audio:[950,.18,.025,0]}
});
function getExperienceCopy(emotion,date=new Date()){
 const room=ROOMS[emotion];if(!room)throw new Error('Unknown emotion');
 const parts=getKoreaQuoteParts(date),dateKey=`${parts.year}-${parts.month}-${parts.day}`,timeBand=getQuoteTimeBand(null,date);
 const dayIndex=getQuoteDayIndex(dateKey,date),full=getTodayQuote(emotion,{dateKey,quoteTime:timeBand},date),lines=full.split('\n'),cut=room.cut[dayIndex];
 return Object.freeze({emotion,dateKey,dayIndex,timeBand,full,stay:lines.slice(0,cut).join('\n'),closing:lines.slice(cut).join('\n')});
}
window.HARUMIND_ROOMS=ROOMS;
