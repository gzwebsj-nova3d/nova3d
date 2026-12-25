import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildQwenImage3DWorkflow, ComfyUIConceptClient } from '../src/clients/conceptImage';
const options = {
  baseUrl: 'http://127.0.0.1:8188',
  modelName: 'qwen_image_2.1_int8_convrot.safetensors',
  clipName: 'qwen3vl_8b_int8_convrot.safetensors',
  vaeName: 'qwen_image_2.1_vae_bf16.safetensors',
  loraName: 'Qwen-Image-2.1-3D-lora_c2-st1000.safetensors',
  strength: 0.9,
  steps: 25,
  size: 1024,
  timeoutMs: 5000
};
afterEach(() => vi.unstubAllGlobals());
describe('Qwen Image 3D concept workflow', () => {
  it('loads the 3D LoRA into the diffusion model and prepends its trigger word', () => {
    const workflow = buildQwenImage3DWorkflow({
      prompt: 'modern character',
      seed: 7,
      ...options,
      filenamePrefix: 'nova3d/test'
    });
    expect(workflow['4'].class_type).toBe('LoraLoaderModelOnly');
    expect(workflow['4'].inputs).toMatchObject({
      model: ['1', 0],
      lora_name: options.loraName,
      strength_model: 0.9
    });
    expect(workflow['5'].inputs.prompt).toBe('3D, modern character');
    expect(workflow['7'].inputs.seed).toBe(7);
  });
  it('queues the workflow, polls history, and downloads the rendered image', async () => {
    const image = new Uint8Array([137, 80, 78, 71]);
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith('/prompt')) {
        return new Response(JSON.stringify({ prompt_id: 'prompt-1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      if (url.includes('/history/prompt-1')) {
        return new Response(JSON.stringify({
          'prompt-1': {
            status: { completed: true },
            outputs: {
              '9': { images: [{ filename: 'concept.png', subfolder: 'nova3d', type: 'output' }] }
            }
          }
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (url.startsWith('http://127.0.0.1:8188/view?')) {
        return new Response(image, { status: 200, headers: { 'Content-Type': 'image/png' } });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const result = await new ComfyUIConceptClient(options).generate('modern character', 7);
    expect(result.data).toEqual(image);
    expect(result.promptId).toBe('prompt-1');
    expect(result.filename).toBe('concept.png');
    expect(result.seed).toBe(7);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
