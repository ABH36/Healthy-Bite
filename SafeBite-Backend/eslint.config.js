const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
    { ignores: ['node_modules/', 'data/', 'backups/'] },
    { ...js.configs.recommended, languageOptions: { sourceType: 'commonjs', ecmaVersion: 'latest', globals: globals.node } }
];
