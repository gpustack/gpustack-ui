import { GPUSTACK_API_BASE_URL } from '@/config/settings';
import _ from 'lodash';
import { CREAT_IMAGE_API } from '../apis';
import { AudioData, MessageItem, ToolCallItem } from './types';

export const Roles = {
  User: 'user',
  Assistant: 'assistant',
  System: 'system',
  Tool: 'tool'
};
export const playGroundRoles = [
  {
    key: Roles.User,
    label: 'playground.user'
  },
  {
    key: Roles.Assistant,
    label: 'playground.assitant'
  }
];

export const formatMessageParams = (messageList: any[]) => {
  const result: any[] = [];

  messageList.forEach((item) => {
    const { role, content, title, imgs, uid } = item;
    content?.forEach((contentItem: any) => {
      if (contentItem.type === 'text') {
        result.push({
          role,
          content: contentItem.text
        });
      }
      if (contentItem.type === 'image_url') {
        result.push({
          role,
          content: [
            {
              ...contentItem
            }
          ]
        });
      }
    });
  });
  return result;
};

/**
 * Strips inline `<think>...</think>` (including unclosed `<think>...` or orphan
 * leading `...</think>`) blocks from historical assistant message content so
 * prior reasoning is never re-injected into subsequent API requests or View Code.
 */
export const stripAssistantReasoning = (content: string): string => {
  if (!content) return '';
  if (!content.includes('<think>') && !content.includes('</think>')) {
    return content;
  }

  let cursor = 0;
  let collecting = false;
  let visible = '';

  while (cursor < content.length) {
    const startIndex = content.indexOf('<think>', cursor);
    const endIndex = content.indexOf('</think>', cursor);

    if (!collecting) {
      if (endIndex !== -1 && (startIndex === -1 || endIndex < startIndex)) {
        visible = '';
        cursor = endIndex + 8;
      } else if (startIndex !== -1) {
        visible += content.slice(cursor, startIndex);
        collecting = true;
        cursor = startIndex + 7;
      } else {
        visible += content.slice(cursor);
        break;
      }
    } else if (endIndex !== -1) {
      collecting = false;
      cursor = endIndex + 8;
    } else {
      break;
    }
  }

  return visible.trimStart();
};

const sanitizeToolCallsForRequest = (toolCalls: ToolCallItem[]) =>
  toolCalls.map((call) => ({
    id: call.id,
    type: call.type,
    function: {
      name: call.function.name,
      arguments: call.function.arguments
    }
  }));

export const generateMessagesByListContent = (
  messageList: any[],
  multimodal?: boolean
) => {
  if (!messageList.length) return [];
  return messageList.map((item: MessageItem) => {
    const normalizedContent =
      item.role === Roles.Assistant
        ? stripAssistantReasoning(item.content || '')
        : item.content;

    // image
    if (item.imgs?.length || item.audio?.length) {
      const content: any[] = [];
      // image
      _.each(item.imgs, (img: { uid: string | number; dataUrl: string }) => {
        content.push({
          type: 'image_url',
          image_url: {
            url: img.dataUrl
          }
        });
      });

      // audio
      if (item.audio?.length) {
        _.each(item.audio, (audioItem: AudioData) => {
          content.push({
            type: 'input_audio',
            input_audio: {
              data: audioItem.base64,
              format: audioItem.format
            }
          });
        });
      }

      if (normalizedContent) {
        content.push({
          type: 'text',
          text: normalizedContent
        });
      }

      return {
        role: item.role,
        content: content
      };
    }

    if (item.role === Roles.Tool) {
      return {
        role: Roles.Tool,
        tool_call_id: item.tool_call_id,
        content: item.content ?? ''
      };
    }

    if (item.role === Roles.Assistant && item.tool_calls?.length) {
      return {
        role: Roles.Assistant,
        content: normalizedContent.trim() ? normalizedContent : null,
        tool_calls: sanitizeToolCallsForRequest(item.tool_calls)
      };
    }

    // for multimodal model, if there is text content but no image or audio, also send as multimodal format
    if (
      multimodal &&
      normalizedContent &&
      !item.imgs?.length &&
      !item.audio?.length
    ) {
      return {
        role: item.role,
        content: [
          {
            type: 'text',
            text: normalizedContent
          }
        ]
      };
    }

    const baseMessage = _.omit(item, [
      'uid',
      'imgs',
      'audio',
      'name',
      'title',
      'tool_calls',
      'tool_call_id',
      'reasoning_content'
    ]);

    if (item.role === Roles.Assistant) {
      return {
        ...baseMessage,
        content: normalizedContent
      };
    }

    return baseMessage;
  });
};

