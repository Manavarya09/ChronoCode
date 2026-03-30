import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../store/useStore'

const particleVertexShader = `
  attribute float size;
  attribute float intensity;
  attribute vec3 customColor;
  attribute float alpha;
  
  varying float vIntensity;
  varying vec3 vColor;
  varying float vAlpha;
  
  uniform float uTime;
  uniform float uTimelinePosition;
  
  // Noise function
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
    vIntensity = intensity;
    vColor = customColor;
    vAlpha = alpha;
    
    vec3 pos = position;
    
    // Calculate distance from camera
    float distance = abs(pos.z + uTimelinePosition);
    float visibility = smoothstep(80.0, 10.0, distance);
    
    // Organic movement
    float noise1 = snoise(vec3(pos.z * 0.1, uTime * 0.5, pos.x * 0.1));
    float noise2 = snoise(vec3(pos.x * 0.1, pos.z * 0.1, uTime * 0.3));
    
    pos.x += sin(uTime * 2.0 + position.z * 0.3) * 0.5 + noise1 * 0.3;
    pos.y += cos(uTime * 1.5 + position.x * 0.3) * 0.5 + noise2 * 0.3;
    
    // Spiral motion
    float spiralAngle = uTime + position.z * 0.1;
    pos.x += sin(spiralAngle) * 0.2;
    pos.y += cos(spiralAngle) * 0.2;
    
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    
    // Size attenuation with visibility
    gl_PointSize = size * (400.0 / -mvPosition.z) * visibility * (0.8 + intensity * 0.4);
    gl_Position = projectionMatrix * mvPosition;
  }
`

const particleFragmentShader = `
  varying float vIntensity;
  varying vec3 vColor;
  varying float vAlpha;
  
  uniform float uTime;
  
  void main() {
    // Circular point with soft glow
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    
    // Core
    float core = 1.0 - smoothstep(0.0, 0.15, dist);
    
    // Glow
    float glow = 1.0 - smoothstep(0.0, 0.5, dist);
    glow = pow(glow, 2.0);
    
    // Pulse animation
    float pulse = sin(uTime * 4.0 + vIntensity * 10.0) * 0.2 + 0.8;
    
    // Combine
    float alpha = (core + glow * 0.5) * vIntensity * pulse * vAlpha;
    
    // Color with brightness boost for core
    vec3 color = vColor * (1.0 + core * 2.0);
    
    if (dist > 0.5) discard;
    
    gl_FragColor = vec4(color, alpha);
  }
`

// Trail particle shader
const trailVertexShader = `
  attribute float size;
  attribute float alpha;
  attribute vec3 customColor;
  
  varying float vAlpha;
  varying vec3 vColor;
  
  uniform float uTime;
  
  void main() {
    vAlpha = alpha;
    vColor = customColor;
    
    vec3 pos = position;
    
    // Trailing effect
    float trail = sin(uTime * 3.0 + position.z * 0.5) * 0.3;
    pos.x += trail;
    
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = size * (200.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`

const trailFragmentShader = `
  varying float vAlpha;
  varying vec3 vColor;
  
  uniform float uTime;
  
  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    
    float alpha = (1.0 - smoothstep(0.0, 0.5, dist)) * vAlpha;
    vec3 color = vColor;
    
    if (dist > 0.5) discard;
    
    gl_FragColor = vec4(color, alpha * 0.6);
  }
`

