export const IMAGE_DATASET = 'SyntheticImageText';
export const IMAGE_DATASET_LABEL = 'benchmark.form.image.dataset';
export const MAX_IMAGE_COUNT = 8;
export const MAX_IMAGE_SIDE = 4096;
export const MAX_TOTAL_IMAGE_PIXELS = 16_777_216;

export interface BenchmarkImageDataset {
  image_request_percent: number;
  images_per_request: number;
  width: number;
  height: number;
  format: 'jpeg' | 'png';
}

export const DEFAULT_IMAGE_DATASET: BenchmarkImageDataset = {
  image_request_percent: 100,
  images_per_request: 1,
  width: 1280,
  height: 720,
  format: 'jpeg'
};

export const imageDatasetLabel = (
  name: string | undefined,
  translate: (id: string) => string
) => (name === IMAGE_DATASET ? translate(IMAGE_DATASET_LABEL) : name);
