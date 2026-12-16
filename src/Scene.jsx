import { useEffect, useRef, useState } from 'react'
import { Stage } from './stage/stage'
function randomSequence(seed) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0
    return seed / 4294967296
  }
}

const { PI, sin, cos } = Math
const circle = 2 * PI
const settled = { lit: true }
const opening = { lit: false }
// Stageshow's staggered-bento pattern. Every scene resolves once in reading order.
const cues = Array.from({ length: 5 }, (_, i) => async act => {
  await act.wait(90 + 110 * i)
  await act.set(settled)
  await act.wait(850)
})

function paint(canvas, scene) {
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  if (!w || !h) return
  const scale = Math.min(2, 2048 / w)
  canvas.width = w * scale
  canvas.height = h * scale
  const ctx = canvas.getContext('2d', { willReadFrequently:true })
  ctx.scale(scale, scale)
  const random = randomSequence(403)
  const x = w / 2, y = h * .45, r = Math.min(w, h) * .36
  function colors(gradient, stops) {
    stops.forEach((color,i) => gradient.addColorStop(i / (stops.length - 1),color))
    return gradient
  }
  function light(cx, cy, radius, stops) {
    ctx.fillStyle = colors(ctx.createRadialGradient(cx,cy,0,cx,cy,radius),stops)
    ctx.fillRect(cx-radius,cy-radius,2*radius,2*radius)
  }
  function ellipse(cx,cy,rx,ry,tilt,color) {
    ctx.beginPath()
    ctx.ellipse(cx,cy,rx,ry,tilt,0,circle)
    ctx.strokeStyle = color
    ctx.stroke()
  }
  function dust(count) {
    ctx.fillStyle = 'white'
    for (let i = 0; i < count; i++) {
      const size = .25 + random() ** 5 * 1.4
      ctx.globalAlpha = random() * .7
      ctx.fillRect(random()*w,random()*h,size,size)
    }
    ctx.globalAlpha = 1
  }

  if (scene === 'sunrise') {
    const horizon = .615*h
    ctx.fillStyle = colors(ctx.createLinearGradient(0,0,0,h), ['#1933af','#8840e9','#ff5295','#ff993f','#294fd2'])
    ctx.fillRect(0,0,w,h)
    light(x,y,r*1.65,['#fff16d','#ff9939dc','#ff4f8370','#faabbd00'])
    dust(450)
    const sun = .355*r
    ctx.fillStyle = colors(ctx.createLinearGradient(0,y-sun,0,horizon), ['#ffffdd','#fff766','#ffb438'])
    ctx.beginPath()
    ctx.arc(x,y,sun,0,circle)
    ctx.fill()
    for(let j=0;j<7;j++){
      ctx.beginPath()
      ctx.moveTo(0,h)
      for (let i=0;i<=w;i++){
        const u = i/w, edge = Math.abs(2*u-1)
        const height = edge ** 1.2 * (.28-.036*j)
        const noise = sin(u*16+j*7)*.05 + sin(u*45+j)*.022 + sin(u*97+j*17)*.009 + sin(u*211+j*3)*.005 + random()*.005
        ctx.lineTo(i,horizon - h*(height+noise)*(.25+.75*edge) + (j-3)*h*.009)
      }
      ctx.lineTo(w,h)
      ctx.fillStyle = ['#ff6493ad','#dc4ccebb','#9a41ddd0','#6644e9','#3b37c7','#24269d','#141e71'][j]
      ctx.fill()
    }
    ctx.fillStyle = colors(ctx.createLinearGradient(0,horizon,0,h),['#ff9c5d','#c138e5','#374afa','#1332ab'])
    ctx.fillRect(0,horizon,w,h-horizon)
    for(let i=0;i<6500;i++){
      const d = random(), py=horizon+d*(h-horizon), px=random()*w
      const a = Math.abs(px-x) / sun
      ctx.globalAlpha = .12+random()*.65
      ctx.fillStyle = a < (1-d*.7)*(.25+random()*.84) ? '#fffc8b' : a > 1.5 ? '#39299f' : '#ff6b91'
      ctx.fillRect(px,py,(random()-.5)*(14+60*d),.35+d*1.5)
    }
    ctx.globalAlpha = 1
    ctx.strokeStyle = '#141e71'
    for (const [u,v,k] of [[.68,.34,1],[.745,.315,.72],[.705,.29,.49],[.3,.415,.6],[.27,.39,.37]]) {
      const px = u*w, py = v*h, size = r*k*.05
      ctx.lineWidth = size*.14
      ctx.beginPath()
      ctx.moveTo(px-size,py-size*.35)
      ctx.quadraticCurveTo(px-size*.33,py-size*.33,px,py)
      ctx.quadraticCurveTo(px+size*.27,py-size*.57,px+size,py-size*.63)
      ctx.stroke()
    }
    // A fine, monochrome paper grain stays still while the sleeve moves.
    const paper = ctx.getImageData(0,0,canvas.width,canvas.height)
    for (let i=0;i<paper.data.length;i+=4) {
      const grain = (random()+random()-1)*26
      for(let c=0;c<3;c++) paper.data[i+c]+=grain
    }
    ctx.putImageData(paper,0,0)
    return
  }

  ctx.fillStyle = '#040d2b'
  ctx.fillRect(0,0,w,h)
  if (scene === 'tides') {
    light(.72*w,.25*h,w,['#23f4d4','#2361e7','#132687'])
    dust(800)
    ctx.lineWidth = .65
    for(let j=0;j<165;j++){
      const d = j/165
      ctx.beginPath()
      for(let i=0;i<=w;i+=2){
        const u = i/w
        const swell = .15*sin(u*6+d*6) + .055*sin(u*14+d*8) + .02*sin(u*24-d*3)
        ctx.lineTo(i,h*(.29+.64*d+swell))
      }
      ctx.lineTo(w,h)
      ctx.lineTo(0,h)
      ctx.fillStyle = `hsl(${205+31*d} 84% ${45-18*d}%)`
      ctx.fill()
      ctx.strokeStyle = `hsl(${117+86*d} 100% ${64+14*cos(d*23)}%)`
      ctx.stroke()
    }
  } else if (scene === 'eclipse') {
    light(x,y,r*2.3,['#ffff72','#ffa31e','#ff376b','#7426a8','#142680'])
    dust(1350)
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(-.43)
    for(let i=0;i<300;i++){
      ctx.lineWidth = random()*1.5
      ctx.globalAlpha = .1+random()*.55
      ellipse(0,0,r*(1.03+i/220),r*(.13+i/950),0,'#ffa465')
    }
    ctx.restore()
    light(x,y,r,['#ffffcc','#ffe9a7','#ffb868','#f9541b00'])
    ctx.beginPath()
    ctx.arc(x,y,r*.68,0,circle)
    ctx.fillStyle='#19268a'
    ctx.shadowBlur=18
    ctx.shadowColor='#ffbe69'
    ctx.fill()
    light(x+r*.51,y-r*.45,r*.35,['#fffaff','#ffdd9ebe','#ff701000'])
  } else {
    const helix = scene === 'helix'
    light(x,y,r*2.2,helix ? ['#11698c','#183ca4','#151f6a'] : ['#a42795','#4826a8','#171e72'])
    dust(900)
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineWidth = .85
    for (let i=0; i<460; i++) {
      const a = i/460 * circle
      const t = a + .29*sin(3*a)
      const hue = helix ? 124+58*sin(t*2) : 315+43*sin(5*a)
      const color = `hsla(${hue},100%,55%,${.09+.22*random()})`
      if (helix) {
        const k = .56+.19*sin(3*t)
        ellipse(x+r*k*cos(t),y+r*k*sin(t),r*.48,r*(.08+.2*(1+cos(t*2))),t*.5,color)
      } else {
        const petal = r*(.53+.35*cos(7*a))
        ellipse(x+.45*petal*cos(a),y+.45*petal*sin(a),r*.67,r*.22,a+.4*sin(a*7),color)
      }
    }
  }
}

export function Artwork({ scene, lit }) {
  const canvas = useRef(null)
  useEffect(() => {
    const el = canvas.current
    const observer = new ResizeObserver(() => paint(el,scene))
    observer.observe(el)
    return () => observer.disconnect()
  }, [scene])
  return <div className="composition" data-scene={scene} data-lit={lit}>
    <canvas ref={canvas} className="artwork" />
    <div className="glow" />
  </div>
}

export default function Scene({ item, index, motion, large = false }) {
  const holder = useRef(null)
  const [size, setSize] = useState(null)
  useEffect(() => {
    if (large) return
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      if (width && height) setSize({ width: Math.round(width), height: Math.ceil(height) })
    })
    observer.observe(holder.current)
    return () => observer.disconnect()
  }, [large])
  if (large) return <Artwork scene={item.scene} lit />
  return <div className="scene-art" ref={holder} aria-hidden="true">
    {size && <Stage className="art-stage" {...size} theme="dark" fill
      initial={opening} poster={settled} play="once" script={motion ? cues[index % cues.length] : undefined}>
      {({ lit }) => <Artwork scene={item.scene} lit={lit} />}
    </Stage>}
  </div>
}
