import { Environment, Lightformer, ContactShadows } from '@react-three/drei';

interface StudioLightsProps {
  accentColor?: string;
  contactShadowY?: number;
  shadowColor?: string;
  shadowKey?: string;
}

export function StudioLights({
  accentColor = '#FF4A1C',
  contactShadowY = -1.35,
  shadowColor = '#050404',
  shadowKey = 'default',
}: StudioLightsProps) {
  return (
    <>
      <ambientLight intensity={0.42} />
      <directionalLight position={[4.5, 6, 4.5]} intensity={1.75} color="#FFF8EE" />
      <directionalLight position={[-4, 2.5, -3]} intensity={0.75} color={accentColor} />
      <pointLight position={[0, -2.5, 3]} intensity={0.55} color="#FFF3E0" />

      {/* Pure procedural studio light panels (zero third-party HDRI network requests) */}
      <Environment resolution={128} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#FFFBF4"
            scale={[10, 4, 1]}
            position={[0, 5, -3]}
          />
          <Lightformer
            form="rect"
            intensity={1.3}
            color="#E8F0FF"
            scale={[6, 3, 1]}
            position={[-5, 2, 2]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color={accentColor}
            scale={[1.4, 5, 1]}
            position={[4, -1, 3]}
            target={[0, 0, 0]}
          />
        </group>
      </Environment>

      <ContactShadows
        key={shadowKey}
        frames={1}
        resolution={128}
        position={[0, contactShadowY, 0]}
        opacity={0.45}
        scale={7}
        blur={2.2}
        far={4}
        color={shadowColor}
      />
    </>
  );
}
