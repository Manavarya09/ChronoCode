import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const corridorVertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  
  uniform float uTime;
  uniform float uWaveIntensity;
  
  // Simplex noise function
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    
    vec4 x = x_ *ns.x + ns.yyyy;
    vec4 y = y_ *ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
    
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }
  
  void main() {
    vUv = uv;
    vPosition = position;
    vNormal = normalize(normalMatrix * normal);
    
    vec3 pos = position;
    
    // Organic wave distortion
    float wave1 = sin(pos.z * 0.05 + uTime * 0.3) * 2.0;
    float wave2 = cos(pos.z * 0.08 + uTime * 0.2) * 1.5;
    float wave3 = snoise(vec3(pos.z * 0.02, uTime * 0.1, 0.0)) * 3.0;
    
    pos.x += wave1 * uWaveIntensity;
    pos.y += wave2 * uWaveIntensity;
    pos.x += snoise(vec3(pos.z * 0.03, uTime * 0.15, 1.0)) * wave3 * uWaveIntensity;
    
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPosition = worldPos.xyz;
    
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const corridorFragmentShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  
  uniform float uTime;
  uniform float uLength;
  uniform vec3 uCameraPosition;
  
  // Colors
  const vec3 cyan = vec3(0.0, 0.96, 1.0);
  const vec3 magenta = vec3(1.0, 0.0, 1.0);
  const vec3 blue = vec3(0.1, 0.4, 1.0);
  const vec3 purple = vec3(0.6, 0.0, 1.0);
  const vec3 white = vec3(1.0, 1.0, 1.0);
  
  float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
  }
  
  void main() {
    float z = -vPosition.z;
    float normalizedZ = z / uLength;
    
    // Distance from camera for fog
    float dist = length(vWorldPosition - uCameraPosition);
    
    // Multi-layered color gradients
    float pulse1 = sin(z * 0.15 - uTime * 1.5) * 0.5 + 0.5;
    float pulse2 = sin(z * 0.08 + uTime * 0.8) * 0.5 + 0.5;
    float pulse3 = sin(z * 0.2 - uTime * 2.0) * 0.5 + 0.5;
    
    // Color mixing
    vec3 color1 = mix(cyan, magenta, pulse1);
    vec3 color2 = mix(blue, purple, pulse2);
    vec3 color = mix(color1, color2, sin(normalizedZ * 3.14159) * 0.5 + 0.5);
    
    // Add white highlights
    float highlight = pow(pulse3, 8.0);
    color = mix(color, white, highlight * 0.5);
    
    // Tech grid pattern
    float gridScale = 60.0;
    float gridY = abs(sin(normalizedZ * gridScale));
    float gridX = abs(sin(vUv.x * 30.0));
    
    // Hexagonal pattern overlay
    float hexPattern = 0.0;
    vec2 hexUv = vUv * 20.0;
    vec2 hexId = floor(hexUv);
    vec2 hexF = fract(hexUv);
    
    float hexDist = length(hexF - 0.5);
    hexPattern = smoothstep(0.4, 0.35, hexDist);
    
    float grid = max(gridX * 0.3, gridY * 0.5);
    grid = max(grid, hexPattern * 0.4);
    
    // Edge glow (rings of light)
    float rings = sin(normalizedZ * 200.0 - uTime * 3.0);
    rings = smoothstep(0.8, 1.0, rings);
    
    // Random sparkles
    float sparkle = random(vUv + uTime * 0.1);
    sparkle = pow(sparkle, 20.0);
    
    // Fresnel effect for edge highlighting
    vec3 viewDir = normalize(uCameraPosition - vWorldPosition);
    float fresnel = pow(1.0 - abs(dot(viewDir, vNormal)), 3.0);
    
    // Calculate alpha
    float alpha = 0.15;
    alpha += grid * 0.3;
    alpha += fresnel * 0.5;
    alpha += rings * 0.3;
    alpha += sparkle * 0.5;
    
    // Intensity boost for fresnel
    color += fresnel * cyan * 0.8;
    color += rings * white * 0.5;
    
    // Distance fog
    float fog = 1.0 - smoothstep(0.0, 80.0, dist);
    alpha *= fog;
    
    // Fade at ends
    float endFade = smoothstep(0.0, 0.1, normalizedZ) * smoothstep(1.0, 0.9, normalizedZ);
    alpha *= endFade;
    
    // Add emissive glow
    color *= 1.5;
    
    gl_FragColor = vec4(color, alpha * 0.7);
  }
