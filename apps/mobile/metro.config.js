// Required for expo-sqlite on web (wa-sqlite .wasm asset).
// Serving the web build also needs Cross-Origin-Opener-Policy: same-origin and
// Cross-Origin-Embedder-Policy: require-corp headers, else SQLite init fails
// and the app falls back to the in-memory repository.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('wasm');

module.exports = config;
