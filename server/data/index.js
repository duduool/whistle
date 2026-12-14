import { mockProvider } from './providers/mock.js';
import { createUpstreamProvider } from './providers/upstream.js';

const providers = new Map([
  ['mock', mockProvider]
]);

export function registerProvider(name, provider) {
  providers.set(name, provider);
}

export function getProvider() {
  const name = process.env.SCORE_PROVIDER || 'mock';
  if (name === 'upstream' && !providers.has('upstream')) {
    registerProvider('upstream', createUpstreamProvider());
  }
  const provider = providers.get(name);
  if (!provider) {
    throw new Error(`未知数据源：${name}`);
  }
  return provider;
}

export function providerInfo(provider) {
  return {
    name: provider.name,
    label: provider.label,
    mode: provider.mode
  };
}
