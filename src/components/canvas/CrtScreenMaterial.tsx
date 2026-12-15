import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Cuánto se abomba el vidrio (0 = plano).
const CURVATURE = 0.12
// Separación de los canales R y B, en fracción del ancho de la imagen.
const CHROMATIC_OFFSET = 0.0025
// Número de líneas horizontales en toda la altura de la pantalla.
const SCANLINE_COUNT = 160.0
// Cuánto oscurecen las scanlines (0 = nada, 1 = negro).
const SCANLINE_STRENGTH = 0.3
// Velocidad de la barra de refresco (pantallas por segundo).
const ROLL_SPEED = 0.15
const VIGNETTE_STRENGTH = 0.6
const FLICKER_STRENGTH = 0.03

const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  varying vec2 vUv;

  // Las constantes de JS entran al GLSL como texto, con su punto decimal.
  const float CURVATURE = ${CURVATURE.toFixed(4)};
  const float CHROMATIC_OFFSET = ${CHROMATIC_OFFSET.toFixed(4)};
  const float SCANLINE_COUNT = ${SCANLINE_COUNT.toFixed(1)};
  const float SCANLINE_STRENGTH = ${SCANLINE_STRENGTH.toFixed(4)};
  const float ROLL_SPEED = ${ROLL_SPEED.toFixed(4)};
  const float VIGNETTE_STRENGTH = ${VIGNETTE_STRENGTH.toFixed(4)};
  const float FLICKER_STRENGTH = ${FLICKER_STRENGTH.toFixed(4)};

  void main() {
    // 1. Curvatura: con el origen en el centro, cada punto se empuja hacia fuera según lo lejos que esté.
    //    El centro casi no se mueve y las esquinas mucho: así se ve un vidrio abombado.
    vec2 centered = vUv * 2.0 - 1.0;
    centered *= 1.0 + CURVATURE * dot(centered, centered);
    vec2 uv = centered * 0.5 + 0.5;

    // Lo que cae fuera de la imagen es el marco negro (con las esquinas redondeadas por la curvatura).
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      #include <colorspace_fragment>
      return;
    }

    // 2. Aberración cromática: el rojo y el azul se leen un poco corridos, como en un tubo mal convergido.
    vec3 color = vec3(
      texture2D(uMap, uv + vec2(CHROMATIC_OFFSET, 0.0)).r,
      texture2D(uMap, uv).g,
      texture2D(uMap, uv - vec2(CHROMATIC_OFFSET, 0.0)).b
    );

    // 3. Scanlines: sin() oscila entre -1 y 1 a lo alto; pasado a 0..1 oscurece una franja de cada línea.
    float scan = sin((uv.y + uTime * 0.01) * SCANLINE_COUNT * 6.2831) * 0.5 + 0.5;
    color *= 1.0 - SCANLINE_STRENGTH * scan;

    // 4. Barra de refresco: fract() repite 0..1, así la franja clara baja y vuelve a empezar arriba.
    float roll = fract(uv.y + uTime * ROLL_SPEED);
    color += smoothstep(0.9, 1.0, roll) * 0.06;

    // 5. Viñeta: 1 en el centro y menos hacia las esquinas (16 * x * (1 - x) vale 1 en el centro y 0 en el borde).
    float vignette = 16.0 * uv.x * uv.y * (1.0 - uv.x) * (1.0 - uv.y);
    color *= mix(1.0, pow(vignette, 0.25), VIGNETTE_STRENGTH);

    // 6. Parpadeo: el brillo de toda la pantalla tiembla un poco.
    color *= 1.0 - FLICKER_STRENGTH * (sin(uTime * 60.0) * 0.5 + 0.5);

    gl_FragColor = vec4(color, 1.0);
    // Igual que los materiales de three: pasa el color al espacio de salida (sRGB) para no lavar la imagen.
    #include <colorspace_fragment>
  }
`

// Material de pantalla de tubo (CRT) para una imagen: curvatura, scanlines, viñeta y parpadeo.
// La malla debe tener UV de 0 a 1 cubriendo toda la pantalla.
export function CrtScreenMaterial({ map }: { map: THREE.Texture }) {
  const material = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ uMap: { value: map }, uTime: { value: 0 } }), [map])

  useFrame(({ clock }) => {
    if (material.current) material.current.uniforms.uTime.value = clock.elapsedTime
  })

  return <shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} />
}
