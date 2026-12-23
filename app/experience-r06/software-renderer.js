// Canvas fallback for browsers without WebGL. Same scene geometry; simplified lighting.
import * as T from './vendor/three.module.js';
import {Projector,RenderableFace,RenderableLine,RenderableSprite} from './vendor/Projector.js';
export class SoftwareRenderer {
 constructor({canvas}){this.canvas=canvas;this.ctx=canvas.getContext('2d');if(!this.ctx)throw Error('Canvas unavailable');this.projector=new Projector();this.shadowMap={};this.isSoftwareRenderer=true;this.toneMappingExposure=1.35;this.color=new T.Color();this.point=new T.Vector3();this.lightPos=new T.Vector3();this.direction=new T.Vector3();}
 setPixelRatio(){}
 setSize(w,h){const scale=Math.min(1,850/w);this.w=Math.round(w*scale);this.h=Math.round(h*scale);this.canvas.width=this.w;this.canvas.height=this.h;this.image=this.ctx.createImageData(this.w,this.h);this.depth=new Float32Array(this.w*this.h);}
 render(scene,camera){const ctx=this.ctx,w=this.w,h=this.h;if(!w||!h)return;const pixels=this.image.data;pixels.fill(0);this.depth.fill(Infinity);const data=this.projector.projectScene(scene,camera,true,true);const cam=camera.position;
 const encode=x=>{x*=this.toneMappingExposure;const tone=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return Math.round(255*Math.pow(Math.max(0,Math.min(1,tone)),1/2.2));};
 const elements=data.elements.filter(e=>!e.material?.transparent).concat(data.elements.filter(e=>e.material?.transparent));
 for(const el of elements){if(!(el instanceof RenderableFace))continue;const vs=[el.v1,el.v2,el.v3];if(vs.some(v=>v.positionScreen.z< -1||v.positionScreen.z>1))continue;const m=el.material;if(!m||m.opacity<=.001)continue;
 // Procedural glow planes are handled by the lighting model here.
 if(m.blending===T.AdditiveBlending)continue;
 const shadeAt=p=>{const n=el.normalModel; let lr=.14,lg=.17,lb=.17;
 if(!m.isMeshBasicMaterial){for(const l of data.lights){if(l.isHemisphereLight){const a=n.y*.5+.5;lr+=l.intensity*(l.color.r*a+l.groundColor.r*(1-a))*.25;lg+=l.intensity*(l.color.g*a+l.groundColor.g*(1-a))*.25;lb+=l.intensity*(l.color.b*a+l.groundColor.b*(1-a))*.25;}else if(l.isPointLight||l.isDirectionalLight){this.lightPos.setFromMatrixPosition(l.matrixWorld);this.direction.subVectors(this.lightPos,p);const distance=this.direction.length();this.direction.normalize();let power=Math.max(0,n.dot(this.direction))*l.intensity;if(l.isPointLight)power/=Math.max(.45,distance*distance)*1.5;else power*=.35;lr+=l.color.r*power;lg+=l.color.g*power;lb+=l.color.b*power;}}}else lr=lg=lb=1;
 const color=m.color||this.color.set('#ffffff'),em=m.emissive||{r:0,g:0,b:0},ei=m.emissiveIntensity||0;let r=color.r*lr+em.r*ei,g=color.g*lg+em.g*ei,b=color.b*lb+em.b*ei;
 // Distance haze softens the room's far corners.
 const haze=Math.min(.22,p.distanceTo(cam)*.008);r=r*(1-haze)+.006*haze;g=g*(1-haze)+.012*haze;b=b*(1-haze)+.014*haze;
 return [encode(r),encode(g),encode(b)];
};
 const rgb0=shadeAt(vs[0].positionWorld),rgb1=shadeAt(vs[1].positionWorld),rgb2=shadeAt(vs[2].positionWorld);
 const x0=(vs[0].positionScreen.x*.5+.5)*w,y0=(-vs[0].positionScreen.y*.5+.5)*h,z0=vs[0].positionScreen.z;
 const x1=(vs[1].positionScreen.x*.5+.5)*w,y1=(-vs[1].positionScreen.y*.5+.5)*h,z1=vs[1].positionScreen.z;
 const x2=(vs[2].positionScreen.x*.5+.5)*w,y2=(-vs[2].positionScreen.y*.5+.5)*h,z2=vs[2].positionScreen.z;
 const den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(den)<.00001)continue;
 const minX=Math.max(0,Math.floor(Math.min(x0,x1,x2))),maxX=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2))),minY=Math.max(0,Math.floor(Math.min(y0,y1,y2))),maxY=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)));
 const dax=(y1-y2)/den,day=(x2-x1)/den,dbx=(y2-y0)/den,dby=(x0-x2)/den;
 for(let y=minY;y<=maxY;y++){let a=((y1-y2)*(minX+.5-x2)+(x2-x1)*(y+.5-y2))/den,bb=((y2-y0)*(minX+.5-x2)+(x0-x2)*(y+.5-y2))/den;for(let x=minX;x<=maxX;x++,a+=dax,bb+=dbx){const cc=1-a-bb;if(a<-.00001||bb<-.00001||cc<-.00001)continue;const z=a*z0+bb*z1+cc*z2,idx=y*w+x;if(z>=this.depth[idx])continue;if(m.depthWrite!==false)this.depth[idx]=z;const i=idx*4,alpha=m.transparent?m.opacity:1;pixels[i]=(a*rgb0[0]+bb*rgb1[0]+cc*rgb2[0])*alpha+pixels[i]*(1-alpha);pixels[i+1]=(a*rgb0[1]+bb*rgb1[1]+cc*rgb2[1])*alpha+pixels[i+1]*(1-alpha);pixels[i+2]=(a*rgb0[2]+bb*rgb1[2]+cc*rgb2[2])*alpha+pixels[i+2]*(1-alpha);pixels[i+3]=255;}}
 }
 ctx.putImageData(this.image,0,0);
 }
}
