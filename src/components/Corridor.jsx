import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const corridorVertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  uniform float uTime;
  
  void main() {
    vUv = uv;
    vPosition = position;
    
    vec3 pos = position;
    pos.x += sin(pos.z * 0.1 + uTime * 0.5) * 0.2;
    pos.y += cos(pos.z * 0.15 + uTime * 0.3) * 0.1;
    
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const corridorFragmentShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  uniform float uTime;
  uniform float uLength;
  
  void main() {
    float z = -vPosition.z;
    float normalizedZ = z / uLength;
    
    vec3 cyan = vec3(0.0, 0.96, 1.0);
    vec3 magenta = vec3(1.0, 0.0, 1.0);
    vec3 blue = vec3(0.0, 0.4, 1.0);
    
    float pulse = sin(z * 0.3 - uTime * 2.0) * 0.5 + 0.5;
    float wave = sin(z * 0.1 + uTime) * 0.3 + 0.7;
    
    vec3 color = mix(cyan, magenta, pulse);
    color = mix(color, blue, sin(normalizedZ * 6.28) * 0.3 + 0.3);
    
    float gridX = abs(sin(vUv.x * 40.0)) * 0.5;
    float gridY = abs(sin(normalizedZ * 100.0)) * 0.3;
    float grid = max(gridX, gridY);
    
    float edge = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
    float glow = (1.0 - edge) * 0.8;
    
    float alpha = (grid * 0.3 + glow) * wave;
    
    float fade = 1.0 - smoothstep(0.0, 1.0, normalizedZ);
    alpha *= fade;
    
    gl_FragColor = vec4(color * (1.0 + grid * 2.0), alpha * 0.6);
  }
`

function Corridor({ length = 100 }) {
  const meshRef = useRef()
  const materialRef = useRef()
  
  const geometry = useMemo(() => {
    const geo = new THREE.CylinderGeometry(15, 15, length, 32, 100, true)
    geo.rotateX(-Math.PI / 2)
    return geo
  }, [length])
  
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uLength: { value: length }
  }), [length])
  
  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime
      materialRef.current.uniforms.uLength.value = length
    }
  })
  
  return (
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
  )
}

export default Corridor
