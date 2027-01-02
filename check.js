window.addEventListener('error',e=>{
let box=document.getElementById('jsErrorBox');
if(!box){
box=document.createElement('pre');
box.id='jsErrorBox';
box.style='position:fixed;z-index:999999;bottom:10px;left:10px;right:10px;background:#600;color:white;padding:12px;white-space:pre-wrap;font-size:12px';
document.body.appendChild(box);
}
box.textContent='ОШИБКА JAVASCRIPT: '+e.message+'\nСтрока: '+e.lineno;
});
const supabaseClient=window.supabase?.createClient ? window.supabase.createClient(
'https://icbvqshvydwkbwzhruph.supabase.co',
'sb_publishable_b-M2s64Cp7HkryjJyg3Xhg_uzLnpO0_'
) : null;
const tg=window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
const saved=JSON.parse(localStorage.getItem('pixelWorld')||'{}');
let balance=saved.balance||0;
let hamsterCoins=saved.hamsterCoins||0;
let hamsterTaps=saved.hamsterTaps||0;
let hamsterEnergy=Math.min(1000,saved.hamsterEnergy??1000);
let hamsterEnergyTime=Date.now();
let freeSpins=saved.freeSpins??3;
let gifts=saved.gifts||0;
let lastGift=saved.lastGift||'';
let used=saved.used||[];
let boxDate=saved.boxDate||'';
let boxHistory=saved.boxHistory||[];
let marketOwned=saved.marketOwned||{titles:[],frames:[],gifts:[]};
let activeTitle=saved.activeTitle||'';
let activeFrame=saved.activeFrame||'';
let activeAvatar=saved.activeAvatar||'🎮';
const avatarOptions=['🎮','👾','🤖','🧑‍🚀','🥷','🧙','🦊','🐺','🐼','🐯','🦁','🐉','🦄','👻','💀','👽','🦖','🐸','🐵','😎'];
let boxBusy=false;

let busy=false;

async function loadHomeTop3(){
 const box=document.getElementById('homeTop3');
 if(!box)return;
 if(!supabaseClient){
  box.textContent='⚠️ Рейтинг временно недоступен';
  return;
 }
 box.textContent='⏳ Загружаем лидеров...';
 const {data,error}=await supabaseClient
  .from('players')
  .select('player_name,hamster_coins')
  .order('hamster_coins',{ascending:false})
  .limit(3);
 if(error){
  box.textContent='Не удалось загрузить рейтинг';
  return;
 }
 if(!data||!data.length){
  box.textContent='🏆 Пока нет игроков';
  return;
 }
 const medals=['🥇','🥈','🥉'];
 box.innerHTML=data.map((p,i)=>{
  const name=String(p.player_name??'Игрок').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  return '<div class="pixel-top-player '+(i===0?'first':'')+'"><span class="pixel-top-medal">'+medals[i]+'</span><span class="pixel-top-name">'+name+'</span><span class="pixel-top-coins">🐹 '+Number(p.hamster_coins||0).toLocaleString()+'</span></div>';
 }).join('');
}

