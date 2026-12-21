function mountSky({names,angles,notes,prompts},entries,media,view){
  const signs='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ')
  const glyph=i=>String.fromCodePoint(9800+i)+'︎'
  const planets=['Sun','Moon','Mercury','Venus','Mars']
  const symbols=['☉','☽','☿','♀','♂']
  const themes=['Identity','Feelings','Conversation','Affection','Action']
  const dates=[
    'Race the sunset. Pick a lookout and set off with just enough time to catch it.',
    'Run a blind taste test with three versions of the same snack.',
    'Go to a bookstore and each find a book the other would never expect to like.',
    'Recreate a childhood dinner and put on a show you watched growing up.',
    'Dress up for a photo booth shoot. Four frames, four different characters.',
    'Recreate an old photo from this album, down to the smallest detail.',
    'Each choose a thrift-store outfit for the other, then wear them to dessert.',
    'Plan a mystery outing. Give the other person three clues on the way.',
    'Visit a town neither of you has explored. Find its best fries.',
    'Build the tallest gingerbread house you can with a single box of crackers.',
    'Trade playlists and design each other’s cover art using a photo from tonight.',
    'Make hot chocolate and watch the sky. Invent a constellation and give it a backstory.'
  ]
  const root=document.createElement('section')
  root.id='observatory'
  $('#roll').before(root)
  root.innerHTML=`
    <small>✦ &nbsp; The observatory &nbsp; ✦</small>
    <div class="modes"><button aria-pressed="true">Birth skies</button><button aria-pressed="false">Zodiac pairs</button></div>
    <div id="chart">
      <div><svg id="dial" viewBox="-180 -180 360 360" role="img" aria-label="Zodiac wheel showing the two selected positions"></svg>
      <button id="surprise">✧ &nbsp; Surprise me</button></div>
      <div class="reading">
        <h2>Two skies</h2><p>Choose a planet for each of you to see how they line up.</p>
        <div id="picks"></div>
        <div id="result" aria-live="polite"></div>
        <details><summary>How to read the wheel</summary>
        <p>Gold marks ${names[0]}’s sky. Blue marks ${names[1]}’s. The rings separate the two birthdays. The angle between the points is what astrologers use to read a connection, called an aspect.</p>
        <p>These are tropical zodiac positions at noon UTC on each birthday. The Moon moved from Aries to Taurus on ${names[1]}’s birthday, so the Moon reading depends on birth time. Rising signs and houses need birth times and places.</p>
        <p>The wheel highlights angles within 5° of a major aspect. The readings are playful interpretations.</p></details>
      </div>
    </div>
    <div id="pairs" hidden>
      <h2>Zodiac pairs</h2><p>Find six matching photos. Each pair unlocks a date idea for its sign. Tap a matched pair to revisit it.</p>
      <div class="score"><span></span><button id="deal">New round ↻</button></div>
      <div id="cards"></div><div id="reward" aria-live="polite"></div>
    </div>`
  const shortcut=document.createElement("a")
  shortcut.href="#observatory"
  shortcut.textContent="Stars & games ↓"
  $("#lock").before(shortcut)
  const modes=root.querySelectorAll('.modes button')
  modes.forEach((b,i)=>b.onclick=()=>{
    modes.forEach(x=>x.setAttribute('aria-pressed',x===b))
    $('#chart').hidden=!!i
    $('#pairs').hidden=!i
    if(i&&!round)deal()
  })
  const selected=[3,2]
  const point=(deg,r)=>{
    const t=(deg-165)*Math.PI/180
    return [r*Math.cos(t),-r*Math.sin(t)]
  }
  function line(a,b,style=''){
    return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${style}/>`
  }
  function label([x,y],s,size,color='#f6dfb5'){
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}">${s}</text>`
  }
  const ring=r=>`<circle r="${r}"/>`
  const base=[174,166,134,110,69,44].map(ring).join('')+
    Array.from({length:120},(_,i)=>line(point(i*3,166),point(i*3,i%10?i%5?163:158:134))).join('')+
    signs.map((s,i)=>label(point(i*30+15,149),glyph(i),18)).join('')
  const colors=['#ffda92','#a5dbff']
  const choices=names.map((name,k)=>{
    const box=document.createElement('div')
    box.innerHTML=`<div class="who"><small>${name}</small><span></span></div><div class="planets" role="group" aria-label="${name}">${planets.map((p,i)=>`<button><b>${symbols[i]}</b>${p}</button>`).join('')}</div><p></p>`
    $('#picks').append(box)
    box.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{selected[k]=i;draw()})
    return box
  })
  function draw(){
    const degrees=selected.map((i,k)=>angles[k][i])
    let diff=Math.abs(degrees[0]-degrees[1])
    diff=Math.min(diff,360-diff)
    const aspect=[
      [0,'Conjunction','Both planets speak with one voice. The trick is making room for both people.'],
      [60,'Sextile','A small invitation goes a long way here. One person opens a door and the other gets curious.'],
      [90,'Square','Different instincts can spark a good debate. Try trading roles.'],
      [120,'Trine','The easy rhythm of a shared language. See if you can guess each other’s answer.'],
      [180,'Opposition','Two ends of the same axis. Each can spot something the other misses.']
    ].find(([d])=>Math.abs(diff-d)<=5)
    const pts=degrees.map((d,k)=>point(d,k?69:110))
    $('#dial').innerHTML=base+line(...pts,'stroke="#fff" stroke-width="1.5"')+
      degrees.map((d,k)=>{
        const [x,y]=pts[k]
        return line([0,0],point(d,134),`stroke="${colors[k]}" stroke-dasharray="2 3"`)+
          `<g class="marker" transform="translate(${x} ${y})"><circle r="15" stroke="${colors[k]}"/>${label([0,0],symbols[selected[k]],20,colors[k])}</g>`
      }).join('')+'<circle class="hub" r="39"/>'+label([0,-5],diff.toFixed(1)+'°',19)+label([0,14],aspect?.[1]||'Angle',10)
    choices.forEach((box,k)=>{
      const d=degrees[k],i=selected[k]
      box.querySelector('span').textContent=themes[i]+' · '+(d%30).toFixed(1)+'° '+signs[Math.floor(d/30)]
      box.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
      box.querySelector('p').textContent=notes[k][i]
    })
    $('#result').innerHTML=(aspect?`<p><em>${aspect[1]} · ${Math.abs(diff-aspect[0]).toFixed(1)}° orb</em> &nbsp;${aspect[2]}</p>`:'')+
      `<small>Try this together</small><p>${prompts[selected[0]*5+selected[1]]}</p>`
  }
  $('#surprise').onclick=()=>{
    const n=(selected[0]*5+selected[1]+1+Math.floor(Math.random()*24))%25
    selected.splice(0,2,Math.floor(n/5),n%5)
    draw()
  }
  draw()
  function shuffle(list){
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[list[i],list[j]]=[list[j],list[i]]
    }
    return list
  }
  let round=0,urls=[]
  async function deal(){
    const token=++round
    const board=$('#cards'),status=$('.score span'),reward=$('#reward')
    board.replaceChildren()
    urls.forEach(url=>URL.revokeObjectURL(url))
    urls=[]
    status.textContent='Dealing…'
    reward.replaceChildren()
    const photos=shuffle(entries.flatMap((e,i)=>e.video?[]:[i])).slice(0,6)
    const zodiac=shuffle(signs.map((_,i)=>i)).slice(0,6)
    let images
    try{
      images=await Promise.all(photos.map(async i=>{
        const img=await media(entries[i],true)
        if(token!==round){URL.revokeObjectURL(img.src);return}
        urls.push(img.src)
        await img.decode()
        return img
      }))
    }catch{if(token===round)status.textContent='Couldn’t load photos. Try a new round.';return}
    if(token!==round)return
    let first=null,busy=false,moves=0,hits=0
    function update(){status.textContent=hits+' / 6 pairs · '+moves+' moves'}
    update()
    function reveal(i){
      const s=zodiac[i]
      reward.innerHTML=`<small>${hits===6?'All six found ✧ ':''}${glyph(s)} ${signs[s]}</small><p>${dates[s]}</p><button>Open photo ↗</button>`
      reward.querySelector('button').onclick=()=>view(photos[i])
    }
    shuffle([0,1,2,3,4,5,0,1,2,3,4,5]).forEach((i,j)=>{
      const card=document.createElement('button')
      card.setAttribute('aria-label','Card '+(j+1))
      card.innerHTML='<span>✧</span>'
      card.append(images[i].cloneNode())
      board.append(card)
      card.onclick=()=>{
        if(busy||first?.card===card)return
        if(card.classList.contains('found'))return reveal(i)
        card.classList.add('up')
        card.setAttribute('aria-label','Photo '+(i+1))
        if(!first){first={card,i};return}
        moves++
        if(first.i===i){
          hits++
          for(const b of [first.card,card]){
            b.classList.add('found')
            b.querySelector('span').textContent=glyph(zodiac[i])
            b.setAttribute('aria-label',signs[zodiac[i]]+' date')
          }
          first=null
          reveal(i)
        }else{
          busy=true
          setTimeout(()=>{
            for(const b of [first.card,card]){
              b.classList.remove('up')
              b.setAttribute('aria-label','Card '+(Array.from(board.children).indexOf(b)+1))
            }
            busy=false
            first=null
          },950)
        }
        update()
      }
    })
  }
  $('#deal').onclick=deal
}