export const OpenAIViewCode = {
  chat: {
    api: 'chat/completions',
    clientType: 'chat.completions.create',
    logcommand: 'choices[0].message.content'
  },
  embeddings: {
    api: 'embeddings',
    clientType: 'embedding.create',
    logcommand: 'data[0].embedding'
  },
  images: {
    api: 'images/generations',
    clientType: 'images.generate',
    logcommand: 'data[0].b64_json'
  },
  imageAdvanced: {
    api: `${CREAT_IMAGE_API}`,
    clientType: 'images.generate',
    logcommand: {
      python: "json()['data'][0]['b64_json']",
      node: 'data.data[0].b64_json'
    }
  },
  rerank: {
    api: `/${GPUSTACK_API_BASE_URL}/rerank`,
    logcommand: {
      python: 'json()',
      node: 'data'
    }
  }
};

export const SpeechToTextFormat = ['.mp3', '.mp4', '.wav', '.m4a'];

export const promptList = [
  'a lovely cat.',
  "Digital art, portrait of an anthropomorphic roaring Tiger warrior with full armor, close up in the middle of a battle, behind him there is a banner with the text 'Open Source'.",
  'An astronaut riding a green horse.',
  "a female character with long, flowing hair that appears to be made of ethereal, swirling patterns resembling the Northern Lights or Aurora Borealis. The background is dominated by deep blues and purples, creating a mysterious and dramatic atmosphere. The character's face is serene, with pale skin and striking features. She wears a dark-colored outfit with subtle patterns. The overall style of the artwork is reminiscent of fantasy or supernatural genres.",
  "A whimsical and creative image depicting a hybrid creature that is a mix of a waffle and a hippopotamus, basking in a river of melted butter amidst a breakfast-themed landscape. It features the distinctive, bulky body shape of a hippo. However, instead of the usual grey skin, the creature's body resembles a golden-brown, crispy waffle fresh off the griddle. The skin is textured with the familiar grid pattern of a waffle, each square filled with a glistening sheen of syrup. The environment combines the natural habitat of a hippo with elements of a breakfast table setting, a river of warm, melted butter, with oversized utensils or plates peeking out from the lush, pancake-like foliage in the background, a towering pepper mill standing in for a tree.  As the sun rises in this fantastical world, it casts a warm, buttery glow over the scene. The creature, content in its butter river, lets out a yawn. Nearby, a flock of birds take flight.",
  'A cinematic shot of a baby racoon wearing an intricate italian priest robe.',
  'Create portraits of characters in the style of classical oil painting, Capturing the essence of Chinese aristocracy in the Han Dynasty period. This portrait should feature a Chinese male character dressed in exquisite and gorgeous Chinese Han style clothing, with a dignified demeanor. The background should be a simple and elegant wallpaper pattern, with the face and upper body of the character as the focus. The lighting should be soft and diffuse, highlighting the characteristics of the character and the complex details of the clothing. The color palette should be rich and warm, with red, gold, and dark green.',
  'photo of a young woman with long, wavy brown hair tied in a bun and glasses. She has a fair complexion and is wearing subtle makeup, emphasizing her eyes and lips. She is dressed in a black top. The background appears to be an urban setting with a building facade, and the sunlight casts a warm glow on her face.',
  'A portrait of women with blue eyes.',
  "A close-up image of a light brown and cream-colored Bengal kitten, lying on a cream-colored surface, with a person's hand gently touching the kitten's head, capturing the soft textures of the fur and the subtle patterns, emphasizing the natural light and shadow play on the animal's body.",
  'A German Shepherd dog playfully carrying a stick, with a smaller German Shepherd puppy running alongside in a grassy field, showcasing a rich, natural color palette of greens, browns, and tans, and a dynamic action shot with a focus on vibrant texture and depth of field.',
  "A young woman with long, dark, wavy hair, wearing a light olive green flowing dress, looks directly at the camera, standing near a window with a soft out-of-focus background of dark green curtains and light green.  The image should be sharp, focused on the woman's face, and evoke a natural, soft beauty aesthetic with a slightly muted color palette.",
  'A sleepy panda cub rests comfortably on a large, ornate tree branch, its black and white fur contrasting against the reddish-brown bark of the textured, sculpted tree trunk, surrounded by lush green foliage and branches.  ',
  'A full shot of two people jogging at sunset,  featuring a vibrant, warm color palette shifting from twilight blues to peachy-orange tones, with visible sun rays and lens flares, conveying a sense of leisure and athleticism.',
  'A close-up portrait of a golden retriever wearing black-framed glasses,  exhibiting a rich golden-brown coat with a fluffy texture,  and a neutral, light gray background.'
];