async function loadLeaderboard(){
const box=document.getElementById('leaderboard');
box.textContent='⏳ Загружаем рейтинг...';
const {data,error}=await supabaseClient
.from('players')
.select('player_name,hamster_coins')
.order('hamster_coins',{ascending:false})
.limit(100);
if(error){
box.textContent='❌ Ошибка загрузки рейтинга: '+error.message;
return;
}
if(!data.length){
box.textContent='🏆 Пока игроков нет. Стань первым!';
return;
}
box.innerHTML=data.map((p,i)=>`<div style="display:flex;justify-content:space-between;padding:10px;border-bottom:1px solid #292e50"><b>${i+1}. ${String(p.player_name).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</b><span>🐹 ${Number(p.hamster_coins).toLocaleString()}</span></div>`).join('');
}
function save(){
localStorage.setItem('pixelWorld',JSON.stringify({balance,freeSpins,gifts,lastGift,used,hamsterCoins,hamsterTaps,hamsterEnergy,boxDate,boxHistory,marketOwned,activeTitle,activeFrame,activeAvatar,playerName,playerId,registeredAt}));
document.getElementById('balance').textContent=balance;
document.getElementById('profileBalance').textContent=balance;
document.getElementById('ratingBalance').textContent=balance;
document.getElementById('giftsCount').textContent=gifts;
const marketBalance=document.getElementById('marketBalance');
if(marketBalance)marketBalance.textContent=balance;
if(typeof renderProfile==='function')renderProfile();
const info=document.getElementById('freeSpinsInfo');
if(info)info.textContent='🎁 Бесплатных попыток: '+freeSpins;
}
window.addEventListener('pagehide',()=>save());
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden')save();
});
function updateHamster(){
const level=Math.floor(hamsterCoins/1000)+1;
const progress=hamsterCoins%1000;
document.getElementById('hamsterCoins').textContent=hamsterCoins.toLocaleString();
const homeCoins=document.getElementById('homeHamsterCoins');if(homeCoins)homeCoins.textContent=hamsterCoins.toLocaleString();
const homeCoins2=document.getElementById('homeHamsterCoins2');if(homeCoins2)homeCoins2.textContent=hamsterCoins.toLocaleString();
document.getElementById('hamsterTaps').textContent=hamsterTaps.toLocaleString();
document.getElementById('hamsterEnergy').textContent=Math.floor(hamsterEnergy);
document.getElementById('hamsterEnergyFill').style.width=(hamsterEnergy/10)+'%';
document.getElementById('hamsterLevel').textContent=['🥉 БРОНЗА','🥈 СЕРЕБРО','🥇 ЗОЛОТО','💎 ПЛАТИНА'][Math.min(3,Math.floor((level-1)/5))]+' • Уровень '+level;
document.getElementById('hamsterProgress').style.width=(progress/10)+'%';
document.getElementById('hamsterNext').textContent='До следующего уровня: '+(1000-progress)+' монет';
}
function hamsterTap(){
if(hamsterEnergy<1)return;
hamsterEnergy--;
hamsterCoins+=25;
hamsterTaps++;
updateHamster();
const face=document.getElementById('hamsterFace');
face.style.transform='scale(.85) rotate(-8deg)';
setTimeout(()=>face.style.transform='',100);
save();
}
setInterval(()=>{
if(hamsterEnergy<1000){
hamsterEnergy=Math.min(1000,hamsterEnergy+1);
updateHamster();
save();
}
},1000);
function openAdminLogin(){
document.getElementById('adminPassword').value='';
document.getElementById('adminError').textContent='';
openPage('adminLogin');
}
function checkAdminPassword(){
const password=document.getElementById('adminPassword').value;
if(password==='Wertynop2206'){
openPage('adminPanel');
}else{
document.getElementById('adminError').textContent='❌ Неверный пароль!';
}
}
function adminLogout(){
openPage('home');
}
let pageHistory=[];
function openPage(id,btn,fromBack=false){
const current=document.querySelector('.page.active');
if(btn)pageHistory=[];
else if(!fromBack && current && current.id!==id)pageHistory.push(current.id);
document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
document.getElementById(id).classList.add('active');
document.querySelectorAll('nav button').forEach(b=>b.classList.remove('selected'));
if(btn)btn.classList.add('selected');
document.body.classList.toggle('home-active',id==='home');
const back=document.getElementById('globalBack');
if(back)back.style.display=id==='home'?'none':'flex';
if(id==='rating')loadLeaderboard();
if(id==='home')loadHomeTop3();
if(id==='collection')renderCollection('all');
if(id==='profile')renderProfile();
}
function goBack(){
const previous=pageHistory.pop()||'home';
openPage(previous,null,true);
}
updateHamster();
function claimGift(){
const today=new Date().toLocaleDateString();
if(lastGift===today){alert('Ты уже получил подарок сегодня!');return;}
balance+=10;gifts++;lastGift=today;save();
alert('🎁 Ты получил 10 звёзд!');
}
function spin(){
if(busy)return;
if(freeSpins>0){
freeSpins--;
}else{
if(balance<20){
alert('Недостаточно звёзд! Нужно 20 ⭐');
return;
}
balance-=20;
}
save();

busy=true;
const wheel=document.getElementById('wheelDisc');
const result=document.getElementById('wheelResult');
const btn=document.getElementById('spinBtn');
btn.disabled=true;

const prizes=[
{value:300,weight:1},
{value:5,weight:25},
{value:20,weight:10},
{value:0,weight:30},
{value:40,weight:6},
{value:10,weight:15},
{value:100,weight:3},
{value:3,weight:10}
];

let random=Math.random()*100;
let i=0;
for(;i<prizes.length-1;i++){
random-=prizes[i].weight;
if(random<0)break;
}

const prize=prizes[i].value;
const current=Number(wheel.dataset.rotation||0);
const target=current+1800+((360-(current+22.5+i*45)%360)%360);

wheel.dataset.rotation=target;
wheel.style.transform='rotate('+target+'deg)';
result.textContent='🎡 Колесо вращается...';

setTimeout(()=>{
if(prize===3){
freeSpins+=3;
result.textContent='🎉 Ты выиграл +3 бесплатные крутки!';
}else if(prize>0){
balance+=prize;
result.textContent='🎉 Твой выигрыш: '+prize+' ⭐';
}else{
result.textContent='✨ В этот раз пусто. Попробуй ещё!';
}
save();
busy=false;
btn.disabled=false;
},4600);
}
function guessNumber(){
const v=Number(document.getElementById('guess').value);
if(!Number.isInteger(v)||v<1||v>5){alert('Введи число от 1 до 5');return;}
if(v===Math.floor(Math.random()*5)+1){
balance+=5;save();
document.getElementById('guessResult').textContent='🎉 Угадал! +5 ⭐';
}else document.getElementById('guessResult').textContent='Не угадал. Попробуй ещё!';
}
function usePromo(){
const code=document.getElementById('promoInput').value.trim().toUpperCase();
const result=document.getElementById('promoResult');
if(code!=='PIXEL10'){
result.textContent='❌ Неверный промокод.';
return;
}
if(used.includes(code)){
result.textContent='⚠️ Этот промокод уже использован.';
return;
}
balance+=1000;
used.push(code);
save();
result.textContent='🎉 Получено 1000 ⭐! Твой баланс: '+balance;
}

