import { LLM } from '@/types';

export function parseModelString(modelData: any): LLM {
  
  const providerInfo: Record<string, { company: string; color: string; avatar: string }> = {
    'openai': { company: 'OpenAI', color: '#10a37f', avatar: '🤖' },
    'anthropic': { company: 'Anthropic', color: '#d97706', avatar: '🧠' },
    'google': { company: 'Google', color: '#4285f4', avatar: '💎' },
    'meta-llama': { company: 'Meta', color: '#0668E1', avatar: '🦙' },
    'mistralai': { company: 'Mistral AI', color: '#ff7000', avatar: '🌀' },
    'deepseek': { company: 'DeepSeek', color: '#4e6ef2', avatar: '🐋' },
    'xai': { company: 'xAI', color: '#000000', avatar: '🚀' },
    'cohere': { company: 'Cohere', color: '#ff6b35', avatar: '🔥' },
  };

  // If backend sends structured data, use it directly
  if (modelData.id && modelData.label) {
    const provider = modelData.providerHint || modelData.id.split('/')[0];
    const info = providerInfo[provider] || { company: provider || 'Unknown', color: '#666666', avatar: '🤖' };
    
    // Extract short name from label (remove company name in parentheses)
    const shortName = modelData.label.replace(/\s*\([^)]*\)/, '').trim();
    
    return {
      id: modelData.id,
      name: modelData.label,
      shortName,
      company: info.company,
      avatar: info.avatar,
      color: info.color,
      elo: 2000, // Default ELO, could be enhanced later
    };
  }

  // Fallback for string parsing (if backend ever sends just strings)
  const [provider, ...nameParts] = modelData.split('/');
  const modelName = nameParts.join('/');
  const info = providerInfo[provider] || { company: provider, color: '#666666', avatar: '🤖' };
  
  // Generate a simple ID from the model string
  const id = modelData.replace(/[^a-zA-Z0-9]/g, '_');

  return {
    id,
    name: `${modelName} (${info.company})`,
    shortName: modelName,
    company: info.company,
    avatar: info.avatar,
    color: info.color,
    elo: 2000, // Default ELO, could be enhanced later
  };
}