export const extractErrorMessage = (result: any) => {
  const errorMsg =
    result?.data?.data?.detail ||
    result?.data?.data?.message ||
    result?.data?.error?.message ||
    result?.data?.error ||
    result?.data?.detail ||
    result?.data?.message ||
    result?.error?.message ||
    result?.detail ||
    result?.message ||
    result?.data ||
    (result?.error === true ? 'Unknown error' : result?.error);

  if (errorMsg) {
    if (typeof errorMsg === 'string') {
      return errorMsg;
    }
    // Non-string bodies: stringify defensively — a circular value must not
    // turn an error display into a crash.
    try {
      return JSON.stringify(errorMsg);
    } catch {
      return 'Unknown error';
    }
  }
  try {
    if (typeof result === 'string') {
      return result;
    }
    return JSON.stringify(result) ?? 'Unknown error';
  } catch {
    return 'Unknown error';
  }
};

export const scaleImageSize = (size: { width: number; height: number }) => {
  const { width, height } = size;
  const scale = 64;
  const newWidth = Math.floor(width / scale) * scale;
  const newHeight = Math.floor(height / scale) * scale;
  return { width: newWidth, height: newHeight };
};

// png, jpg, jpeg
const acceptImageType = ['image/png', 'image/jpg', 'image/jpeg'];
export const EDIT_IMAGE_ACCEPT = acceptImageType.join(',');

export const defaultLanguages = [
  { label: 'Auto', value: 'auto' },
  { label: 'English', value: 'en' },
  { label: '中文', value: 'zh' },
  { label: '日本語', value: 'ja' },
  { label: 'Français', value: 'fr' },
  { label: 'Deutsch', value: 'de' }
];

export const videoPromptList = [
  'A golden retriever running on the beach at sunset, cinematic lighting.',
  'A futuristic city at night with neon lights and flying cars, cyberpunk style.',
  'A peaceful mountain lake at sunrise, mist on the water, cinematic drone shot.',
  'A cute orange cat sitting on a desk typing on a laptop, cozy room lighting.',
  'Rain falling on a Tokyo street at night, neon reflections on wet road.',
  'A rocket launching into space, dramatic lighting, slow motion.',
  'A field of sunflowers blowing in the wind under blue sky, natural lighting.',
  'A cup of coffee on a wooden table with steam rising, warm morning light.',
  'A lone astronaut walking across a vast desert at sunset, wind blowing sand, cinematic wide shot, volumetric lighting, ultra realistic.',
  'A futuristic cyberpunk city at night, neon lights reflecting on wet streets, flying cars passing by, camera slowly dollying forward, cinematic lighting, ultra detailed.',
  'A luxury perfume bottle on a marble table, golden sunlight shining through a window, water droplets floating in the air, macro lens, high-end commercial style.',
  'A medieval knight standing on a mountain cliff during a storm, cape blowing in the wind, lightning in the background, epic cinematic lighting.',
  'A peaceful forest in early morning, sunlight streaming through the trees, fog drifting slowly, cinematic nature documentary style, ultra realistic.',
  'A young woman walking through a rainy Tokyo street at night, neon signs glowing, reflections on wet pavement, tracking shot, cinematic atmosphere.',
  'A dragon flying above snowy mountains, clouds swirling below, epic fantasy cinematic shot, dramatic lighting, ultra detailed.',
  'A spaceship landing on an alien planet, glowing plants and mist surrounding the area, cinematic wide shot, science fiction movie style.'
];