const marketCatalog = {
 titles:[
  {id:'pro',name:'PRO',icon:'⚡',price:100,rarity:'ОБЫЧНЫЙ'},
  {id:'vip',name:'VIP',icon:'💎',price:180,rarity:'РЕДКИЙ'},
  {id:'master',name:'MASTER',icon:'🎯',price:250,rarity:'РЕДКИЙ'},
  {id:'legend',name:'LEGEND',icon:'🔥',price:350,rarity:'ЭПИЧЕСКИЙ'},
  {id:'millionaire',name:'MILLIONAIRE',icon:'💰',price:450,rarity:'ЭПИЧЕСКИЙ'},
  {id:'king',name:'KING',icon:'👑',price:600,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'mythic',name:'MYTHIC',icon:'🌌',price:800,rarity:'МИФИЧЕСКИЙ'},
  {id:'god',name:'GOD',icon:'☄️',price:1200,rarity:'МИФИЧЕСКИЙ'},
  {id:'noob',name:'NOOB',icon:'🥔',price:50,rarity:'ОБЫЧНЫЙ'},
  {id:'proplayer',name:'PRO PLAYER',icon:'🎮',price:300,rarity:'РЕДКИЙ'},
  {id:'sniper',name:'SNIPER',icon:'🎯',price:400,rarity:'ЭПИЧЕСКИЙ'},
  {id:'shadow',name:'SHADOW',icon:'🌑',price:550,rarity:'ЭПИЧЕСКИЙ'},
  {id:'dragon',name:'DRAGON',icon:'🐉',price:700,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'phoenix',name:'PHOENIX',icon:'🔥',price:850,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'wizard',name:'WIZARD',icon:'🧙',price:900,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'hacker',name:'HACKER',icon:'💻',price:650,rarity:'ЭПИЧЕСКИЙ'},
  {id:'ninja',name:'NINJA',icon:'🥷',price:500,rarity:'ЭПИЧЕСКИЙ'},
  {id:'champion',name:'CHAMPION',icon:'🏆',price:1000,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'kingdom',name:'EMPEROR',icon:'🏰',price:1400,rarity:'МИФИЧЕСКИЙ'},
  {id:'cosmic',name:'COSMIC',icon:'🪐',price:1600,rarity:'МИФИЧЕСКИЙ'},
  {id:'infinity',name:'INFINITY',icon:'♾️',price:1800,rarity:'МИФИЧЕСКИЙ'},
  {id:'overlord',name:'OVERLORD',icon:'👹',price:2000,rarity:'МИФИЧЕСКИЙ'},
  {id:'immortal',name:'IMMORTAL',icon:'🪽',price:2200,rarity:'МИФИЧЕСКИЙ'},
  {id:'million',name:'BILLIONAIRE',icon:'💸',price:1300,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'iceking',name:'ICE KING',icon:'🧊',price:1100,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'starlord',name:'STAR LORD',icon:'🌠',price:1500,rarity:'МИФИЧЕСКИЙ'},
  {id:'darklord',name:'DARK LORD',icon:'🌚',price:1700,rarity:'МИФИЧЕСКИЙ'},
  {id:'titan',name:'TITAN',icon:'🗿',price:1900,rarity:'МИФИЧЕСКИЙ'},
  {id:'universe',name:'UNIVERSE',icon:'🌌',price:2500,rarity:'МИФИЧЕСКИЙ'},
  {id:'ultimate',name:'ULTIMATE',icon:'💠',price:3000,rarity:'МИФИЧЕСКИЙ'}
 ],
 frames:[
  {id:'neon',name:'Неоновая',icon:'💜',price:150,rarity:'РЕДКАЯ'},
  {id:'gold',name:'Золотая',icon:'🌟',price:350,rarity:'ЭПИЧЕСКАЯ'},
  {id:'ice',name:'Ледяная',icon:'❄️',price:600,rarity:'ЛЕГЕНДАРНАЯ'},
  {id:'fire',name:'Огненная',icon:'🔥',price:750,rarity:'ЛЕГЕНДАРНАЯ'},
  {id:'galaxy',name:'Галактика',icon:'🌌',price:1000,rarity:'МИФИЧЕСКАЯ'},
  {id:'emerald',name:'Изумрудная',icon:'💚',price:250,rarity:'РЕДКАЯ'},
  {id:'ruby',name:'Рубиновая',icon:'❤️',price:300,rarity:'РЕДКАЯ'},
  {id:'diamond',name:'Алмазная',icon:'💎',price:500,rarity:'ЭПИЧЕСКАЯ'},
  {id:'rainbow',name:'Радужная',icon:'🌈',price:700,rarity:'ЛЕГЕНДАРНАЯ'},
  {id:'shadowframe',name:'Теневая',icon:'🌑',price:450,rarity:'ЭПИЧЕСКАЯ'},
  {id:'electric',name:'Электрическая',icon:'⚡',price:650,rarity:'ЛЕГЕНДАРНАЯ'},
  {id:'ocean',name:'Океан',icon:'🌊',price:400,rarity:'ЭПИЧЕСКАЯ'},
  {id:'sunset',name:'Закат',icon:'🌅',price:550,rarity:'ЭПИЧЕСКАЯ'},
  {id:'toxic',name:'Токсичная',icon:'☢️',price:800,rarity:'ЛЕГЕНДАРНАЯ'},
  {id:'cyber',name:'Кибер',icon:'🤖',price:900,rarity:'ЛЕГЕНДАРНАЯ'},
  {id:'royal',name:'Королевская',icon:'👑',price:1100,rarity:'МИФИЧЕСКАЯ'},
  {id:'crystal',name:'Кристальная',icon:'🔮',price:950,rarity:'ЛЕГЕНДАРНАЯ'},
  {id:'lava',name:'Лава',icon:'🌋',price:850,rarity:'ЛЕГЕНДАРНАЯ'},
  {id:'moon',name:'Лунная',icon:'🌙',price:1200,rarity:'МИФИЧЕСКАЯ'},
  {id:'uniframe',name:'Вселенная',icon:'🪐',price:1500,rarity:'МИФИЧЕСКАЯ'}
 ],
 gifts:[
  {id:'rose',name:'Роза',icon:'🌹',price:50,rarity:'ОБЫЧНЫЙ'},
  {id:'bear',name:'Мишка',icon:'🧸',price:100,rarity:'ОБЫЧНЫЙ'},
  {id:'heart',name:'Сердце',icon:'💝',price:150,rarity:'РЕДКИЙ'},
  {id:'star',name:'Звезда',icon:'⭐',price:200,rarity:'РЕДКИЙ'},
  {id:'box',name:'Подарочная коробка',icon:'🎁',price:300,rarity:'ЭПИЧЕСКИЙ'},
  {id:'crown',name:'Корона',icon:'👑',price:500,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'cake',name:'Торт',icon:'🎂',price:120,rarity:'ОБЫЧНЫЙ'},
  {id:'flower',name:'Букет',icon:'💐',price:180,rarity:'РЕДКИЙ'},
  {id:'diamondgift',name:'Алмаз',icon:'💎',price:400,rarity:'ЭПИЧЕСКИЙ'},
  {id:'rocket',name:'Ракета',icon:'🚀',price:350,rarity:'ЭПИЧЕСКИЙ'},
  {id:'trophy',name:'Кубок',icon:'🏆',price:600,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'unicorn',name:'Единорог',icon:'🦄',price:450,rarity:'ЭПИЧЕСКИЙ'},
  {id:'planet',name:'Планета',icon:'🪐',price:550,rarity:'ЭПИЧЕСКИЙ'},
  {id:'firegift',name:'Огонь',icon:'🔥',price:250,rarity:'РЕДКИЙ'},
  {id:'cookie',name:'Печенье',icon:'🍪',price:80,rarity:'ОБЫЧНЫЙ'},
  {id:'pizza',name:'Пицца',icon:'🍕',price:130,rarity:'ОБЫЧНЫЙ'},
  {id:'controller',name:'Геймпад',icon:'🎮',price:280,rarity:'РЕДКИЙ'},
  {id:'headphones',name:'Наушники',icon:'🎧',price:320,rarity:'ЭПИЧЕСКИЙ'},
  {id:'medal',name:'Медаль',icon:'🥇',price:500,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'castle',name:'Замок',icon:'🏰',price:700,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'dragonGift',name:'Дракон',icon:'🐉',price:900,rarity:'МИФИЧЕСКИЙ'},
  {id:'magic',name:'Магический шар',icon:'🔮',price:650,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'comet',name:'Комета',icon:'☄️',price:800,rarity:'ЛЕГЕНДАРНЫЙ'},
  {id:'universeGift',name:'Вселенная',icon:'🌌',price:1200,rarity:'МИФИЧЕСКИЙ'},
  {id:'treasure',name:'Сундук сокровищ',icon:'🗝️',price:1000,rarity:'МИФИЧЕСКИЙ'}
 ]
};
let marketCategory='titles';

