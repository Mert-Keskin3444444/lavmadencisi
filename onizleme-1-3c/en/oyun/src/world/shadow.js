import * as T from 'three';

// Same 17-tap filter as three's PCF, but five taps decide first: only pixels on a shadow edge pay for the rest.
// Surfaces turned away from the sun skip the lookup altogether, their direct light is zero anyway.
const K = T.ShaderChunk, a = K.shadowmap_pars_fragment.indexOf('shadow = ('), b = K.shadowmap_pars_fragment.indexOf('* ( 1.0 / 17.0 );');
if (a > 0 && b > a) {
  const tap = (x, y) => `texture2DCompare( shadowMap, shadowCoord.xy + vec2( ${x}, ${y} ), shadowCoord.z )`, sum = (l) => l.map((p) => tap(...p)).join(' + ');
  K.shadowmap_pars_fragment = K.shadowmap_pars_fragment.slice(0, a) + `
			shadow = ${sum([['dx0', 'dy0'], ['dx1', 'dy0'], ['dx0', 'dy1'], ['dx1', 'dy1'], ['0.0', '0.0']])};
			if ( shadow > 0.5 && shadow < 4.5 ) shadow = ( shadow + ${sum([['0.0', 'dy0'], ['dx2', 'dy2'], ['0.0', 'dy2'], ['dx3', 'dy2'], ['dx0', '0.0'], ['dx2', '0.0'], ['dx3', '0.0'], ['dx1', '0.0'], ['dx2', 'dy3'], ['0.0', 'dy3'], ['dx3', 'dy3'], ['0.0', 'dy1']])} ) * ( 1.0 / 17.0 );
			else shadow *= 0.2;` + K.shadowmap_pars_fragment.slice(b + '* ( 1.0 / 17.0 );'.length);
}
K.lights_fragment_begin = K.lights_fragment_begin.replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', 'directLight.color *= ( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap');
