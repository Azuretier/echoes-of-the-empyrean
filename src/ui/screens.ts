import {action,act,circle,glyph,icon,key,option,rule,scrub,time,top} from './art'
import {ITEMS,SKILLS,type Game,type SaveSummary} from '../sim'
import type {Director} from '../render/director'
import type {Look} from '../hero'
import type {Prefs} from '../profile'
import emblem from '../art/emblem.svg'

const labels={
  hair:['月白の波','天翔の尾','星織り'], poses:['静かな誓い','剣の構え','翼を広げる','勝利の祈り'],
  palette:['月白','宵闇','陽炎'],lighting:['星明かり','夕映え','月夜']
}
const palettes={
  hair:['#f5e5d6','#cddeff','#d6a170','#9b4971','#693c30','#212039'],
  skin:['#ffe6dc','#ffdcc8','#f1b694','#c58765','#97593b','#683b29'],
  eyes:['#3898ac','#4354a1','#35806e','#a7702a','#7a4278','#67382a'],
  cloth:['#172856','#0d5555','#6a1537','#382662','#242328','#d2c7b7']
}
const colorNames={
  hair:['月白','氷銀','蜂蜜','藤紅','栗','夜紺'],
  skin:['白桃','象牙','杏','小麦','琥珀','褐色'],
  eyes:['碧雲','瑠璃','翡翠','金茶','紫苑','鳶'],
  cloth:['群青','孔雀','深紅','菖蒲','黒曜','白金']
}
const titleMark=`<h1 class="wordmark"><img src="${emblem}" alt="天穹の残響"><span>Echoes of the Empyrean</span></h1>`
const duration=(t:number)=>Math.floor(t/60)+'分 '+Math.floor(t%60)+'秒'
const titleCmd=(id:string,l:string,em=false)=>act(id,l,icon('star')+'<b>'+l+'</b>'+icon('star'),'titleCmd'+(em?' active':''))
export function title(save:SaveSummary|null,p:Prefs){
  return `<div class="opening scene">
   <section class="titles">
    ${titleMark}
    <nav aria-label="タイトル">
      ${save?titleCmd('continue','つづきから',true):''}
      ${titleCmd('new','旅を始める',!save)}
      ${titleCmd('atelier','星装の間')}
      ${titleCmd('settings','環境設定')}
    </nav>
    ${save?`<p class="lastSave">Lv. ${save.level}　${scrub(save.checkpoint)}　${time(save.elapsed)}${save.cleared?'　クリア済み':''}</p>`:''}
   </section>
   <div class="minor">${circle('sound',p.muted?'消音を解除':'消音',p.muted?'mute':'sound')}${circle('controls','操作方法','keys')}${circle('full','全画面を切り替える','full')}</div>
  </div>`
}
const range=(cmd:string,name:string,value:number,min=0,max=100,step=1,suffix='')=>
 `<label class="slider"><span>${name}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-range="${cmd}" aria-label="${name}"><output>${value}${suffix}</output></label>`
