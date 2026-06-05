import { generalTopic } from './general/index.js';

const topics = [generalTopic];

let localTopics = [];
try {
  const local = await import('./registry.local.js');
  localTopics = local.localTopics ?? [];
} catch (error) {
  const missingLocalFile =
    error?.code === 'ERR_MODULE_NOT_FOUND' &&
    /Cannot find module '[^']*registry\.local\.js'/.test(String(error.message ?? ''));

  if (!missingLocalFile) {
    throw error;
  }
}

topics.push(...localTopics);

export function getTopics() {
  return topics;
}

export function getTopicById(id) {
  return topics.find((topic) => topic.id === id);
}

export function getDefaultTopic() {
  return generalTopic;
}
