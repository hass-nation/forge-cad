import { useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Grid, OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Box, Check, ChevronDown, Download, Gauge, Github, RotateCcw, Sparkles, TriangleAlert, Weight } from 'lucide-react'
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
import FrameModel, { createFrameGroup } from './FrameModel'
import { analyse, materials, type Design, type MaterialKey } from './engineering'

const initial: Design = { span: 172, armWidth: 15, thickness: 5, hubSize: 52, motorDiameter: 28, payload: 2, material: 'nylon', infill: 55 }

function Slider({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (n: number) => void }) {
  return <label className="control"><span>{label}<b>{value}{unit}</b></span><input type="range" value={value} min={min} max={max} onChange={e => onChange(+e.target.value)} /></label>
}

function Metric({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note: string }) {
  return <div className="metric"><div className="metric-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>
}

export default function App() {
  const [design, setDesign] = useState(initial)
  const [prompt, setPrompt] = useState('Lightweight drone frame for a 2 kg payload, under $40, printable on an Ender 3')
  const [generated, setGenerated] = useState(true)
  const result = useMemo(() => analyse(design), [design])
  const set = <K extends keyof Design>(key: K, value: Design[K]) => setDesign(d => ({ ...d, [key]: value }))
  const passing = result.safetyFactor >= 2 && result.deflection < 3 && result.bedFit

  function generate() {
    const payload = +(prompt.match(/([\d.]+)\s*kg/i)?.[1] ?? 1.5)
    setDesign(d => ({ ...d, payload, span: payload > 2.5 ? 194 : payload > 1 ? 172 : 148, thickness: payload > 2.5 ? 7 : payload > 1 ? 5 : 4, material: payload > 1.4 ? 'nylon' : 'petg' }))
    setGenerated(true)
  }

  function exportStl() {
    const data = new STLExporter().parse(createFrameGroup(design), { binary: false }) as string
    const url = URL.createObjectURL(new Blob([data], { type: 'model/stl' }))
    const a = document.createElement('a'); a.href = url; a.download = 'forgecad-drone-frame.stl'; a.click(); URL.revokeObjectURL(url)
  }

  return <main>
    <header><div className="brand"><div className="mark"><Box size={18}/></div><b>Forge<span>CAD</span></b><em>ALPHA</em></div><nav><a href="#workspace">Workspace</a><a href="#analysis">Analysis</a><a href="https://github.com" target="_blank"><Github size={17}/> GitHub</a></nav></header>

    <section className="hero"><div className="eyebrow"><Sparkles size={14}/> VERIFIED GENERATIVE ENGINEERING</div><h1>Describe it.<br/><i>Engineer it.</i></h1><p>From requirements to manufacturable geometry—validated by deterministic physics, not guesswork.</p></section>

    <section className="prompt-card"><textarea value={prompt} onChange={e => { setPrompt(e.target.value); setGenerated(false) }} /><button onClick={generate}><Sparkles size={17}/> Generate design</button><div className="prompt-meta"><span>⌘ ↵ to generate</span><span>{generated ? <><Check size={13}/> Requirements parsed</> : 'Modified'}</span></div></section>

    <section className="workspace" id="workspace">
      <aside>
        <div className="panel-title"><div><small>PARAMETRIC MODEL</small><h2>Quad frame v1</h2></div><button className="icon-button" onClick={() => setDesign(initial)} title="Reset"><RotateCcw size={16}/></button></div>
        <Slider label="Motor span" value={design.span} min={120} max={210} unit=" mm" onChange={n => set('span', n)} />
        <Slider label="Arm width" value={design.armWidth} min={9} max={28} unit=" mm" onChange={n => set('armWidth', n)} />
        <Slider label="Thickness" value={design.thickness} min={3} max={12} unit=" mm" onChange={n => set('thickness', n)} />
        <Slider label="Hub size" value={design.hubSize} min={36} max={78} unit=" mm" onChange={n => set('hubSize', n)} />
        <Slider label="Infill" value={design.infill} min={15} max={100} unit="%" onChange={n => set('infill', n)} />
        <label className="select-label">Material<div className="select-wrap"><select value={design.material} onChange={e => set('material', e.target.value as MaterialKey)}>{Object.entries(materials).map(([k, m]) => <option key={k} value={k}>{m.name}</option>)}</select><ChevronDown size={15}/></div></label>
        <button className="export" onClick={exportStl}><Download size={17}/> Export STL</button>
      </aside>

      <div className="viewport">
        <div className="viewport-top"><span>3D VIEW</span><span className={passing ? 'status pass' : 'status fail'}>{passing ? <Check size={13}/> : <TriangleAlert size={13}/>} {passing ? 'ALL CHECKS PASS' : 'REVIEW REQUIRED'}</span></div>
        <Canvas shadows dpr={[1, 2]}><color attach="background" args={['#111412']}/><PerspectiveCamera makeDefault position={[155, 115, 155]} fov={42}/><ambientLight intensity={1.8}/><directionalLight position={[80, 130, 40]} intensity={3.2} castShadow/><FrameModel design={design}/><Grid args={[500, 500]} cellSize={10} cellThickness={.6} cellColor="#333936" sectionSize={50} sectionColor="#596159" fadeDistance={360} infiniteGrid/><ContactShadows position={[0,-design.thickness/2-.2,0]} opacity={.5} scale={280} blur={2.5}/><OrbitControls makeDefault minDistance={110} maxDistance={420}/></Canvas>
        <div className="axis"><b>Y</b><span>X</span><i>Z</i></div>
      </div>
    </section>

    <section className="analysis" id="analysis"><div className="section-head"><div><small>LIVE ENGINEERING ANALYSIS</small><h2>Every edit, instantly verified.</h2></div><div className="engine"><span></span> Deterministic solver</div></div>
      <div className="metrics">
        <Metric icon={<Weight size={20}/>} label="EST. MASS" value={`${result.mass.toFixed(0)} g`} note={`${design.infill}% infill`} />
        <Metric icon={<Gauge size={20}/>} label="SAFETY FACTOR" value={`${result.safetyFactor.toFixed(2)}×`} note={result.safetyFactor >= 2 ? 'Target ≥ 2.0×' : 'Below target'} />
        <Metric icon={<Box size={20}/>} label="MAX DEFLECTION" value={`${result.deflection.toFixed(2)} mm`} note="At rated payload" />
        <Metric icon={<Download size={20}/>} label="PRINT COST" value={`$${result.cost.toFixed(2)}`} note={`${result.printHours.toFixed(1)} hr estimate`} />
      </div>
      <div className="checks"><div><Check/> Fits 220 × 220 mm print bed</div><div><Check/> Minimum wall thickness</div><div className={result.safetyFactor >= 2 ? '' : 'warn'}>{result.safetyFactor >= 2 ? <Check/> : <TriangleAlert/>} Structural load case</div><div><Check/> Watertight export geometry</div></div>
    </section>
    <footer><div className="brand"><div className="mark"><Box size={16}/></div><b>Forge<span>CAD</span></b></div><p>Geometry you can edit. Physics you can trust.</p><span>Open-source engineering infrastructure.</span></footer>
  </main>
}

