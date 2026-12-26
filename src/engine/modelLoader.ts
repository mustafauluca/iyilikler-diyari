import {
  Scene,
  SceneLoader,
  TransformNode,
  DracoCompression,
  MeshoptCompression,
  KhronosTextureContainer2,
} from '@babylonjs/core';

let codecsConfigured = false;

/**
 * Configures Babylon.js Draco, Meshopt, and KTX2/Basis decoders
 * to use strictly local server paths (zero external CDN dependency).
 */
export function configureLocalAssetDecoders(basePrefix: string = './') {
  if (codecsConfigured) return;
  codecsConfigured = true;

  try {
    DracoCompression.Configuration = {
      decoder: {
        wasmUrl: `${basePrefix}vendor/babylon/draco_wasm_wrapper_gltf.js`,
        wasmBinaryUrl: `${basePrefix}vendor/babylon/draco_decoder_gltf.wasm`,
        fallbackUrl: `${basePrefix}vendor/babylon/draco_decoder_gltf.js`,
      },
    };
  } catch {
    // Ignore if unavailable in headless environment
  }

  try {
    MeshoptCompression.Configuration = {
      decoder: {
        url: `${basePrefix}vendor/babylon/meshopt_decoder.js`,
      },
    };
  } catch {
    // Ignore
  }

  try {
    KhronosTextureContainer2.URLConfig = {
      jsDecoderModule: `${basePrefix}vendor/babylon/babylon.ktx2Decoder.js`,
      jsMSCTranscoder: `${basePrefix}vendor/babylon/msc_basis_transcoder.js`,
      wasmMSCTranscoder: `${basePrefix}vendor/babylon/msc_basis_transcoder.wasm`,
      wasmUASTCToASTC: `${basePrefix}vendor/babylon/uastc_astc.wasm`,
      wasmUASTCToBC7: `${basePrefix}vendor/babylon/uastc_bc7.wasm`,
      wasmUASTCToRGBA_UNORM: `${basePrefix}vendor/babylon/uastc_rgba8_unorm_v2.wasm`,
      wasmUASTCToRGBA_SRGB: `${basePrefix}vendor/babylon/uastc_rgba8_srgb_v2.wasm`,
      wasmUASTCToR8_UNORM: `${basePrefix}vendor/babylon/uastc_r8_unorm.wasm`,
      wasmUASTCToRG8_UNORM: `${basePrefix}vendor/babylon/uastc_rg8_unorm.wasm`,
      wasmZSTDDecoder: `${basePrefix}vendor/babylon/zstddec.wasm`,
    };
  } catch {
    // Ignore
  }
}

/**
 * Attempts to load a custom optimized .glb model from the modular game folder
 * (e.g. oyunlar/01_hicret/modeller/deve.glb). If absent, executes the procedural fallback.
 */
export async function loadOptionalGlbOrProcedural(
  scene: Scene,
  rootUrl: string,
  fileName: string,
  proceduralFallback: () => TransformNode
): Promise<TransformNode> {
  try {
    const check = await fetch(`${rootUrl}${fileName}`, { method: 'HEAD' });
    if (check.ok) {
      const result = await SceneLoader.ImportMeshAsync('', rootUrl, fileName, scene);
      const container = new TransformNode(`glb_${fileName}`, scene);
      for (const m of result.meshes) {
        if (!m.parent) {
          m.parent = container;
        }
      }
      return container;
    }
  } catch {
    // Silent fallback to procedural low-poly mesh
  }
  return proceduralFallback();
}
