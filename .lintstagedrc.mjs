export default {
  '*.{js,cjs,mjs,jsx,ts,tsx,json,jsonc,md,yml,yaml}': 'prettier --write',
  '*.{js,cjs,mjs,jsx,ts,tsx}': 'eslint --fix',
  'client/**/*.{kt,kts}': () => 'pnpm lint:android',
};