function showMarket(category){
 marketCategory=category;
 const area=document.getElementById('marketItems');
 if(!area||!marketCatalog[category])return;
 const names={titles:'✨ ТИТУЛЫ',frames:'🖼️ РАМКИ',gifts:'🎁 ВИРТУАЛЬНЫЕ ПОДАРКИ'};
 const themes={titles:'linear-gradient(145deg,#573b9c,#202653)',frames:'linear-gradient(145deg,#087e91,#172b54)',gifts:'linear-gradient(145deg,#a43f79,#39234f)'};
 area.innerHTML='<h3>'+names[category]+'</h3><div class="market-grid">'+marketCatalog[category].map(item=>{
  const owned=marketOwned[category].includes(item.id);
  const active=category==='titles'?activeTitle===item.id:category==='frames'?activeFrame===item.id:false;
  let action='';
  if(owned){
   if(category==='gifts')action='<button class="action" disabled>✅ В коллекции</button>';
   else action='<button class="action" onclick="equipMarketItem(\''+category+'\',\''+item.id+'\')">'+(active?'✅ Установлено':'Надеть')+'</button>';
  }else action='<button class="action" onclick="buyMarketItem(\''+category+'\',\''+item.id+'\')">Купить · '+item.price+' ⭐</button>';
  return '<div class="market-product"><div class="market-art" style="background:'+themes[category]+'"><span>'+item.icon+'</span></div><b>'+item.name+'</b><span class="market-rarity">'+item.rarity+'</span><div class="market-price">⭐ '+item.price+'</div>'+action+'</div>';
 }).join('')+'</div>';
}

