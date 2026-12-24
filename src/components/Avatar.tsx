"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Expand, Minus, Pause, Play, Plus, RotateCcw,
  ScanFace, Square, Swords, X } from "lucide-react";
import { usePerformanceMode } from "@/hooks/usePerformanceMode";
import { usePortfolio } from "@/components/Shell";
import { scenes, type AvatarControls, type AvatarState, type Framing, type Sword } from "@/lib/avatar";
import { answers } from "@/lib/answers";

type Props = {
  route: string;
  chapter: number;
  sword: Sword | null;
  blocked: boolean;
  focused: boolean;
  ready: boolean;
  setReady: (value: boolean) => void;
  expanded: boolean;
  setExpanded: (value: boolean) => void;
};

const views = [["portrait","Portrait"], ["full","Full body"]] as const;

export default function Avatar({route,chapter,sword,blocked,focused,ready,setReady,expanded,setExpanded}: Props) {
  const { audio, show } = usePortfolio();
  const { stop, speak } = audio;
  const { light, still, webgl } = usePerformanceMode();
  const [framing,setFraming] = useState<Framing>("full");
  const [paused,setPaused] = useState<boolean | null>(null);
  const [powered,setPowered] = useState(false);
  const [caption,setCaption] = useState(false);
  const [failed,setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<AvatarControls | null>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const enabled = webgl && !failed && route in scenes;
  const motionOff = paused ?? still;
  const state: AvatarState = {
    route,chapter,sword,blocked,focused,light,paused:motionOff,
    frame:expanded ? framing : "scene",mouth:audio.mouth,speaking:audio.speaking,
  };
  const latest = useRef(state);
  const activate = () => {
    if (!expanded) {show("bio");return;}
    const next = !caption;
    setCaption(next);
    setPowered(false);
    controls.current?.power(false);
    stop();
    if (next) speak("intro");
  };
  const tap = useRef(activate);
  useLayoutEffect(()=>{
    latest.current=state;
    tap.current=activate;
    controls.current?.update(state);
  });
  useEffect(()=>{
    if (!enabled || !canvas.current) return;
    const target=canvas.current;
    const request=new AbortController();
    const fail = () => {
      if (request.signal.aborted) return;
      setReady(false);
      setExpanded(false);
      setFailed(true);
    };
    void import("@/lib/avatar-scene").then(async ({mountAvatar})=>{
      if (request.signal.aborted) return;
      const scene = await mountAvatar(target,latest.current,request.signal,
        ()=>{ if(!request.signal.aborted) setReady(true); },fail,()=>tap.current());
      if (!scene) return;
      if (request.signal.aborted) { scene.dispose();return; }
      controls.current=scene;
      scene.update(latest.current);
    }).catch(fail);
    return ()=>{
      request.abort();
      controls.current?.dispose();
      controls.current=null;
      setReady(false);
    };
  },[enabled,setReady,setExpanded]);

  const dismiss=useCallback(()=>{
    stop();
    setExpanded(false);
  },[setExpanded,stop]);
  useLayoutEffect(()=>{
    if (!expanded) {
      setCaption(false);
      setPowered(false);
      controls.current?.power(false);
      return;
    }
    const overflow=document.body.style.overflow;
    document.body.style.overflow="hidden";
    closeButton.current?.focus({preventScroll:true});
    const escape=(event:KeyboardEvent)=>{
      if(event.key==="Escape") dismiss();
    };
    document.addEventListener("keydown",escape);
    return ()=>{
      document.body.style.overflow=overflow;
      document.removeEventListener("keydown",escape);
      expandButton.current?.focus({preventScroll:true});
    };
  },[expanded,dismiss]);
  useEffect(()=>{
    if (!powered) return;
    const id=setTimeout(()=>{setPowered(false);controls.current?.power(false);},3400);
    return ()=>clearTimeout(id);
  },[powered]);
  useEffect(()=>{
    if(!motionOff) return;
    setPowered(false);
    controls.current?.power(false);
  },[motionOff]);
  function power() {
    if(powered) stop();
    else audio.play("steel");
    setCaption(false);
    setPowered(!powered);
    controls.current?.power(!powered);
  }
  if(!enabled) return null;
  return (
    <section
      className={"avatar" + (expanded?" unfolded":"")}
      role={expanded?"dialog":"region"}
      aria-label="Zoro"
      aria-modal={expanded||undefined}
      aria-hidden={!ready||blocked||undefined}
      inert={!ready||blocked}
      data-framing={state.frame}
    >
      <canvas ref={canvas} className="swordsman" tabIndex={0} role="button"
        aria-label="Meet Govind through Zoro"
        aria-description="Activate for an introduction. Drag or use the left and right arrow keys to rotate. Home resets the view."
        title={expanded ? undefined : "Meet Govind"} />
      {ready && !expanded && !focused && (
        <div className="figureActions">
          <button type="button" className="figureExpand" ref={expandButton}
            aria-label="Inspect Zoro in 3D" title="Inspect Zoro in 3D"
            onClick={()=>{stop();setFraming("full");setExpanded(true);}}>
            <Expand size={17} /><span>3D</span>
          </button>
        </div>
      )}
      {expanded && (
        <>
          <div className="cameraHead">
            <div role="group" aria-label="Camera view" className="cameraViews">
              {views.map(([id,label])=>
                <button key={id} aria-pressed={framing===id}
                  onClick={()=>framing===id?controls.current?.reset():setFraming(id)}>{label}</button>
              )}
            </div>
            <button className="roundTool" aria-label="Close 3D view" title="Close 3D view"
              ref={closeButton} onClick={dismiss}><X size={20}/></button>
          </div>
          {caption && (
            <p className="figureCaption" role="status">{answers.intro[1]}</p>
          )}
          <div className="figureTools" role="group" aria-label="Avatar controls">
            <button className="roundTool" title={caption?"Close introduction":"Meet Govind"}
              aria-label={caption?"Close introduction":"Meet Govind"} aria-pressed={caption} onClick={activate}>
              {caption?<Square/>:<ScanFace/>}
            </button>
            <button className="roundTool haki" title="Haki" aria-label="Haki" aria-pressed={powered}
              disabled={motionOff} onClick={power}><Swords/></button>
            <button className="roundTool" title="Zoom out" aria-label="Zoom out" onClick={()=>controls.current?.zoom(1.25)}><Minus/></button>
            <button className="roundTool" title="Zoom in" aria-label="Zoom in" onClick={()=>controls.current?.zoom(.8)}><Plus/></button>
            <button className="roundTool" title="Reset camera" aria-label="Reset camera" onClick={()=>controls.current?.reset()}><RotateCcw/></button>
            <button className="roundTool" title={motionOff?"Play motion":"Pause motion"} aria-label={motionOff?"Play motion":"Pause motion"}
              onClick={()=>{if(powered)stop();setPaused(!motionOff);}}>{motionOff?<Play/>:<Pause/>}</button>
          </div>
        </>
      )}
    </section>
  );
}