`

// Volumetric light rings
const ringVertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  
  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const ringFragmentShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  
  uniform float uTime;
  uniform float uLength;
  uniform vec3 uColor;
  
  void main() {
    float z = -vPosition.z;
    float normalizedZ = z / uLength;
    
    float ring = sin(normalizedZ * 100.0 - uTime * 4.0);
    ring = smoothstep(0.9, 1.0, ring);
    
    float edge = abs(vUv.y - 0.5) * 2.0;
    edge = smoothstep(1.0, 0.0, edge);
    
    vec3 color = uColor * (1.0 + ring * 2.0);
    float alpha = ring * edge * 0.8;
    
    float dist = length(vPosition.xy);
    alpha *= smoothstep(20.0, 10.0, dist);
    
    gl_FragColor = vec4(color, alpha);
  }
`

function Corridor({ length = 100 }) {
  const meshRef = useRef()
  const materialRef = useRef()
  const ringsRef = useRef()
  
  const geometry = useMemo(() => {
    const geo = new THREE.CylinderGeometry(18, 18, length, 64, 200, true)
    geo.rotateX(-Math.PI / 2)
    return geo
  }, [length])
  
  const ringGeometry = useMemo(() => {
    const geo = new THREE.RingGeometry(5, 17, 64)
    return geo
  }, [])
  
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uLength: { value: length },
    uCameraPosition: { value: new THREE.Vector3() },
    uWaveIntensity: { value: 0.15 }
  }), [length])
  
  const ringUniforms = useMemo(() => ({
    uTime: { value: 0 },
    uLength: { value: length },
    uColor: { value: new THREE.Color('#00f5ff') }
  }), [length])
  
  const ringCount = 30
  
  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime
      materialRef.current.uniforms.uLength.value = length
      materialRef.current.uniforms.uCameraPosition.value.copy(state.camera.position)
    }
    
    if (ringsRef.current) {
      ringsRef.current.children.forEach((ring, i) => {
        if (ring.material.uniforms) {
          ring.material.uniforms.uTime.value = state.clock.elapsedTime + i * 0.5
        }
      })
    }
  })
  
  return (
    <group>
      {/* Main corridor */}
      <mesh ref={meshRef} geometry={geometry} position={[0, 0, -length / 2]}>
        <shaderMaterial
          ref={materialRef}
          vertexShader={corridorVertexShader}
          fragmentShader={corridorFragmentShader}
          uniforms={uniforms}
          transparent
          side={THREE.BackSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      
      {/* Inner glow corridor */}
      <mesh position={[0, 0, -length / 2]}>
        <cylinderGeometry args={[12, 12, length, 32, 100, true]} />
        <shaderMaterial
          vertexShader={corridorVertexShader}
          fragmentShader={corridorFragmentShader}
          uniforms={uniforms}
          transparent
          side={THREE.BackSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.3}
        />
      </mesh>
      
      {/* Light rings */}
      <group ref={ringsRef}>
        {Array.from({ length: ringCount }).map((_, i) => (
          <mesh
            key={i}
            position={[0, 0, -(i / ringCount) * length]}
            rotation={[0, 0, 0]}
          >
            <ringGeometry args={[4, 16, 64]} />
            <shaderMaterial
              vertexShader={ringVertexShader}
              fragmentShader={ringFragmentShader}
              uniforms={{
                uTime: { value: i * 0.3 },
                uLength: { value: length },
                uColor: { value: new THREE.Color(i % 2 === 0 ? '#00f5ff' : '#ff00ff') }
              }}
              transparent
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export default Corridor