function buyMarketItem(category,id){
 const item=marketCatalog[category]?.find(x=>x.id===id);
 if(!item||marketOwned[category].includes(id))return;
 if(balance<item.price){alert('Недостаточно ⭐!');return;}
 balance-=item.price;
 marketOwned[category].push(item.id);
 if(category==='gifts')gifts++;
 save();
 showMarket(category);
 alert('🎉 '+item.name+' добавлен в твой профиль!');
}

function equipMarketItem(category,id){
 if(!marketOwned[category]?.includes(id))return;
 if(category==='titles')activeTitle=id;
 if(category==='frames')activeFrame=id;
 save();
 showMarket(category);
}

let collectionCategory='all';
let collectionRarity='all';

function rarityKey(value){
 const map={'ОБЫЧНАЯ':'ОБЫЧНЫЙ','РЕДКАЯ':'РЕДКИЙ','ЭПИЧЕСКАЯ':'ЭПИЧЕСКИЙ','ЛЕГЕНДАРНАЯ':'ЛЕГЕНДАРНЫЙ','МИФИЧЕСКАЯ':'МИФИЧЕСКИЙ'};
 return map[value]||value;
}

function renderCollection(category,btn){
 if(category)collectionCategory=category;
 if(btn){
  document.querySelectorAll('.collection-filters button').forEach(b=>b.classList.remove('selected'));
  btn.classList.add('selected');
 }
 const categories=collectionCategory==='all'?['titles','frames','gifts']:[collectionCategory];
 const items=categories.flatMap(cat=>(marketCatalog[cat]||[])
  .filter(item=>(marketOwned[cat]||[]).includes(item.id))
  .map(item=>({...item,category:cat})));
 const count=document.getElementById('collectionCount');
 const homeCount=document.getElementById('homeCollectionCount');
 if(count)count.textContent=items.length;
 if(homeCount)homeCount.textContent='Собрано предметов: '+items.length;
 const visible=items.filter(item=>collectionRarity==='all'||rarityKey(item.rarity)===collectionRarity);
 const area=document.getElementById('collectionItems');
 if(!area)return;
 area.innerHTML=visible.length?visible.map(item=>
  '<div class="collection-item"><div class="collection-item-art">'+item.icon+'</div><b>'+item.name+'</b><span>'+item.rarity+'</span><small>'+({titles:'ТИТУЛ',frames:'РАМКА',gifts:'ПОДАРОК'}[item.category])+'</small></div>'
 ).join(''):'<div class="collection-empty">🎒 Здесь пока нет предметов с такой редкостью.</div>';
}

