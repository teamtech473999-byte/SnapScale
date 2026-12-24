import { useEffect, useMemo, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import { open, save } from '@tauri-apps/plugin-dialog';
import { ArrowDownToLine, CheckCircle2, FileImage, FolderOpen, ImagePlus, LoaderCircle, ShieldCheck, Sparkles, X, Zap } from 'lucide-react';

type Job = { id: string; path: string; status: 'Ready'|'Converting'|'Done'|'Error'; output?: string; error?: string };
type ConvertResult = { output_path: string; width: number; height: number; bytes: number };
const pretty = (p: string) => p.split(/[\\/]/).pop() || p;
export default function App() {
  const [jobs,setJobs] = useState<Job[]>([]);
  const [outDir,setOutDir] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('Ready for images');
  const count = useMemo(()=>jobs.length,[jobs]);
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    getCurrentWebviewWindow().onDragDropEvent((event) => {
      if (event.payload.type === 'drop') {
        const paths = event.payload.paths;
        setJobs(old => [...old, ...paths.filter(p => !old.some(j => j.path === p)).map(path => ({ id: crypto.randomUUID(), path, status: 'Ready' as const }))]);
      }
    }).then(fn => { unlisten = fn; });
    return () => { unlisten?.(); };
  }, []);
  async function addFiles() {
    const chosen = await open({ multiple:true, directory:false, filters:[{name:'Images',extensions:['png','jpg','jpeg','webp','bmp','tif','tiff','gif']} ] });
    if (!chosen) return;
    const paths = Array.isArray(chosen) ? chosen : [chosen];
    setJobs(old => [...old,...paths.filter(p=>!old.some(j=>j.path===p)).map(path=>({id:crypto.randomUUID(),path,status:'Ready' as const}))]);
  }
  async function chooseOutput() {
    const p = await open({directory:true,multiple:false});
    if (typeof p === 'string') setOutDir(p);
  }
  async function processQueue() {
    if (!jobs.some(j=>j.status==='Ready')) return;
    let target = outDir;
    if (!target) { const picked = await open({directory:true,multiple:false}); if(typeof picked!=='string') return; target=picked; setOutDir(picked); }
    setBusy(true); setMessage('Converting images…');
    const pending = jobs.filter(j=>j.status==='Ready');
    for (const job of pending) {
      setJobs(old=>old.map(j=>j.id===job.id?{...j,status:'Converting'}:j));
      try {
        const result = await invoke<ConvertResult>('convert_to_png',{inputPath:job.path,outputDir:target});
        setJobs(old=>old.map(j=>j.id===job.id?{...j,status:'Done',output:result.output_path}:j));
      } catch(e) {
        setJobs(old=>old.map(j=>j.id===job.id?{...j,status:'Error',error:String(e)}:j));
      }
    }
    setBusy(false); setMessage('Queue finished');
  }
  async function revealOutput() { if(outDir) await invoke('open_folder',{path:outDir}); else await chooseOutput(); }
  return <main className="shell">
    <header className="top"><div className="brand"><div className="logo"><Sparkles size={21}/></div><div><b>SnapScale</b><small>LOCAL IMAGE UTILITY</small></div></div><div className="privacy"><ShieldCheck size={15}/> Images stay on this device</div></header>
    <section className="hero"><div><div className="eyebrow"><Zap size={14}/> FAST · PRIVATE · OFFLINE</div><h1>Images, <span>ready.</span></h1><p>Convert your images to clean, lossless PNG files without uploading them anywhere.</p></div><div className="hero-mark"><FileImage size={54}/><span>PNG</span></div></section>
    <section className="drop">
      <div className="upload-icon"><ImagePlus size={25}/></div><h2>Drop images here</h2><p>or choose files from your computer</p><button className="primary" onClick={addFiles}><FolderOpen size={17}/> Choose images</button><small>JPG · PNG · WEBP · BMP · TIFF · GIF (first frame)</small>
    </section>
    <section className="queue-head"><div><h2>Processing queue</h2><p>{count} {count===1?'image':'images'} added</p></div><button className="quiet" onClick={()=>setJobs([])} disabled={busy||!count}><X size={15}/> Clear</button></section>
    <section className="queue">{jobs.length===0?<div className="empty"><FileImage size={26}/><span>Your images will appear here</span></div>:jobs.map(j=><div className="job" key={j.id}><div className="file-icon"><FileImage size={18}/></div><div className="file-info"><b>{pretty(j.path)}</b><small>{j.error || j.output || j.path}</small></div><span className={'status '+j.status.toLowerCase()}>{j.status==='Converting'&&<LoaderCircle size={13} className="spin"/>}{j.status==='Done'&&<CheckCircle2 size={13}/>} {j.status}</span><button className="remove" disabled={busy} onClick={()=>setJobs(old=>old.filter(x=>x.id!==j.id))}><X size={15}/></button></div>)}</section>
    <section className="bottom"><div className="destination"><small>OUTPUT FOLDER</small><button onClick={chooseOutput}><FolderOpen size={16}/>{outDir?pretty(outDir):'Choose output folder'}</button></div><button className="primary run" disabled={busy||!jobs.some(j=>j.status==='Ready')} onClick={processQueue}>{busy?<LoaderCircle className="spin" size={17}/>:<ArrowDownToLine size={17}/>} Convert to PNG</button></section>
    <footer><span>{message}</span><span>SnapScale 0.1.0 · No cloud · No account</span></footer>
  </main>;
}
