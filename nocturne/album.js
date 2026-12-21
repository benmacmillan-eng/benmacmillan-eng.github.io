const $ = selector => document.querySelector(selector)
const dialog = $('dialog'), article = $('article')
async function read(path) {
  const response = await fetch(path)
  if (!response.ok) throw Error('Download failed')
  return new Uint8Array(await response.arrayBuffer())
}
function openBytes(key, bytes) {
  return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
}
$('form').onsubmit = async event => {
  event.preventDefault()
  const status = $('[role=status]'), button = $('form button')
  button.disabled = true
  status.textContent = 'Opening…'
  try {
    const bytes = await read('album?v=3')
    const input = new TextEncoder().encode($('input').value)
    const source = await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveKey'])
    const key = await crypto.subtle.deriveKey({
      name:'PBKDF2',salt:bytes.slice(0,16),iterations:600000,hash:'SHA-256'
    },source,{name:'AES-GCM',length:256},false,['decrypt'])
    const album = await openBytes(key,bytes.slice(16))
    event.target.reset()
    showAlbum(key,JSON.parse(new TextDecoder().decode(album)))
  } catch(error) {
    status.textContent = error.name==='OperationError'?'Check the password and try again.':'Couldn’t load the album. Try again.'
    button.disabled = false
  }
}
function showAlbum(key,{html,entries,sky}) {
  $('main').innerHTML = html
  $('#lock').onclick = () => location.reload()
  window.addEventListener('pageshow',event=>{if(event.persisted) location.reload()})
  const videos = entries.filter(entry=>entry.video).length
  $('#intro a').textContent = (entries.length-videos)+' photos · '+videos+' videos ↓'
  document.querySelectorAll('.sign').forEach((sign,index)=>{
    const path = sign.querySelector('path')
    for(const pair of path.getAttribute('d').matchAll(/(\d+) (\d+)/g)){
      const star = document.createElementNS('http://www.w3.org/2000/svg','circle')
      star.setAttribute('cx',pair[1])
      star.setAttribute('cy',pair[2])
      star.setAttribute('r',pair.index%3===0?3.4:2.1)
      path.parentNode.append(star)
    }
    sign.onclick = ()=>{
      $('nav').hidden = true
      article.replaceChildren(sign.querySelector('svg').cloneNode(true),document.querySelectorAll('template')[index].content.cloneNode(true))
      dialog.showModal()
    }
  })
  async function media(entry,small=false){
    const video = entry.video
    const data = await openBytes(key,await read(entry.id+(small&&!video?'s':'')))
    const element = document.createElement(video?'video':'img')
    element.src = URL.createObjectURL(new Blob([data],{type:video?'video/mp4':'image/webp'}))
    if(video){element.controls=true; element.playsInline=true}
    return element
  }
  let current=0, request=0
  function clear(){
    request++
    const old = article.querySelector('video,img')
    if(old) URL.revokeObjectURL(old.src)
    article.replaceChildren()
  }
  async function view(index){
    clear()
    const ticket = request
    current = (index+entries.length)%entries.length
    $('nav').hidden=false
    $('nav span').textContent = (current+1)+' / '+entries.length
    if(!dialog.open)dialog.showModal()
    article.textContent='✧'
    try {
      const item = await media(entries[current])
      if(ticket!==request) return URL.revokeObjectURL(item.src)
      article.replaceChildren(item)
    }catch{if(ticket===request)article.textContent='Couldn’t load this file. Try again.'}
  }
  dialog.onclose=clear
  $('#close').onclick=()=>dialog.close()
  $('nav button').onclick=()=>view(current-1)
  $('nav button:last-child').onclick=()=>view(current+1)
  $('#shuffle').onclick=()=>view(Math.floor(Math.random()*entries.length))
  dialog.onkeydown=e=>{
    if($('nav').hidden || e.target.tagName==='VIDEO') return
    if(e.key==='ArrowRight')view(current+1)
    if(e.key==='ArrowLeft')view(current-1)
  }
  let start
  article.ontouchstart=e=>{start=e.touches[0].clientX}
  article.ontouchend=e=>{
    const dx=e.changedTouches[0].clientX-start
    if(!e.target.matches('video')&&!$('nav').hidden&&Math.abs(dx)>65)view(current-Math.sign(dx))
  }
  const lazy = new IntersectionObserver(items=>{
    for(const item of items){
      const tile=item.target
      if(!item.isIntersecting)continue
      lazy.unobserve(tile)
      media(entries[tile.dataset.index],true).then(img=>tile.replaceChildren(img)).catch(()=>tile.textContent='Open ↗')
    }
  },{rootMargin:'350px'})
  entries.forEach((entry,index)=>{
    const tile=document.createElement('button')
    tile.dataset.index=index
    tile.setAttribute('aria-label',(entry.video?'Video ':'Photo ')+(index+1))
    tile.onclick=()=>view(index)
    $('#grid').append(tile)
    if(entry.video)tile.textContent='▷ Video'
    else lazy.observe(tile)
  })
  if(sky) mountSky(sky,entries,media,view)
}