function filterCollectionRarity(rarity,btn){
 collectionRarity=rarity;
 document.querySelectorAll('.collection-rarities button').forEach(b=>b.classList.remove('selected'));
 if(btn)btn.classList.add('selected');
 renderCollection();
}

function copyPlayerId(){
 const value=playerId;
 if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(value).then(()=>alert('PLAYER ID скопирован!')).catch(()=>alert('Твой PLAYER ID: '+value));
 }else alert('Твой PLAYER ID: '+value);
}

function selectAvatar(index){
 if(!Number.isInteger(index)||!avatarOptions[index])return;
 activeAvatar=avatarOptions[index];
 save();
}
function renderAvatarGallery(){
 const gallery=document.getElementById('avatarGallery');
 if(!gallery)return;
 gallery.innerHTML=avatarOptions.map((avatar,index)=>'<button type="button" class="avatar-option '+(avatar===activeAvatar?'selected':'')+'" onclick="selectAvatar('+index+')">'+avatar+'</button>').join('');
}
function renderProfile(){
 const avatarEl=document.getElementById('profileAvatar');
 if(avatarEl)avatarEl.textContent=activeAvatar;
 renderAvatarGallery();
 const title=marketCatalog.titles.find(x=>x.id===activeTitle);
 const frame=marketCatalog.frames.find(x=>x.id===activeFrame);
 const titleText=title?title.icon+' '+title.name:'Нет';
 const frameText=frame?frame.icon+' '+frame.name:'Стандартная';
 const titleEl=document.getElementById('activeTitle');
 const profileTitle=document.getElementById('profileTitle');
 const frameEl=document.getElementById('activeFrame');
 if(titleEl)titleEl.textContent=titleText;
 if(profileTitle)profileTitle.textContent=titleText;
 if(frameEl)frameEl.textContent=frameText;
 ['profileBalance','profileBalance2','marketBalance'].forEach(id=>{
  const el=document.getElementById(id);
  if(el)el.textContent=balance;
 });
 const giftsCount=document.getElementById('giftsCount');
 if(giftsCount)giftsCount.textContent=marketOwned.gifts.length;
 const renderList=(id,category)=>{
  const el=document.getElementById(id);
  if(!el)return;
  const items=marketCatalog[category].filter(x=>marketOwned[category].includes(x.id));
  el.innerHTML=items.length?items.map(x=>'<span class="collection-chip">'+x.icon+' '+x.name+'</span>').join(''):'Пока пусто';
 };
 renderList('myTitles','titles');
 renderList('myFrames','frames');
 renderList('myGifts','gifts');
 const idName=document.getElementById('playerIdName');
 const idValue=document.getElementById('playerIdValue');
 const idDate=document.getElementById('playerRegisteredAt');
 if(idName)idName.textContent=playerName||tg?.initDataUnsafe?.user?.first_name||'Игрок';
 if(idValue)idValue.textContent=playerId;
 if(idDate)idDate.textContent=registeredAt;
 const total=['titles','frames','gifts'].reduce((sum,cat)=>sum+(marketOwned[cat]||[]).length,0);
 const homeCount=document.getElementById('homeCollectionCount');
 if(homeCount)homeCount.textContent='Собрано предметов: '+total;
}
function buy(cost){
if(balance<cost){alert('Недостаточно звёзд!');return;}
balance-=cost;save();alert('Покупка оформлена!');
}
let playerName=saved.playerName||'';
let playerId=saved.playerId||('PW-'+Date.now().toString(36).toUpperCase()+'-'+Math.floor(100+Math.random()*900));
let registeredAt=saved.registeredAt||new Date().toLocaleDateString('ru-RU');
function savePlayerName(){
 const input=document.getElementById('playerNameInput');
 const name=input.value.trim().replace(/\\s+/g,' ');
 if(name.length<2){alert('Имя должно содержать минимум 2 символа');return;}
 playerName=name.slice(0,18);
 save();
 document.getElementById('nameModal').classList.remove('show');
 document.getElementById('username').textContent=playerName;
}
document.getElementById('username').textContent=playerName||tg?.initDataUnsafe?.user?.first_name||'Игрок';
if(!playerName){
 document.getElementById('nameModal').classList.add('show');
}
showMarket('titles');
renderProfile();
save();