function chooser(label:string,id:string,items:string[],selected:number){
  return `<div class="row"><span>${label}</span><div class="variants">
    ${act(id+'-','前の'+label,icon('left'))}<b>${items[selected]}</b>${act(id+'+','次の'+label,icon('right'))}
    </div></div>`
}
function colour(label:string,id:keyof typeof palettes,l:Look){
  const slots=palettes[id].map((c,i)=>`<button type="button" class="sample" aria-pressed="${l[id]===c}" aria-label="${label}・${colorNames[id][i]}" title="${colorNames[id][i]}" data-cmd="tint:${id}:${c}" style="--tint:${c}"></button>`).join('')
  return `<div class="row"><span>${label}</span><div class="pigments">${slots}</div></div>`
}
const wardrobeTabs=['外観','顔立ち','鑑賞']
export function viewer(l:Look,tab:number,cam:Director['viewer'],starting:boolean,preset:number){
  const panel=tab===0?`
      <div class="row"><span>装い</span><div class="opts">${labels.palette.map((n,i)=>option('preset:'+i,n,i===preset)).join('')}</div></div>
      ${chooser('髪型','hair',labels.hair,l.hairStyle)}
      ${colour('髪色','hair',l)}${colour('瞳','eyes',l)}${colour('肌','skin',l)}${colour('衣装','cloth',l)}`:
    tab===1?`
      ${range('face:jaw','輪郭',Math.round(l.jaw*100),-100)}
      ${range('face:eyeSize','目の大きさ',Math.round(l.eyeSize*100),-100)}
      ${range('face:nose','鼻筋',Math.round(l.nose*100),-100)}
      ${colour('瞳','eyes',l)}${colour('肌','skin',l)}`:`
      ${chooser('照明','light',labels.lighting,cam.light)}
      ${chooser('ポーズ','pose',labels.poses,cam.pose)}
      ${range('portraitZoom','拡大',Math.round(cam.zoom*100),0,110)}
      <div class="row"><span>視点</span><div class="opts">${['正面','横顔','後ろ'].map((n,i)=>option('angle:'+i,n,Math.cos(cam.yaw+i*Math.PI/2)>.999)).join('')}</div></div>
      <div class="row"><span>撮影</span>${key('capture','画像を保存','J')}</div>`
  return `<div class="viewer scene">
     <div class="chapter">${icon('sigil')}${top('Celestial Atelier',starting?'星騎士の選択':'星装の間')}</div>
     <aside class="editor sidePanel">
       <header>${top('Lucia','星騎士　リュシア')}${circle('restoreLook','初期の姿に戻す','reset')}</header>
       <nav class="tabs">${wardrobeTabs.map((n,i)=>option('page:'+i,n,i===tab)).join('')}</nav>
       <div class="wardrobe">${panel}</div>
       ${action('commit',starting?'この姿で旅立つ':'この姿を保存')}
     </aside>
     <nav class="poseNav">
       ${act('portrait','顔を拡大',icon('face')+'顔')}
       ${act('body','全身を表示',icon('body')+'全身')}
       <i></i>
       ${act('angle:0','正面を向く',icon('rotate')+'正面')}
       ${act('pose+','次のポーズ',icon('wing')+'ポーズ')}
       ${act('light+','照明を変える',icon('star')+'照明')}
     </nav>
     <footer class="tips">${key('back','戻る','Esc')}<span>ドラッグで回転　ホイールで拡大</span>${key('hide','表示を隠す','H')}</footer>
  </div>`
}
const split=(code:string,name:string,options:string[],index:number)=>`<div class="row"><span>${name}</span><div class="opts">${options.map((n,i)=>option('setting:'+code+':'+i,n,i===index)).join('')}</div></div>`
export function settings(p:Prefs,software:boolean){
  return overlay('Options','環境設定',`
   <div class="preferences">
    ${split('quality','画質',['高','中','低'],['high','medium','low'].indexOf(p.quality))}
    ${split('dynamic','動的解像度',['オフ','オン'],+p.dynamic)}
    ${split('shake','画面の揺れ',['オフ','オン'],+p.shake)}
    ${split('autoLock','マウス視点の固定',['オフ','オン'],+p.autoLock)}
    ${range('sensitivity','視点の感度',Math.round(p.sensitivity*100),25,250,5)}
    ${rule()}
    ${range('master','全体音量',Math.round(p.master*100))}
    ${range('sound','効果音',Math.round(p.sound*100))}
    ${split('muted','消音',['オフ','オン'],+p.muted)}
    ${software?'<p class="slowNotice">動作が重い場合は、ブラウザのグラフィック アクセラレーションを有効にしてください。</p>':''}
    <div class="panelFoot">${key('full','全画面','F10')}${act('archive','セーブの移行',icon('star')+'セーブの移行','transfer')}${key('back','閉じる','Esc')}</div>
   </div>`,'options')
}
export function overlay(subtitle:string,title:string,body:string,css=''){
  return `<section class="shade"><article class="dialog ${css}" role="dialog" aria-modal="true" aria-label="${title}">${circle('back','戻る','close')}${top(subtitle,title)}${body}</article></section>`
}
export function controls(){
  const group=(lbl:string,rows:string[][])=>`<section><h3>${lbl}</h3>${rows.map(([k,n])=>`<div><span>${n}</span>${glyph(k)}</div>`).join('')}</section>`
  return overlay('Controls','操作方法',`
   <div class="manual">
    ${group('移動と飛行',[
      ['W A S D','移動'],['Z 長押し','歩く'],['マウス / ← ↑ ↓ →','視点移動'],['ホイール','カメラの距離'],['Shift','回避 ／ 長押しで疾走'],
      ['Space','ジャンプ ／ 長押しで滑空'],['F','飛行を切り替える'],['Space / X','飛行中の上昇 ／ 下降']
    ])}
    ${group('戦闘',[
      ['左クリック','通常攻撃 ／ 長押しで連撃'],['右クリック','防御 ／ 直前の防御で反撃'],['Tab','ロックオン ／ 解除'],['Shift','直前に回避して反撃の好機'],
      ['Q',SKILLS.q.name+'　突進'],['E',SKILLS.e.name+'　範囲攻撃・回復'],['R',SKILLS.r.name+'　星の雨'],['G','星露で体力を回復']
    ])}
    ${group('メニュー',[
      ['I','装備と所持品'],['C','星装の間'],['N','星図と記憶'],['P','フォトモード'],['H','画面表示の切替'],['J','画像を保存'],['M','消音'],['F10','全画面'],['Esc','メニュー ／ 戻る']
    ])}
   </div><p class="footnote">飛行は白環の参道で解放されます。視点を固定しない場合は中ボタンのドラッグでも回転できます。</p>
   ${key('back','戻る','Esc')}`,'help')
}
export function pause(game:Game){
 const actions=[['back','冒険に戻る'],['items','装備と所持品'],['chart','星図と記憶'],['atelier','星装の間'],['photo','フォトモード']]
 if(game.cleared)actions.push(['rematch','鐘守に再挑戦'])
 actions.push(['controls','操作方法'],['settings','環境設定'],['save','進行を保存'],['home','タイトルへ'])
 return overlay('Respite','旅の記録',`
   <p class="summary">${game.checkpoint}　／　Lv. ${game.player.level}　／　${time(game.elapsed)}</p>
   ${rule('sigil')}
   <nav class="rest">${actions.map(([k,v])=>titleCmd(k,v)).join('')}</nav>`,game.cleared?'pauseMenu afterBell':'pauseMenu')
}
export function inventory(game:Game,slot:'blade'|'charm',selected:string){
  const p=game.player,item=ITEMS[selected],equipped=p.equipped[slot],old=ITEMS[equipped]
  const stat=(n:string,v:number,b:number,suffix='')=>{
    const d=v-b
    return `<span>${n}<b>${v}${suffix}</b>${d?`<em class="${d<0?'minus':''}">${d<0?'':'+'}${d}</em>`:''}</span>`
  }
  return `<div class="inventory scene">
    <div class="chapter">${icon('charm')}${top('Relics','装備と所持品')}</div>
    <aside class="ledger sidePanel">
     <header>${top('Lv. '+p.level+'　Lucia','星騎士　リュシア')}<span>経験値　${p.xp} / ${p.nextXp}</span></header>
     <div class="stats">${stat('攻撃',p.attack+item.attack-old.attack,p.attack)}${stat('防御',p.defense+item.defense-old.defense,p.defense,'%')}${stat('最大HP',p.maxHp+item.hp-old.hp,p.maxHp)}</div>
     <nav class="tabs">${option('slot:blade','星剣',slot==='blade')}${option('slot:charm','護符',slot==='charm')}</nav>
     <div class="bag">${p.inventory.filter(id=>ITEMS[id].slot===slot).map(id=>`<button class="relic" data-cmd="choose:${id}" aria-pressed="${id===selected}">${icon(slot)}${ITEMS[id].name}<small>${id===equipped?'装備中':''}</small></button>`).join('')}</div>
     <div class="inscription"><strong>${item.name}</strong><p>${item.description}</p></div>
     ${selected===equipped?`<p class="worn">${icon('star')} 装備中</p>`:action('equip','装備する')}
     <div class="row potions">${icon('potion')}星露　×${p.potions}<small>HPを48％回復</small>${key('drink','使う','G')}</div>
    </aside>
    <footer class="tips">${key('back','戻る','Esc')}<span>ドラッグで回転</span></footer>
  </div>`
}
export function photo(cam:Director['photo']){
 return `<div class="photo scene">
   <div class="chapter">${icon('camera')}${top('Photograph','フォトモード')}</div>
   <aside class="lens sidePanel">
    ${range('fov','画角',Math.round(cam.fov),16,78)}
    ${range('height','注視点の高さ',Math.round(cam.height*100),8,240,1)}
    <div class="row"><span>背景ぼかし</span><div class="opts">${['切','弱','強'].map((l,i)=>option('aperture:'+i,l,cam.aperture===i)).join('')}</div></div>
    ${action('capture','画像を保存')}
   </aside>
   <footer class="tips">${key('back','戻る','Esc')}<span>ドラッグで回転　ホイールで拡大</span>${key('hide','表示を隠す','H')}</footer>
 </div>`
}
export function death(g:Game){
  return `<section class="loss scene"><div>${icon('wing')}${top('Fallen Star','星は再び昇る')}<p>${scrub(g.checkpoint)}から再開</p>${action('retry','再挑戦')}${act('home','タイトルへ','タイトルへ','quiet')}</div></section>`
}
export function ending(g:Game){
  return `<div class="ending scene">
   <section><div class="lastLine"><span>「おかえりなさい、リュシア。」</span></div>
   <div class="closing">${icon('sigil')}${top('Journey Complete','天穹の残響')}${rule()}
    <p>別れを告げた鐘が、今日は帰りを告げている。</p>
    <div class="results"><b>響石　${g.stones} / 3</b><b>Lv. ${g.player.level}</b><b>${duration(g.elapsed)}</b></div>
    <nav>${action('roam','目覚めた空を巡る')}${act('retry','鐘守に再挑戦','鐘守に再挑戦','quiet')}${act('home','タイトルへ','タイトルへ','quiet')}</nav></div></section>
   </div>`
}
export function confirmRematch(){
  return overlay('The Last Guardian','鐘守に再挑戦しますか',`
    <p class="confirm">記録を更新し、鐘楼から再開します。<br>集めた響石と手紙は残ります。<br>鐘守から得た経験値と星剣は、<br>もう一度勝利すると戻ります。</p>
    ${action('toBell','鐘楼へ向かう')}${act('back','やめる','やめる','quiet')}`,'confirmNew')
}
export function confirmNew(){
  return overlay('New Journey','新しい旅を始めますか',`
    <p class="confirm">現在の冒険の記録は、新しい記録に置き換わります。<br>星騎士の外観は引き継がれます。</p>
    ${action('start','新しい旅を始める')}${act('back','やめる','やめる','quiet')}`,'confirmNew')
}

