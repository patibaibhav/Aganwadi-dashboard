import { useState } from 'react';
import { Camera, Mic } from 'lucide-react';
import { Badge, Callout, Modal } from '../ui';

export interface Extracted { key: string; label: string; value: string; confidence: number }

/** Simulated OCR — no data leaves the browser. */
export function OcrModal({ title = 'Capture document (simulated OCR)', sample, onApply, onClose }: { title?: string; sample: Extracted[]; onApply: (v: Record<string, string>) => void; onClose: () => void }) {
  const [step, setStep] = useState<'capture' | 'review'>('capture'); const [vals, setVals] = useState<Extracted[]>(sample); const [ok, setOk] = useState(false);
  return (
    <Modal title={title} onClose={onClose} wide footer={step === 'review' ? <><button className="btn" onClick={onClose}>Discard</button><button className="btn primary" disabled={!ok} onClick={() => { onApply(Object.fromEntries(vals.map(v => [v.key, v.value]))); onClose(); }}>Use these values (as draft)</button></> : <button className="btn" onClick={onClose}>Cancel</button>}>
      <ol className="row wrap small muted" style={{ listStyle: 'none', padding: 0, margin: '0 0 1rem', gap: '1rem' }}>{['Input', 'Extracted information', 'Review & correct', 'Confirm'].map((s, i) => <li key={s}><Badge tone={(step === 'capture' && i === 0) || (step === 'review' && i >= 1) ? 'prim' : 'neutral'}>{i + 1}. {s}</Badge></li>)}</ol>
      {step === 'capture' ? (<div className="col"><Callout>This is a demonstration. No image is sent to any external OCR service; values below are simulated.</Callout>
        <div className="hero-img" style={{ padding: '2.5rem', textAlign: 'center' }}><Camera size={40} aria-hidden="true" /><p className="bold mt-s">Camera preview (simulated)</p><p className="small muted">Place the document inside the frame. Sensitive numbers are masked.</p></div>
        <button className="btn primary lg" onClick={() => setStep('review')}><Camera size={18} />Capture sample document</button></div>) : (
        <div><Callout tone="warn">Highlighted fields were <b>automatically interpreted</b>. Fields marked “check this” have low confidence — please verify. Nothing is saved until you confirm.</Callout>
          <div className="col mt">{vals.map((v, i) => (
            <div key={v.key} className={`field ${v.confidence < 80 ? 'lowc' : ''}`} style={{ padding: '.5rem', borderRadius: 10, marginBottom: 0 }}>
              <label htmlFor={'ocr' + v.key} className="row between"><span>{v.label}</span><span className="row">{v.confidence < 80 ? <Badge tone="warn">Check this · {v.confidence}% confident</Badge> : <Badge tone="ok">{v.confidence}% confident</Badge>}<Badge tone="info">Auto-read</Badge></span></label>
              <input id={'ocr' + v.key} value={v.value} onChange={e => setVals(vals.map((x, k) => (k === i ? { ...x, value: e.target.value, confidence: 100 } : x)))} /></div>))}</div>
          <label className="chk mt"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} /><span>I have reviewed and corrected the values above.</span></label></div>)}
    </Modal>
  );
}

/** Simulated voice transcription. */
export function VoiceModal({ sample, onApply, onClose }: { sample: string; onApply: (t: string) => void; onClose: () => void }) {
  const [rec, setRec] = useState(false); const [text, setText] = useState(''); const [ok, setOk] = useState(false);
  return (
    <Modal title="Voice-assisted entry (simulated)" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!text || !ok} onClick={() => { onApply(text); onClose(); }}>Add to form</button></>}>
      <Callout>Demonstration only — no audio is recorded or sent anywhere. Tap the button to simulate speaking.</Callout>
      <div className="row mt wrap"><button className={`btn ${rec ? 'danger' : 'primary'}`} onClick={() => { if (!rec) { setRec(true); setTimeout(() => { setRec(false); setText(sample); }, 1200); } }} disabled={rec}><Mic size={16} />{rec ? 'Listening…' : text ? 'Record again' : 'Start speaking'}</button><span className="small muted" role="status">{rec ? 'Listening (simulated)…' : text ? 'Transcription ready — review below.' : ''}</span></div>
      {text && <><div className="field mt"><label htmlFor="vt">Transcription preview <Badge tone="info">Auto-transcribed</Badge></label><textarea id="vt" value={text} onChange={e => setText(e.target.value)} className="lowc" /><span className="hint">Correct any mistakes before saving.</span></div>
        <label className="chk"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} /><span>I have checked the transcription.</span></label></>}
    </Modal>
  );
}