const boxPrizes = [
  {type:'stars',icon:'⭐',name:'10',amount:10,label:'Звёзды'},
  {type:'stars',icon:'⭐',name:'25',amount:25,label:'Звёзды'},
  {type:'stars',icon:'🌟',name:'50',amount:50,label:'Звёзды'},
  {type:'stars',icon:'🌟',name:'100',amount:100,label:'Звёзды'},
  {type:'stars',icon:'💎',name:'250',amount:250,label:'Звёзды'}
];

function chooseBoxPrize(){
  const roll=Math.random();

  if(roll<0.70){
    return {...boxPrizes[Math.floor(Math.random()*boxPrizes.length)]};
  }

  const categories=['titles','frames','gifts'];
  const categoryRoll=Math.random();
  const category=categoryRoll<0.25?'titles':categoryRoll<0.50?'frames':'gifts';
  const items=marketCatalog[category]||[];

  if(items.length){
    const item=items[Math.floor(Math.random()*items.length)];
    return {
      type:'item',
      category,
      item,
      icon:item.icon,
      name:item.name,
      label:category==='titles'?'Титул':category==='frames'?'Рамка':'Подарок'
    };
  }

  return {...boxPrizes[Math.floor(Math.random()*boxPrizes.length)]};
}

function renderBox(){
  const history=document.getElementById('boxHistory');
  const status=document.getElementById('boxStatus');
  const button=document.getElementById('boxSpinBtn');
  if(!history||!status||!button)return;

  history.innerHTML=boxHistory.length
    ?boxHistory.slice(0,10).map(x=>'<div style="padding:9px;border-bottom:1px solid #ffffff18">🎁 '+x.date+' — '+(x.text||('+'+x.reward+' ⭐'))+'</div>').join('')
    :'Пока открытий нет.';

  button.disabled=boxBusy;
  button.textContent=boxBusy?'⏳ ОТКРЫВАЕМ...':'🎁 ОТКРЫТЬ ЗА 100 ⭐';
  if(!boxBusy)status.textContent='🎁 Нажми кнопку, чтобы открыть бокс.';
}