function CommitParticles({ commits = [] }) {
  const pointsRef = useRef()
  const trailsRef = useRef()
  const burstRef = useRef()
  
  const { timelinePosition } = useStore()
  
  // Main particle system
  const { geometry, trailGeometry, burstGeometry } = useMemo(() => {
    if (!commits.length) {
      return {
        geometry: new THREE.BufferGeometry(),
        trailGeometry: new THREE.BufferGeometry(),
        burstGeometry: new THREE.BufferGeometry()
      }
    }
    
    // Sample commits to reduce count if too many
    const sampledCommits = commits.length > 500 
      ? commits.filter((_, i) => i % Math.ceil(commits.length / 500) === 0)
      : commits
    
    const count = sampledCommits.length
    
    const positions = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const intensities = new Float32Array(count)
    const alphas = new Float32Array(count)
    const colors = new Float32Array(count * 3)
    
    const cyan = new THREE.Color('#00f5ff')
    const magenta = new THREE.Color('#ff00ff')
    const blue = new THREE.Color('#0066ff')
    const white = new THREE.Color('#ffffff')
    const purple = new THREE.Color('#8b5cf6')
    
    const colorPalette = [cyan, magenta, blue, white, purple]
    
    sampledCommits.forEach((commit, i) => {
      const pos = commit.position
      positions[i * 3] = pos[0]
      positions[i * 3 + 1] = pos[1]
      positions[i * 3 + 2] = pos[2]
      
      sizes[i] = 0.2 + Math.random() * 0.4
      intensities[i] = commit.intensity || 0.5
      alphas[i] = 0.3 + Math.random() * 0.7
      
      const colorChoice = colorPalette[Math.floor(Math.random() * colorPalette.length)]
      colors[i * 3] = colorChoice.r
      colors[i * 3 + 1] = colorChoice.g
      colors[i * 3 + 2] = colorChoice.b
    })
    
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
    geo.setAttribute('intensity', new THREE.BufferAttribute(intensities, 1))
    geo.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1))
    geo.setAttribute('customColor', new THREE.BufferAttribute(colors, 3))
    
    // Trail particles
    const trailCount = Math.min(count * 3, 1500)
    const trailPositions = new Float32Array(trailCount * 3)
    const trailSizes = new Float32Array(trailCount)
    const trailAlphas = new Float32Array(trailCount)
    const trailColors = new Float32Array(trailCount * 3)
    
    for (let i = 0; i < trailCount; i++) {
      const commitIndex = i % count
      const offset = Math.floor(i / count)
      
      const baseX = sampledCommits[commitIndex].position[0]
      const baseY = sampledCommits[commitIndex].position[1]
      const baseZ = sampledCommits[commitIndex].position[2]
      
      trailPositions[i * 3] = baseX + (Math.random() - 0.5) * 2 - offset * 0.1
      trailPositions[i * 3 + 1] = baseY + (Math.random() - 0.5) * 2
      trailPositions[i * 3 + 2] = baseZ - offset * 0.5
      
      trailSizes[i] = 0.1 + Math.random() * 0.15
      trailAlphas[i] = Math.max(0, 0.8 - offset * 0.15)
      
      const colorChoice = colorPalette[Math.floor(Math.random() * colorPalette.length)]
      trailColors[i * 3] = colorChoice.r
      trailColors[i * 3 + 1] = colorChoice.g
      trailColors[i * 3 + 2] = colorChoice.b
    }
    
    const trailGeo = new THREE.BufferGeometry()
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3))
    trailGeo.setAttribute('size', new THREE.BufferAttribute(trailSizes, 1))
    trailGeo.setAttribute('alpha', new THREE.BufferAttribute(trailAlphas, 1))
    trailGeo.setAttribute('customColor', new THREE.BufferAttribute(trailColors, 3))
    
    // Burst particles (active commits)
    const burstCount = 200
    const burstPositions = new Float32Array(burstCount * 3)
    const burstSizes = new Float32Array(burstCount)
    const burstAlphas = new Float32Array(burstCount)
    const burstColors = new Float32Array(burstCount * 3)
    
    for (let i = 0; i < burstCount; i++) {
      const angle = Math.random() * Math.PI * 2
      const radius = Math.random() * 10
      const z = -Math.random() * 100
      
      burstPositions[i * 3] = Math.cos(angle) * radius
      burstPositions[i * 3 + 1] = (Math.random() - 0.5) * 8
      burstPositions[i * 3 + 2] = z
      
      burstSizes[i] = 0.1 + Math.random() * 0.3
      burstAlphas[i] = 0.3 + Math.random() * 0.5
      
      const colorChoice = colorPalette[Math.floor(Math.random() * colorPalette.length)]
      burstColors[i * 3] = colorChoice.r
      burstColors[i * 3 + 1] = colorChoice.g
      burstColors[i * 3 + 2] = colorChoice.b
    }
    
    const burstGeo = new THREE.BufferGeometry()
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3))
    burstGeo.setAttribute('size', new THREE.BufferAttribute(burstSizes, 1))
    burstGeo.setAttribute('alpha', new THREE.BufferAttribute(burstAlphas, 1))
    burstGeo.setAttribute('customColor', new THREE.BufferAttribute(burstColors, 3))
    
    return { geometry: geo, trailGeometry: trailGeo, burstGeometry: burstGeo }
  }, [commits])
  
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uTimelinePosition: { value: 0 }
  }), [])
  
  const trailUniforms = useMemo(() => ({
    uTime: { value: 0 }
  }), [])
  
  const burstUniforms = useMemo(() => ({
    uTime: { value: 0 }
  }), [])
  
  useFrame((state) => {
    if (pointsRef.current) {
      const mat = pointsRef.current.material
      if (mat.uniforms) {
        mat.uniforms.uTime.value = state.clock.elapsedTime
        mat.uniforms.uTimelinePosition.value = timelinePosition
      }
    }
    
    if (trailsRef.current) {
      const mat = trailsRef.current.material
      if (mat.uniforms) {
        mat.uniforms.uTime.value = state.clock.elapsedTime
      }
    }
    
    if (burstRef.current) {
      const mat = burstRef.current.material
      if (mat.uniforms) {
        mat.uniforms.uTime.value = state.clock.elapsedTime
      }
      
      // Animate burst particles
      const positions = burstRef.current.geometry.attributes.position.array
      const count = positions.length / 3
      
      for (let i = 0; i < count; i++) {
        positions[i * 3] += Math.sin(state.clock.elapsedTime + i) * 0.02
        positions[i * 3 + 1] += Math.cos(state.clock.elapsedTime + i) * 0.02
      }
      burstRef.current.geometry.attributes.position.needsUpdate = true
    }
  })
  
  if (!commits.length) return null
  
  return (
    <group>
      {/* Main particles */}
      <points ref={pointsRef} geometry={geometry}>
        <shaderMaterial
          vertexShader={particleVertexShader}
          fragmentShader={particleFragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      
      {/* Trail particles */}
      <points ref={trailsRef} geometry={trailGeometry}>
        <shaderMaterial
          vertexShader={trailVertexShader}
          fragmentShader={trailFragmentShader}
          uniforms={trailUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      
      {/* Burst effect particles */}
      <points ref={burstRef} geometry={burstGeometry}>
        <shaderMaterial
          vertexShader={particleVertexShader}
          fragmentShader={particleFragmentShader}
          uniforms={burstUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}

export default CommitParticles
