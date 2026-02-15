
// @ts-nocheck
import React, { useRef, useMemo, useState, useEffect, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { 
  OrbitControls, 
  PerspectiveCamera, 
  Grid, 
  ContactShadows, 
  Html, 
  useGLTF
} from '@react-three/drei';
import * as THREE from 'three';
import { Target, Activity, Zap, Info, ShieldCheck, AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react';
import { ZoneStatus, ShapeParameters } from '../types.ts';

const FACE_MODEL_URL = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/LeePerrySmith/LeePerrySmith.glb';
const BODY_MODEL_URL = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/Xbot.glb';

const ZonalScoreTag = ({ position, name, score, status, isSelected }: { position: [number, number, number], name: string, score: number, status: string, isSelected: boolean }) => {
  const color = status === 'Critical' ? '#ff0033' : status === 'Monitor' ? '#ffcc00' : '#00ff41';
  
  // Only show the diagnostic box if this specific zone is selected
  if (!isSelected) return null;

  return (
    <Html position={position} center distanceFactor={10}>
      <div className="flex flex-col items-center pointer-events-auto cursor-help animate-in zoom-in duration-300">
        <div 
          className="px-4 py-2 bg-black/95 border-t-2 font-mono text-[9px] font-black uppercase tracking-widest whitespace-nowrap shadow-[0_0_40px_rgba(0,0,0,0.8)] border-tactical-accent"
          style={{ borderTopColor: color }}
        >
          <div className="flex flex-col gap-1">
            <div className="flex justify-between gap-6 items-center">
              <span className="text-white">{name}</span>
              <span style={{ color }}>{score}%</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 border-t border-white/10 pt-1">
               {status === 'Critical' ? <AlertCircle size={10} className="text-tactical-alert" /> : 
                status === 'Monitor' ? <AlertTriangle size={10} className="text-tactical-warning" /> : 
                <CheckCircle2 size={10} className="text-tactical-accent" />}
               <span className="text-[7px]" style={{ color }}>
                 IDENTIFIED: {status.toUpperCase()}
               </span>
            </div>
          </div>
        </div>
        <div className="w-[1px] h-10 bg-gradient-to-b from-tactical-accent to-transparent"></div>
      </div>
    </Html>
  );
};

const StabilityLegend = () => (
  <div className="absolute bottom-4 right-4 md:bottom-8 md:right-8 bg-black/95 border border-tactical-accent/30 p-4 font-mono text-[8px] space-y-2 backdrop-blur-xl shadow-[0_0_30px_rgba(0,255,65,0.15)]">
     <div className="flex justify-between items-center gap-4 mb-2 pb-1 border-b border-white/10">
        <div className="text-tactical-accent font-black uppercase tracking-widest">FORENSIC_HEATMAP</div>
        <div className="px-1.5 py-0.5 bg-tactical-accent/10 border border-tactical-accent/40 text-tactical-accent text-[6px]">90.4%_BENCHMARK</div>
     </div>
     <div className="flex items-center gap-3">
        <div className="w-1.5 h-1.5 bg-tactical-accent rounded-sm shadow-[0_0_5px_#00ff41]" />
        <span className="text-white/80">OPTIMAL (NOMINAL)</span>
     </div>
     <div className="flex items-center gap-3">
        <div className="w-1.5 h-1.5 bg-tactical-warning rounded-sm shadow-[0_0_5px_#ffcc00]" />
        <span className="text-white/80">MONITOR (DEVIATION)</span>
     </div>
     <div className="flex items-center gap-3">
        <div className="w-1.5 h-1.5 bg-tactical-alert rounded-sm shadow-[0_0_5px_#ff0033]" />
        <span className="text-white/80">CRITICAL (INTERVENE)</span>
     </div>
  </div>
);

const BioMeshRenderer = ({ model, zones, layers, textureUrl, mode, isAnalyzed, timeline, selectedZone, onZoneClick }: any) => {
  const meshRef = useRef<THREE.Group>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const timeRef = useRef(0);

  useEffect(() => {
    if (textureUrl) {
      new THREE.TextureLoader().load(textureUrl, (tex) => {
        tex.flipY = false;
        setTexture(tex);
      });
    }
  }, [textureUrl]);

  const tacticalMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: texture ? 0xffffff : 0x222222,
      map: texture,
      metalness: 0.2,
      roughness: 0.7,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.1,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uIsAnalyzed = { value: isAnalyzed ? 1.0 : 0.0 };
      
      const getZoneData = (name: string) => {
        const z = zones.find((z: any) => z.name.toLowerCase().includes(name.toLowerCase()));
        return { 
          val: z ? z.value / 100 : 1.0, 
          status: z ? z.status : 'Optimal' 
        };
      };
      
      const f = getZoneData('forehead');
      const n = getZoneData('t-zone');
      const c = getZoneData('cheek');
      const j = getZoneData('jaw');
      const b = getZoneData('back');
      const l = getZoneData('leg');
      const chest = getZoneData('chest');
      const arms = getZoneData('arm');
      const neck = getZoneData('neck');
      const eyes = getZoneData('eyes');
      const uEyes = getZoneData('under-eyes');

      shader.uniforms.uMode = { value: mode === 'FACE' ? 0.0 : 1.0 };
      shader.uniforms.uForehead = { value: f.val };
      shader.uniforms.uNose = { value: n.val };
      shader.uniforms.uCheeks = { value: c.val };
      shader.uniforms.uJaw = { value: j.val };
      shader.uniforms.uBack = { value: b.val };
      shader.uniforms.uLegs = { value: l.val };
      shader.uniforms.uChest = { value: chest.val };
      shader.uniforms.uArms = { value: arms.val };
      shader.uniforms.uNeck = { value: neck.val };
      shader.uniforms.uEyes = { value: eyes.val };
      shader.uniforms.uUnderEyes = { value: uEyes.val };

      shader.vertexShader = `
        varying vec3 vWorldPosition;
        varying vec3 vLocalPosition;
        ${shader.vertexShader}
      `.replace(`#include <begin_vertex>`, `#include <begin_vertex>\nvec4 worldPos = modelMatrix * vec4(position, 1.0);\nvWorldPosition = worldPos.xyz;\nvLocalPosition = position;`);

      shader.fragmentShader = `
        uniform float uTime;
        uniform float uMode;
        uniform float uIsAnalyzed;
        uniform float uForehead;
        uniform float uNose;
        uniform float uCheeks;
        uniform float uJaw;
        uniform float uBack;
        uniform float uLegs;
        uniform float uChest;
        uniform float uArms;
        uniform float uNeck;
        uniform float uEyes;
        uniform float uUnderEyes;
        varying vec3 vWorldPosition;
        varying vec3 vLocalPosition;
        ${shader.fragmentShader}
      `.replace(
        `#include <dithering_fragment>`,
        `#include <dithering_fragment>
        if (uIsAnalyzed > 0.5) {
          float pulse = sin(uTime * 3.0) * 0.05 + 0.95;
          float weight = 0.0;
          
          // Normalized coordinates based on model local space
          // Face (LeePerry) is roughly -0.5 to 0.5 centered.
          // Body (Xbot) is 0.0 (feet) to 1.8 (head).
          float y = vLocalPosition.y;
          float x = vLocalPosition.x;
          float z = vLocalPosition.z;

          if (uMode < 0.5) {
             // FACE MODE
             if (y > 0.25) {
                weight = 1.0 - uForehead;
             } else if (abs(x) < 0.1 && y > 0.0 && y <= 0.25) {
                weight = 1.0 - uNose;
             } else if (abs(x) > 0.1 && y > 0.15 && y <= 0.3) {
                weight = 1.0 - uEyes;
             } else if (abs(x) > 0.1 && y > 0.05 && y <= 0.15) {
                weight = 1.0 - uUnderEyes;
             } else if (abs(x) > 0.1 && y > -0.2 && y <= 0.05) {
                weight = 1.0 - uCheeks;
             } else if (y <= -0.2) {
                weight = 1.0 - uJaw;
             }
          } else {
             // BODY MODE
             if (y > 1.6) {
                weight = 1.0 - uForehead; 
             } else if (y > 1.5 && y <= 1.6) {
                weight = 1.0 - uNeck;
             } else if (y > 0.8 && y <= 1.5) {
                if (abs(x) > 0.2) {
                   weight = 1.0 - uArms;
                } else if (z < -0.05) {
                   weight = 1.0 - uBack;
                } else {
                   weight = 1.0 - uChest;
                }
             } else if (y <= 0.8) {
                weight = 1.0 - uLegs;
             }
          }
          
          vec3 healthColor = vec3(0.0, 1.0, 0.4); 
          float w = clamp(weight, 0.0, 1.0);
          
          if (w < 0.2) {
             healthColor = mix(vec3(0.0, 1.0, 0.4), vec3(1.0, 1.0, 0.0), w * 5.0); 
          } else if (w < 0.5) {
             healthColor = mix(vec3(1.0, 1.0, 0.0), vec3(1.0, 0.5, 0.0), (w - 0.2) * 3.33); 
          } else if (w < 0.8) {
             healthColor = mix(vec3(1.0, 0.5, 0.0), vec3(1.0, 0.0, 0.0), (w - 0.5) * 3.33); 
          } else {
             healthColor = mix(vec3(1.0, 0.0, 0.0), vec3(0.3, 0.0, 0.0), (w - 0.8) * 5.0); 
          }

          gl_FragColor.rgb = mix(gl_FragColor.rgb, healthColor * pulse, 0.6);
        }
        `
      );
      mat.userData.shader = shader;
    };
    return mat;
  }, [texture, zones, isAnalyzed, mode, timeline]);

  useFrame((state, delta) => {
    timeRef.current += delta;
    if (tacticalMaterial.userData.shader) {
      tacticalMaterial.userData.shader.uniforms.uTime.value = timeRef.current;
    }
  });

  const scene = useMemo(() => {
    if (!model?.scene) return null;
    const cloned = model.scene.clone();
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const center = new THREE.Vector3();
    box.getCenter(center);
    
    const isMobile = window.innerWidth < 768;
    const targetHeight = mode === 'FACE' ? (isMobile ? 1.4 : 1.6) : (isMobile ? 2.8 : 3.2);
    const scaleFactor = targetHeight / size.y;
    cloned.scale.setScalar(scaleFactor);
    cloned.position.sub(center.multiplyScalar(scaleFactor));
    
    cloned.position.y = mode === 'FACE' ? (isMobile ? 0.35 : 0.2) : (isMobile ? -1.0 : -1.2); 

    cloned.traverse((child: any) => {
      if (child.isMesh) {
        child.material = tacticalMaterial;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return cloned;
  }, [model, tacticalMaterial, mode]);

  const labels = useMemo(() => {
    if (!isAnalyzed) return null;
    return zones.map(z => {
      let pos: [number, number, number] = [0, 0, 0];
      const n = z.name.toLowerCase();
      
      if (mode === 'FACE') {
        if (n.includes('forehead')) pos = [0, 0.8, 0.5];
        else if (n.includes('t-zone') || n.includes('nasal')) pos = [0, 0.4, 0.7];
        else if (n.includes('under-eyes')) pos = [0.25, 0.45, 0.6];
        else if (n.includes('eyes')) pos = [0.25, 0.6, 0.6];
        else if (n.includes('cheeks')) pos = [0.45, 0.3, 0.5];
        else if (n.includes('jaw')) pos = [0, -0.4, 0.7];
      } else {
        if (n.includes('neck')) pos = [0, 0.15, 0.3];
        else if (n.includes('chest')) pos = [0, -0.3, 0.4];
        else if (n.includes('arms')) pos = [0.7, -0.4, 0.2];
        else if (n.includes('legs')) pos = [0.3, -1.8, 0.2];
        else if (n.includes('back')) pos = [0, -0.3, -0.6];
        else if (n.includes('forehead')) pos = [0, 0.3, 0.3];
      }
      
      if (pos[0] === 0 && pos[1] === 0 && !n.includes('chest') && !n.includes('neck')) return null;
      const isSelected = selectedZone === z.name;
      return <ZonalScoreTag key={z.id} position={pos} name={z.name} score={z.value} status={z.status} isSelected={isSelected} />;
    });
  }, [isAnalyzed, zones, mode, selectedZone]);

  return (
    <group 
      groupName="BIO_STAGE" 
      onClick={(e) => {
        // Simple raycasting mock - in a full implementation we'd check intersected object name
        e.stopPropagation();
      }}
    >
      {scene && <primitive object={scene} />}
      {labels}
    </group>
  );
};

const AnatomyCore = (props: any) => {
  const url = props.mode === 'FACE' ? FACE_MODEL_URL : BODY_MODEL_URL;
  const { scene } = useGLTF(url);
  return <BioMeshRenderer {...props} model={{ scene }} />;
};

const TelemetryOverlay = ({ isAnalyzed, timeline }: { isAnalyzed: boolean, timeline: number }) => (
  <div className="absolute inset-0 pointer-events-none z-10 p-3 md:p-6 flex flex-col justify-between font-mono text-[9px]">
    <div className="flex justify-between items-start">
      <div className="flex flex-col gap-1">
        <div className="text-tactical-accent font-black tracking-[0.5em] uppercase flex items-center gap-2">
          <Target size={14} className="animate-pulse" /> PROJECTION_HUD_ACTIVE
        </div>
        <div className="text-white/40 uppercase tracking-widest flex items-center gap-2">
          {isAnalyzed ? <ShieldCheck size={10} className="text-tactical-accent" /> : <Activity size={10} />}
          STATE: {isAnalyzed ? `DIAGNOSTIC_HEATMAP_LOCKED` : 'IDLE'}
        </div>
      </div>
    </div>
    {isAnalyzed && <StabilityLegend />}
  </div>
);

export const BioDigitalSimulator: React.FC<any> = (props) => {
  const isAnalyzed = props.zones.length > 0;
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <div className="w-full h-full relative bg-[#010101] overflow-hidden group/canvas rounded-sm border border-tactical-border/30">
      <Canvas shadows dpr={[1, 2]}>
        <PerspectiveCamera makeDefault position={[0, 1, isMobile ? 12 : 9]} fov={35} />
        <OrbitControls 
          enablePan={false} 
          minPolarAngle={Math.PI / 6} 
          maxPolarAngle={Math.PI / 1.5} 
          minDistance={props.mode === 'FACE' ? (isMobile ? 5 : 4) : (isMobile ? 8 : 6)}
          maxDistance={props.mode === 'FACE' ? (isMobile ? 18 : 14) : (isMobile ? 30 : 25)}
          autoRotate={!isAnalyzed}
          autoRotateSpeed={0.5}
        />
        
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow />
        <pointLight position={[-5, 5, -5]} intensity={1.5} color="#00ff41" />
        <spotLight position={[0, 15, 0]} intensity={1.2} penumbra={1} angle={0.4} color="#60a5fa" />

        <Suspense fallback={<Html center><div className="flex flex-col items-center gap-4"><div className="w-48 h-1 bg-white/5 overflow-hidden"><div className="h-full bg-tactical-accent animate-loading" /></div><span className="text-tactical-accent font-mono animate-pulse uppercase tracking-[0.8em] text-[10px]">SYNCING_HEATMAP...</span></div></Html>}>
          <AnatomyCore {...props} isAnalyzed={isAnalyzed} />
        </Suspense>

        <ContactShadows opacity={0.7} scale={20} blur={3.0} far={15} color="#000000" />
        <Grid position={[0, -1.01, 0]} infiniteGrid fadeDistance={50} cellColor="#0a0a0a" sectionColor="#00ff41" opacity={0.15} />
      </Canvas>
      <TelemetryOverlay isAnalyzed={isAnalyzed} timeline={props.timeline} />
      <div className="absolute top-4 right-4 pointer-events-none font-mono text-[7px] text-tactical-dim text-right">
        INTERACT: ORBIT TO ROTATE<br/>CLICK ZONE TO ANALYZE
      </div>
    </div>
  );
};
