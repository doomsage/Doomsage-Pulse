const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const cards = all('.card')
function read(key) {
  try { return localStorage.getItem('pulse.' + key) } catch { return null }
}
function write(key, value) {
  try { localStorage.setItem('pulse.' + key, value) } catch {}
}
function clock() {
  $('time').textContent = new Date().toLocaleTimeString('en-GB', {timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})
}
clock()
setInterval(clock, 10000)

const canvas = $('canvas')
const ctx = canvas.getContext('2d')
canvas.width = canvas.height = 900
const stars = Array.from({length:260}, () => [Math.random()*900,Math.random()*900,Math.random()*2.3,Math.random()*6])
let frame, last = -100, visible = true
function paint(t) {
  ctx.clearRect(0,0,900,900)
  ctx.fillStyle = '#ffcd73'
  for (const [x,y,r,phase] of stars) {
    ctx.globalAlpha = .55 + .44*Math.sin(t/900+phase)
    ctx.beginPath()
    ctx.arc(x,y+Math.sin(t/3300+phase)*12,r,0,Math.PI*2)
    ctx.fill()
  }
}
function loop(t) {
  if (t-last >= 32) {paint(t);last=t}
  frame=requestAnimationFrame(loop)
}
let still = read('motion') === 'off' || (read('motion') === null && matchMedia('(prefers-reduced-motion: reduce)').matches)
function motion() {
  document.documentElement.classList.toggle('still',still)
  $('#motion').textContent = still ? '▷ Motion off' : 'Ⅱ Motion on'
  $('#motion').setAttribute('aria-pressed',String(!still))
  cancelAnimationFrame(frame)
  if (!still && visible) frame=requestAnimationFrame(loop)
  else paint(0)
}
$('#motion').onclick = () => {still=!still; write('motion',still?'off':'on');motion()}
motion()
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;motion()}).observe(canvas)
function progress() {
  $('#progress').style.transform='scaleX('+scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+')'
}
addEventListener('scroll',progress,{passive:true})
new ResizeObserver(progress).observe(document.body)

const saved = new Set((read('saved') || '').split(',').filter(Boolean))
let filter = 'All'
function apply() {
  const query = $('#query').value.trim().toLowerCase()
  for(const card of cards) {
    const star = card.querySelector('.save')
    const active = saved.has(card.id)
    star.setAttribute('aria-pressed',String(active))
    const matches = filter==='All'||filter===card.dataset.type||(filter==='Saved'&&active)
    card.hidden = !matches || !card.textContent.toLowerCase().includes(query)
  }
  $('#empty').hidden = cards.some(card=>!card.hidden)
  for (const b of all('#filters button')) b.setAttribute('aria-pressed',String(b.textContent===filter))
}
for(const card of cards) card.querySelector('.save').onclick=()=>{
  if(!saved.delete(card.id)) saved.add(card.id)
  write('saved',[...saved].join(','))
  apply()
}
for(const b of all('#filters button')) b.onclick=()=>{filter=b.textContent;apply()}
$('#query').oninput=apply
apply()

for(const d of all('dialog')){
  const close=document.createElement('button')
  close.className='close'
  close.setAttribute('aria-label','Close')
  close.textContent='×'
  close.onclick=()=>d.close()
  d.append(close)
}
for(const b of all('[data-open]')) b.onclick=()=>document.getElementById(b.dataset.open).showModal()
const palette=$('#palette'), field=$('#palette input')
const destinations=[['Doomgames','#game'],['Selected work','#work'],['Blog','#blog'],['About & tools','#about'],['Dashboard','dashboard.html'],['Contact','#contact'],...cards.map(c=>[c.querySelector('h3').textContent,'#'+c.id])]
function search(){
  const results=$('#results')
  results.replaceChildren()
  for(const [name,url] of destinations){
    if(!name.toLowerCase().includes(field.value.toLowerCase().trim()))continue
    const link=document.createElement('a')
    link.href=url
    link.textContent=name
    link.onclick=()=>{
      palette.close()
      if(url.startsWith('#project')){filter='All';$('#query').value='';apply()}
    }
    results.append(link)
  }
  if(!results.children.length) results.textContent='No matches'
}
function openSearch(){
  if($('dialog[open]'))return
  field.value=''
  search()
  palette.showModal()
  field.focus()
}
$('#find').onclick=openSearch
field.oninput=search
field.onkeydown=e=>{if(e.key==='Enter')$('#results a')?.click()}
addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}
})
function followHash(){
  const target=document.getElementById(location.hash.slice(1))
  if(target?.matches('details'))target.open=true
}
followHash()
addEventListener('hashchange',followHash)
$('#copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('#mail').textContent)
    $('#copy').textContent='Copied ✓'
  }catch{
    const range=document.createRange()
    range.selectNodeContents($('#mail'))
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    $('#copy').textContent='Email selected'
  }
  setTimeout(()=>$('#copy').textContent='Copy email',2200)
}

const pad=$('#pad')
let round='idle', timer, started, best=Number(read('best'))
const showScore=message=>$('#score').textContent=message+(best?' · Best '+best+' ms':'')
showScore('Ready')
function endRound(message) {
  clearTimeout(timer)
  round='idle'
  pad.classList.remove('go')
  pad.textContent='Play again'
  showScore(message)
}
pad.onclick=()=>{
  if(round==='waiting')return endRound('Too early! Wait for gold.')
  if(round==='go'){
    const ms=Math.round(performance.now()-started)
    if(!best||ms<best){best=ms;write('best',String(best))}
    return endRound(ms+' ms')
  }
  round='waiting'
  pad.textContent='Wait…'
  showScore('Watch the button')
  timer=setTimeout(()=>{
    pad.classList.add('go')
    pad.textContent='Tap now!'
    round='go'
    started=performance.now()
  },1300+Math.random()*3000)
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && round!=='idle') endRound('Round paused. Try again.')
})
