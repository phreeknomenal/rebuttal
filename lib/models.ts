// Models the analyze endpoint will run. The default stays the model the live
// app has always used, so requests without a model behave as before.
export const DEFAULT_MODEL = 'claude-sonnet-4-6'

export const ALLOWED_MODELS = [
  'claude-sonnet-4-6',
  'claude-sonnet-5-5',
  'claude-haiku-5-5',
  'claude-opus-5-5',
] as const

export type ModelId = (typeof ALLOWED_MODELS)[number]