function spinBox(){
  if(boxBusy)return;

  if(balance<100){
    document.getElementById('boxStatus').textContent='❌ Нужно 100 ⭐.';
    return;
  }

  const reel=document.getElementById('boxReel');
  const track=document.getElementById('boxTrack');
  if(!reel||!track)return;

  const prize=chooseBoxPrize();
  const targetIndex=64;

  boxBusy=true;
  balance-=100;
  save();

  const reelItems=Array.from({length:80},()=>chooseBoxPrize());
  reelItems[targetIndex]=prize;

  track.innerHTML=reelItems.map(item=>
    '<div class="box-prize">'+item.icon+'<b>'+item.name+'</b><small>'+item.label+'</small></div>'
  ).join('');

  track.style.transition='none';
  track.style.transform='translateX(0px)';
  void track.offsetWidth;

  const target=track.children[targetIndex];
  const offset=target.offsetLeft+target.offsetWidth/2-reel.clientWidth/2;

  document.getElementById('boxStatus').textContent='✨ Колесо крутится...';
  renderBox();

  requestAnimationFrame(()=>{
    requestAnimationFrame(()=>{
      track.style.transition='transform 6s cubic-bezier(0.08,0.72,0.12,1)';
      track.style.transform='translateX(-'+Math.max(0,offset)+'px)';
    });
  });

  setTimeout(()=>{
    let resultText='';
    let resultMessage='';

    if(prize.type==='stars'){
      balance+=prize.amount;
      resultText=prize.icon+' +'+prize.amount+' ⭐';
      resultMessage='🎉 Выпало '+resultText+'!';
    }else{
      const category=prize.category;
      const item=prize.item;

      if(marketOwned[category].includes(item.id)){
        balance+=50;
        resultText='⭐ +50 звёзд (повторный предмет)';
        resultMessage='🔁 Предмет уже был в коллекции. Компенсация: 50 ⭐!';
      }else{
        marketOwned[category].push(item.id);
        if(category==='gifts')gifts++;
        resultText=item.icon+' '+item.name;
        resultMessage='🎉 Новый предмет добавлен в коллекцию: '+item.icon+' '+item.name+'!';
      }
    }

    boxHistory.unshift({
      date:new Date().toLocaleString('ru-RU'),
      text:resultText
    });
    boxHistory=boxHistory.slice(0,10);

    boxBusy=false;
    save();
    renderBox();
    document.getElementById('boxStatus').textContent=resultMessage;
  },6200);
}

renderBox();