function archiveLabel(save:SaveSummary){
  return '<b>'+scrub(save.checkpoint)+'</b>　Lv. '+save.level+'　'+time(save.elapsed)+
    '<br>響石　'+save.stones+' / 3　'+(save.cleared?'クリア済み':save.wings?'飛行可能':'旅立ち')
}
export function archive(save:SaveSummary|null,title:boolean){
  const summary=save?archiveLabel(save):'まだ冒険の記録がありません'
  const buttons=(save?titleCmd('exportRecord','記録を書き出す'):'')+
    (title?titleCmd('readRecord','ファイルを選ぶ')+'<input id="recordFile" type="file" accept=".json,application/json" aria-label="旅の記録" hidden>':'')
  return overlay('Journey archive','セーブの移行',
    '<p class="summary">'+summary+'</p>'+rule('sigil')+
    '<nav class="rest">'+buttons+'</nav>'+
    '<p class="footnote">旅の進行と星騎士の外見を一緒に保存します。<br>'+
    (title?'読み込む前にファイルの内容を確認できます。':'読み込みはタイトルの環境設定で行えます。')+
    '</p>'+key('back','戻る','Esc'),'records')
}
export function confirmRecord(save:SaveSummary,current:SaveSummary|null){
  return overlay('Journey archive','記録の確認',
    '<p class="summary">'+archiveLabel(save)+'</p>'+rule('sigil')+
    (current?'<p class="confirm">現在の記録（'+scrub(current.checkpoint)+'　Lv. '+current.level+'）と<br>星騎士の外見が上書きされます。</p>':
    '<p class="confirm">この端末の星騎士の外見を更新し、<br>旅の記録を保存します。</p>')+
    action('installRecord','この記録を読み込む')+
    '<div class="footnote">'+key('back','やめる','Esc')+'</div>','confirmNew records')
}

