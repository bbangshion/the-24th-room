import * as T from 'three'

// All opaque batches share a single set of uniforms. Project area-light falloff
// onto actual world positions rather than compositing a screen-space glow.
export class RoomLight {
  readonly fixture={value:new T.Vector2(1,0.32)}
  readonly screen={value:new T.Color(0)}
  readonly geometry = { value: new T.Vector4(2, 2, 0, 0) }
  readonly grade = { value: new T.Vector4(1, 0, 0, 0) }
  install(mat: T.MeshStandardMaterial) {
    const geometry = this.geometry,
      grade = this.grade
    mat.customProgramCacheKey = () => 'wav-interior-v15'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.hausScreen=this.screen
      shader.uniforms.hausFixture=this.fixture
      shader.uniforms.hausRoom = geometry
      shader.uniforms.hausGrade = grade
      const pass = 'varying vec3 hausP;\n'
      shader.vertexShader =
        pass +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nhausP=(modelMatrix*vec4(transformed,1.)).xyz;',
        )
      shader.fragmentShader =
        pass +
        'uniform vec2 hausFixture; uniform vec3 hausScreen; uniform vec4 hausRoom,hausGrade;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
   if (hausGrade.x > 0.) {
    vec2 walls = max(vec2(0.), hausRoom.xy-abs(hausP.xz));
    float back=hausRoom.y+hausP.z;
    float y=max(0.,hausP.y);
    float ceiling=max(0.,2.58-y);
    float edge=min(walls.x,walls.y);
    float lounge=hausRoom.z;
    float daylight=hausGrade.y;
    float night=1.-daylight;
    float warmth=hausGrade.z;
    float focus=hausGrade.w;
    float rim=exp2(-6.4*edge);
    float occlusion=1.-0.26*rim*exp2(-y*6.)-0.16*exp2(-ceiling*8.)*rim;
    // Paired recessed washers under the cornice. Lamps are at the same
    // coordinates as the brass ceiling trims in the scene.
    float dx=abs(hausP.x)-hausRoom.x*0.42;
    float d=max(0.,ceiling-0.035);
    float w=0.21+0.29*d;
    float pool=exp2(-(dx*dx+0.60*(back-0.32)*(back-0.32))/(w*w))/(1.+d*d*0.73);
    float cove=rim*exp2(-abs(ceiling-0.115)*5.2);
    vec3 bulb=hausFixture.x*mix(vec3(1.06,0.55,0.255),vec3(0.92,0.967,1.06),hausFixture.y);
    float bounce=exp2(-abs(hausP.x)*1.64-abs(y-1.17)*2.0-back*1.40);
    vec3 soft=vec3(0.84,0.93,1.14);
    vec3 light=mix(vec3(1.0,1.01,1.06),vec3(0.95,1.06,1.22),night);
    light+=bulb*(pool*1.35+cove*0.44)*(0.52+night*0.67+warmth*0.5);
    float pane=hausRoom.w>0.5 ? hausRoom.y-hausP.z : hausRoom.x+hausP.x;
    float axis=hausRoom.w>0.5 ? hausP.x : hausP.z+0.38;
    float ray=axis+0.28*pane;
    float blur=0.11+0.062*pane;
    float aperture=1.-smoothstep(1.17-blur,1.17+blur,abs(ray));
    float mullion=smoothstep(0.,blur+0.04,abs(ray));
    float sheen=aperture*(0.65+0.35*mullion)*max(0.,1.-pane*0.19);
    float paneLight=sheen*smoothstep(0.50,0.91,y+0.43*pane)*(1.-smoothstep(2.02,2.56,y+0.43*pane));
    light+=soft*(0.09+daylight*0.60)*paneLight;
    vec3 toLamp=hausP-vec3(1.93,1.43,0.38-hausRoom.y);
    light+=bulb*(lounge*1.25/(1.+dot(toLamp,toLamp)*2.8));
    float shelf=exp2(-abs(y-1.79)*10.0-abs(back-0.093)*5.0)*(1.-smoothstep(1.0,1.33,abs(hausP.x+0.105)));
    light+=lounge*bulb*shelf*0.92;
    light*=1.+(hausFixture.x-1.)*(0.14+night*0.29);
    // The TV colour is sampled from a local jacket and only updates on playback events.
    light+=lounge*hausScreen*(0.14+1.42*bounce);
    light*=mix(vec3(1.),vec3(1.12,0.97,0.81),warmth);
    light*=mix(vec3(1.),vec3(0.48,0.53,0.63),focus);
    outgoingLight*=mix(vec3(1.),light*occlusion,hausGrade.x);
   }
   #include <opaque_fragment>`,
        )
    }
  }
}
